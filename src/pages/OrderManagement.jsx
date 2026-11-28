import { useId, useRef, useState } from 'react'
import { CircleAlert, Clock, CreditCard, ShoppingBag } from 'lucide-react'
import { dateTime, vnd } from '../components/finance/finance'
import { ErrorStrip, StatusDot } from '../components/finance/financeUi'
import {
  PAGE_SIZE, PharmacyDialog, PharmacyPageHeader, PharmacyRows, PharmacySummary, PharmacyTable, ViewButton,
} from '../components/pharmacy/PharmacyUi'
import { loadOrderSummary, loadPharmacyChoices, usePharmacyData } from '../components/pharmacy/usePharmacyData'
import { getAdminOrder, getAdminOrders } from '../services/api'

const orderStatuses = {
  PENDING: ['Chờ tiếp nhận', 'warn'],
  ACCEPTED: ['Đã tiếp nhận', 'ok'],
  AWAITING_PAYMENT: ['Chờ thanh toán', 'warn'],
  SHIPPING: ['Đang giao', 'ok'],
  DELIVERED: ['Đã giao', 'ok'],
  CANNOT_FULFIL: ['Không thể thực hiện', 'danger'],
  CANCELLED: ['Đã hủy', 'neutral'],
}
const transferOutcomes = {
  ACCEPTED: 'Đã tiếp nhận', REFUSED: 'Đã từ chối', TIMEOUT: 'Hết thời gian',
  TRANSFERRED: 'Đã chuyển', CANCELLED: 'Đã hủy', DELIVERED: 'Đã giao',
}
const headings = ['Mã đơn', 'Người đặt', 'Nhà thuốc', 'Trạng thái', 'Tổng tiền', 'Ngày tạo', 'Thao tác']
const initialFilters = { status: '', pharmacyId: '', from: '', to: '' }
const loadOrder = ({ id }) => getAdminOrder(id)
const loadOrders = ({ status, pharmacyId, from, to, page }) =>
  getAdminOrders({ status, pharmacyId, from, to, page, size: PAGE_SIZE })
const code = (order) => `DH${String(order.code).padStart(6, '0')}`
const person = (user, id) => user?.full_name || id
const money = (value) => value == null ? '—' : vnd(value)

const summaryCards = [
  {
    key: 'pending',
    title: orderStatuses.PENDING[0],
    detail: 'Đơn đang chờ nhà thuốc tiếp nhận.',
    icon: Clock,
  },
  {
    key: 'awaitingPayment',
    title: orderStatuses.AWAITING_PAYMENT[0],
    detail: 'Đơn đã báo giá, đang chờ người đặt thanh toán.',
    icon: CreditCard,
  },
  {
    key: 'cannotFulfil',
    title: orderStatuses.CANNOT_FULFIL[0],
    detail: 'Đơn không có nhà thuốc tiếp nhận hoặc xử lý được.',
    icon: CircleAlert,
    tone: 'danger',
  },
]

function OrderStatus({ status }) {
  const [label, tone] = orderStatuses[status] || [status || '—', 'neutral']
  return <span className={`ut-state ${tone}`}>{label}</span>
}

export default function OrderManagement() {
  const [filters, setFilters] = useState(initialFilters)
  const [page, setPage] = useState(0)
  const [version, setVersion] = useState(0)
  const [selected, setSelected] = useState(null)
  const dateErrorId = useId()
  const hasFilters = Object.values(filters).some(Boolean)
  const invalidDates = !!filters.from && !!filters.to && filters.from > filters.to
  const result = usePharmacyData(loadOrders, { ...filters, page, version }, !invalidDates)
  const { pharmacyId, from, to } = filters
  const summary = usePharmacyData(loadOrderSummary, { pharmacyId, from, to, version }, !invalidDates)
  const choices = usePharmacyData(loadPharmacyChoices, { version })
  const refresh = () => setVersion((value) => value + 1)

  function resetFilters() {
    setFilters(initialFilters)
    setPage(0)
  }

  function change(field) {
    return (event) => {
      const value = event.target.value
      setFilters((current) => ({ ...current, [field]: value }))
      setPage(0)
    }
  }

  return (
    <>
      <PharmacyPageHeader
        title="Quản lý đơn thuốc"
        description="Theo dõi đơn mua thuốc, giao nhận và thanh toán tại các nhà thuốc."
        onRefresh={refresh}
        loading={result.loading || summary.loading}
      />
      <PharmacySummary label="Tổng quan đơn thuốc" cards={summaryCards} result={summary} onRetry={refresh} />
      <section className="panel pharmacy-list-panel pharmacy-orders">
        <div className="toolbar pharmacy-filters pharmacy-order-filters">
          <label className="pharmacy-field">
            Trạng thái
            <select value={filters.status} onChange={change('status')}>
              <option value="">Tất cả trạng thái</option>
              {Object.entries(orderStatuses).map(([status, [label]]) => <option value={status} key={status}>{label}</option>)}
            </select>
          </label>
          <label className="pharmacy-field pharmacy-filter-location">
            Nhà thuốc
            <select value={filters.pharmacyId} onChange={change('pharmacyId')} disabled={!choices.data}>
              <option value="">{choices.loading ? 'Đang tải nhà thuốc…' : 'Tất cả nhà thuốc'}</option>
              {choices.data?.map((pharmacy) => (
                <option value={pharmacy.id} key={pharmacy.id}>
                  {pharmacy.name || 'Nhà thuốc chưa có tên'}{pharmacy.address && ` · ${pharmacy.address}`}
                </option>
              ))}
            </select>
          </label>
          <label className="pharmacy-field">
            Từ ngày
            <input type="date" value={filters.from} onChange={change('from')} />
          </label>
          <label className="pharmacy-field">
            Đến ngày
            <input
              type="date"
              value={filters.to}
              min={filters.from || undefined}
              onChange={change('to')}
              aria-invalid={invalidDates || undefined}
              aria-describedby={invalidDates ? dateErrorId : undefined}
            />
          </label>
          {hasFilters && <button type="button" className="btn secondary" onClick={resetFilters}>Xóa bộ lọc</button>}
        </div>
        {invalidDates && (
          <p id={dateErrorId} className="field-error-msg pharmacy-date-error" role="alert">
            Ngày kết thúc phải từ ngày bắt đầu trở đi.
          </p>
        )}
        {choices.error && <div className="pharmacy-feedback"><ErrorStrip error={choices.error} onRetry={refresh} /></div>}
        {!invalidDates && (
          <PharmacyTable
            headings={headings}
            result={result}
            page={page}
            onPage={setPage}
            onRetry={refresh}
            unit="đơn thuốc"
            emptyIcon={ShoppingBag}
            emptyTitle={hasFilters ? 'Không tìm thấy đơn thuốc phù hợp' : 'Chưa có đơn thuốc'}
            emptyText={hasFilters ? 'Thử thay đổi trạng thái, nhà thuốc hoặc khoảng ngày.' : undefined}
          >
            {result.data?.content?.map((order) => (
              <tr key={order.id}>
                <td><strong className="pharmacy-row-title">{code(order)}</strong></td>
                <td className="ut-cell-text">{order.customer?.full_name || '—'}</td>
                <td className="ut-cell-text">{order.pharmacy_name || '—'}</td>
                <td><OrderStatus status={order.status} /></td>
                <td className="ut-cell-text pharmacy-table-amount">{money(order.total_vnd)}</td>
                <td className="ut-cell-muted pharmacy-table-nowrap">{dateTime(order.created_at)}</td>
                <td><ViewButton label={`Xem đơn ${code(order)}`} onClick={() => setSelected(order.id)} /></td>
              </tr>
            ))}
          </PharmacyTable>
        )}
      </section>
      {selected && <OrderDetail id={selected} onClose={() => setSelected(null)} />}
    </>
  )
}

const orderDetailTabs = [
  ['overview', 'Tổng quan'],
  ['items', 'Thuốc trong đơn'],
  ['payment', 'Thanh toán'],
  ['history', 'Lịch sử xử lý'],
]

function OrderDetail({ id, onClose }) {
  const [version, setVersion] = useState(0)
  const [activeTab, setActiveTab] = useState('overview')
  const tabGroupId = useId()
  const bodyRef = useRef(null)
  const { data: order, error, loading } = usePharmacyData(loadOrder, { id, version })
  const payout = order?.payout

  function selectTab(tab) {
    setActiveTab(tab)
    bodyRef.current?.scrollTo({ top: 0 })
  }

  function handleTabKey(event) {
    const keys = ['ArrowLeft', 'ArrowRight', 'Home', 'End']
    if (!keys.includes(event.key)) return
    event.preventDefault()

    const index = orderDetailTabs.findIndex(([tab]) => tab === activeTab)
    const last = orderDetailTabs.length - 1
    let next
    switch (event.key) {
      case 'Home':
        next = 0
        break
      case 'End':
        next = last
        break
      case 'ArrowLeft':
        next = index === 0 ? last : index - 1
        break
      default:
        next = index === last ? 0 : index + 1
    }
    selectTab(orderDetailTabs[next][0])
    event.currentTarget.children[next]?.focus()
  }

  function panelProps(tab) {
    return {
      role: 'tabpanel',
      id: `${tabGroupId}-panel-${tab}`,
      'aria-labelledby': `${tabGroupId}-tab-${tab}`,
      hidden: activeTab !== tab,
      tabIndex: 0,
    }
  }

  return (
    <PharmacyDialog
      className="pharmacy-order-dialog"
      title={order ? `Chi tiết đơn ${code(order)}` : 'Chi tiết đơn thuốc'}
      status={order && <OrderStatus status={order.status} />}
      bodyRef={bodyRef}
      navigation={order && (
        <div
          className="pm-modal-tabs pharmacy-order-tabs"
          role="tablist"
          aria-label="Chi tiết đơn thuốc"
          onKeyDown={handleTabKey}
        >
          {orderDetailTabs.map(([tab, label]) => (
            <button
              key={tab}
              id={`${tabGroupId}-tab-${tab}`}
              type="button"
              role="tab"
              className={`pm-modal-tab${activeTab === tab ? ' active' : ''}`}
              aria-selected={activeTab === tab}
              aria-controls={`${tabGroupId}-panel-${tab}`}
              tabIndex={activeTab === tab ? 0 : -1}
              onClick={() => selectTab(tab)}
            >
              {label}
            </button>
          ))}
        </div>
      )}
      onClose={onClose}
    >
      {loading && <p className="pharmacy-dialog-loading" role="status">Đang tải chi tiết đơn thuốc…</p>}
      <ErrorStrip error={error} onRetry={() => setVersion((value) => value + 1)} />
      {order && (
        <>
          <div {...panelProps('overview')}>
            <section className="pharmacy-section">
              <h3>Thông tin đơn thuốc</h3>
              <PharmacyRows rows={[
                ['Người đặt', person(order.customer, order.user_id)],
                ['Người nhận', person(order.beneficiary, order.for_member_id) || person(order.customer, order.user_id)],
                ['Nhà thuốc', order.pharmacy_name], ['Địa chỉ nhà thuốc', order.pharmacy_address],
                ['Dược sĩ', person(order.pharmacist, order.pharmacist_id)],
                order.delivery_method && ['Hình thức nhận', order.delivery_method === 'PICKUP' ? 'Nhận tại nhà thuốc' : 'Giao tận nơi'],
                order.delivery_address && ['Địa chỉ giao', order.delivery_address],
                ['Tiền thuốc', money(order.subtotal_vnd)], ['Phí giao hàng', money(order.delivery_fee_vnd)],
                ['Tổng tiền', money(order.total_vnd)],
                order.note && ['Ghi chú', order.note],
                order.cancel_reason && ['Lý do hủy / từ chối', order.cancel_reason],
                order.cancelled_by && ['Người hủy', order.cancelled_by],
                order.session_id && ['Mã phiên', order.session_id],
                order.prescription_id && ['Mã toa', order.prescription_id], ['ID đơn', order.id],
              ]} />
            </section>
          </div>
          <div {...panelProps('items')}>
            <section className="pharmacy-section">
              <h3>Thuốc trong đơn</h3>
              {order.items?.length ? <div className="table-wrap pharmacy-detail-table">
                <table>
                  <thead><tr><th scope="col">Thuốc</th><th scope="col">Số lượng</th><th scope="col">Đơn giá</th></tr></thead>
                  <tbody>
                    {order.items.map((item) => (
                      <tr key={item.id}>
                        <td>
                          <strong>{item.drug_name}</strong>
                          {item.packaging && <div className="muted">{item.packaging}</div>}
                          {!item.available && <div className="muted">Không có hàng</div>}
                          {item.substitute_name && <div>Đề xuất thay thế: {item.substitute_name} × {item.substitute_quantity}
                            {item.substitute_note && ` · ${item.substitute_note}`}</div>}
                        </td>
                        <td>{item.quantity}</td>
                        <td>{money(item.unit_price_vnd)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div> : <p className="muted">Đơn chưa có dòng thuốc.</p>}
            </section>
          </div>
          <div {...panelProps('payment')}>
            <section className="pharmacy-section">
              <h3>Thanh toán</h3>
              {order.payments?.length ? order.payments.map((payment) => (
                <PharmacyRows key={payment.id} rows={[
                  ['Mã giao dịch', payment.reference || payment.id], ['Cổng', payment.gateway],
                  ['Phương thức', payment.payment_method], ['Trạng thái', <StatusDot value={payment.status} />],
                  ['Số tiền', money(payment.amount)], ['Giá trị đơn', money(payment.list_price_vnd)],
                  ['Mã tại cổng', payment.gateway_txn_id], ['Lý do lỗi', payment.failure_reason],
                  ['Khởi tạo', dateTime(payment.created_at)], ['Đã trả', dateTime(payment.paid_at)],
                  ['Đối soát', dateTime(payment.settled_at)],
                ]} />
              )) : <p className="muted">Chưa có giao dịch thanh toán.</p>}
            </section>
            <section className="pharmacy-section">
              <h3>Hoa hồng và chi trả</h3>
              {payout ? <PharmacyRows rows={[
                ['Giá trị thanh toán', money(payout.gross_vnd)],
                ['Tỷ lệ hoa hồng', new Intl.NumberFormat('vi-VN', { style: 'percent', maximumFractionDigits: 2 }).format(payout.commission_rate)],
                ['Hoa hồng', money(payout.commission_vnd)], ['Chi trả ròng', money(payout.net_vnd)],
                ['Trạng thái', payout.status === 'NO_ACCOUNT' ? 'Chưa có tài khoản nhận' : <StatusDot value={payout.status} payout />],
                ['Ngân hàng', payout.bank_name], ['Số tài khoản', payout.account_last4 && `•••• ${payout.account_last4}`],
                ['Mã chi trả', payout.transfer_ref], ['Ngày ghi nhận', dateTime(payout.created_at)],
              ]} /> : <p className="muted">Chưa ghi nhận hoa hồng hoặc chi trả.</p>}
            </section>
          </div>
          <div {...panelProps('history')}>
            <section className="pharmacy-section">
              <h3>Mốc xử lý đơn</h3>
              <PharmacyRows rows={[
                ['Ngày tạo', dateTime(order.created_at)], ['Chuyển đến nhà thuốc', dateTime(order.routed_at)],
                ['Báo giá', dateTime(order.priced_at)], ['Đã thanh toán', dateTime(order.paid_at)],
                ['Đã giao', dateTime(order.delivered_at)], ['Cập nhật', dateTime(order.updated_at)],
              ]} />
            </section>
            <section className="pharmacy-section">
              <h3>Lịch sử chuyển nhà thuốc</h3>
              {order.transfers?.length ? order.transfers.map((entry) => (
                <PharmacyRows key={entry.id} rows={[
                  ['Nhà thuốc', entry.pharmacy_name], ['Địa chỉ', entry.pharmacy_address],
                  ['Dược sĩ', person(entry.pharmacist, entry.pharmacist_id)],
                  ['Giờ chuyển', dateTime(entry.routed_at)], ['Giờ kết thúc', dateTime(entry.closed_at)],
                  ['Kết quả', entry.outcome ? transferOutcomes[entry.outcome] || entry.outcome : 'Đang xử lý'],
                  ['Lý do', entry.reason],
                ]} />
              )) : <p className="muted">Đơn chưa được chuyển đến nhà thuốc.</p>}
            </section>
          </div>
        </>
      )}
    </PharmacyDialog>
  )
}
