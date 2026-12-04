import assert from 'node:assert/strict'
import test from 'node:test'
import { OperationsPeriodError, validateOperationsPeriod } from './operationsPeriod.js'

const asOf = '2026-12-04T17:10:00Z'

function dailySeries(month, days) {
  const buckets = Array.from({ length: days }, (_, index) => {
    const date = `${month}-${String(index + 1).padStart(2, '0')}`
    return { from: date, to: date }
  })
  return { asOf, from: buckets[0].from, to: buckets.at(-1).to, buckets }
}

test('November accepts November 1–30 and rejects the old twelve-month response', () => {
  const query = { granularity: 'month', anchor: '2026-11' }
  const november = dailySeries('2026-11', 30)
  assert.equal(validateOperationsPeriod(november, query), november)
  assert.throws(() => validateOperationsPeriod({
    ...november,
    from: '2025-12-01',
    buckets: Array.from({ length: 12 }, (_, index) => november.buckets[index]),
  }, query), OperationsPeriodError)
})

test('current month uses the Vietnam date of the API cutoff and rejects tomorrow', () => {
  assert.doesNotThrow(() => validateOperationsPeriod(dailySeries('2026-12', 5), { granularity: 'month' }))
  assert.throws(() => validateOperationsPeriod(dailySeries('2026-12', 6), { granularity: 'month' }), OperationsPeriodError)
})

test('the month still requires every daily bucket, even when the range labels match', () => {
  const february = dailySeries('2024-02', 29)
  const query = { granularity: 'month', anchor: '2024-02' }
  assert.doesNotThrow(() => validateOperationsPeriod(february, query))
  february.buckets[7] = february.buckets[6]
  assert.throws(() => validateOperationsPeriod(february, query), OperationsPeriodError)
})

test('a selected year only accepts monthly buckets from January to the cutoff', () => {
  const asOf = '2026-06-02T18:00:00Z'
  const buckets = Array.from({ length: 6 }, (_, index) => ({
    from: `2026-${String(index + 1).padStart(2, '0')}-01`,
    to: ['2026-01-31', '2026-02-28', '2026-03-31', '2026-04-30', '2026-05-31', '2026-06-03'][index],
  }))
  const data = { asOf, from: '2026-01-01', to: '2026-06-03', buckets }
  assert.doesNotThrow(() => validateOperationsPeriod(data, { granularity: 'year', anchor: '2026' }))
  assert.throws(() => validateOperationsPeriod({ ...data, from: '2022-01-01' }, {
    granularity: 'year', anchor: '2026',
  }), OperationsPeriodError)
})
