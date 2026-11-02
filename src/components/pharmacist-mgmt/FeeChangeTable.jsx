import { vndText } from '../../services/api'

const STATUS = { PENDING: 'Chờ duyệt', APPROVED: 'Đã duyệt', REJECTED: 'Từ chối' }

export default function FeeChangeTable({ items = [], onApprove, onReject }) {
  if (!items.length) return <p className="empty">Không có đề nghị nào.</p>
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Dược sĩ</th><th>Giá hiện tại → Giá đề nghị</th><th>Lý do</th><th>Thâm niên</th>
            <th>Phiên hoàn thành</th><th>Đánh giá TB</th><th>Ngày gửi</th><th>Thao tác</th>
          </tr>
        </thead>
        <tbody>
          {items.map((r) => (
            <tr key={r.id}>
              <td>{r.pharmacist?.fullName}</td>
              <td>
                {vndText(r.currentFeeVnd)} → <b>{vndText(r.requestedFeeVnd)}</b>{' '}
                ({r.changePercent > 0 ? '+' : ''}{r.changePercent}%)
              </td>
              <td style={{ maxWidth: 280 }}>{r.reason}</td>
              <td>{r.pharmacist?.daysOnPlatform} ngày</td>
              <td>{r.pharmacist?.completedSessions}</td>
              <td>{Number(r.pharmacist?.ratingAvg ?? 0).toFixed(1)} ({r.pharmacist?.ratingCount ?? 0})</td>
              <td>{new Date(r.createdAt).toLocaleDateString('vi-VN')}</td>
              <td>
                {r.status === 'PENDING' ? (
                  <div className="row-actions">
                    <button type="button" className="btn" onClick={() => onApprove(r)}>Duyệt</button>{' '}
                    <button type="button" className="btn secondary" onClick={() => onReject(r)}>Từ chối</button>
                  </div>
                ) : (
                  <span title={r.adminReason || ''}>{STATUS[r.status]}</span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
