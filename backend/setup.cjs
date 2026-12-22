const {writeFileSync} = require('node:fs')
const {randomBytes} = require('node:crypto')
const names = ['JWT_SECRET','RELIEF_ADMIN_KEY','DISPATCHER_KEY','AUDITOR_KEY']
writeFileSync('.env', names.map(name=>name+'='+randomBytes(32).toString('hex')).join('\n'),{flag:'wx',mode:0o600})
console.log('Local keys created in backend/.env. Keep them private.')
