import { defineConfig, loadEnv } from 'vite'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const frontendPort = Number(env.FRONTEND_PORT ?? 5173)
  const apiPort = Number(env.API_PORT ?? env.PORT ?? 3000)

  return {
    esbuild: {
      jsx: 'automatic',
    },
    server: {
      host: env.HOST ?? '0.0.0.0',
      port: frontendPort,
      strictPort: true,
      proxy: {
        '/api': `http://127.0.0.1:${apiPort}`,
      },
    },
  }
})
