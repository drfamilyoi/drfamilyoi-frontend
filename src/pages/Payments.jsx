import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronRight, CreditCard, FileText, RefreshCcw, Search, Stethoscope, WalletCards } from 'lucide-react'
import {
  getConsultationPayments,
  getInvoices,
  getPatients,
  getPayments,
  getPayouts,
  getPharmacists,
  retryRefund,
} from '../services/api'
import { Drawer, EmptyRow, ErrorStrip, LoadingRow, Pager, Person, Rows, StatusDot } from '../components/finance/financeUi'
import PaymentStats from '../components/finance/PaymentStats'
import PaymentDetailModal from '../components/finance/PaymentDetailModal'
import { dateTime, GATEWAYS, monthLabel, PACKAGES, vnd } from '../components/finance/finance'

const PAGE_SIZE = 20
const TABS = [
  ['subscriptions', 'Thanh toán gói'],
  ['consultations', 'Tư vấn'],
  ['invoices', 'Hoá đơn'],
  ['payouts', 'Chi trả dược sĩ'],
]
const PAYMENT_STATUSES = ['PAID', 'PENDING', 'FAILED', 'CANCELLED']
const PAYOUT_STATUSES = ['PAID', 'PENDING', 'OVERDUE']

/**
 * Thanh toán (DFOI-16, UC-86). Hai tab chỉ đọc: thanh toán gói của người dùng và các khoản
 * chi trả dược sĩ đã ghi nhận. Lọc và phân trang phía máy chủ; không có nút tạo / sửa / hoàn tiền.
 * Cùng khuôn với Quản lý người dùng / dược sĩ: header + Làm mới, 3 thẻ chỉ số, bảng `ut-*`.
 */
export default function Payments() {
  const [tab, setTab] = useState('subscriptions')
  const [reload, setReload] = useState(0)

  return (
    <>
      <header className="page-header">
        <div>
          <h1>Thanh toán</h1>
          <p>Giao dịch mua gói của người dùng và các khoản đã chi trả cho dược sĩ.</p>
        </div>
        <div className="header-actions">
          <div className="pa-tabs" role="tablist" aria-label="Loại thanh toán">
            {TABS.map(([key, label]) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={tab === key}
                className={`pa-tab ${tab === key ? 'active' : ''}`}
                onClick={() => setTab(key)}
              >
                {label}
              </button>
            ))}
          </div>
          <button
            type="button"
            className="btn secondary"
            onClick={() => setReload((n) => n + 1)}
            title="Làm mới dữ liệu từ máy chủ"
          >
            <RefreshCcw className="icon-sm" aria-hidden="true" /> Làm mới
          </button>
        </div>
      </header>

      {tab === 'subscriptions' && <SubscriptionPayments reload={reload} />}
      {tab === 'consultations' && <ConsultationPayments reload={reload} />}
      {tab === 'invoices' && <Invoices reload={reload} />}
      {tab === 'payouts' && <RecordedPayouts reload={reload} />}
    </>
  )
}

/**
 * Tải một trang danh sách. `loading` suy ra từ khoá yêu cầu (tham số + lượt tải lại), nên khi đổi
 * bộ lọc hay bấm Làm mới thì bảng hiện "Đang tải…" như các trang khác mà không cần setState trong effect.
 */
function usePage(load, params, tick, skip = false) {
  const key = JSON.stringify([params, tick])
  const [result, setResult] = useState({ key: null, data: null, error: null })

  useEffect(() => {
    if (skip) return
    let live = true
    const [query] = JSON.parse(key)
    load(query)
      .then((data) => live && setResult({ key, data, error: null }))
      .catch((e) => live && setResult((r) => ({ key, data: r.data, error: e.message || 'Không tải được dữ liệu.' })))
    return () => {
      live = false
    }
  }, [load, key, skip])

  return {
    data: result.data,
    error: result.key === key ? result.error : null,
    loading: !skip && result.key !== key,
  }
}

/** Số dòng theo từng trạng thái cho 3 thẻ chỉ số: mỗi trạng thái một yêu cầu `size=1`, đọc `total`. */
function useCounts(load, statuses, reload) {
  const [counts, setCounts] = useState(null)
  const list = statuses.join(',')

  useEffect(() => {
    let live = true
    const keys = list.split(',')
    Promise.all(keys.map((status) => load({ status, size: 1 }).then((r) => Math.max(0, Number(r?.total) || 0))))
      .then((values) => live && setCounts(Object.fromEntries(keys.map((k, i) => [k, values[i]]))))
      .catch(() => live && setCounts(null))
    return () => {
      live = false
    }
  }, [load, list, reload])

  return counts
}

const listOf = (res) =>
  [res?.data, res?.patients, res?.users, res, res?.content].find(Array.isArray) || []

/**
 * `/admin/payments` và `/admin/payouts` không trả ảnh đại diện, nên lấy `avatar_url` từ chính API của
 * trang Quản lý người dùng (`getPatients`) / Quản lý dược sĩ (`getPharmacists`), ghép theo id.
 * Lỗi thì trả map rỗng: bảng vẫn hiện chữ cái đầu như trước.
 */
function useAvatars(load, idOf, avatarOf, reload) {
  const [avatars, setAvatars] = useState({})

  useEffect(() => {
    let live = true
    load()
      .then((res) => {
        const map = {}
        for (const row of listOf(res)) {
          const id = idOf(row)
          const url = avatarOf(row)
          if (id && url) map[id] = url
        }
        if (live) setAvatars(map)
      })
      .catch(() => live && setAvatars({}))
    return () => {
      live = false
    }
  }, [load, idOf, avatarOf, reload])

  return avatars
}

// Cùng thứ tự ưu tiên với UserTable / PharmacistTable.
const patientId = (u) => u.id
const patientAvatar = (u) => u.avatar_url || u.avatar || u.photo_url || u.picture || u.users?.avatar_url
const pharmacistId = (p) => p.user_id || p.users?.id || p.id
const pharmacistAvatar = (p) => p.users?.avatar_url || p.avatar_url || p.avatar || p.photo_url

function SubscriptionPayments({ reload }) {
  const [filters, setFilters] = useState({ q: '', status: '', package: '', gateway: '', from: '', to: '' })
  const [query, setQuery] = useState(filters)
  const [page, setPage] = useState(0)
  const [retry, setRetry] = useState(0)
  const [selected, setSelected] = useState(null)
  const badRange = Boolean(query.from && query.to && query.to < query.from)

  // Gõ tìm kiếm thì chờ 400 ms rồi mới hỏi máy chủ.
  useEffect(() => {
    const t = setTimeout(() => {
      setQuery(filters)
      setPage(0)
    }, 400)
    return () => clearTimeout(t)
  }, [filters])

  const counts = useCounts(getPayments, PAYMENT_STATUSES, reload)
  const avatars = useAvatars(getPatients, patientId, patientAvatar, reload)
  const { data, error, loading } = usePage(
    getPayments,
    { ...query, page, size: PAGE_SIZE },
    `${reload}.${retry}`,
    badRange
  )

  const set = (k) => (e) => setFilters((f) => ({ ...f, [k]: e.target.value }))
  const rows = data?.content || []

  return (
    <>
      <ErrorStrip
        error={badRange ? 'Ngày kết thúc phải sau ngày bắt đầu.' : error}
        onRetry={badRange ? null : () => setRetry((n) => n + 1)}
      />

      <PaymentStats tab="subscriptions" counts={counts} />

      <section className="panel" style={{ borderRadius: 8, overflow: 'hidden' }}>
        {/* ── Toolbar: Tìm kiếm & Lọc ── */}
        <div className="toolbar" style={{ flexWrap: 'wrap', gap: 10, padding: '14px 16px' }}>
          <div className="search" style={{ flex: '1 1 280px', minWidth: 260, borderRadius: 6 }}>
            <Search aria-hidden="true" />
            <input
              type="search"
              value={filters.q}
              onChange={set('q')}
              placeholder="Tìm theo mã giao dịch, email hoặc tên người dùng…"
              aria-label="Tìm thanh toán"
            />
          </div>
          <select value={filters.status} onChange={set('status')} style={{ borderRadius: 6 }} aria-label="Lọc theo trạng thái">
            <option value="">Tất cả trạng thái</option>
            <option value="PAID">Thành công</option>
            <option value="PENDING">Đang chờ</option>
            <option value="FAILED">Thất bại</option>
            <option value="CANCELLED">Đã huỷ</option>
          </select>
          <select value={filters.package} onChange={set('package')} style={{ borderRadius: 6 }} aria-label="Lọc theo gói">
            <option value="">Tất cả gói</option>
            {Object.entries(PACKAGES).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
          <select value={filters.gateway} onChange={set('gateway')} style={{ borderRadius: 6 }} aria-label="Lọc theo cổng">
            <option value="">Tất cả cổng</option>
            {Object.entries(GATEWAYS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
          <input type="date" value={filters.from} onChange={set('from')} aria-label="Từ ngày" title="Từ ngày" />
          <input
            type="date"
            value={filters.to}
            min={filters.from || undefined}
            onChange={set('to')}
            aria-label="Đến ngày"
            title="Đến ngày"
          />
        </div>

        {/* ── Bảng dữ liệu ── */}
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th style={{ width: '24%' }}>NGƯỜI DÙNG</th>
                <th>MÃ GIAO DỊCH</th>
                <th>GÓI</th>
                <th>CỔNG</th>
                <th style={{ textAlign: 'right' }}>SỐ TIỀN</th>
                <th>THỜI GIAN</th>
                <th>TRẠNG THÁI</th>
                <th style={{ textAlign: 'right' }}>THAO TÁC</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <LoadingRow colSpan={8} text="Đang tải danh sách giao dịch từ máy chủ…" />
              ) : rows.length === 0 ? (
                <EmptyRow
                  colSpan={8}
                  icon={CreditCard}
                  title={error ? 'Không tải được giao dịch' : 'Không có giao dịch phù hợp'}
                  text={error ? 'Bấm Thử lại ở thông báo phía trên.' : 'Không có giao dịch nào phù hợp với bộ lọc hiện tại.'}
                />
              ) : (
                rows.map((p) => (
                  <tr key={p.id} onClick={() => setSelected(p)} style={{ cursor: 'pointer' }}>
                    <td>
                      <Person name={p.user?.full_name} sub={p.user?.email} avatar={avatars[p.user?.id]} />
                    </td>
                    <td className="ut-cell-text" style={{ whiteSpace: 'nowrap' }}>
                      #{p.reference}
                    </td>
                    <td className="ut-cell-text">{PACKAGES[p.package] || p.package}</td>
                    <td className="ut-cell-text">{GATEWAYS[p.gateway] || p.gateway}</td>
                    <td className="ut-cell-text" style={{ textAlign: 'right', fontWeight: 600, whiteSpace: 'nowrap' }}>
                      {vnd(p.amount)}
                    </td>
                    <td className="ut-cell-muted">{dateTime(p.created_at)}</td>
                    <td>
                      <StatusDot value={p.status} />
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <button
                        type="button"
                        className="user-row-expand-btn"
                        onClick={(e) => {
                          e.stopPropagation()
                          setSelected(p)
                        }}
                        title="Xem chi tiết"
                        aria-label={`Xem chi tiết giao dịch #${p.reference}`}
                      >
                        <ChevronRight className="user-row-expand-icon" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {data && (
          <Pager
            page={data.page}
            totalPages={data.totalPages}
            total={data.total}
            onPage={setPage}
            unit="giao dịch"
            disabled={loading}
          />
        )}
      </section>

      {/* ── Modal chi tiết giao dịch ── */}
      {selected && <PaymentDetailModal payment={selected} onClose={() => setSelected(null)} />}
    </>
  )
}

function RecordedPayouts({ reload }) {
  const [period, setPeriod] = useState('')
  const [page, setPage] = useState(0)
  const [retry, setRetry] = useState(0)

  const counts = useCounts(getPayouts, PAYOUT_STATUSES, reload)
  const avatars = useAvatars(getPharmacists, pharmacistId, pharmacistAvatar, reload)
  const { data, error, loading } = usePage(
    getPayouts,
    { status: 'PAID', period, page, size: PAGE_SIZE },
    `${reload}.${retry}`
  )
  const rows = data?.content || []

  return (
    <>
      <ErrorStrip error={error} onRetry={() => setRetry((n) => n + 1)} />

      <PaymentStats tab="payouts" counts={counts} />

      <section className="panel" style={{ borderRadius: 8, overflow: 'hidden' }}>
        {/* ── Toolbar: Lọc theo kỳ ── */}
        <div className="toolbar" style={{ flexWrap: 'wrap', alignItems: 'center', gap: 10, padding: '14px 16px' }}>
          <input
            type="month"
            value={period}
            onChange={(e) => {
              setPeriod(e.target.value)
              setPage(0)
            }}
            aria-label="Kỳ"
            title="Kỳ chi trả"
          />
          <span className="muted" style={{ fontSize: 12 }}>
            Chỉ các kỳ đã ghi nhận là Đã trả. Ghi nhận ở trang{' '}
            <Link to="/payouts" className="link green" style={{ fontSize: 12, margin: 0 }}>
              Chi trả dược sĩ
            </Link>
            .
          </span>
        </div>

        {/* ── Bảng dữ liệu ── */}
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th style={{ width: '30%' }}>DƯỢC SĨ</th>
                <th>KỲ</th>
                <th style={{ textAlign: 'right' }}>SỐ TIỀN</th>
                <th>NGÀY TRẢ</th>
                <th>NGƯỜI GHI NHẬN</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <LoadingRow colSpan={5} text="Đang tải các khoản chi trả từ máy chủ…" />
              ) : rows.length === 0 ? (
                <EmptyRow
                  colSpan={5}
                  icon={WalletCards}
                  title={error ? 'Không tải được khoản chi trả' : 'Chưa có khoản chi trả nào'}
                  text={error ? 'Bấm Thử lại ở thông báo phía trên.' : 'Các kỳ ghi nhận Đã trả sẽ hiện ở đây.'}
                />
              ) : (
                rows.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <Person
                        name={p.pharmacist?.full_name}
                        sub={p.pharmacist?.email}
                        avatar={avatars[p.pharmacist?.id]}
                        prefix="DS. "
                      />
                    </td>
                    <td className="ut-cell-text">{monthLabel(p.period)}</td>
                    <td className="ut-cell-text" style={{ textAlign: 'right', fontWeight: 600, whiteSpace: 'nowrap' }}>
                      {vnd(p.amount_vnd)}
                    </td>
                    <td className="ut-cell-muted">{dateTime(p.paid_at)}</td>
                    <td className="ut-cell-text">{p.recordedByName || '—'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {data && (
          <Pager
            page={data.page}
            totalPages={data.totalPages}
            total={data.total}
            onPage={setPage}
            unit="khoản chi trả"
            disabled={loading}
          />
        )}
      </section>
    </>
  )
}

const CONSULT_STATUS = {
  PAID: 'Đang giữ',
  SETTLED: 'Đã chốt',
  REFUND_PENDING: 'Chờ hoàn',
  REFUNDED: 'Đã hoàn',
  PENDING: 'Đang chờ',
  FAILED: 'Thất bại',
  CANCELLED: 'Đã huỷ',
}
const CHANNEL = { CHAT: 'Chat', VOICE: 'Gọi thoại', VIDEO: 'Gọi video' }

function Toast({ text, onClose }) {
  if (!text) return null
  return (
    <div className="pa-toast" role="status" style={{ marginBottom: 16 }}>
      <span>✓ {text}</span>
      <button type="button" onClick={onClose} style={{ background: 'transparent', border: 0, color: 'inherit' }}>
        ✕
      </button>
    </div>
  )
}

/**
 * Thanh toán tư vấn trả trước (082, DFOI-328 mục 2–3). PAID = tiền đang giữ tới khi phiên chốt.
 * "Chỉ hoàn tiền lỗi" = hoàn tiền tự động đã thử hết lượt (`refund_escalated_at`); Admin thử lại ở drawer.
 */
function ConsultationPayments({ reload }) {
  const [status, setStatus] = useState('')
  const [escalated, setEscalated] = useState(false)
  const [page, setPage] = useState(0)
  const [retry, setRetry] = useState(0)
  const [selected, setSelected] = useState(null)
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState(null)
  const [toast, setToast] = useState(null)
  const { data, error, loading } = usePage(
    getConsultationPayments,
    { status, escalated: escalated || '', page, size: PAGE_SIZE },
    `${reload}.${retry}`
  )
  const rows = data?.content || []

  const open = (p) => {
    setSelected(p)
    setActionError(null)
  }

  const retryOne = async () => {
    setBusy(true)
    setActionError(null)
    try {
      await retryRefund(selected.id)
      setToast(`Đã gửi lại lệnh hoàn tiền #${selected.reference}.`)
      setSelected(null)
      setRetry((n) => n + 1)
    } catch (e) {
      setActionError(e.message || 'Thử lại hoàn tiền không thành công.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <Toast text={toast} onClose={() => setToast(null)} />
      <ErrorStrip error={error} onRetry={() => setRetry((n) => n + 1)} />

      <section className="panel" style={{ borderRadius: 8, overflow: 'hidden' }}>
        <div className="toolbar" style={{ flexWrap: 'wrap', alignItems: 'center', gap: 10, padding: '14px 16px' }}>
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
            {Object.entries(CONSULT_STATUS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13 }}>
            <input
              type="checkbox"
              checked={escalated}
              onChange={(e) => {
                setEscalated(e.target.checked)
                setPage(0)
              }}
            />
            Chỉ hoàn tiền lỗi (cần xử lý tay)
          </label>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th style={{ width: '22%' }}>BỆNH NHÂN</th>
                <th style={{ width: '22%' }}>DƯỢC SĨ</th>
                <th>MÃ GIAO DỊCH</th>
                <th style={{ textAlign: 'right' }}>SỐ TIỀN</th>
                <th>THỜI GIAN</th>
                <th>TRẠNG THÁI</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <LoadingRow colSpan={6} text="Đang tải thanh toán tư vấn…" />
              ) : rows.length === 0 ? (
                <EmptyRow
                  colSpan={6}
                  icon={Stethoscope}
                  title={error ? 'Không tải được thanh toán' : 'Không có thanh toán tư vấn phù hợp'}
                  text={escalated && !error ? 'Không có khoản hoàn tiền nào chờ xử lý tay.' : null}
                />
              ) : (
                rows.map((p) => (
                  <tr key={p.id} onClick={() => open(p)} style={{ cursor: 'pointer' }}>
                    <td>
                      <Person name={p.patient?.full_name} sub={p.patient?.email} />
                    </td>
                    <td>
                      <Person name={p.pharmacist?.full_name} sub={p.pharmacist?.email} prefix="DS. " />
                    </td>
                    <td className="ut-cell-text" style={{ whiteSpace: 'nowrap' }}>
                      #{p.reference}
                    </td>
                    <td className="ut-cell-text" style={{ textAlign: 'right', fontWeight: 600, whiteSpace: 'nowrap' }}>
                      {vnd(p.amount)}
                    </td>
                    <td className="ut-cell-muted">{dateTime(p.created_at)}</td>
                    <td>
                      {p.status === 'PAID' ? <span className="ut-state warn">Đang giữ</span> : <StatusDot value={p.status} />}
                      {p.refund_escalated_at && <small className="block red-text">Hoàn tiền lỗi</small>}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {data && (
          <Pager page={data.page} totalPages={data.totalPages} total={data.total} onPage={setPage} unit="giao dịch" disabled={loading} />
        )}
      </section>

      {selected && (
        <Drawer
          kicker="THANH TOÁN TƯ VẤN"
          title={`#${selected.reference}`}
          onClose={() => !busy && setSelected(null)}
          actions={
            selected.refund_escalated_at && selected.status === 'REFUND_PENDING' ? (
              <button type="button" className="btn" disabled={busy} onClick={retryOne}>
                {busy ? 'Đang gửi…' : 'Thử lại hoàn tiền'}
              </button>
            ) : null
          }
        >
          {actionError && <div className="error-strip">⚠ {actionError}</div>}
          <Rows
            rows={[
              ['Bệnh nhân', selected.patient?.full_name],
              ['Dược sĩ', selected.pharmacist?.full_name ? `DS. ${selected.pharmacist.full_name}` : null],
              ['Số tiền', vnd(selected.amount)],
              ['Cổng', GATEWAYS[selected.gateway] || selected.gateway],
              ['Mã cổng', selected.gateway_txn_id],
              ['Trạng thái', CONSULT_STATUS[selected.status] || selected.status],
              ['Tạo lúc', dateTime(selected.created_at)],
              selected.paid_at ? ['Thanh toán lúc', dateTime(selected.paid_at)] : null,
              selected.settled_at ? ['Chốt lúc', dateTime(selected.settled_at)] : null,
              selected.session_id ? ['Phiên', selected.session_id] : null,
              selected.booking_id ? ['Lịch hẹn', selected.booking_id] : null,
              selected.refund_reason ? ['Lý do hoàn', selected.refund_reason] : null,
              selected.refund_attempts ? ['Số lần thử hoàn', `${selected.refund_attempts} lần`] : null,
              selected.refund_failure ? ['Lỗi hoàn', <span key="f" className="red-text">{selected.refund_failure}</span>] : null,
              selected.refund_escalated_at ? ['Chuyển xử lý tay lúc', dateTime(selected.refund_escalated_at)] : null,
              selected.refunded_at ? ['Đã hoàn lúc', dateTime(selected.refunded_at)] : null,
              selected.refund_gateway_ref ? ['Mã hoàn của cổng', selected.refund_gateway_ref] : null,
            ]}
          />
        </Drawer>
      )}
    </>
  )
}

/** Hoá đơn tư vấn (082, bất biến): mỗi thanh toán đã chốt một hoá đơn HD000001…, `details` chụp lúc chốt. */
function Invoices({ reload }) {
  const [page, setPage] = useState(0)
  const [retry, setRetry] = useState(0)
  const [selected, setSelected] = useState(null)
  const { data, error, loading } = usePage(getInvoices, { page, size: PAGE_SIZE }, `${reload}.${retry}`)
  const rows = data?.content || []
  const d = selected?.details || {}

  return (
    <>
      <ErrorStrip error={error} onRetry={() => setRetry((n) => n + 1)} />
      <section className="panel" style={{ borderRadius: 8, overflow: 'hidden' }}>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>SỐ HOÁ ĐƠN</th>
                <th>BỆNH NHÂN</th>
                <th>DƯỢC SĨ</th>
                <th style={{ textAlign: 'right' }}>SỐ TIỀN</th>
                <th>NGÀY XUẤT</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <LoadingRow colSpan={5} text="Đang tải hoá đơn…" />
              ) : rows.length === 0 ? (
                <EmptyRow colSpan={5} icon={FileText} title={error ? 'Không tải được hoá đơn' : 'Chưa có hoá đơn nào'} />
              ) : (
                rows.map((i) => (
                  <tr key={i.id} onClick={() => setSelected(i)} style={{ cursor: 'pointer' }}>
                    <td className="ut-cell-text">{i.reference}</td>
                    <td className="ut-cell-text">{i.details?.patientName || '—'}</td>
                    <td className="ut-cell-text">{i.details?.pharmacistName ? `DS. ${i.details.pharmacistName}` : '—'}</td>
                    <td className="ut-cell-text" style={{ textAlign: 'right', fontWeight: 600 }}>
                      {vnd(i.details?.amountPaidVnd ?? i.details?.feeVnd)}
                    </td>
                    <td className="ut-cell-muted">{dateTime(i.issued_at)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {data && (
          <Pager page={data.page} totalPages={data.totalPages} total={data.total} onPage={setPage} unit="hoá đơn" disabled={loading} />
        )}
      </section>

      {selected && (
        <Drawer kicker="HOÁ ĐƠN TƯ VẤN" title={selected.reference} onClose={() => setSelected(null)}>
          <Rows
            rows={[
              ['Bệnh nhân', d.patientName],
              ['Dược sĩ', d.pharmacistName ? `DS. ${d.pharmacistName}` : null],
              ['Chủ đề', d.topic],
              ['Bắt đầu', dateTime(d.startedAt)],
              ['Kết thúc', dateTime(d.endedAt)],
              ['Hình thức', (d.channels || []).map((c) => CHANNEL[c] || c).join(', ') || null],
              ['Phí tư vấn', vnd(d.feeVnd)],
              ['Đã thanh toán', vnd(d.amountPaidVnd)],
              ['Cổng', GATEWAYS[d.gateway] || d.gateway],
              ['Mã cổng', d.gatewayRef],
              ['Thanh toán lúc', dateTime(d.paidAt)],
              ['Xuất lúc', dateTime(selected.issued_at)],
            ]}
          />
        </Drawer>
      )}
    </>
  )
}
