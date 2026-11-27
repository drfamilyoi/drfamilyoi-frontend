/* global process */
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Loaded only when the token is set, so a build without it never touches the plugin.
const sentryPlugins = process.env.SENTRY_AUTH_TOKEN
  ? [
      (await import('@sentry/vite-plugin')).sentryVitePlugin({
        org: process.env.SENTRY_ORG || 'drfamilyoi',
        project: process.env.SENTRY_PROJECT || 'drfamilyoi-frontend',
        authToken: process.env.SENTRY_AUTH_TOKEN,
        release: { name: process.env.RENDER_GIT_COMMIT },
        sourcemaps: { filesToDeleteAfterUpload: ['./dist/**/*.map'] },
      }),
    ]
  : []

// https://vite.dev/config/
export default defineConfig({
  build: { sourcemap: 'hidden' },
  plugins: [
    react(),
    // DFOI-450 AC6: uploads source maps only when Render has SENTRY_AUTH_TOKEN; otherwise skipped.
    ...sentryPlugins,
  ],
  define: { 'import.meta.env.VITE_SENTRY_RELEASE': JSON.stringify(process.env.RENDER_GIT_COMMIT || 'local') },
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:8080',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, ''),
      },
    },
  },
})
