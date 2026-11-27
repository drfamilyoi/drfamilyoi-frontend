import * as Sentry from '@sentry/react'
import { scrubEvent, scrubBreadcrumb } from './sentryScrub.js'

const dsn = import.meta.env.VITE_SENTRY_DSN
const environment = import.meta.env.VITE_SENTRY_ENVIRONMENT || 'local'
const isProd = environment === 'production' || environment === 'prod'
const apiBase = import.meta.env.VITE_API_BASE_URL?.replace(/\/+$/, '')

// Empty DSN = Sentry off.
if (dsn) {
  Sentry.init({
    dsn,
    environment,
    release: import.meta.env.VITE_SENTRY_RELEASE,
    sendDefaultPii: false,
    enableLogs: true,
    integrations: [
      Sentry.browserTracingIntegration(),
      // Chỉ đưa warn/error lên Sentry Logs để tránh nhiễu và rò dữ liệu debug tạm ở console.log.
      Sentry.consoleLoggingIntegration({ levels: ['warn', 'error'] }),
    ],
    tracesSampleRate: isProd ? 0.2 : 1.0,
    tracePropagationTargets: [
      /^\/api(\/|$)/,
      /^http:\/\/localhost:8080/,
      /^https:\/\/drfamilyoi-backend\.onrender\.com/,
      ...(apiBase ? [apiBase] : []),
    ],
    beforeSend: scrubEvent,
    beforeBreadcrumb: scrubBreadcrumb,
    // No session replay: admin pages show health records and complaint chats.
  })
}

export default Sentry
