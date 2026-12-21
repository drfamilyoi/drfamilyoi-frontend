import { useEffect, useState } from 'react'
import {
  getAdminOrders, getAdminOrderSummary, getAdminPharmacies, getAdminPharmacySummary,
} from '../../services/api'

export function usePharmacyData(load, params, enabled = true) {
  const key = JSON.stringify(params)
  const [result, setResult] = useState(null)

  useEffect(() => {
    if (!enabled) return
    let live = true
    load(JSON.parse(key))
      .then((data) => live && setResult({ key, data }))
      .catch((error) => live && setResult({ key, error: error.message || 'Không tải được dữ liệu.' }))
    return () => { live = false }
  }, [key, load, enabled])

  if (!enabled) return {}
  if (result?.key !== key) return { loading: true }
  return result
}

export async function loadPharmacyChoices({ active }) {
  const size = 100
  const first = await getAdminPharmacies({ active, page: 0, size })
  const rows = [...first.content]
  for (let page = 1; page * size < first.total; page += 1) {
    const next = await getAdminPharmacies({ active, page, size })
    rows.push(...next.content)
  }
  return rows
}

function isSummaryUnavailable(error) {
  const status = error?.status ?? error?.response?.status
  const message = error?.response?.data?.error ?? error?.message
  // Older backends match "summary" as the UUID of a detail route.
  return status === 404 || (status === 400 && message === 'invalid parameter')
}

export async function loadPharmacySummary() {
  try {
    return await getAdminPharmacySummary()
  } catch (error) {
    if (!isSummaryUnavailable(error)) throw error
  }

  const [active, inactive] = await Promise.all([
    loadPharmacyChoices({ active: true }),
    getAdminPharmacies({ active: false, page: 0, size: 1 }),
  ])
  return {
    active: active.length,
    inactive: inactive.total,
    needsDetails: active.filter((pharmacy) => pharmacy.needs_admin_details).length,
  }
}

export async function loadOrderSummary({ pharmacyId, from, to }) {
  const filters = { pharmacyId, from, to }
  try {
    return await getAdminOrderSummary(filters)
  } catch (error) {
    if (!isSummaryUnavailable(error)) throw error
  }

  const query = { ...filters, page: 0, size: 1 }
  const [pending, awaitingPayment, cannotFulfil] = await Promise.all([
    getAdminOrders({ ...query, status: 'PENDING' }),
    getAdminOrders({ ...query, status: 'AWAITING_PAYMENT' }),
    getAdminOrders({ ...query, status: 'CANNOT_FULFIL' }),
  ])
  return {
    pending: pending.total,
    awaitingPayment: awaitingPayment.total,
    cannotFulfil: cannotFulfil.total,
  }
}
