import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Hosts allowed to load the dev server, from a comma-separated env var.
const allowedHosts = (process.env.VITE_ALLOWED_HOSTS ?? '')
  .split(',')
  .map((host) => host.trim())
  .filter(Boolean)

export default defineConfig({
  plugins: [react()],
  server: { host: '0.0.0.0', port: 3000, strictPort: true, allowedHosts },
})
