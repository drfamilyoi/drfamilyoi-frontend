import { useEffect, useState } from 'react'
import { AlertTriangle, Check, RefreshCcw, WalletCards } from 'lucide-react'
import { approvePayout, getPayout, getPayouts, recordPayoutPaid } from '../services/api'
import { Drawer, ErrorStrip, Pager, Rows, Status } from '../components/finance/financeUi'
import { dateTime, day, monthLabel, vnd } from '../components/finance/finance'

/**
 * Chi trả dược sĩ (DFOI-17, UC-87/88/90). Hệ thống chốt mỗi kỳ vào ngày 01 (30.000₫ mỗi phiên có
 * cuộc gọi kết nối từ 1 phút), hạn trả ngày 05. Admin chuyển khoản thủ công vào tài khoản ĐÃ XÁC
 * MINH rồi "Ghi nhận đã trả" — một lần, có lưu người ghi nhận và bản chụp tài khoản; quá hạn tô đỏ.
 */
export default function Payouts() {
  const [period, setPeriod] = useState('')
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(0)
  const [data, setData] = useState(null)
  const [overdue, setOverdue] = useState(null)
  const [error, setError] = useState(null)
  const [detail, setDetail] = useState(null)
  const [confirming, setConfirming] = useState(false)
  const [saving, setSaving] = useState(false)
  const [toast, setToast] = useState(null)

  const [reload, setReload] = useState(0)

  useEffect(() => {
    let live = true
    getPayouts({ period, status, page, size: 20 })
      .then((r) => live && (setData(r), setError(null)))
      .catch((e) => live && setError(e.message || 'Không tải được danh sách chi trả.'))
    // Băng nhắc quá hạn (UC-90) không phụ thuộc bộ lọc đang chọn.
    getPayouts({ size: 100 })
      .then((r) => {
        if (!live) return
        const late = (r.content || []).filter((p) => p.display_status === 'OVERDUE')
        setOverdue({ count: late.length, sum: late.reduce((a, p) => a + Number(p.amount_vnd || 0), 0) })
      })
      .catch(() => live && setOverdue(null))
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

  const record = async () => {
    setSaving(true)
    try {
      const updated = await recordPayoutPaid(detail.id)
      setDetail(updated)
      setToast(`Đã ghi nhận trả ${vnd(updated.amount_vnd)} cho DS. ${updated.pharmacist?.full_name || ''}.`)
      setConfirming(false)
      load()
    } catch (e) {
      setError(e.message || 'Ghi nhận không thành công.')
      setConfirming(false)
    } finally {
      setSaving(false)
    }
  }

  const rows = data?.content || []
  const bank = detail?.verifiedBank
  const snapshot = detail?.bank_snapshot
  // Ảnh VietQR để quét bằng ứng dụng ngân hàng, số tiền và nội dung điền sẵn.
  // ponytail: dùng img.vietqr.io — gửi số tài khoản nhận (thông tin công khai của người nhận) ra ngoài;
  // đổi sang thư viện qrcode + dựng chuỗi EMV nếu không chấp nhận được.
  const qr =
    bank?.bank_bin && bank?.account_number && detail?.status !== 'PAID'
      ? `https://img.vietqr.io/image/${bank.bank_bin}-${bank.account_number}-compact2.png?amount=${detail.amount_vnd}` +
        `&addInfo=${encodeURIComponent(`DrFamilyOi ${monthLabel(detail.period)}`)}&accountName=${encodeURIComponent(bank.account_holder_name || '')}`
      : null

  return (
    <>
      <header className="page-header">
        <div>
          <h1>Chi trả dược sĩ</h1>
          <p>Chốt ngày 01 hằng tháng, hạn trả ngày 05. Chuyển khoản thủ công rồi ghi nhận đã trả.</p>
        </div>
        <div className="header-actions">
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

      {overdue?.count > 0 && (
        <div className="alert-strip danger" role="alert" style={{ marginBottom: 16 }}>
          <WalletCards />
          <p>
            <strong>
              {overdue.count} khoản quá hạn · {vnd(overdue.sum)}
            </strong>
            <small>Hệ thống nhắc mỗi ngày cho tới khi được ghi nhận là Đã trả.</small>
          </p>
        </div>
      )}

      <ErrorStrip error={error} onRetry={load} />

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
                <th style={{ textAlign: 'right' }}>PHIÊN × ĐƠN GIÁ</th>
                <th style={{ textAlign: 'right' }}>SỐ TIỀN</th>
                <th>HẠN TRẢ</th>
                <th>TRẠNG THÁI</th>
                <th style={{ textAlign: 'right' }}>THAO TÁC</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={7}>
                    <div className="empty" style={{ height: 'auto', padding: 28 }}>
                      <strong>{data ? 'Không có khoản chi trả nào' : 'Đang tải…'}</strong>
                      {data && <span>Kỳ được chốt tự động vào ngày 01 cho các dược sĩ có phiên tính tiền.</span>}
                    </div>
                  </td>
                </tr>
              ) : (
                rows.map((p) => {
                  const late = p.display_status === 'OVERDUE'
                  return (
                    <tr key={p.id} style={late ? { background: 'var(--redp)' } : undefined}>
                      <td>
                        <strong>DS. {p.pharmacist?.full_name || '—'}</strong>
                        <small className="block">{p.pharmacist?.email}</small>
                      </td>
                      <td>{monthLabel(p.period)}</td>
                      <td style={{ textAlign: 'right' }}>
                        {p.payable_calls} × {vnd(p.rate_vnd)}
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <strong className={late ? 'red-text' : ''}>{vnd(p.amount_vnd)}</strong>
                      </td>
                      <td className={late ? 'red-text' : ''}>{day(p.due_date)}</td>
                      <td>
                        <Status value={p.display_status} payout />
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <button type="button" className="link green" onClick={() => open(p.id)}>
                          {p.status === 'PAID' ? 'Chi tiết' : 'Chi trả'}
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
              <button type="button" className="btn" disabled={saving || !bank} onClick={approve}>
                Duyệt bảng lương
              </button>
            ) : detail.status === 'PAID' ? null : (
              <button type="button" className="btn" disabled={!bank} onClick={() => setConfirming(true)}>
                <Check className="icon-sm" aria-hidden="true" /> Ghi nhận đã trả
              </button>
            )
          }
        >
          <Rows
            rows={[
              ['Phiên tính tiền', `${detail.payable_calls} phiên`],
              ['Đơn giá (lúc chốt)', `${vnd(detail.rate_vnd)} / phiên`],
              ['Số tiền', <strong key="a">{vnd(detail.amount_vnd)}</strong>],
              ['Hạn trả', day(detail.due_date)],
              ['Trạng thái', <Status key="s" value={detail.display_status} payout />],
              detail.status === 'PAID' ? ['Đã trả lúc', dateTime(detail.paid_at)] : null,
              detail.status === 'PAID' ? ['Người ghi nhận', detail.recordedByName] : null,
            ]}
          />

          <div className="kicker">{detail.status === 'PAID' ? 'ĐÃ CHUYỂN VÀO' : 'TÀI KHOẢN ĐÃ XÁC MINH'}</div>
          {detail.status === 'PAID' && snapshot ? (
            <Rows
              rows={[
                ['Ngân hàng', snapshot.bank_name],
                ['Số tài khoản', snapshot.account_number],
                ['Chủ tài khoản', snapshot.account_holder_name],
              ]}
            />
          ) : bank ? (
            <>
              <Rows
                rows={[
                  ['Ngân hàng', bank.bank_name],
                  ['Số tài khoản', bank.account_number],
                  ['Chủ tài khoản', bank.account_holder_name],
                  ['Xác minh lúc', dateTime(bank.verified_at)],
                ]}
              />
              {qr && (
                <img
                  src={qr}
                  alt={`Mã VietQR chuyển ${vnd(detail.amount_vnd)}`}
                  style={{ width: 220, display: 'block', margin: '0 auto 12px' }}
                />
              )}
            </>
          ) : (
            <p className="red-text" style={{ fontSize: 13 }}>
              Dược sĩ chưa có tài khoản nhận tiền đã xác minh. Duyệt đề nghị đổi tài khoản trước khi chi trả.
            </p>
          )}

          <div className="kicker" style={{ marginTop: 10 }}>
            PHIÊN TÍNH TIỀN ({detail.calls?.length ?? 0})
          </div>
          <div className="table-wrap" style={{ marginTop: 8 }}>
            <table>
              <tbody>
                {(detail.calls || []).map((c) => (
                  <tr key={c.call_id}>
                    <td>{dateTime(c.ended_at)}</td>
                    <td>{c.type === 'VIDEO' ? 'Video' : 'Thoại'}</td>
                    <td style={{ textAlign: 'right' }}>
                      {Math.floor(c.connected_seconds / 60)} phút {c.connected_seconds % 60} giây
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Drawer>
      )}

      {confirming && detail && (
        <div className="backdrop" style={{ zIndex: 1100 }} onMouseDown={() => !saving && setConfirming(false)}>
          <div className="modal" onMouseDown={(e) => e.stopPropagation()}>
            <div className="modal-icon red">
              <AlertTriangle />
            </div>
            <h2 style={{ fontSize: 22 }}>Ghi nhận đã trả?</h2>
            <p>
              Bạn đã chuyển <strong>{vnd(detail.amount_vnd)}</strong> vào tài khoản {bank?.bank_name} ·{' '}
              {bank?.account_number} của DS. {detail.pharmacist?.full_name}? Thao tác chỉ làm một lần và không sửa được.
            </p>
            <div>
              <button type="button" className="btn secondary" disabled={saving} onClick={() => setConfirming(false)}>
                Huỷ
              </button>
              <button type="button" className="btn" disabled={saving} onClick={record}>
                {saving ? 'Đang ghi nhận…' : 'Đã chuyển, ghi nhận'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
