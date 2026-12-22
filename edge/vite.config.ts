import {cloudflare} from '@cloudflare/vite-plugin'
import {defineConfig} from 'vite'
export default defineConfig({
  plugins:[cloudflare()],
  oxc:{jsx:{runtime:'automatic'}},
  build:{target:'es2022'}
})
