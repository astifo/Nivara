const {test,after}=require('node:test')
const assert=require('node:assert/strict')
const {randomBytes}=require('node:crypto')
const {DatabaseSync}=require('node:sqlite')
const {mkdtempSync,unlinkSync,rmdirSync}=require('node:fs')
const dir=mkdtempSync(require('node:os').tmpdir()+'/nivara-')
process.env.DB_PATH=dir+'/test.sqlite'
process.env.NODE_ENV='test'
const server=require('./dist/server').default.listen(0,'127.0.0.1')
const {db}=require('./dist/operations')
after(()=>{
  server.close()
  db.close()
  unlinkSync(process.env.DB_PATH)
  rmdirSync(dir)
})
async function call(path,token='',body,status=200){
  const response=await fetch('http://127.0.0.1:'+server.address().port+'/api/'+(path.includes('/')?path:'emergency/'+path),{
    method:body?'POST':'GET',headers:{Cookie:token,'X-Nivara':'1','Content-Type':'application/json'},
    body:body?JSON.stringify(body):undefined
  })
  const data=await response.json()
  assert.equal(response.status,status,JSON.stringify(data))
  if(path==='session' && response.ok)return response.headers.get('set-cookie').split(';')[0]
  return data
}
const {provision}=require('./dist/accounts')
const {TOTP}=require('otpauth')
function payload(username,{key,seed}){
  return {username,key,code:new TOTP({secret:seed}).generate()}
}
let sequence=0
function login(role){
  const username='user'+(++sequence)
  return call('session','',payload(username,provision('create',username,role)))
}
test('MFA, replay prevention, revocation and rotation',async()=>{
  const name='operator'
  const credentials=provision('create',name,'DISPATCHER')
  const body=payload(name,credentials)
  await call('session','',{username:name,key:body.key},401)
  await call('session','',{...body,username:'someone'},401)
  const session=await call('session','',body)
  await call('session','',body,401)
  assert.equal((await call('board',session)).username,name)
  const tampered=session.slice(0,-2)+(session.at(-2)==='a'?'b':'a')+session.at(-1)
  await call('board',tampered,null,401)
  await call('logout',session,{})
  await call('board',session,null,401)
  const old=await call('session','',payload(name,provision('rotate',name)))
  const next=provision('rotate',name)
  await call('board',old,null,401)
  await call('session','',body,401)
  const current=await call('session','',payload(name,next))
  provision('disable',name)
  await call('board',current,null,401)
  await call('session','',payload(name,next),401)
})

test('rejects missing credentials, invalid keys and privilege escalation',async()=>{
  await call('board','',null,401)
  await call('session','',{key:'invalid'},401)
  const auditor=await login('AUDITOR')
  assert.equal((await call('board',auditor)).role,'AUDITOR')
  await call('requests',auditor,{},403)
  await call('inventory',await login('DISPATCHER'),{},403)
})
test('persists validated Chennai intake and orders centres with room for the group',async()=>{
  const token=await login('DISPATCHER')
  const item={area:'Adyar',requestType:'RESCUE',priority:'HIGH',latitude:13,longitude:80.25,people:12,description:'Test drill'}
  await call('requests',token,{...item,latitude:0},400)
  await call('requests',token,item)
  const reader=new DatabaseSync(process.env.DB_PATH,{readOnly:true})
  assert.equal(reader.prepare('SELECT description FROM incidents WHERE id=6').get().description,item.description)
  reader.close()
  const sites=await call('spatial/nearest-shelters',token,{latitude:13,longitude:80.25,people:12})
  assert.equal(sites.length,3)
  assert.equal(sites[0].name,'Perungudi')
  assert.ok(sites.every(s=>s.availableBeds>=12))
})
test('concurrent dispatch, capacity rollback, team release and activity',async()=>{
  const token=await login('RELIEF_ADMIN')
  const job={requestId:1,teamId:1,shelterId:3}
  await call('assignments',token,{...job,teamId:2},409)
  await call('assignments',token,{...job,shelterId:2},409)
  const results=await Promise.allSettled([call('assignments',token,job),call('assignments',token,job)])
  assert.equal(results.filter(r=>r.status==='fulfilled').length,1)
  await call('assignments',token,{...job,requestId:5},409)
  assert.equal((await call('board',token)).shelters[2].occupancy,79)
  await call('resolve',token,{requestId:1})
  await call('resolve',token,{requestId:1},409)
  await call('assignments',token,{requestId:5,teamId:1})
  assert.match((await call('board',token)).events[0].detail,/#5/)
})
test('inventory and shelter bounds',async()=>{
  const token=await login('RELIEF_ADMIN')
  for(const path of ['inventory','occupancy']){
    await call(path,token,{id:1,delta:-500,reason:'Test'},409)
    await call(path,token,{id:1,delta:-2,reason:'Test'})
  }
  await call('occupancy',token,{id:1,delta:100,reason:'Test'},409)
  const board=await call('board',token)
  assert.equal(board.stock[0].quantity,448)
  assert.equal(board.shelters[0].occupancy,100)
})

test('NDMA feed limits headlines to Chennai and rejects an unexpected page',()=>{
  const {parseBulletins}=require('./dist/alerts')
  const notice=place=>'<dd><a href="https://sachet.ndma.gov.in/cap_public_website/FetchXMLFile?identifier=123">'+place+'</a></dd><dt><span class="comments">Tue, 22 Dec 2026 16:16:51 GMT</span></dt>'
  const parsed=parseBulletins('<div class="Snippet">'+notice('Chennai')+notice('Mumbai')+'</div>')
  assert.deepEqual(parsed.notices.map(n=>n.title),['Chennai'])
  assert.throws(()=>parseBulletins('<html>Unavailable</html>'))
})
