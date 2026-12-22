import {bindings,defineConfig} from 'cf/config'
import * as entrypoint from './src/index.ts' with {type:'cf-worker'}

export default defineConfig({
  worker:{
    name:'nivara-chennai',
    compatibilityDate:'2026-12-17',
    entrypoint,
    env:{DB:bindings.d1({id:'d160db3b-c072-452c-8e70-14bf31555736', name:'nivara-chennai'})}
  }
})
