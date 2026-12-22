import {spawnSync} from 'node:child_process'
import {readFileSync} from 'node:fs'
const [database,...users]=process.argv.slice(2)
const batch=users.map(user=>{
  if(!/^[a-z][a-z0-9._-]{2,39}$/.test(user))throw Error('Invalid username')
  const params=JSON.parse(readFileSync('.env.'+user+'.binding','utf8'))
  return {sql:'INSERT INTO accounts(username,role,credential,factor) VALUES(?,?,?,?)',params}
})
const result=spawnSync(process.execPath,['node_modules/cf/bin/cf','d1','query',database,'--batch',JSON.stringify(batch)],{encoding:'utf8'})
if(result.status!==0||!JSON.parse(result.stdout).every(r=>r.success))throw Error('D1 provisioning failed')
console.log('Registered accounts:',users.length)
