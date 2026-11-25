// node --test src/sentry.test.js
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { scrubEvent, scrubBreadcrumb } from './sentryScrub.js'

test('event keeps method + path, loses data, headers, cookies, query', () => {
  const out = scrubEvent({ request: { url: 'https://be/api/v1/reports?q=0900', method: 'GET',
    data: { a: 1 }, headers: { Authorization: 'Bearer t' }, cookies: 'x', query_string: 'q=0900' } })
  assert.deepEqual(out.request, { url: 'https://be/api/v1/reports', method: 'GET' })
})

test('fetch/xhr breadcrumbs keep method, url without query, status', () => {
  const out = scrubBreadcrumb({ category: 'fetch', data: { method: 'POST', url: 'https://be/x?token=1', status_code: 500, body: '{}' } })
  assert.deepEqual(out.data, { method: 'POST', url: 'https://be/x', status_code: 500 })
})

test('console and ui.input breadcrumbs lose their text', () => {
  assert.equal(scrubBreadcrumb({ category: 'console', message: 'patient Lan 0900000101' }).message, undefined)
  assert.equal(scrubBreadcrumb({ category: 'ui.input', message: 'input[name=phone]' }).message, undefined)
})
