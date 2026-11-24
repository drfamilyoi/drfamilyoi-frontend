import { useEffect, useState } from 'react'
import { AlertCircle, Check, CheckCircle2, Copy, FileEdit, XCircle } from 'lucide-react'
import { getConsultationPricing, vndText } from '../../services/api'
import DocThumb from './DocThumb'
import PrecheckPanel from './PrecheckPanel'
import {
  canApprove,
  countMissingDocs,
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
  getAppWorkplace,
  getStatusMeta,
  initials,
} from './approvalUtils'

function Kv({ label, children, mono = false }) {
  return (
    <div className="pa-kv">
      <dt>{label}</dt>
      <dd className={mono ? 'mono' : undefined}>{children || '—'}</dd>
    </div>
  )
}

function CopyValue({ value, label }) {
  const [copied, setCopied] = useState(false)
  if (!value || value === '—') return <span>—</span>
  const handleCopy = () => {
    navigator.clipboard?.writeText(value)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }
  return (
    <span className="pa-copy-value">
      <span>{value}</span>
      <button type="button" className="pa-icon-btn" onClick={handleCopy} title={`Sao chép ${label}`} aria-label={`Sao chép ${label}`}>
        {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
      </button>
    </span>
  )
}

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
  // Hoa hồng nền tảng thực tế (platform_settings) để tính tiền dược sĩ nhận; chưa tải được thì không suy đoán.
  const [commissionRate, setCommissionRate] = useState(null)
  useEffect(() => {
    let live = true
    getConsultationPricing()
      .then((p) => {
        const rate = Number(p?.commissionRate)
        if (live && Number.isFinite(rate)) setCommissionRate(rate)
      })
      .catch(() => {})
    return () => {
      live = false
    }
  }, [])

  if (!selected) {
    return (
      <section className="pa-detail-card">
        <div className="pa-empty">
          <p className="pa-empty-title">
            {filter === 'ALL'
              ? 'Chọn một hồ sơ để xem chi tiết'
              : `Không có hồ sơ nào ở trạng thái ${getStatusMeta(filter).label}`}
          </p>
          <p className="pa-empty-sub">
            {filter === 'PENDING'
              ? 'Hiện không có đơn đăng ký dược sĩ mới đang chờ thẩm định.'
              : filter === 'REJECTED'
              ? 'Không có đơn nào trong danh sách bị từ chối.'
              : 'Bấm vào một hồ sơ trong danh sách bên trái để đối soát.'}
          </p>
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
  // Mã QR nhận thanh toán (nếu dược sĩ đã tải lên) hiển thị cùng các tệp đính kèm để Admin đối chiếu.
  const docsWithQr = selBank.qrPath
    ? [...selDocs, { title: 'Mã QR nhận thanh toán', tag: 'Thanh toán', path: selBank.qrPath }]
    : selDocs
  const selDate = fmtDate(selected.created_at || selected.submittedAt)
  const selMeta = getStatusMeta(selected.status)
  const isPending = selected.status === 'PENDING'

  // Tóm tắt các vấn đề cần xem trước khi quyết định.
  const precheckDone = ['PASSED', 'NEEDS_REVIEW', 'FAILED'].includes(selected.precheck_status)
  const failedChecks = (selected.precheck_detail?.checks || []).filter((c) => c.status !== 'PASSED')
  const missingDocs = countMissingDocs(selected)
  const issueCount = failedChecks.length + missingDocs
  const issueParts = []
  if (failedChecks.length > 0) issueParts.push(`${failedChecks.length} mục kiểm tra chưa đạt`)
  if (missingDocs > 0) issueParts.push(`${missingDocs} tệp còn thiếu`)

  let summaryTone = 'neutral'
  let summaryText = 'Đang chờ kết quả kiểm tra tự động.'
  if (precheckDone && issueCount > 0) {
    summaryTone = 'warn'
    summaryText = `${issueCount} vấn đề cần xem trước khi quyết định: ${issueParts.join(', ')}.`
  } else if (precheckDone) {
    summaryTone = 'ok'
    summaryText = 'Hồ sơ đạt tất cả kiểm tra tự động và đủ tệp bắt buộc.'
  }

  const reviewedAt = selected.reviewed_at || selected.approved_at || selected.updated_at || selected.created_at

  return (
    <section className="pa-detail-card">
      {/* Thanh quyết định — dính trên cùng khi cuộn */}
      <div className="pa-decision">
        <div className="pa-decision-main">
          <div className="pa-avatar" aria-hidden="true">
            {initials(selName)}
          </div>
          <div className="pa-decision-text">
            <div className="pa-decision-title">
              <h2>DS. {selName}</h2>
              {selMeta && (
                <span className={`status ${selMeta.cls}`}>
                  <i aria-hidden="true"></i> {selMeta.label}
                </span>
              )}
            </div>
            <p className="pa-decision-sub">
              {[selWorkplace !== '—' ? selWorkplace : null, selExp !== '—' ? selExp : null]
                .filter(Boolean)
                .join(' · ')}
            </p>
          </div>
        </div>

        {isPending && (
          <div className="pa-decision-actions">
            <button
              type="button"
              className="btn secondary pa-btn-danger"
              onClick={() => onOpenReviewModal({ action: 'reject', approve: false, notes: '' })}
            >
              <XCircle className="icon-sm" aria-hidden="true" /> Từ chối
            </button>
            <button
              type="button"
              className="btn secondary"
              onClick={() => onOpenReviewModal({ action: 'changes_requested', notes: '' })}
            >
              <FileEdit className="icon-sm" aria-hidden="true" /> Yêu cầu bổ sung
            </button>
            <button
              type="button"
              className="btn"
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
              <CheckCircle2 className="icon-sm" aria-hidden="true" /> Phê duyệt
            </button>
          </div>
        )}
      </div>

      {isPending && <p className={`pa-summary ${summaryTone}`}>{summaryText}</p>}

      {/* Trạng thái đã xử lý */}
      {selected.status === 'APPROVED' && (
        <div className="pa-status-callout approved">
          <CheckCircle2 aria-hidden="true" />
          <div>
            <strong>Hồ sơ đã được phê duyệt. Dược sĩ đã được cấp quyền tư vấn.</strong>
            {reviewedAt && <span>Thời gian duyệt: {fmtDate(reviewedAt)}</span>}
          </div>
        </div>
      )}
      {selected.status === 'CHANGES_REQUESTED' && (
        <div className="pa-status-callout changes">
          <AlertCircle aria-hidden="true" />
          <div>
            <strong>Hồ sơ đang chờ dược sĩ cập nhật bổ sung thông tin.</strong>
            {selected.rejection_reason && <span>Nội dung yêu cầu: “{selected.rejection_reason}”</span>}
            {(selected.reviewed_at || selected.updated_at) && (
              <span>Gửi yêu cầu lúc: {fmtDate(selected.reviewed_at || selected.updated_at)}</span>
            )}
          </div>
        </div>
      )}
      {selected.status === 'REJECTED' && (
        <div className="pa-status-callout rejected">
          <XCircle aria-hidden="true" />
          <div>
            <strong>Hồ sơ này đã bị từ chối phê duyệt.</strong>
            {selected.rejection_reason && <span>Lý do từ chối: “{selected.rejection_reason}”</span>}
            {(selected.reviewed_at || selected.updated_at) && (
              <span>Thời gian từ chối: {fmtDate(selected.reviewed_at || selected.updated_at)}</span>
            )}
          </div>
        </div>
      )}

      <PrecheckPanel
        app={selected}
        rechecking={rechecking}
        onRecheck={onRecheck}
        acknowledged={acknowledged}
        onAcknowledge={onAcknowledge}
      />

      <section className="pa-section" aria-label="Nhà thuốc">
        <div className="pa-section-head"><h3>Nhà thuốc</h3></div>
        <dl className="pa-kv-list">
          <Kv label="Tên nhà thuốc">{selected.pharmacy_name || selected.workplace}</Kv>
          <Kv label="Địa chỉ">{selected.pharmacy_address}</Kv>
          <Kv label="Số điện thoại">{selected.pharmacy_phone}</Kv>
          <Kv label="Số GPP">{selected.pharmacy_gpp_number}</Kv>
          <Kv label="Logo">
            {selected.pharmacy_logo_path && (
              <DocThumb key={selected.pharmacy_logo_path} path={selected.pharmacy_logo_path} />
            )}
          </Kv>
        </dl>
      </section>

      {/* Thông tin hành nghề & liên hệ — hai cột phẳng */}
      <div className="pa-info-grid">
        <section className="pa-section" aria-label="Thông tin hành nghề">
          <div className="pa-section-head">
            <h3>Thông tin hành nghề</h3>
          </div>
          <dl className="pa-kv-list">
            <Kv label="Số CCHN" mono>
              <CopyValue value={selLicence} label="số CCHN" />
            </Kv>
            <Kv label="Cơ quan cấp">{selIssuer}</Kv>
            {selected?.licence_issued_on ? (
              <Kv label="Ngày cấp">{fmtDateOnly(selected.licence_issued_on)}</Kv>
            ) : (
              <Kv label="Năm cấp">{selYear !== '—' ? selYear : null}</Kv>
            )}
            <Kv label="Chuyên môn">
              {selSpecialties.length > 0 ? (
                <span className="pa-chip-wrap">
                  {selSpecialties.map((s, i) => (
                    <span key={i} className="pa-chip">
                      {s}
                    </span>
                  ))}
                </span>
              ) : null}
            </Kv>
            <Kv label="Nộp hồ sơ lúc">{selDate}</Kv>
          </dl>
        </section>

        <section className="pa-section" aria-label="Liên hệ và nhận thù lao">
          <div className="pa-section-head">
            <h3>Liên hệ &amp; nhận thù lao</h3>
          </div>
          <dl className="pa-kv-list">
            <Kv label="Email tài khoản">{selEmail}</Kv>
            {selected?.proposed_fee_vnd ? (
              <Kv label="Giá đề xuất">
                {vndText(selected.proposed_fee_vnd)}
                {commissionRate != null && (
                  <>
                    {' '}
                    (dược sĩ nhận{' '}
                    {vndText(Math.round(selected.proposed_fee_vnd * (1 - commissionRate)))}, hoa hồng{' '}
                    {Math.round(commissionRate * 1000) / 10}%)
                  </>
                )}
              </Kv>
            ) : null}
            <Kv label="Ngân hàng">{selBank.bankName}</Kv>
            <Kv label="Số tài khoản" mono>
              <CopyValue value={selBank.accountNumber} label="số tài khoản" />
            </Kv>
            <Kv label="Chủ tài khoản">{selBank.accountHolder}</Kv>
          </dl>
        </section>
      </div>

      {/* Hồ sơ đính kèm — lưới preview */}
      <section className="pa-section" aria-label="Hồ sơ đính kèm">
        <div className="pa-section-head">
          <h3>Hồ sơ đính kèm</h3>
          <span className="pa-section-count">
            {docsWithQr.filter((d) => d.path).length}/{docsWithQr.length} tệp đã nộp
          </span>
        </div>
        <div className="pa-doc-grid">
          {docsWithQr.map((doc, idx) => (
            <button
              key={idx}
              type="button"
              className={`pa-doc ${doc.path ? '' : 'missing'}`}
              onClick={() => doc.path && onOpenDoc(doc)}
              disabled={!doc.path}
              title={doc.path ? 'Bấm để xem tài liệu' : 'Chưa tải lên'}
            >
              <span className="pa-doc-meta">
                <span className="pa-doc-title">{doc.title}</span>
                <span className={`pa-doc-chip ${doc.path ? '' : 'missing'}`}>
                  {doc.path ? doc.tag : 'Thiếu'}
                </span>
              </span>
              <DocThumb key={doc.path || doc.title} path={doc.path} />
            </button>
          ))}
        </div>
      </section>
    </section>
  )
}
