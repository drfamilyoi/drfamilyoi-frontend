import { useEffect, useMemo, useState } from 'react'
import { AlertTriangle, CheckCircle2, ChevronRight, Clock, Plus, RefreshCcw, Search, WalletCards } from 'lucide-react'
import { approvePayout, getPayout, getPayouts, getPharmacists, retryPayout } from '../services/api'
import {
  EmptyRow,
  ErrorStrip,
  LoadingRow,
  Pager,
  Person,
  StatusDot,
} from '../components/finance/financeUi'
import AdjustmentModal from '../components/finance/AdjustmentModal'
import PayoutDetailModal from '../components/finance/PayoutDetailModal'
import { monthLabel, vnd } from '../components/finance/finance'
import { getVnYearMonthString } from '../components/dashboard/timeFilterUtils'

const PAYOUT_STATUSES = ['PAID', 'PENDING_APPROVAL', 'PROCESSING', 'FAILED']

/**
 * Chi trả dược sĩ (DFOI-17, DFOI-309, DFOI-379). Hệ thống lập bảng lương hằng tháng từ ngày 05 ở
 * trạng thái Chờ duyệt; Admin duyệt để hệ thống chuyển khoản vào tài khoản đã xác minh, hoặc thử lại khi lỗi.
 */
export default function Payouts() {
  const [period, setPeriod] = useState('')
  const [status, setStatus] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(0)
  const [result, setResult] = useState({ key: null, data: null, error: null })
  const [counts, setCounts] = useState(null)
  const [avatars, setAvatars] = useState({})
  const [detail, setDetail] = useState(null)
  const [saving, setSaving] = useState(false)
  const [toast, setToast] = useState(null)
  const [adjusting, setAdjusting] = useState(false)
  const [reload, setReload] = useState(0)

  const monthOptions = useMemo(() => {
    const options = []
    const currentYearMonth = getVnYearMonthString()
    const [curYStr, curMStr] = String(currentYearMonth || '').split('-')
    const now = new Date()
    const curY = Number(curYStr) || now.getFullYear()
    const curM = Number(curMStr) || now.getMonth() + 1

    for (let i = 0; i < 24; i++) {
      let m = curM - i
      let y = curY
      while (m <= 0) {
        m += 12
        y -= 1
      }
      const mm = String(m).padStart(2, '0')
      options.push({
        value: `${y}-${mm}`,
        label: `Tháng ${mm}/${y}`,
      })
    }
    return options
  }, [])

  const reqKey = JSON.stringify([period, status, page, reload])

  // Tải danh sách chi trả theo bộ lọc
  useEffect(() => {
    let live = true
    getPayouts({ period, status, page, size: 20 })
      .then((r) => {
        if (!live) return
        setResult({ key: reqKey, data: r, error: null })
      })
      .catch((e) => {
        if (!live) return
        setResult({ key: reqKey, data: null, error: e.message || 'Không tải được danh sách chi trả.' })
      })
    return () => {
      live = false
    }
  }, [reqKey, period, status, page])

  const loading = result.key !== reqKey
  const data = loading ? null : result.data
  const error = loading ? null : result.error

  // Tải số lượng thống kê 3 thẻ KPI và avatar dược sĩ
  useEffect(() => {
    let live = true
    Promise.all(PAYOUT_STATUSES.map((s) => getPayouts({ status: s, page: 0, size: 1 }).catch(() => null))).then(
      (res) => {
        if (!live) return
        const next = {}
        PAYOUT_STATUSES.forEach((s, idx) => {
          next[s] = Number(res[idx]?.total ?? 0)
        })
        setCounts(next)
      }
    )

    getPharmacists({ page: 0, size: 200 })
      .then((res) => {
        if (!live) return
        const list = [res?.data, res?.content, res?.items, res].find(Array.isArray) || []
        const map = {}
        list.forEach((p) => {
          const id = p.user_id || p.users?.id || p.id
          const url = p.users?.avatar_url || p.avatar_url || p.avatar || p.photo_url
          if (id && url) map[id] = url
        })
        setAvatars(map)
      })
      .catch(() => {})

    return () => {
      live = false
    }
  }, [reload])

  const load = () => setReload((n) => n + 1)

  const open = (id) =>
    getPayout(id)
      .then(setDetail)
      .catch((e) => setResult((prev) => ({ ...prev, error: e.message })))

  const approve = async () => {
    setSaving(true)
    try {
      const updated = await approvePayout(detail.id)
      setDetail(updated)
      setToast('Đã duyệt bảng lương, hệ thống đang chuyển khoản.')
      load()
    } catch (e) {
      setResult((prev) => ({ ...prev, error: e.message || 'Duyệt không thành công.' }))
    } finally {
      setSaving(false)
    }
  }

  const retry = async () => {
    setSaving(true)
    try {
      const updated = await retryPayout(detail.id)
      setDetail(updated)
      setToast('Đã thử chuyển khoản lại.')
      load()
    } catch (e) {
      setResult((prev) => ({ ...prev, error: e.message || 'Thử lại không thành công.' }))
    } finally {
      setSaving(false)
    }
  }

  const rows = useMemo(() => {
    const rawRows = data?.content || []
    const q = search.trim().toLowerCase()
    if (!q) return rawRows
    return rawRows.filter((p) => {
      const name = (p.pharmacist?.full_name || '').toLowerCase()
      const email = (p.pharmacist?.email || '').toLowerCase()
      const acc = (p.bank_snapshot?.accountNumber || p.bank_snapshot?.account_number || '').toLowerCase()
      return name.includes(q) || email.includes(q) || acc.includes(q)
    })
  }, [data, search])

  const paidCount = counts?.PAID ?? 0
  const pendingApprovalCount = counts?.PENDING_APPROVAL ?? 0
  const processingCount = counts?.PROCESSING ?? 0
  const failedCount = counts?.FAILED ?? 0

  const statItems = [
    {
      label: 'ĐÃ CHI TRẢ',
      value: paidCount,
      detail: 'Bảng lương đã chuyển khoản thành công',
      icon: CheckCircle2,
      danger: false,
    },
    {
      label: 'CHỜ DUYỆT',
      value: pendingApprovalCount,
      detail:
        pendingApprovalCount > 0
          ? 'Cần Admin duyệt để giải ngân tự động'
          : 'Không có bảng lương chờ duyệt',
      icon: Clock,
      danger: false,
    },
    {
      label: 'ĐANG CHUYỂN / LỖI',
      value: processingCount + failedCount,
      detail: `${processingCount} đang chuyển · ${failedCount} lỗi cần thử lại`,
      icon: AlertTriangle,
      danger: failedCount > 0,
    },
  ]

  return (
    <>
      <header className="page-header">
        <div>
          <h1>Chi trả dược sĩ</h1>
          <p>Lập bảng lương từ ngày 05 hằng tháng. Duyệt bảng lương để hệ thống chuyển khoản hoặc thử lại khi lỗi.</p>
        </div>
        <div className="header-actions">
          <button type="button" className="btn secondary" onClick={() => setAdjusting(true)}>
            <Plus className="icon-sm" aria-hidden="true" /> Điều chỉnh thu nhập
          </button>
          <button type="button" className="btn secondary" onClick={load}>
            <RefreshCcw className="icon-sm" aria-hidden="true" /> Làm mới
          </button>
        </div>
      </header>

      {toast && (
        <div className="pa-toast" role="status" style={{ marginBottom: 16 }}>
          <span>✓ {toast}</span>
          <button type="button" onClick={() => setToast(null)} style={{ background: 'transparent', border: 0, color: 'inherit' }}>
            ✕
          </button>
        </div>
      )}

      <ErrorStrip error={error} onRetry={load} />

      {/* ── 3 Thẻ chỉ số tổng quan ── */}
      <section className="stats three" aria-label="Thống kê chi trả dược sĩ">
        {statItems.map((it) => {
          const Icon = it.icon
          return (
            <article
              key={it.label}
              className={`stat ${it.danger ? 'danger' : ''}`}
              style={{ borderRadius: 6 }}
            >
              <div className="stat-icon" aria-hidden="true">
                <Icon style={{ width: 17, height: 17 }} />
              </div>
              <small style={{ fontWeight: 600, letterSpacing: '0.08em' }}>{it.label}</small>
              <strong style={{ fontSize: 28, margin: '14px 0 6px' }}>{counts ? it.value : '—'}</strong>
              <p style={{ fontSize: 12 }}>{counts ? it.detail : 'Đang tải…'}</p>
            </article>
          )
        })}
      </section>

      {adjusting && (
        <AdjustmentModal
          onClose={() => setAdjusting(false)}
          onDone={(msg) => {
            setAdjusting(false)
            setToast(msg)
            load()
          }}
        />
      )}

      <section className="panel" style={{ borderRadius: 8, overflow: 'hidden' }}>
        <div className="toolbar" style={{ flexWrap: 'wrap', gap: 10, padding: '14px 16px' }}>
          <div className="search" style={{ flex: '1 1 260px', minWidth: 240, borderRadius: 6 }}>
            <Search aria-hidden="true" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm theo tên, email dược sĩ hoặc số tài khoản…"
              aria-label="Tìm bảng lương dược sĩ"
            />
          </div>

          <select
            value={period}
            onChange={(e) => {
              setPeriod(e.target.value)
              setPage(0)
            }}
            style={{ borderRadius: 6 }}
            aria-label="Lọc theo kỳ"
          >
            <option value="">Tất cả các kỳ</option>
            {monthOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value)
              setPage(0)
            }}
            style={{ borderRadius: 6 }}
            aria-label="Lọc theo trạng thái"
          >
            <option value="">Tất cả trạng thái</option>
            <option value="PENDING_APPROVAL">Chờ duyệt</option>
            <option value="PROCESSING">Đang chuyển</option>
            <option value="FAILED">Lỗi chuyển</option>
            <option value="PAID">Đã trả</option>
          </select>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th style={{ width: '26%' }}>DƯỢC SĨ</th>
                <th style={{ width: '13%' }}>KỲ CHI TRẢ</th>
                <th style={{ width: '23%' }}>TÀI KHOẢN THỤ HƯỞNG</th>
                <th style={{ width: '14%' }}>THỰC NHẬN</th>
                <th style={{ width: '12%' }}>TRẠNG THÁI</th>
                <th style={{ width: '12%', minWidth: 130, textAlign: 'right' }}>THAO TÁC</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <LoadingRow colSpan={6} text="Đang tải danh sách chi trả từ máy chủ…" />
              ) : rows.length === 0 ? (
                <EmptyRow
                  colSpan={6}
                  icon={WalletCards}
                  title={error ? 'Không tải được danh sách chi trả' : 'Không có khoản chi trả nào'}
                  text="Bảng lương được lập tự động từ ngày 05 hằng tháng cho các dược sĩ có thu nhập trong kỳ."
                />
              ) : (
                rows.map((p) => {
                  const b = p.bank_snapshot
                  const isPending = p.status === 'PENDING_APPROVAL'
                  const isFailed = p.status === 'FAILED'
                  return (
                    <tr key={p.id} onClick={() => open(p.id)} style={{ cursor: 'pointer' }}>
                      <td>
                        <Person
                          name={p.pharmacist?.full_name}
                          sub={p.pharmacist?.email}
                          avatar={avatars[p.pharmacist?.id]}
                          prefix="DS. "
                        />
                      </td>
                      <td className="ut-cell-text">{monthLabel(p.period)}</td>
                      <td className="ut-cell-text">
                        {b ? (
                          <div>
                            <span style={{ fontWeight: 500 }}>{b.bankName || b.bank_name || '—'}</span>
                            <small className="block" style={{ color: 'var(--muted)', marginTop: 2, fontSize: 12 }}>
                              {b.accountNumber || b.account_number}
                              {b.accountHolderName || b.account_holder_name ? ` · ${b.accountHolderName || b.account_holder_name}` : ''}
                            </small>
                          </div>
                        ) : (
                          <span style={{ color: 'var(--muted)' }}>Chưa liên kết</span>
                        )}
                      </td>
                      <td className="ut-cell-text" style={{ fontWeight: 600, whiteSpace: 'nowrap' }}>
                        {vnd(p.net_vnd)}
                      </td>
                      <td>
                        <StatusDot value={p.status} payout />
                        {p.failure_reason && (
                          <small className="block red-text" style={{ marginTop: 2, fontSize: 11.5 }}>
                            {p.failure_reason}
                            {p.attempts ? ` (${p.attempts} lần)` : ''}
                          </small>
                        )}
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <div className="ut-actions">
                          {isPending && (
                            <button
                              type="button"
                              className="ut-act"
                              style={{ color: 'var(--forest)' }}
                              onClick={(e) => {
                                e.stopPropagation()
                                open(p.id)
                              }}
                              title="Duyệt bảng lương"
                            >
                              <CheckCircle2 aria-hidden="true" /> Duyệt
                            </button>
                          )}
                          {isFailed && (
                            <button
                              type="button"
                              className="ut-act danger"
                              onClick={(e) => {
                                e.stopPropagation()
                                open(p.id)
                              }}
                              title="Thử chuyển khoản lại"
                            >
                              <RefreshCcw aria-hidden="true" /> Thử lại
                            </button>
                          )}
                          <button
                            type="button"
                            className="user-row-expand-btn"
                            onClick={(e) => {
                              e.stopPropagation()
                              open(p.id)
                            }}
                            title="Xem chi tiết"
                            aria-label={`Xem chi tiết bảng lương DS. ${p.pharmacist?.full_name || ''}`}
                          >
                            <ChevronRight className="user-row-expand-icon" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
        {data && <Pager page={data.page} totalPages={data.totalPages} total={data.total} onPage={setPage} unit="bảng lương" disabled={loading} />}
      </section>

      {detail && (
        <PayoutDetailModal
          payout={detail}
          avatar={avatars[detail.pharmacist?.id]}
          onClose={() => !saving && setDetail(null)}
          onApprove={approve}
          onRetry={retry}
          saving={saving}
        />
      )}
    </>
  )
}
