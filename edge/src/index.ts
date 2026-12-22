import {TOTP} from 'otpauth'
import {digest,unwrap} from './factors.mjs'
import {bulletins} from '../../backend/src/alerts'
import * as schema from '../../backend/src/middleware/validatePayload'

const cookie='__Host-nivara'
function json(data:unknown,status=200,headers:Record<string,string>={}){
  return Response.json(data,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff',...headers}})
}
const error=(status:number,message:string)=>json({error:message},status)
const denied=()=>error(401,'Invalid credentials or already used code')
const cookieHeader=(value:string,seconds:number)=>({'Set-Cookie':cookie+'='+value+'; Secure; HttpOnly; SameSite=Strict; Path=/; Max-Age='+seconds})

async function handle(req:Request,db:D1Database){
  const {pathname:path,origin}=new URL(req.url)
  const query=(sql:string,...args:unknown[])=>db.prepare(sql).bind(...args)
  if(req.method==='GET' && path==='/health'){
    await db.prepare('SELECT 1 FROM accounts LIMIT 1').all()
    return json({status:'HEALTHY'})
  }
  if(!path.startsWith('/api/'))return error(404,'Not found')
  const post=req.method==='POST'
  if(!post && req.method!=='GET')return error(405,'Invalid method')
  if(post && (req.headers.get('origin')!==origin || req.headers.get('X-Nivara')!=='1' ||
    !req.headers.get('content-type')?.startsWith('application/json')))return error(403,'Same-origin JSON required')
  if(post && Number(req.headers.get('content-length')??Infinity)>10240)return error(413,'Payload too large')
  const body=post?await req.json().catch(()=>null):null
  const token=req.headers.get('cookie')?.split(/;\s*/).find(c=>c.startsWith(cookie+'='))?.slice(cookie.length+1)??''
  const id=await digest(token)
  if(post && path==='/api/emergency/session'){
    const {username,key,code}=(body??{}) as Record<string,unknown>
    if(typeof username!=='string'||typeof key!=='string'||key.length!==44||typeof code!=='string'||!/^\d{6}$/.test(code))return denied()
    const bucket=await digest((req.headers.get('CF-Connecting-IP')??'local')+':'+Math.floor(Date.now()/60000))
    const limit=await query('INSERT INTO attempts VALUES(?,1,unixepoch()+120) ON CONFLICT(bucket) DO UPDATE SET count=count+1 RETURNING count',bucket).first<number>('count')
    if(!limit||limit>12)return error(429,'Wait one minute before retrying')
    const account=await query('SELECT role,factor FROM accounts WHERE username=? AND credential=?',username,await digest(key)).first<{role:string;factor:string}>()
    if(!account)return denied()
    const now=Date.now()
    const offset=new TOTP({secret:await unwrap(key,account.factor)}).validate({token:code,window:1,timestamp:now})
    if(offset===null)return denied()
    const step=Math.floor(now/30000)+offset
    const sid=crypto.randomUUID()+crypto.randomUUID()
    const results=await db.batch([
      query('UPDATE accounts SET lastStep=? WHERE username=? AND lastStep<? AND credential=?',step,username,step,await digest(key)),
      query('INSERT INTO sessions SELECT ?,?,unixepoch()+7200 WHERE changes()=1',await digest(sid),username),
      query("INSERT INTO events(actor,detail) SELECT ?,'Signed in' WHERE changes()=1",username),
      query('DELETE FROM sessions WHERE expires<=unixepoch() OR (id=? AND changes()=1)',id),
      db.prepare('DELETE FROM attempts WHERE expires<=unixepoch()')
    ])
    if(!results[1].meta.changes)return denied()
    return json({username,role:account.role},200,cookieHeader(sid,7200))
  }
  if(post && path==='/api/emergency/logout'){
    await query('DELETE FROM sessions WHERE id=?',id).run()
    return json({ok:true},200,cookieHeader('',0))
  }
  const user=token && await query('SELECT username,role FROM accounts JOIN sessions USING(username) WHERE id=? AND expires>unixepoch()',id).first<{role:string;username:string}>()
  if(!user)return error(401,'Sign in to continue')
  if(!post && path==='/api/emergency/alerts')return json(await bulletins())
  if(!post && path==='/api/emergency/board'){
    const [incidents,teams,shelters,stock,events]=await db.batch([
      db.prepare("SELECT * FROM incidents ORDER BY closed IS NOT NULL, CASE priority WHEN 'CRITICAL' THEN 1 WHEN 'HIGH' THEN 2 WHEN 'MEDIUM' THEN 3 ELSE 4 END,id"),
      db.prepare('SELECT * FROM teams'),db.prepare('SELECT * FROM shelters'),db.prepare('SELECT * FROM stock'),
      db.prepare('SELECT * FROM events ORDER BY id DESC LIMIT 50')
    ])
    return json({...user,incidents:incidents.results,teams:teams.results,shelters:shelters.results,stock:stock.results,events:events.results})
  }
  if(!post && path==='/api/emergency/pending')return json((await db.prepare('SELECT * FROM incidents WHERE teamId IS NULL').all()).results)
  if(!post)return error(404,'Not found')
  const invalid=()=>error(400,'Check request fields')
  if(path==='/api/spatial/nearest-shelters'){
    const input=schema.spatialRouteSchema.safeParse(body)
    if(!input.success)return invalid()
    const {latitude,longitude,people,limit}=input.data
    const {results}=await query('SELECT *,capacity-occupancy AS availableBeds FROM shelters WHERE capacity-occupancy>=?',people).all<{lat:number;lon:number}>()
    const rad=Math.PI/180
    return json(results.map(s=>{
      const a=Math.sin((s.lat-latitude)*rad/2)**2+Math.cos(latitude*rad)*Math.cos(s.lat*rad)*Math.sin((s.lon-longitude)*rad/2)**2
      return {...s,distanceKm:Math.round(1274200*Math.asin(Math.sqrt(a)))/100}
    }).sort((a,b)=>a.distanceKm-b.distanceKm).slice(0,limit))
  }
  if(user.role==='AUDITOR')return error(403,'Read only')
  const actor=user.username
  async function write(statement:D1PreparedStatement,detail:string){
    const [result]=await db.batch([statement,query('INSERT INTO events(actor,detail) SELECT ?,? WHERE changes()=1',actor,detail)])
    return result.meta.changes?json({detail}):error(409,'Unavailable or changed. Refresh before retrying.')
  }
  if(path==='/api/emergency/requests'){
    const input=schema.emergencyRequestSchema.safeParse(body)
    if(!input.success)return invalid()
    const b=input.data
    return write(query('INSERT INTO incidents(area,latitude,longitude,requestType,priority,people,description) VALUES(?,?,?,?,?,?,?)',
      b.area,b.latitude,b.longitude,b.requestType,b.priority,b.people,b.description),'Registered '+b.area+' · '+b.requestType)
  }
  if(path==='/api/emergency/assignments'){
    const input=schema.assignTeamSchema.safeParse(body)
    if(!input.success)return invalid()
    const {requestId,teamId,shelterId=null}=input.data
    return write(query(`UPDATE incidents SET teamId=?,shelterId=? WHERE id=? AND teamId IS NULL AND closed IS NULL
      AND EXISTS(SELECT 1 FROM teams WHERE id=? AND skill=incidents.requestType)
      AND NOT EXISTS(SELECT 1 FROM incidents WHERE teamId=? AND closed IS NULL)
      AND (? IS NULL OR EXISTS(SELECT 1 FROM shelters WHERE id=? AND capacity-occupancy>=incidents.people))`,
      teamId,shelterId,requestId,teamId,teamId,shelterId,shelterId),'Assigned #'+requestId+' to team '+teamId)
  }
  if(path==='/api/emergency/resolve'){
    const input=schema.closeSchema.safeParse(body)
    if(!input.success)return invalid()
    return write(query('UPDATE incidents SET closed=unixepoch() WHERE id=? AND teamId IS NOT NULL AND closed IS NULL',input.data.requestId),'Resolved #'+input.data.requestId)
  }
  if(user.role!=='RELIEF_ADMIN')return error(403,'Administrator required')
  const input=schema.movementSchema.safeParse(body)
  if(!input.success)return invalid()
  const {delta,id:item,reason}=input.data
  if(path==='/api/emergency/inventory')return write(query('UPDATE stock SET quantity=quantity+? WHERE id=? AND quantity+?>=0',delta,item,delta),'Stock '+item+' '+delta+' · '+reason)
  if(path==='/api/emergency/occupancy')return write(query('UPDATE shelters SET occupancy=occupancy+? WHERE id=? AND occupancy+? BETWEEN 0 AND capacity',delta,item,delta),'Centre '+item+' '+delta+' · '+reason)
  return error(404,'Not found')
}
export default {
  async fetch(req:Request,env:{DB:D1Database}){
    try{return await handle(req,env.DB)}catch{return error(503,'Service unavailable. Refresh before retrying.')}
  }
}
