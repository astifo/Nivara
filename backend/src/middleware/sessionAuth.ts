import {TOTP} from 'otpauth'
import {createCipheriv,createDecipheriv,randomBytes} from 'node:crypto'
import {Request,Response,NextFunction,Router} from 'express'
import {rateLimit} from 'express-rate-limit'
import {z} from 'zod'
import {digest,secret,User} from '../accounts'
import {db,atomic,record} from '../operations'

export interface AuthenticatedRequest extends Request { user?:User }
const secure=process.env.NODE_ENV!=='development'
const cookie=secure?'__Host-nivara':'nivara'
const options={httpOnly:true,secure,sameSite:'strict' as const,path:'/'}
// One process owns the SQLite database. A restart invalidates all cookies.
const wrappingKey=randomBytes(32)
function seal(token:string){
  const iv=randomBytes(12)
  const cipher=createCipheriv('aes-256-gcm',wrappingKey,iv,{authTagLength:16})
  const body=Buffer.concat([cipher.update(token,'ascii'),cipher.final()])
  return Buffer.concat([iv,cipher.getAuthTag(),body]).toString('base64url')
}
function sessionId(req:Request){
  const value=(req.headers.cookie||'').split(/;\s*/).find(c=>c.startsWith(cookie+'='))?.slice(cookie.length+1)
  if(!value || value.length!==95)return ''
  try{
    const bytes=Buffer.from(value,'base64url')
    if(bytes.toString('base64url')!==value)return ''
    const cipher=createDecipheriv('aes-256-gcm',wrappingKey,bytes.subarray(0,12),{authTagLength:16})
    cipher.setAuthTag(bytes.subarray(12,28))
    return digest(Buffer.concat([cipher.update(bytes.subarray(28)),cipher.final()]).toString('ascii'))
  }catch{return ''}
}
const login=z.strictObject({username:z.string().min(3).max(40),key:z.string().length(43),code:z.string().regex(/^[0-9]{6}$/)})
export const sessions=Router()
sessions.post('/session',rateLimit({windowMs:60000,limit:12,skipSuccessfulRequests:true,
  message:{error:'Too many attempts. Retry in one minute.'}}),(req,res)=>{
  const input=login.safeParse(req.body)
  const token=secret()
  const user=atomic(()=>{
    if(!input.success)return
    const account=db.prepare('SELECT username,role FROM accounts WHERE username=? AND credential=? AND disabled=0')
      .get(input.data.username,digest(input.data.key))
    if(!account)return
    const factor=db.prepare('SELECT seed FROM factors WHERE username=?').get(account.username)
    if(!factor)return
    const timestamp=Date.now()
    const offset=new TOTP({secret:String(factor.seed)}).validate({token:input.data.code,timestamp,window:1})
    if(offset===null)return
    const step=Math.floor(timestamp/30000)+offset
    if(!db.prepare('UPDATE factors SET lastStep=? WHERE username=? AND lastStep<?')
      .run(step,account.username,step).changes)return
    db.prepare('DELETE FROM sessions WHERE expires<=unixepoch() OR digest=?').run(sessionId(req))
    db.prepare('INSERT INTO sessions VALUES(?,?,unixepoch()+7200)').run(digest(token),account.username)
    record(String(account.username),'Signed in')
    return account
  })
  if(!user)return res.status(401).json({error:'Invalid credentials or already used code'})
  res.cookie(cookie,seal(token),{...options,maxAge:7200000}).json(user)
})
sessions.post('/logout',(req,res)=>{
  db.prepare('DELETE FROM sessions WHERE digest=?').run(sessionId(req))
  res.clearCookie(cookie,options).json({ok:true})
})

export function authenticateToken(req:AuthenticatedRequest,res:Response,next:NextFunction){
  const user=db.prepare(`SELECT username,role FROM sessions JOIN accounts USING(username)
    WHERE digest=? AND expires>unixepoch() AND disabled=0`).get(sessionId(req))
  if(!user)return res.status(401).json({error:'Sign in to continue'})
  req.user=user as User
  next()
}
export function requireRole(allowed:string[]){
  return (req:AuthenticatedRequest,res:Response,next:NextFunction)=>{
    if(!req.user || !allowed.includes(req.user.role))return res.status(403).json({error:'Insufficient privileges'})
    next()
  }
}
