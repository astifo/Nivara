// Generate a private one-use provisioning record. Only encrypted material and digests go to D1.
import {writeFileSync} from 'node:fs'
import {Secret} from 'otpauth'
import {digest,encode,wrap} from './src/factors.mjs'
const [username,role]=process.argv.slice(2)
if(!/^[a-z][a-z0-9._-]{2,39}$/.test(username)||!['RELIEF_ADMIN','DISPATCHER','AUDITOR'].includes(role))throw Error('Expected username and role')
const key=encode(crypto.getRandomValues(new Uint8Array(32)))
const seed=new Secret({size:20}).base32
const opts={flag:'wx',mode:0o600}
const file='.env.'+username
writeFileSync(file+'.personal',key,opts)
writeFileSync(file+'.totp',seed,opts)
writeFileSync(file+'.binding',JSON.stringify([username,role,await digest(key),await wrap(key,seed)]),opts)
