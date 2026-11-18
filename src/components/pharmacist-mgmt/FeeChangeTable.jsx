import { Check, Stethoscope, X } from 'lucide-react'
import { vndText } from '../../services/api'
import { EmptyRow, Person } from '../finance/financeUi'
import { dateTime } from '../finance/finance'

const STATUS_META = {
  PENDING: { label: 'Chờ duyệt', tone: 'warn' },
  APPROVED: { label: 'Đã duyệt', tone: 'ok' },
  REJECTED: { label: 'Từ chối', tone: 'danger' },
}

export default function FeeChangeTable({ items = [], onApprove, onReject }) {
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th style={{ width: '21%' }}>DƯỢC SĨ</th>
            <th style={{ width: '18%' }}>GIÁ HIỆN TẠI → ĐỀ NGHỊ</th>
            <th style={{ width: '21%' }}>LÝ DO ĐỀ NGHỊ</th>
            <th style={{ width: '14%' }}>HIỆU SUẤT</th>
            <th style={{ width: '13%' }}>NGÀY GỬI</th>
            <th style={{ width: '13%', textAlign: 'right' }}>THAO TÁC</th>
          </tr>
        </thead>
        <tbody>
          {items.length === 0 ? (
            <EmptyRow
              colSpan={6}
              icon={Stethoscope}
              title="Không có đề nghị đổi giá"
              text="Chưa có yêu cầu thay đổi phí tư vấn nào ở trạng thái này."
            />
          ) : (
            items.map((r) => {
              const pct = Number(r.changePercent ?? 0)
              const pctText = `${pct > 0 ? '+' : ''}${pct}%`
              const st = STATUS_META[r.status] || { label: r.status || '—', tone: 'neutral' }
              return (
                <tr key={r.id}>
                  <td>
                    <Person
                      name={r.pharmacist?.fullName}
                      sub={`${r.pharmacist?.daysOnPlatform ?? 0} ngày hoạt động`}
                      prefix="DS. "
                    />
                  </td>
                  <td className="ut-cell-text" style={{ whiteSpace: 'nowrap' }}>
                    <span style={{ color: 'var(--muted)' }}>{vndText(r.currentFeeVnd)}</span>
                    {' → '}
                    <strong style={{ color: 'var(--forest)', fontWeight: 600 }}>
                      {vndText(r.requestedFeeVnd)}
                    </strong>
                    <small className="block" style={{ color: 'var(--muted)', fontSize: 11.5 }}>
                      Biến động: {pctText}
                    </small>
                  </td>
                  <td className="ut-cell-text" title={r.reason || ''}>
                    {r.reason || '—'}
                  </td>
                  <td className="ut-cell-text">
                    <span>{r.pharmacist?.completedSessions ?? 0} phiên hoàn thành</span>
                    <small className="block" style={{ color: 'var(--muted)', fontSize: 11.5 }}>
                      Đánh giá: {Number(r.pharmacist?.ratingAvg ?? 0).toFixed(1)}/5 ({r.pharmacist?.ratingCount ?? 0})
                    </small>
                  </td>
                  <td className="ut-cell-muted">{dateTime(r.createdAt)}</td>
                  <td style={{ textAlign: 'right' }}>
                    {r.status === 'PENDING' ? (
                      <div
                        className="ut-actions"
                        style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 6 }}
                      >
                        <button type="button" className="ut-act" onClick={() => onApprove(r)}>
                          <Check aria-hidden="true" /> Duyệt
                        </button>
                        <button type="button" className="ut-act danger" onClick={() => onReject(r)}>
                          <X aria-hidden="true" /> Từ chối
                        </button>
                      </div>
                    ) : (
                      <span className={`ut-state ${st.tone}`} title={r.adminReason || ''}>
                        {st.label}
                      </span>
                    )}
                  </td>
                </tr>
              )
            })
          )}
        </tbody>
      </table>
    </div>
  )
}
