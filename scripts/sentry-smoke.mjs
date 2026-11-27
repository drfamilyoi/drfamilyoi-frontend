import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import * as Sentry from '../node_modules/@sentry/react/build/esm/index.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const envPath = path.resolve(__dirname, '..', '.env')

function readEnv() {
  if (!fs.existsSync(envPath)) {
    throw new Error(`Missing ${envPath}`)
  }
  const map = {}
  for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    const idx = trimmed.indexOf('=')
    if (idx > 0) map[trimmed.slice(0, idx).trim()] = trimmed.slice(idx + 1).trim()
  }
  return map
}

const scenarios = [
  ['PharmacistApprovalQueue', (i) => { throw new TypeError(`Smoke #${i}: pharmacist document URL missing`) }],
  ['DrugCsvUploadModal', (i) => { throw new SyntaxError(`Smoke #${i}: malformed CSV column header`) }],
  ['PayoutReconciliation', (i) => { throw new RangeError(`Smoke #${i}: payout batch index out of bounds`) }],
  ['RevenueChartDataset', (i) => { throw new ReferenceError(`Smoke #${i}: chart series bucket undefined`) }],
  ['ComplaintReportFilter', (i) => { throw new URIError(`Smoke #${i}: invalid report query encoding`) }],
  ['FamilyGraphRender', (i) => { throw new Error(`Smoke #${i}: cycle detected in family graph`) }],
  ['BroadcastPushDispatch', (i) => { throw new Error(`Smoke #${i}: 502 broadcast upstream gateway`) }],
  ['DailyHealthTipsEditor', (i) => { throw new Error(`Smoke #${i}: 422 tip cover image rejected`) }],
  ['UserBanAction', (i) => { throw new Error(`Smoke #${i}: 504 admin ban RPC timed out`) }],
  ['SupabaseAdminSession', (i) => { throw new Error(`Smoke #${i}: 401 admin JWT expired mid-action`) }],
]

const env = readEnv()
const dsn = env.VITE_SENTRY_DSN
const environment = env.VITE_SENTRY_ENVIRONMENT || 'local'
if (!dsn) {
  console.error('Missing VITE_SENTRY_DSN in .env')
  process.exit(1)
}

Sentry.init({
  dsn,
  environment,
  sendDefaultPii: false,
  enableLogs: true,
  tracesSampleRate: 1.0,
})
Sentry.setTag('smoke_test', 'true')
Sentry.setUser({ id: '00000000-0000-0000-0000-smokefe00001', role: 'ADMIN' })

let sent = 0
for (let i = 0; i < 50; i++) {
  const [name, trigger] = scenarios[i % scenarios.length]
  await Sentry.startSpan({ name: `admin.smoke.${name}`, op: 'ui.action' }, async () => {
    await Sentry.startSpan({ name: `GET /admin/${name}`, op: 'http.client' }, async () => {
      await new Promise((r) => setTimeout(r, 10))
    })
    Sentry.logger.info(`[FE Smoke #${i}] Starting ${name}`)
    Sentry.logger.warn(`[FE Smoke #${i}] Slow response in ${name}`)
    try {
      trigger(i)
    } catch (err) {
      Sentry.logger.error(`[FE Smoke #${i}] ${name} failed: ${err.message}`)
      const id = Sentry.captureException(err)
      if (id) sent++
    }
  })
}

await Sentry.close(10000)
console.log(`Frontend smoke done: ${sent}/50 errors, 150 logs, 50 traces, environment=${environment}, tag=smoke_test:true`)
