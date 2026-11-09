import { AlertCircle, CheckCircle2, Clock, HelpCircle, XCircle } from 'lucide-react'
import { supabase } from '../../services/supabase'

/**
 * Tạo Signed URL tạm thời có chữ ký bảo mật từ Supabase Storage
 */
export async function getDocumentSignedUrl(path) {
  if (!path) return null
  const buckets = ['pharmacist-docs', 'certificates', 'applications', 'documents']
  for (const b of buckets) {
    try {
      const { data, error } = await supabase.storage.from(b).createSignedUrl(path, 3600)
      if (!error && data?.signedUrl) return data.signedUrl
    } catch {
      // try next bucket
    }
  }
  return null
}

export function getStatusMeta(status) {
  switch (status) {
    case 'PENDING':
      return { label: 'Chờ duyệt', cls: 'warning', Icon: Clock }
    case 'CHANGES_REQUESTED':
      return { label: 'Cần bổ sung', cls: 'changes', Icon: AlertCircle }
    case 'APPROVED':
      return { label: 'Đã duyệt', cls: 'positive', Icon: CheckCircle2 }
    case 'REJECTED':
      return { label: 'Từ chối', cls: 'danger', Icon: XCircle }
    default:
      return { label: status || 'Không rõ', cls: '', Icon: HelpCircle }
  }
}

export function fmtDate(iso) {
  if (!iso) return '—'
  const d = new Date(iso)
  if (isNaN(d.getTime())) return '—'
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

export function fmtDateOnly(iso) {
  if (!iso) return '-'
  const d = new Date(iso)
  if (isNaN(d.getTime())) return String(iso)
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`
}

export function fmtShortDate(iso) {
  if (!iso) return ''
  const d = new Date(iso)
  if (isNaN(d.getTime())) return ''
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`
}

export function initials(name) {
  if (!name || name === 'Chưa cập nhật') return 'DS'
  const parts = name.trim().split(/\s+/)
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

// ── Safe Field Accessors for Pharmacist Application ──────────────
export function getAppName(app) {
  return app?.users?.full_name || app?.fullName || app?.name || app?.username || 'Chưa cập nhật'
}

export function getAppEmail(app) {
  return app?.users?.email || app?.email || '—'
}

export function getAppLicenceNumber(app) {
  return app?.licence_number || app?.certificateNumber || app?.cchn || '—'
}

export function getAppLicenceIssuer(app) {
  return app?.licence_issuer || '—'
}

export function getAppWorkplace(app) {
  return app?.workplace || app?.university || '—'
}

export function getAppExperience(app) {
  if (app?.years_experience != null) {
    return `${app.years_experience} năm kinh nghiệm`
  }
  return app?.experience || '—'
}

export function getAppSpecialties(app) {
  if (Array.isArray(app?.specialties) && app.specialties.length > 0) {
    return app.specialties
  }
  if (app?.specialty) return [app.specialty]
  if (app?.degree) return [app.degree]
  return []
}

export function getAppBank(app) {
  return {
    bankName: app?.bank_name || '—',
    accountNumber: app?.account_number || app?.bankAccountNumber || '—',
    accountHolder: app?.account_holder_name || app?.bankAccountName || '—',
    qrPath: app?.payment_qr_path || app?.payoutQrPath || null,
  }
}

export function getAppDocuments(app) {
  const docs = []
  if (app?.certificate_path || app?.license_path) {
    docs.push({
      title: 'Chứng chỉ hành nghề (CCHN)',
      tag: 'Bắt buộc',
      path: app.certificate_path || app.license_path,
    })
  }
  if (Array.isArray(app?.id_document_paths)) {
    app.id_document_paths.forEach((p, idx) => {
      docs.push({
        title: idx === 0 ? 'Căn cước công dân (Mặt trước)' : idx === 1 ? 'Căn cước công dân (Mặt sau)' : `CCCD Đính kèm #${idx + 1}`,
        tag: 'Định danh',
        path: p,
      })
    })
  }
  if (Array.isArray(app?.extra_certificate_paths)) {
    app.extra_certificate_paths.forEach((p, idx) => {
      docs.push({
        title: `Chứng chỉ đào tạo / Bổ sung #${idx + 1}`,
        tag: 'Bổ sung',
        path: p,
      })
    })
  }
  return docs
}
