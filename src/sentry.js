import * as Sentry from '@sentry/react'
import { scrubEvent, scrubBreadcrumb } from './sentryScrub.js'

const dsn = import.meta.env.VITE_SENTRY_DSN
const environment = import.meta.env.VITE_SENTRY_ENVIRONMENT || 'dev'

// Empty DSN (local dev) = Sentry off.
if (dsn) {
  Sentry.init({
    dsn,
    environment,
    release: import.meta.env.VITE_SENTRY_RELEASE,
    sendDefaultPii: false,
    integrations: [Sentry.browserTracingIntegration()],
    tracesSampleRate: environment === 'prod' ? 0.2 : 1.0,
    tracePropagationTargets: [/^https:\/\/drfamilyoi-backend\.onrender\.com/],
    beforeSend: scrubEvent,
    beforeBreadcrumb: scrubBreadcrumb,
    // No session replay: admin pages show health records and complaint chats.
  })
}

export default Sentry
