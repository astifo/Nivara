import {test} from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import {Secret,TOTP} from 'otpauth'
import {encode,digest,wrap} from '../src/factors.mjs'
import worker from '../.cloudflare/output/v1/workers/default/bundle/index.js'

// Exercise the shipped bundle against SQLite with D1's prepared statement interface.
function database(sqlite){
  function prepare(sql){
    const stmt=sqlite.prepare(sql)
    let params=[]
    return {
      bind(...args){params=args;return this},
      first(column){const row=stmt.get(...params);return column?row?.[column]:row},
      all(){return {results:stmt.all(...params)}},
      run(){return {meta:stmt.run(...params)}},
      execute(){return stmt.columns().length?this.all():this.run()}
    }
  }
  return {prepare,batch(statements){
    sqlite.exec('BEGIN')
    try{const result=statements.map(s=>s.execute());sqlite.exec('COMMIT');return result}
    catch(e){sqlite.exec('ROLLBACK');throw e}
  }}
}
test('deployed bundle enforces MFA and atomic exercise operations',async()=>{
  const sqlite=new DatabaseSync(':memory:')
  sqlite.exec(readFileSync('migrations/0001_desk.sql','utf8'))
  const DB=database(sqlite)
  const origin='https://example.org'
  let cookie=''
  async function call(path,body,status=200){
    const response=await worker.fetch(new Request(origin+'/api/emergency/'+path,{
      method:body?'POST':'GET',
      headers:{cookie,origin,'X-Nivara':'1','Content-Type':'application/json','Content-Length':String(JSON.stringify(body)?.length??0)},
      body:body?JSON.stringify(body):undefined
    }),{DB})
    assert.equal(response.status,status,path)
    if(path==='session'&&response.ok)cookie=response.headers.get('set-cookie').split(';')[0]
    return response.json()
  }
  const key=encode(crypto.getRandomValues(new Uint8Array(32)))
  const seed=new Secret({size:20}).base32
  sqlite.prepare("INSERT INTO accounts(username,role,credential,factor) VALUES('test','RELIEF_ADMIN',?,?)").run(await digest(key),await wrap(key,seed))
  const credentials={username:'test',key,code:new TOTP({secret:seed}).generate()}
  await call('board',null,401)
  await call('session',{username:'test',key},401)
  await call('session',credentials)
  await call('session',credentials,401)
  await call('assignments',{requestId:1,teamId:1,shelterId:2},409)
  await call('assignments',{requestId:1,teamId:1,shelterId:3})
  await call('assignments',{requestId:1,teamId:1,shelterId:3},409)
  assert.equal((await call('board')).shelters.find(s=>s.id===3).occupancy,79)
  await call('resolve',{requestId:1})
  await call('inventory',{id:1,delta:-999,reason:'Check bounds'},409)
  await call('inventory',{id:1,delta:-1,reason:'Exercise'})
  assert.equal((await call('board')).stock[0].quantity,449)
  await call('logout',{})
  await call('board',null,401)
  sqlite.close()
})
