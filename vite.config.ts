import { defineConfig } from 'vite'
import { apiPlugin } from './server/apiPlugin'

export default defineConfig({
  base: './',
  plugins: [apiPlugin()],
  server: {
    port: 5176,
  },
})
