const {writeFileSync,unlinkSync}=require('node:fs')
const {provision}=require('./dist/accounts')
const [action,username,role]=process.argv.slice(2)
const file='.env.'+username+'.personal'
if(action==='disable'){
  provision(action,username)
}else{
  if(!/^[a-z][a-z0-9._-]{2,39}$/.test(username))throw Error('Invalid username')
  writeFileSync(file,'',{mode:0o600,flag:'wx'})
  try{
    const key=provision(action,username,role)
    writeFileSync(file,key+'\n',{mode:0o600})
    console.log('Transfer '+file+' privately to the account owner, then remove that local copy.')
  }catch(error){
    unlinkSync(file)
    throw error
  }
}
