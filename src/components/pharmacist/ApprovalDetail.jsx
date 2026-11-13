import { useState } from 'react'
import {
  AlertCircle,
  Award,
  Building2,
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  Eye,
  FileCheck,
  FileEdit,
  Mail,
  ShieldCheck,
  XCircle,
} from 'lucide-react'
import { vndText } from '../../services/api'
import DocThumb from './DocThumb'
import PrecheckPanel from './PrecheckPanel'
import {
  canApprove,
  fmtDate,
  fmtDateOnly,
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
  acknowledged,
  onAcknowledge,
  rechecking,
  onRecheck,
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
              {selected?.proposed_fee_vnd && (
                <>
                  <span>•</span>
                  <span>
                    Giá đề xuất: {vndText(selected.proposed_fee_vnd)} (dược sĩ nhận{' '}
                    {vndText(Math.round(selected.proposed_fee_vnd * 0.7))})
                  </span>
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
            {selected?.licence_issued_on ? (
              <div className="pa-kv-item">
                <span className="pa-kv-label">Ngày cấp CCHN:</span>
                <span className="pa-kv-value">{fmtDateOnly(selected.licence_issued_on)}</span>
              </div>
            ) : selYear !== '—' ? (
              <div className="pa-kv-item">
                <span className="pa-kv-label">Năm cấp:</span>
                <span className="pa-kv-value">{selYear}</span>
              </div>
            ) : (
              <div className="pa-kv-item">
                <span className="pa-kv-label">Ngày cấp CCHN:</span>
                <span className="pa-kv-value">-</span>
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

      <PrecheckPanel
        app={selected}
        rechecking={rechecking}
        onRecheck={onRecheck}
        acknowledged={acknowledged}
        onAcknowledge={onAcknowledge}
      />

      {/* Documents Visual Gallery */}
      <div className="pa-docs-section">
        <div className="pa-box-title" style={{ marginBottom: 8 }}>
          <FileCheck style={{ width: 15, height: 15 }} />
          <span>Hồ sơ thẩm định & Tệp đính kèm ({selDocs.filter((d) => d.path).length})</span>
        </div>

        <div className="pa-doc-cards">
          {selDocs.map((doc, idx) => (
            <div
              key={idx}
              className="pa-doc-card-modern"
              onClick={() => doc.path && onOpenDoc(doc)}
              style={doc.path ? undefined : { cursor: 'default' }}
              title={doc.path ? 'Bấm để xem ảnh tài liệu' : 'Chưa tải lên'}
            >
              <div className="pa-doc-card-info">
                <DocThumb key={doc.path || doc.title} path={doc.path} />
                <div className="pa-doc-card-text">
                  <span style={{ display: 'block', fontSize: 12, fontWeight: 500, color: 'var(--ink)' }}>
                    {doc.title}
                  </span>
                  <span>{doc.tag}</span>
                </div>
              </div>
              {doc.path && (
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
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Action Bar */}
      <div className="pa-action-bar">
        {selected.status === 'APPROVED' && (
          <div
            className="pa-status-callout approved"
            style={{
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 8,
              padding: '10px 14px',
            }}
          >
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
              <CheckCircle2 style={{ width: 16, height: 16, flexShrink: 0 }} />
              <span style={{ fontWeight: 500 }}>
                Hồ sơ đã được phê duyệt hợp lệ. Dược sĩ đã được cấp quyền tư vấn.
              </span>
            </div>
            {(selected.reviewed_at || selected.approved_at || selected.updated_at || selected.created_at) && (
              <span
                style={{
                  fontSize: 12,
                  color: '#2e5b30',
                  opacity: 0.9,
                  fontWeight: 500,
                  background: 'rgba(255,255,255,0.6)',
                  padding: '3px 8px',
                  borderRadius: 4,
                }}
              >
                Thời gian duyệt: {fmtDate(selected.reviewed_at || selected.approved_at || selected.updated_at || selected.created_at)}
              </span>
            )}
          </div>
        )}

        {selected.status === 'CHANGES_REQUESTED' && (
          <div
            className="pa-status-callout changes"
            style={{
              width: '100%',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'flex-start',
              gap: 6,
              padding: '12px 16px',
            }}
          >
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
              <AlertCircle style={{ width: 16, height: 16, color: '#b45309', flexShrink: 0 }} />
              <strong style={{ color: '#92400e', fontWeight: 600 }}>
                Hồ sơ đang chờ Dược sĩ cập nhật bổ sung thông tin.
              </strong>
            </div>
            {selected.rejection_reason && (
              <span style={{ fontSize: 12.5, color: '#78350f', paddingLeft: 24, lineHeight: 1.4 }}>
                Nội dung yêu cầu: <em>"{selected.rejection_reason}"</em>
              </span>
            )}
            {(selected.reviewed_at || selected.updated_at) && (
              <span style={{ fontSize: 11.5, color: '#92400e', paddingLeft: 24, opacity: 0.85 }}>
                Gửi yêu cầu lúc: {fmtDate(selected.reviewed_at || selected.updated_at)}
              </span>
            )}
          </div>
        )}

        {selected.status === 'REJECTED' && (
          <div
            className="pa-status-callout rejected"
            style={{
              width: '100%',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'flex-start',
              gap: 6,
              padding: '12px 16px',
            }}
          >
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
              <XCircle style={{ width: 16, height: 16, flexShrink: 0 }} />
              <strong style={{ color: '#991b1b', fontWeight: 600 }}>
                Hồ sơ này đã bị từ chối phê duyệt.
              </strong>
            </div>
            {selected.rejection_reason && (
              <span style={{ fontSize: 12.5, color: '#991b1b', paddingLeft: 24, lineHeight: 1.4 }}>
                Lý do từ chối: <em>"{selected.rejection_reason}"</em>
              </span>
            )}
            {(selected.reviewed_at || selected.updated_at) && (
              <span style={{ fontSize: 11.5, color: '#991b1b', paddingLeft: 24, opacity: 0.85 }}>
                Thời gian từ chối: {fmtDate(selected.reviewed_at || selected.updated_at)}
              </span>
            )}
          </div>
        )}

        {selected.status === 'PENDING' && (
          <>
            <span style={{ fontSize: 12, color: 'var(--muted)' }}>
              Vui lòng đối chiếu kỹ CCHN và giấy tờ trước khi phê duyệt.
            </span>
            <div style={{ display: 'flex', gap: 8, marginLeft: 'auto', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn secondary"
                style={{ color: 'var(--red)', borderColor: '#e3c5c3' }}
                onClick={() => onOpenReviewModal({ action: 'reject', approve: false, notes: '' })}
              >
                <XCircle className="icon-sm" aria-hidden="true" /> Từ chối
              </button>
              <button
                type="button"
                className="btn secondary"
                style={{
                  color: '#b45309',
                  borderColor: '#fde68a',
                  background: '#fffbeb',
                }}
                onClick={() => onOpenReviewModal({ action: 'changes_requested', notes: '' })}
              >
                <FileEdit className="icon-sm" aria-hidden="true" /> Yêu cầu bổ sung
              </button>
              <button
                type="button"
                className="btn"
                style={{ background: '#39713b', borderColor: '#39713b', color: '#fff' }}
                disabled={rechecking || !canApprove(selected, acknowledged)}
                title={
                  rechecking
                    ? 'Đang kiểm tra lại…'
                    : canApprove(selected, acknowledged)
                    ? undefined
                    : selected.precheck_status === 'NEEDS_REVIEW'
                      ? 'Tích ô đã tự đối chiếu ở phần Kiểm tra tự động trước khi duyệt'
                      : 'Chỉ duyệt được khi hồ sơ đạt kiểm tra tự động'
                }
                onClick={() =>
                  onOpenReviewModal({
                    action: 'approve',
                    approve: true,
                    acknowledged,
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
