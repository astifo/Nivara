import {Secret} from 'otpauth'
import './config/security'
import {createHash, randomBytes} from 'node:crypto'
import {atomic,db,record} from './operations'

export const roles=['RELIEF_ADMIN','DISPATCHER','AUDITOR'] as const
export type Role=typeof roles[number]
export type User={username:string;role:Role}
export const digest=(value:string)=>createHash('sha256').update(value).digest('hex')
export const secret=()=>randomBytes(32).toString('base64url')

db.exec(`
  CREATE TABLE IF NOT EXISTS accounts(
    username TEXT PRIMARY KEY, role TEXT NOT NULL CHECK(role IN ('RELIEF_ADMIN','DISPATCHER','AUDITOR')),
    credential TEXT UNIQUE, disabled INTEGER NOT NULL DEFAULT 0
  );
  CREATE TABLE IF NOT EXISTS factors(
    username TEXT PRIMARY KEY REFERENCES accounts(username),
    seed TEXT NOT NULL, lastStep INTEGER NOT NULL DEFAULT 0
  );
  CREATE TABLE IF NOT EXISTS sessions(
    digest TEXT PRIMARY KEY, username TEXT NOT NULL REFERENCES accounts(username),
    expires INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS sessions_user ON sessions(username);
  CREATE INDEX IF NOT EXISTS sessions_expiry ON sessions(expires);
`)

// Credentials are generated high-entropy secrets, never user-chosen passwords.
export function provision(action:string, username:string, role?:Role){
  if(!/^[a-z][a-z0-9._-]{2,39}$/.test(username))throw Error('Use a lowercase account ID (3–40 characters)')
  return atomic(()=>{
    const key=secret()
    if(action==='create' && role && roles.includes(role)){
      db.prepare('INSERT INTO accounts(username,role,credential) VALUES(?,?,?)').run(username,role,digest(key))
    }else if(action==='disable' || action==='rotate'){
      const disabled=action==='disable'
      if(!db.prepare('UPDATE accounts SET credential=?,disabled=? WHERE username=?')
        .run(disabled?null:digest(key),Number(disabled),username).changes)throw Error('Unknown account')
      db.prepare('DELETE FROM sessions WHERE username=?').run(username)
    }else throw Error('Use create <username> <role>, rotate <username> or disable <username>')
    record('Local operator',action+' account '+username)
    db.prepare('DELETE FROM factors WHERE username=?').run(username)
    if(action==='disable')return null
    const seed=new Secret({size:20}).base32
    db.prepare('INSERT INTO factors(username,seed) VALUES(?,?)').run(username,seed)
    return {key,seed}
  })
}
