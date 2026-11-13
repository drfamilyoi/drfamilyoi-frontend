import { useEffect, useState } from 'react'
import { Plus, RefreshCcw } from 'lucide-react'
import { approvePayout, getPayout, getPayouts, retryPayout } from '../services/api'
import { Drawer, ErrorStrip, Pager, Rows, Status } from '../components/finance/financeUi'
import AdjustmentModal from '../components/finance/AdjustmentModal'
import { dateTime, monthLabel, vnd } from '../components/finance/finance'

const EARNING_KIND = {
  CONSULTATION: 'Tư vấn lẻ',
  PLAN_CALL: 'Cuộc gọi gói',
  KPI_BONUS: 'Thưởng KPI',
  REVERSAL: 'Hoàn tiền',
  ADJUSTMENT: 'Điều chỉnh',
}

/**
 * Chi trả dược sĩ (DFOI-17, DFOI-309, DFOI-379). Hệ thống lập bảng lương hằng tháng từ ngày 05 ở
 * trạng thái Chờ duyệt; Admin duyệt để hệ thống chuyển khoản vào tài khoản đã xác minh, hoặc thử lại khi lỗi.
 */
export default function Payouts() {
  const [period, setPeriod] = useState('')
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(0)
  const [data, setData] = useState(null)
  const [error, setError] = useState(null)
  const [detail, setDetail] = useState(null)
  const [saving, setSaving] = useState(false)
  const [toast, setToast] = useState(null)
  const [adjusting, setAdjusting] = useState(false)

  const [reload, setReload] = useState(0)

  useEffect(() => {
    let live = true
    getPayouts({ period, status, page, size: 20 })
      .then((r) => live && (setData(r), setError(null)))
      .catch((e) => live && setError(e.message || 'Không tải được danh sách chi trả.'))
    return () => {
      live = false
    }
  }, [period, status, page, reload])
  const load = () => setReload((n) => n + 1)

  const open = (id) =>
    getPayout(id)
      .then(setDetail)
      .catch((e) => setError(e.message))

  const approve = async () => {
    setSaving(true)
    try {
      const updated = await approvePayout(detail.id)
      setDetail(updated)
      setToast('Đã duyệt bảng lương, hệ thống đang chuyển khoản.')
      load()
    } catch (e) {
      setError(e.message || 'Duyệt không thành công.')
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
      setError(e.message || 'Thử lại không thành công.')
    } finally {
      setSaving(false)
    }
  }

  const rows = data?.content || []
  const bank = detail?.bank_snapshot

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
                <th>DƯỢC SĨ</th>
                <th>KỲ</th>
                <th>TÀI KHOẢN NHẬN</th>
                <th style={{ textAlign: 'right' }}>SỐ TIỀN</th>
                <th>TRẠNG THÁI</th>
                <th style={{ textAlign: 'right' }}>THAO TÁC</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={6}>
                    <div className="empty" style={{ height: 'auto', padding: 28 }}>
                      <strong>{data ? 'Không có khoản chi trả nào' : 'Đang tải…'}</strong>
                      {data && <span>Bảng lương được lập tự động từ ngày 05 cho các dược sĩ có thu nhập trong kỳ.</span>}
                    </div>
                  </td>
                </tr>
              ) : (
                rows.map((p) => {
                  const b = p.bank_snapshot
                  return (
                    <tr key={p.id}>
                      <td>
                        <strong>DS. {p.pharmacist?.full_name || '—'}</strong>
                        <small className="block">{p.pharmacist?.email}</small>
                      </td>
                      <td>{monthLabel(p.period)}</td>
                      <td>
                        {b ? (
                          <>
                            <span>{b.bankName || b.bank_name || '—'}</span>
                            <small className="block">
                              {b.accountNumber || b.account_number}
                              {b.accountHolderName || b.account_holder_name ? ` · ${b.accountHolderName || b.account_holder_name}` : ''}
                            </small>
                          </>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <strong>{vnd(p.net_vnd)}</strong>
                      </td>
                      <td>
                        <Status value={p.status} payout />
                        {p.failure_reason && (
                          <small className="block red-text">
                            {p.failure_reason}
                            {p.attempts ? ` (${p.attempts} lần)` : ''}
                          </small>
                        )}
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <button type="button" className="link green" onClick={() => open(p.id)}>
                          {p.status === 'PENDING_APPROVAL' ? 'Duyệt' : p.status === 'FAILED' ? 'Thử lại' : 'Chi tiết'}
                        </button>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
        {data && <Pager page={data.page} totalPages={data.totalPages} total={data.total} onPage={setPage} />}
      </section>

      {detail && (
        <Drawer
          kicker="CHI TRẢ DƯỢC SĨ"
          title={`${monthLabel(detail.period)} · DS. ${detail.pharmacist?.full_name || ''}`}
          onClose={() => !saving && setDetail(null)}
          actions={
            detail.status === 'PENDING_APPROVAL' ? (
              <button type="button" className="btn" disabled={saving} onClick={approve}>
                {saving ? 'Đang duyệt…' : 'Duyệt bảng lương'}
              </button>
            ) : detail.status === 'FAILED' ? (
              <button type="button" className="btn" disabled={saving} onClick={retry}>
                {saving ? 'Đang thử lại…' : 'Thử lại'}
              </button>
            ) : null
          }
        >
          <Rows
            rows={[
              ['Tổng thu nhập (gross)', vnd(detail.gross_vnd)],
              [
                'Khấu trừ nền tảng',
                detail.commission_rate != null
                  ? `${vnd(detail.commission_vnd)} (${Math.round(Number(detail.commission_rate) * 100)}%)`
                  : vnd(detail.commission_vnd),
              ],
              ['Thực nhận (net)', <strong key="a">{vnd(detail.net_vnd)}</strong>],
              ['Trạng thái', <Status key="s" value={detail.status} payout />],
              detail.attempts > 0 ? ['Số lần thử chuyển', `${detail.attempts} lần`] : null,
              detail.failure_reason ? ['Lý do lỗi', <span key="f" className="red-text">{detail.failure_reason}</span>] : null,
              detail.next_attempt_at ? ['Thử lại lúc', dateTime(detail.next_attempt_at)] : null,
              detail.status === 'PAID' ? ['Đã trả lúc', dateTime(detail.paid_at)] : null,
              detail.gateway_ref ? ['Mã tham chiếu cổng', detail.gateway_ref] : null,
            ]}
          />

          <div className="kicker">{detail.status === 'PAID' ? 'ĐÃ CHUYỂN VÀO' : 'TÀI KHOẢN ĐÃ XÁC MINH'}</div>
          {bank ? (
            <Rows
              rows={[
                ['Ngân hàng', bank.bankName || bank.bank_name],
                ['Mã BIN', bank.bankBin || bank.bank_bin],
                ['Số tài khoản', bank.accountNumber || bank.account_number],
                ['Chủ tài khoản', bank.accountHolderName || bank.account_holder_name],
                bank.verifiedAt || bank.verified_at ? ['Xác minh lúc', dateTime(bank.verifiedAt || bank.verified_at)] : null,
              ]}
            />
          ) : (
            <p className="red-text" style={{ fontSize: 13 }}>
              Dược sĩ chưa có tài khoản nhận tiền đã xác minh. Duyệt đề nghị đổi tài khoản trước khi chi trả.
            </p>
          )}

          <div className="kicker" style={{ marginTop: 10 }}>
            KHOẢN THU NHẬP ({detail.earnings?.length ?? 0})
          </div>
          <div className="table-wrap" style={{ marginTop: 8 }}>
            <table>
              <tbody>
                {(detail.earnings || []).map((e) => (
                  <tr key={e.id}>
                    <td>{dateTime(e.created_at)}</td>
                    <td>
                      {EARNING_KIND[e.kind] || e.kind}
                      {e.reason ? <small className="block">{e.reason}</small> : null}
                    </td>
                    <td style={{ textAlign: 'right' }}>{vnd(e.amount_vnd)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Drawer>
      )}
    </>
  )
}
