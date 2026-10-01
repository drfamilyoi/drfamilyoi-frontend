import { useState } from 'react'
import {
  Award,
  Building2,
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  Eye,
  FileCheck,
  Mail,
  ShieldCheck,
  XCircle,
} from 'lucide-react'
import {
  fmtDate,
  getAppBank,
  getAppDocuments,
  getAppEmail,
  getAppExperience,
  getAppLicenceIssuer,
  getAppLicenceNumber,
  getAppName,
  getAppSpecialties,
  getStatusMeta,
  getAppWorkplace,
  initials,
} from './approvalUtils'

export default function ApprovalDetail({
  selected,
  filter,
  onOpenDoc,
  onOpenReviewModal,
}) {
  const [copied, setCopied] = useState(false)

  const handleCopyLicence = (licenceNum) => {
    if (!licenceNum || licenceNum === '—') return
    navigator.clipboard?.writeText(licenceNum)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  if (!selected) {
    return (
      <section className="pa-detail-card">
        <div className="empty" style={{ minHeight: 440 }}>
          <ShieldCheck style={{ width: 44, height: 44, color: 'var(--line)' }} />
          <p style={{ fontSize: 15, fontWeight: 500, color: 'var(--forest)', margin: '10px 0 4px' }}>
            {filter === 'ALL'
              ? 'Chọn dược sĩ để xem chi tiết'
              : `Không có hồ sơ nào ở trạng thái ${getStatusMeta(filter).label}`}
          </p>
          <small style={{ color: 'var(--muted)' }}>
            {filter === 'PENDING'
              ? 'Hiện không có đơn đăng ký dược sĩ mới đang chờ thẩm định.'
              : filter === 'REJECTED'
              ? 'Không có đơn nào trong danh sách bị từ chối.'
              : 'Bấm vào một hồ sơ từ danh sách bên trái để đối soát.'}
          </small>
        </div>
      </section>
    )
  }

  const selName = getAppName(selected)
  const selEmail = getAppEmail(selected)
  const selLicence = getAppLicenceNumber(selected)
  const selIssuer = getAppLicenceIssuer(selected)
  const selYear = selected?.licence_year || '—'
  const selWorkplace = getAppWorkplace(selected)
  const selExp = getAppExperience(selected)
  const selSpecialties = getAppSpecialties(selected)
  const selBank = getAppBank(selected)
  const selDocs = getAppDocuments(selected)
  const selDate = fmtDate(selected.created_at || selected.submittedAt)
  const selMeta = getStatusMeta(selected.status)

  return (
    <section className="pa-detail-card">
      {/* Profile Header */}
      <div className="pa-hero">
        <div className="pa-hero-left">
          <div className="pa-hero-avatar" aria-hidden="true">
            {initials(selName)}
          </div>
          <div className="pa-hero-title">
            <h2>DS. {selName}</h2>
            <p className="pa-hero-sub">
              <Building2 style={{ width: 14, height: 14 }} />
              <span>{selWorkplace}</span>
              {selExp !== '—' && (
                <>
                  <span>•</span>
                  <span>{selExp}</span>
                </>
              )}
            </p>
            <div className="pa-hero-date">Nộp hồ sơ lúc {selDate}</div>
          </div>
        </div>

        {selMeta && (
          <span
            className={`status ${selMeta.cls}`}
            style={{
              fontSize: 12,
              padding: '5px 12px',
              background: 'var(--paper)',
              borderRadius: 20,
            }}
          >
            <i aria-hidden="true"></i> {selMeta.label}
          </span>
        )}
      </div>

      {/* Bento Grid: Verification & Contact/Payout */}
      <div className="pa-grid">
        {/* Box 1: Medical Practice Licence & Specialties */}
        <div className="pa-section-box">
          <div className="pa-box-title">
            <Award style={{ width: 15, height: 15 }} />
            <span>Chứng chỉ hành nghề y tế</span>
          </div>

          {/* Highlighted Licence Box with Quick Copy */}
          <div className="pa-cchn-badge">
            <div>
              <small style={{ display: 'block', fontSize: 10, color: 'var(--muted)', textTransform: 'uppercase' }}>
                Số CCHN
              </small>
              <span style={{ fontSize: 14, fontWeight: 500, color: 'var(--forest)' }}>
                {selLicence}
              </span>
            </div>
            {selLicence !== '—' && (
              <button
                type="button"
                className="pa-copy-btn"
                onClick={() => handleCopyLicence(selLicence)}
                title="Sao chép số CCHN để tra cứu"
              >
                {copied ? <Check style={{ width: 13, height: 13, color: '#39713b' }} /> : <Copy style={{ width: 13, height: 13 }} />}
                <span>{copied ? 'Đã chép' : 'Sao chép'}</span>
              </button>
            )}
          </div>

          <div className="pa-kv-list">
            <div className="pa-kv-item">
              <span className="pa-kv-label">Cơ quan cấp:</span>
              <span className="pa-kv-value">{selIssuer}</span>
            </div>
            {selYear !== '—' && (
              <div className="pa-kv-item">
                <span className="pa-kv-label">Năm cấp:</span>
                <span className="pa-kv-value">{selYear}</span>
              </div>
            )}
            <div style={{ marginTop: 4 }}>
              <span className="pa-kv-label" style={{ display: 'block', marginBottom: 4 }}>
                Chuyên môn:
              </span>
              {selSpecialties.length > 0 ? (
                <div className="pa-pill-wrap">
                  {selSpecialties.map((s, i) => (
                    <span key={i} className="pa-pill">
                      {s}
                    </span>
                  ))}
                </div>
              ) : (
                <span className="pa-kv-value">—</span>
              )}
            </div>
          </div>
        </div>

        {/* Box 2: Contact & Settlement Account */}
        <div className="pa-section-box">
          <div className="pa-box-title">
            <CreditCard style={{ width: 15, height: 15 }} />
            <span>Liên hệ & Nhận thù lao</span>
          </div>

          <div className="pa-kv-list" style={{ marginBottom: 12 }}>
            <div className="pa-kv-item">
              <span className="pa-kv-label">Email tài khoản:</span>
              <span className="pa-kv-value" style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                <Mail style={{ width: 13, height: 13, color: 'var(--muted)' }} />
                {selEmail}
              </span>
            </div>
          </div>

          {/* Bank Details Card */}
          <div className="pa-bank-card">
            <div className="pa-bank-head">
              <span style={{ fontSize: 11, fontWeight: 500, color: 'var(--forest)' }}>
                {selBank.bankName}
              </span>
              <small style={{ fontSize: 10, color: 'var(--muted)', textTransform: 'uppercase' }}>
                Tài khoản chính
              </small>
            </div>
            <div className="pa-bank-num">{selBank.accountNumber}</div>
            <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 4 }}>
              Chủ tài khoản: <span style={{ color: 'var(--ink)' }}>{selBank.accountHolder}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Documents Visual Gallery */}
      <div className="pa-docs-section">
        <div className="pa-box-title" style={{ marginBottom: 8 }}>
          <FileCheck style={{ width: 15, height: 15 }} />
          <span>Hồ sơ thẩm định & Tệp đính kèm ({selDocs.length})</span>
        </div>

        {selDocs.length === 0 ? (
          <div
            style={{
              padding: '16px',
              background: 'var(--paper)',
              borderRadius: 8,
              fontSize: 12,
              color: 'var(--muted)',
              textAlign: 'center',
            }}
          >
            Chưa có tệp đính kèm nào được tải lên cho hồ sơ này.
          </div>
        ) : (
          <div className="pa-doc-cards">
            {selDocs.map((doc, idx) => (
              <div
                key={idx}
                className="pa-doc-card-modern"
                onClick={() => onOpenDoc(doc)}
                title="Bấm để xem ảnh tài liệu"
              >
                <div className="pa-doc-card-info">
                  <div className="pa-doc-card-icon">
                    <FileCheck style={{ width: 16, height: 16 }} />
                  </div>
                  <div className="pa-doc-card-text">
                    <span style={{ display: 'block', fontSize: 12, fontWeight: 500, color: 'var(--ink)' }}>
                      {doc.title}
                    </span>
                    <span>{doc.tag}</span>
                  </div>
                </div>
                <button
                  type="button"
                  className="btn secondary"
                  style={{
                    padding: '4px 8px',
                    fontSize: 11,
                    height: 28,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 4,
                  }}
                  onClick={(e) => {
                    e.stopPropagation()
                    onOpenDoc(doc)
                  }}
                >
                  <Eye style={{ width: 12, height: 12 }} /> Xem
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Action Bar */}
      <div className="pa-action-bar">
        {selected.status === 'APPROVED' && (
          <>
            <div className="pa-status-callout approved">
              <CheckCircle2 style={{ width: 15, height: 15 }} />
              <span>Hồ sơ đã được phê duyệt hợp lệ. Dược sĩ đã được cấp quyền tư vấn.</span>
            </div>
            <button
              type="button"
              className="btn secondary"
              style={{
                marginLeft: 'auto',
                color: 'var(--red)',
                borderColor: '#e3c5c3',
                fontSize: 12,
                height: 34,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
              }}
              onClick={() => onOpenReviewModal({ approve: false, notes: '' })}
              title="Chuyển trạng thái hồ sơ sang từ chối"
            >
              <XCircle style={{ width: 14, height: 14 }} /> Thu hồi / Từ chối hồ sơ
            </button>
          </>
        )}

        {selected.status === 'REJECTED' && (
          <>
            <div className="pa-status-callout rejected">
              <XCircle style={{ width: 15, height: 15 }} />
              <span>Hồ sơ này đã bị từ chối phê duyệt.</span>
            </div>
            <button
              type="button"
              className="btn secondary"
              style={{
                marginLeft: 'auto',
                color: '#39713b',
                borderColor: '#bbd0b9',
                fontSize: 12,
                height: 34,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
              }}
              onClick={() =>
                onOpenReviewModal({
                  approve: true,
                  notes: 'Đã xác thực lại và chấp thuận hồ sơ.',
                })
              }
              title="Phê duyệt lại hồ sơ này"
            >
              <CheckCircle2 style={{ width: 14, height: 14 }} /> Phê duyệt lại hồ sơ
            </button>
          </>
        )}

        {selected.status === 'PENDING' && (
          <>
            <span style={{ fontSize: 12, color: 'var(--muted)' }}>
              Vui lòng đối chiếu kỹ CCHN và giấy tờ trước khi phê duyệt.
            </span>
            <div style={{ display: 'flex', gap: 10, marginLeft: 'auto' }}>
              <button
                type="button"
                className="btn secondary"
                style={{ color: 'var(--red)', borderColor: '#e3c5c3' }}
                onClick={() => onOpenReviewModal({ approve: false, notes: '' })}
              >
                <XCircle className="icon-sm" aria-hidden="true" /> Từ chối
              </button>
              <button
                type="button"
                className="btn"
                style={{ background: '#39713b', borderColor: '#39713b', color: '#fff' }}
                onClick={() =>
                  onOpenReviewModal({
                    approve: true,
                    notes: 'Hồ sơ hợp lệ, đã xác thực CCHN.',
                  })
                }
              >
                <CheckCircle2 className="icon-sm" aria-hidden="true" /> Phê duyệt hồ sơ
              </button>
            </div>
          </>
        )}
      </div>
    </section>
  )
}
