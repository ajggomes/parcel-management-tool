import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import yaml from '@modyfi/vite-plugin-yaml'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), yaml()],
  test: {
    globals: true,
    environment: 'node',
  },
  server: {
    proxy: {
      '/api/request-split-parcel': {
        target: 'https://vol-service-splitrequester.uat.laredoute.internal',
        changeOrigin: true,
        secure: false,
      },
      '/api/request-parcel-missing': {
        target: 'https://vol-service-parcelmissing.uat.laredoute.internal',
        changeOrigin: true,
        secure: false,
      },
      '/api': {
        target: 'https://vol-service-orderapi.uat.laredoute.internal',
        changeOrigin: true,
        secure: false,
      },
    },
  },
})
