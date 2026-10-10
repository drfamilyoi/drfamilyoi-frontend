import { useEffect, useState } from 'react'
import { RefreshCcw, Search } from 'lucide-react'
import { getPayment, getPayments, getPayouts } from '../services/api'
import { Drawer, ErrorStrip, Pager, Rows, Status } from '../components/finance/financeUi'
import { dateTime, day, GATEWAYS, monthLabel, PACKAGES, vnd } from '../components/finance/finance'

/**
 * Thanh toán (DFOI-16, UC-86). Hai tab chỉ đọc: thanh toán gói của người dùng và các khoản
 * chi trả dược sĩ đã ghi nhận. Lọc và phân trang phía máy chủ; không có nút tạo / sửa / hoàn tiền.
 */
export default function Payments() {
  const [tab, setTab] = useState('subscriptions')
  return (
    <>
      <header className="page-header">
        <div>
          <h1>Thanh toán</h1>
          <p>Giao dịch mua gói của người dùng và các khoản đã chi trả cho dược sĩ.</p>
        </div>
        <div className="header-actions" style={{ display: 'flex', gap: 6 }}>
          <button type="button" className={`btn ${tab === 'subscriptions' ? '' : 'secondary'}`} onClick={() => setTab('subscriptions')}>
            Thanh toán gói
          </button>
          <button type="button" className={`btn ${tab === 'payouts' ? '' : 'secondary'}`} onClick={() => setTab('payouts')}>
            Chi trả dược sĩ
          </button>
        </div>
      </header>
      {tab === 'subscriptions' ? <SubscriptionPayments /> : <RecordedPayouts />}
    </>
  )
}

function SubscriptionPayments() {
  const [filters, setFilters] = useState({ q: '', status: '', package: '', gateway: '', from: '', to: '' })
  const [query, setQuery] = useState(filters)
  const [page, setPage] = useState(0)
  const [data, setData] = useState(null)
  const [error, setError] = useState(null)
  const [detail, setDetail] = useState(null)
  const [reload, setReload] = useState(0)
  const badRange = Boolean(query.from && query.to && query.to < query.from)

  // Gõ tìm kiếm thì chờ 400 ms rồi mới hỏi máy chủ.
  useEffect(() => {
    const t = setTimeout(() => {
      setQuery(filters)
      setPage(0)
    }, 400)
    return () => clearTimeout(t)
  }, [filters])

  useEffect(() => {
    if (badRange) return
    let live = true
    getPayments({ ...query, page, size: 20 })
      .then((r) => live && (setData(r), setError(null)))
      .catch((e) => live && setError(e.message || 'Không tải được danh sách thanh toán.'))
    return () => {
      live = false
    }
  }, [query, page, reload, badRange])
  const load = () => setReload((n) => n + 1)

  const open = (id) =>
    getPayment(id)
      .then(setDetail)
      .catch((e) => setError(e.message))

  const set = (k) => (e) => setFilters((f) => ({ ...f, [k]: e.target.value }))
  const rows = data?.content || []

  return (
    <section className="panel" style={{ borderRadius: 8, overflow: 'hidden' }}>
      <div className="toolbar" style={{ flexWrap: 'wrap', gap: 10, padding: '14px 16px' }}>
        <div className="search" style={{ flex: '1 1 240px', minWidth: 220 }}>
          <Search aria-hidden="true" />
          <input
            type="search"
            value={filters.q}
            onChange={set('q')}
            placeholder="Mã giao dịch, email hoặc tên người dùng…"
            aria-label="Tìm thanh toán"
          />
        </div>
        <select value={filters.status} onChange={set('status')} aria-label="Lọc theo trạng thái">
          <option value="">Mọi trạng thái</option>
          <option value="PAID">Thành công</option>
          <option value="PENDING">Đang chờ</option>
          <option value="FAILED">Thất bại</option>
          <option value="CANCELLED">Đã huỷ</option>
        </select>
        <select value={filters.package} onChange={set('package')} aria-label="Lọc theo gói">
          <option value="">Mọi gói</option>
          {Object.entries(PACKAGES).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
        <select value={filters.gateway} onChange={set('gateway')} aria-label="Lọc theo cổng">
          <option value="">Mọi cổng</option>
          {Object.entries(GATEWAYS).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
        <input type="date" value={filters.from} onChange={set('from')} aria-label="Từ ngày" />
        <input type="date" value={filters.to} min={filters.from || undefined} onChange={set('to')} aria-label="Đến ngày" />
        <button type="button" className="btn secondary" onClick={load} title="Làm mới">
          <RefreshCcw className="icon-sm" aria-hidden="true" />
        </button>
      </div>
      <div style={{ padding: '0 16px' }}>
        <ErrorStrip error={badRange ? 'Ngày kết thúc phải sau ngày bắt đầu.' : error} onRetry={badRange ? null : load} />
      </div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>MÃ GIAO DỊCH</th>
              <th>NGƯỜI DÙNG</th>
              <th>GÓI</th>
              <th>CỔNG</th>
              <th style={{ textAlign: 'right' }}>SỐ TIỀN</th>
              <th>TRẠNG THÁI</th>
            </tr>
          </thead>
          <tbody>
            {!data && !error ? (
              <tr>
                <td colSpan={6} style={{ textAlign: 'center', padding: '36px 0', color: 'var(--muted)' }}>
                  Đang tải…
                </td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={6}>
                  <div className="empty" style={{ height: 'auto', padding: 28 }}>
                    <Search />
                    <strong>Không có giao dịch phù hợp</strong>
                    <span>Thử thay đổi từ khoá hoặc bộ lọc.</span>
                  </div>
                </td>
              </tr>
            ) : (
              rows.map((p) => (
                <tr key={p.id} onClick={() => open(p.id)} style={{ cursor: 'pointer' }}>
                  <td>
                    <strong>#{p.reference}</strong>
                    <small className="block">{dateTime(p.created_at)}</small>
                  </td>
                  <td>
                    {p.user?.full_name || '—'}
                    <small className="block">{p.user?.email}</small>
                  </td>
                  <td>{PACKAGES[p.package] || p.package}</td>
                  <td>{GATEWAYS[p.gateway] || p.gateway}</td>
                  <td style={{ textAlign: 'right' }}>
                    <strong>{vnd(p.amount)}</strong>
                  </td>
                  <td>
                    <Status value={p.status} />
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      {data && <Pager page={data.page} totalPages={data.totalPages} total={data.total} onPage={setPage} />}

      {detail && (
        <Drawer kicker="THANH TOÁN GÓI" title={`#${detail.reference}`} onClose={() => setDetail(null)}>
          <Rows
            rows={[
              ['Người dùng', `${detail.user?.full_name || '—'} · ${detail.user?.email || ''}`],
              ['Gói', PACKAGES[detail.package] || detail.package],
              ['Cổng', GATEWAYS[detail.gateway] || detail.gateway],
              ['Mã giao dịch cổng', detail.gateway_txn_id],
              ['Số tiền thu', vnd(detail.amount)],
              detail.list_price_vnd != null && Number(detail.list_price_vnd) !== Number(detail.amount)
                ? ['Giá gói', `${vnd(detail.list_price_vnd)} (thu thử nghiệm)`]
                : null,
              ['Trạng thái', <Status key="s" value={detail.status} />],
              detail.failure_reason ? ['Lý do', detail.failure_reason] : null,
              ['Kỳ gói', detail.coveredFrom ? `${day(detail.coveredFrom)} → ${day(detail.coveredTo)}` : '—'],
              ['Tạo lúc', dateTime(detail.created_at)],
              ['Thanh toán lúc', dateTime(detail.paid_at)],
            ]}
          />
        </Drawer>
      )}
    </section>
  )
}

function RecordedPayouts() {
  const [period, setPeriod] = useState('')
  const [page, setPage] = useState(0)
  const [data, setData] = useState(null)
  const [error, setError] = useState(null)
  const [reload, setReload] = useState(0)

  useEffect(() => {
    let live = true
    getPayouts({ status: 'PAID', period, page, size: 20 })
      .then((r) => live && (setData(r), setError(null)))
      .catch((e) => live && setError(e.message || 'Không tải được các khoản chi trả.'))
    return () => {
      live = false
    }
  }, [period, page, reload])
  const load = () => setReload((n) => n + 1)
  const rows = data?.content || []

  return (
    <section className="panel" style={{ borderRadius: 8, overflow: 'hidden' }}>
      <div className="toolbar" style={{ gap: 10, padding: '14px 16px' }}>
        <input
          type="month"
          value={period}
          onChange={(e) => {
            setPeriod(e.target.value)
            setPage(0)
          }}
          aria-label="Kỳ"
        />
        <span className="muted" style={{ fontSize: 12 }}>
          Chỉ các kỳ đã ghi nhận là Đã trả. Ghi nhận ở trang Chi trả dược sĩ.
        </span>
      </div>
      <div style={{ padding: '0 16px' }}>
        <ErrorStrip error={error} onRetry={load} />
      </div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>DƯỢC SĨ</th>
              <th>KỲ</th>
              <th style={{ textAlign: 'right' }}>SỐ TIỀN</th>
              <th>NGÀY TRẢ</th>
              <th>NGƯỜI GHI NHẬN</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={5}>
                  <div className="empty" style={{ height: 'auto', padding: 28 }}>
                    <strong>{data ? 'Chưa có khoản chi trả nào' : 'Đang tải…'}</strong>
                  </div>
                </td>
              </tr>
            ) : (
              rows.map((p) => (
                <tr key={p.id}>
                  <td>
                    <strong>DS. {p.pharmacist?.full_name || '—'}</strong>
                    <small className="block">{p.pharmacist?.email}</small>
                  </td>
                  <td>{monthLabel(p.period)}</td>
                  <td style={{ textAlign: 'right' }}>
                    <strong>{vnd(p.amount_vnd)}</strong>
                  </td>
                  <td>{dateTime(p.paid_at)}</td>
                  <td>{p.recordedByName || '—'}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      {data && <Pager page={data.page} totalPages={data.totalPages} total={data.total} onPage={setPage} />}
    </section>
  )
}
