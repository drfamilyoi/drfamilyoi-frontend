import { useState } from 'react'
import { Stethoscope } from 'lucide-react'
import { Link } from 'react-router-dom'
import { dateTime, vnd } from '../components/finance/finance'
import { StatusDot } from '../components/finance/financeUi'
import { PAGE_SIZE, PharmacyTable } from '../components/pharmacy/PharmacyUi'
import { usePharmacyData } from '../components/pharmacy/usePharmacyData'
import { getAdminConsultations, getPharmacists } from '../services/api'

const modes = { FREE: 'Miễn phí', PLAN: 'Theo gói', PAID: 'Trả phí' }
const statuses = { ACTIVE: 'Đang tư vấn', COMPLETED: 'Hoàn tất' }
const loadSessions = ({ status, mode, pharmacist, maxRating, page }) =>
  getAdminConsultations({ status, mode, pharmacist, maxRating, page, size: PAGE_SIZE })
const loadPharmacists = () => getPharmacists()

export default function ConsultationOperations({ reload }) {
  const [filters, setFilters] = useState({})
  const [page, setPage] = useState(0)
  const result = usePharmacyData(loadSessions, { ...filters, page, reload })
  const pharmacistResult = usePharmacyData(loadPharmacists, { reload })
  const pharmacistData = pharmacistResult.data
  const pharmacists = Array.isArray(pharmacistData) ? pharmacistData : pharmacistData?.data || []
  const change = (field) => (event) => {
    setFilters((previous) => ({ ...previous, [field]: event.target.value }))
    setPage(0)
  }

  return (
    <section className="panel pharmacy-list-panel" aria-label="Phiên tư vấn">
      <div className="toolbar pharmacy-filters">
        <label className="pharmacy-field">Trạng thái
          <select value={filters.status || ''} onChange={change('status')}>
            <option value="">Tất cả</option>
            {Object.entries(statuses).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
          </select>
        </label>
        <label className="pharmacy-field">Loại phiên
          <select value={filters.mode || ''} onChange={change('mode')}>
            <option value="">Tất cả</option>
            {Object.entries(modes).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
          </select>
        </label>
        <label className="pharmacy-field">Dược sĩ
          <select value={filters.pharmacist || ''} onChange={change('pharmacist')}>
            <option value="">{pharmacistResult.error ? 'Không tải được danh sách' : 'Tất cả'}</option>
            {pharmacists.map((person) => (
              <option key={person.id} value={person.id}>{person.full_name || person.email || person.id}</option>
            ))}
          </select>
        </label>
        <label className="pharmacy-field">Mức đánh giá
          <select value={filters.maxRating || ''} onChange={change('maxRating')}>
            <option value="">Tất cả</option><option value="2">Từ 1 đến 2 sao</option><option value="3">Từ 1 đến 3 sao</option>
          </select>
        </label>
      </div>
      <PharmacyTable
        headings={['Phiên', 'Người dùng', 'Dược sĩ', 'Trạng thái', 'Thanh toán', 'Đánh giá', 'Khiếu nại']}
        result={result} page={page} onPage={setPage} onRetry={() => setFilters((previous) => ({ ...previous, retry: (previous.retry || 0) + 1 }))}
        unit="phiên" emptyIcon={Stethoscope} emptyTitle="Không có phiên tư vấn phù hợp"
      >
        {result.data?.content?.map((session) => (
          <tr key={session.id}>
            <td><strong title={session.id}>{session.id.slice(0, 8)}</strong><div>{modes[session.consultation_mode] || '—'}</div><small>{dateTime(session.created_at)}</small></td>
            <td>{session.patient?.full_name || '—'}</td>
            <td>{session.pharmacist?.full_name || '—'}</td>
            <td>{statuses[session.status] || session.status}</td>
            <td>{session.payments?.length ? session.payments.map((payment) => (
              <div key={payment.id}>{payment.reference} · {vnd(payment.amount)} <StatusDot value={payment.status} /></div>
            )) : '—'}</td>
            <td>{session.rating ? <>{session.rating}/5{session.feedback && <div>{session.feedback}</div>}</> : '—'}</td>
            <td>{session.reports?.length ? session.reports.map((report) => (
              <div key={report.id}><Link to="/tickets" state={{ openId: report.id }}>{report.reference}</Link></div>
            )) : '—'}</td>
          </tr>
        ))}
      </PharmacyTable>
    </section>
  )
}
