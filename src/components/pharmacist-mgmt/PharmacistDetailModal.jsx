import { useEffect, useState } from 'react'
import {
  AlertCircle,
  AlertTriangle,
  Building2,
  CheckCircle2,
  Copy,
  CreditCard,
  ExternalLink,
  Eye,
  FileCheck,
  FileText,
  Loader2,
  Mail,
  Maximize2,
  Phone,
  RefreshCcw,
  ShieldAlert,
  ShieldCheck,
  Stethoscope,
  User,
  UserCheck,
  UserX,
  X,
} from 'lucide-react'
import {
  getFeeChangeRequests,
  getPharmacistApplications,
  getPharmacistDetail,
  setPharmacistYearsExperience,
  vndText,
} from '../../services/api'
import { getDocumentSignedUrl } from '../pharmacist/approvalUtils'
import PharmacistFlagPanel from './PharmacistFlagModal'

export function isExpired(val) {
  if (val === null || val === undefined || val === '') return false
  if (typeof val === 'boolean') return val
  if (typeof val === 'object' && val !== null) {
    if (val.expired !== undefined) return Boolean(val.expired)
    if (val.is_expired !== undefined) return Boolean(val.is_expired)
  }
  const d = new Date(val)
  if (!isNaN(d.getTime())) {
    return d.getTime() < Date.now()
  }
  return false
}

function formatDateOnly(iso) {
  if (!iso) return '—'
  const d = new Date(iso)
  if (isNaN(d.getTime())) return String(iso)
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`
}

function formatDate(iso) {
  if (!iso) return '—'
  const d = new Date(iso)
  if (isNaN(d.getTime())) return '—'
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

function formatDateTime(iso) {
  if (!iso) return '—'
  const d = new Date(iso)
  if (isNaN(d.getTime())) return '—'
  const p = (n) => String(n).padStart(2, '0')
  return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}`
}

function getInitials(name = '') {
  const parts = String(name).trim().split(/\s+/)
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

function HeroAvatar({ src, name }) {
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    setFailed(false)
  }, [src])

  return (
    <span className="ud-hero-avatar">
      {src && !failed ? (
        <img src={src} alt="" onError={() => setFailed(true)} />
      ) : (
        getInitials(name)
      )}
    </span>
  )
}

function Row({ label, children, isMono = false }) {
  return (
    <div className="ud-row">
      <dt>{label}</dt>
      <dd className={isMono ? 'mono' : ''}>{children || '—'}</dd>
    </div>
  )
}

/**
 * PharmacistDetailModal component
 * Thiết kế thống nhất đồng bộ với UserDetailModal & UserGeneralTab
 */
/**
 * Thâm niên (DFOI-328 mục 9): chỉ Admin sửa (082 `admin_set_years_experience`, 0–80 năm).
 * Từ 086 chỉ hiện trên hồ sơ, không quyết định giá.
 */
function YearsEditor({ pharmacistId, years }) {
  const [value, setValue] = useState(years)
  const [draft, setDraft] = useState('')
  const [editing, setEditing] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const n = Number(draft)
  const ok = draft !== '' && Number.isInteger(n) && n >= 0 && n <= 80

  const save = async () => {
    setBusy(true)
    setError(null)
    try {
      await setPharmacistYearsExperience(pharmacistId, n)
      setValue(n)
      setEditing(false)
    } catch (e) {
      setError(e.message || 'Lưu không thành công.')
    } finally {
      setBusy(false)
    }
  }

  if (!editing) {
    return (
      <span>
        {value > 0 ? `${value} năm kinh nghiệm` : 'Dược sĩ mới tốt nghiệp'}{' '}
        <button
          type="button"
          className="link green"
          style={{ fontSize: 12, marginLeft: 8 }}
          onClick={() => {
            setDraft(String(value))
            setEditing(true)
          }}
        >
          Sửa
        </button>
      </span>
    )
  }
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
      <input
        type="number"
        min="0"
        max="80"
        step="1"
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        style={{ width: 72 }}
        aria-label="Số năm kinh nghiệm"
      />
      năm
      <button type="button" className="btn" style={{ padding: '4px 10px', fontSize: 12 }} disabled={!ok || busy} onClick={save}>
        {busy ? 'Đang lưu…' : 'Lưu'}
      </button>
      <button type="button" className="btn secondary" style={{ padding: '4px 10px', fontSize: 12 }} disabled={busy} onClick={() => setEditing(false)}>
        Huỷ
      </button>
      {error && <small className="red-text">{error}</small>}
    </span>
  )
}

export default function PharmacistDetailModal({
  open,
  pharmacist,
  onClose,
  onAction, // (pharmacist, 'suspend' | 'activate') => void
  onToggleReviewer, // (pharmacist) => void
  togglingReviewerIds = {},
  onFlagDismissSuccess,
}) {
  const [activeTab, setActiveTab] = useState('general') // 'general' | 'docs' | 'profile' | 'bank'
  const [detail, setDetail] = useState(null)
  const [application, setApplication] = useState(null)
  const [loading, setLoading] = useState(true)
  const [copied, setCopied] = useState(false)
  const [docList, setDocList] = useState([])
  const [comparisonPairs, setComparisonPairs] = useState([])
  const [docLoading, setDocLoading] = useState(false)
  const [zoomImage, setZoomImage] = useState(null)
  const [confirmActivateOpen, setConfirmActivateOpen] = useState(false)
  const [keepSuspendOpen, setKeepSuspendOpen] = useState(false)
  const [keepSuspendReason, setKeepSuspendReason] = useState('')
  const [feeHistory, setFeeHistory] = useState([])
  const [showFlagDetail, setShowFlagDetail] = useState(false)

  const targetPharmacistId = pharmacist?.user_id || pharmacist?.id

  useEffect(() => {
    if (!open || !pharmacist) {
      setDetail(null)
      setApplication(null)
      setDocList([])
      setComparisonPairs([])
      setZoomImage(null)
      setConfirmActivateOpen(false)
      setKeepSuspendOpen(false)
      setKeepSuspendReason('')
      setFeeHistory([])
      setShowFlagDetail(false)
      setActiveTab('general')
      return
    }

    const id = pharmacist.user_id || pharmacist.id
    setDetail(pharmacist)
    setLoading(true)
    let isMounted = true

    const loadAllData = async () => {
      let fullProfile = {}
      let matchedApp = null

      // 1. Gọi API getPharmacistDetail(id)
      try {
        const res = await getPharmacistDetail(id)
        fullProfile = res?.data || res || {}

        // Kiểm tra xem backend đã join pharmacist_applications chưa
        if (Array.isArray(fullProfile.pharmacist_applications) && fullProfile.pharmacist_applications.length > 0) {
          matchedApp = fullProfile.pharmacist_applications[0]
        } else if (fullProfile.pharmacist_applications && typeof fullProfile.pharmacist_applications === 'object') {
          matchedApp = fullProfile.pharmacist_applications
        } else if (fullProfile.application) {
          matchedApp = fullProfile.application
        }
      } catch (err) {
        console.warn('[PharmacistDetailModal] getPharmacistDetail error:', err)
      }

      // 2. Cơ chế fallback: Nếu chưa có đơn hoặc thiếu file tài liệu, lấy từ getPharmacistApplications
      if (!matchedApp || (!matchedApp.certificate_path && !matchedApp.id_document_paths)) {
        try {
          const allApps = await getPharmacistApplications({ status: 'ALL' })
          const list = Array.isArray(allApps) ? allApps : allApps?.content || []
          const found = list.find(
            (a) =>
              a.user_id === id ||
              a.users?.id === id ||
              (a.users?.email && a.users.email === (fullProfile.users?.email || pharmacist.users?.email))
          )
          if (found) {
            matchedApp = { ...found, ...(matchedApp || {}) }
          }
        } catch (err) {
          console.warn('[PharmacistDetailModal] Fallback getPharmacistApplications error:', err)
        }
      }

      // ponytail: client-side filter, add a pharmacistId param to the RPC if the list grows past 100.
      let approvedFees = []
      try {
        const feeRes = await getFeeChangeRequests({ status: 'APPROVED', size: 100 })
        const feeItems = Array.isArray(feeRes?.items) ? feeRes.items : []
        approvedFees = feeItems.filter((r) => r.pharmacist?.id === id)
      } catch (err) {
        console.warn('[PharmacistDetailModal] getFeeChangeRequests error:', err)
      }

      const mergedProfile = { ...pharmacist, ...fullProfile }

      if (isMounted) {
        setDetail(mergedProfile)
        setApplication(matchedApp)
        setFeeHistory(approvedFees)
        resolveAndSetDocuments(mergedProfile, matchedApp)
        setLoading(false)
      }
    }

    loadAllData()

    return () => {
      isMounted = false
    }
  }, [open, targetPharmacistId]) // eslint-disable-line react-hooks/exhaustive-deps

  // Chuẩn hóa loại tài liệu (Canonical Kind) để tránh trùng lặp
  const getCanonicalKind = (rawKind, rawTitle) => {
    const k = (rawKind || '').trim().toUpperCase()
    const t = (rawTitle || '').trim().toLowerCase()
    if (k === 'CCHN' || k === 'CERTIFICATE' || k === 'PRACTICE_CERTIFICATE' || /cchn|hành nghề/i.test(t) || /cchn|hành nghề/i.test(k)) {
      return 'CCHN'
    }
    if (k === 'CCCD_FRONT' || (/cccd|căn cước|định danh/i.test(t) && /trước|front/i.test(t))) {
      return 'CCCD_FRONT'
    }
    if (k === 'CCCD_BACK' || (/cccd|căn cước|định danh/i.test(t) && /sau|back/i.test(t))) {
      return 'CCCD_BACK'
    }
    if (k === 'CCCD' || /cccd|căn cước|định danh/i.test(t)) {
      return 'CCCD_FRONT'
    }
    if (k === 'DEGREE' || k === 'DIPLOMA' || /bằng|đào tạo|cme|chuyên môn/i.test(t)) {
      return 'DEGREE'
    }
    if (k === 'PORTRAIT' || k === 'AVATAR' || /chân dung|avatar|ảnh thẻ/i.test(t)) {
      return 'PORTRAIT'
    }
    if (k === 'PAYMENT_QR' || k === 'BANK_QR' || /thanh toán|qr|ngân hàng/i.test(t)) {
      return 'PAYMENT_QR'
    }
    return k || 'OTHER'
  }

  // Trích xuất tất cả tệp tài liệu và lấy signed URL - Đảm bảo mỗi kind chỉ có DUY NHẤT 1 bản
  const resolveAndSetDocuments = async (profileData, appData) => {
    setDocLoading(true)
    const rawDocs = []

    const creds = Array.isArray(profileData?.pharmacist_credentials)
      ? profileData.pharmacist_credentials
      : []

    // 1. CCHN (Chứng chỉ hành nghề) - Chọn 1 bản chính thức duy nhất
    const verifiedCchn = [...creds]
      .filter((c) => Boolean(c.verified) && getCanonicalKind(c.kind, c.title) === 'CCHN')
      .sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0))[0]

    const certPath =
      verifiedCchn?.file_path ||
      appData?.certificate_path ||
      appData?.license_path ||
      profileData?.certificate_path ||
      profileData?.license_path

    if (certPath) {
      rawDocs.push({
        id: 'cert',
        kind: 'CCHN',
        title: 'Chứng chỉ hành nghề (CCHN)',
        category: 'Hồ sơ pháp lý',
        tag: 'Bắt buộc',
        tagColor: 'var(--forest)',
        path: certPath,
        issued_on: verifiedCchn?.issued_on || profileData?.licence_issued_on || appData?.licence_issued_on,
        reference: verifiedCchn?.reference || profileData?.licence_number || appData?.licence_number,
        issuer: verifiedCchn?.issuer || profileData?.licence_issuer || appData?.licence_issuer,
      })
    }

    // 2. Căn cước công dân (Mặt trước / Mặt sau) - Tối đa 1 ảnh cho mỗi mặt
    const idPaths = Array.isArray(appData?.id_document_paths)
      ? appData.id_document_paths
      : Array.isArray(profileData?.id_document_paths)
        ? profileData.id_document_paths
        : []

    if (idPaths[0]) {
      rawDocs.push({
        id: 'id_0',
        kind: 'CCCD_FRONT',
        title: 'Căn cước công dân (Mặt trước)',
        category: 'Định danh cá nhân',
        tag: 'Định danh',
        tagColor: '#2563eb',
        path: idPaths[0],
      })
    }
    if (idPaths[1]) {
      rawDocs.push({
        id: 'id_1',
        kind: 'CCCD_BACK',
        title: 'Căn cước công dân (Mặt sau)',
        category: 'Định danh cá nhân',
        tag: 'Định danh',
        tagColor: '#2563eb',
        path: idPaths[1],
      })
    }

    // 3. Chứng chỉ đào tạo / Bổ sung - Chỉ lấy 1 bản đại diện
    const verifiedDegree = [...creds]
      .filter((c) => Boolean(c.verified) && getCanonicalKind(c.kind, c.title) === 'DEGREE')
      .sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0))[0]

    const extraPath =
      verifiedDegree?.file_path ||
      (Array.isArray(appData?.extra_certificate_paths) ? appData.extra_certificate_paths[0] : null) ||
      (Array.isArray(profileData?.extra_certificate_paths) ? profileData.extra_certificate_paths[0] : null)

    if (extraPath) {
      rawDocs.push({
        id: 'extra_0',
        kind: 'DEGREE',
        title: 'Chứng chỉ đào tạo / Bổ sung',
        category: 'Chuyên môn y dược',
        tag: 'Bổ sung',
        tagColor: '#d97706',
        path: extraPath,
        issued_on: verifiedDegree?.issued_on,
        expires_on: verifiedDegree?.expires_on,
        expired: Boolean(verifiedDegree?.expired),
        reference: verifiedDegree?.reference,
      })
    }

    // 4. Ảnh chân dung (Duy nhất 1)
    const portraitPath = appData?.portrait_path || profileData?.portrait_path
    if (portraitPath) {
      rawDocs.push({
        id: 'portrait',
        kind: 'PORTRAIT',
        title: 'Ảnh chân dung Dược sĩ',
        category: 'Hồ sơ cá nhân',
        tag: 'Chân dung',
        tagColor: '#0891b2',
        path: portraitPath,
      })
    }

    // 5. Mã QR tài khoản nhận tiền (Duy nhất 1)
    const qrPath = appData?.payment_qr_path || profileData?.payment_qr_path
    if (qrPath) {
      rawDocs.push({
        id: 'payment_qr',
        kind: 'PAYMENT_QR',
        title: 'Mã QR thanh toán ngân hàng',
        category: 'Thanh toán & Đối soát',
        tag: 'Thanh toán',
        tagColor: '#7c3aed',
        path: qrPath,
      })
    }

    // 6. Xử lý các loại giấy tờ verified khác (nếu có kind mới hoàn toàn chưa xuất hiện ở trên)
    const existingKinds = new Set(rawDocs.map((d) => d.kind))
    creds
      .filter((c) => Boolean(c.verified))
      .forEach((cred) => {
        const k = getCanonicalKind(cred.kind, cred.title)
        if (cred.file_path && !existingKinds.has(k)) {
          existingKinds.add(k)
          rawDocs.push({
            id: `cred_${cred.id}`,
            kind: k,
            title: cred.title || `Tài liệu (${k})`,
            category: 'Hồ sơ chuyên môn',
            tag: 'Đã duyệt',
            tagColor: 'var(--forest)',
            path: cred.file_path,
            issued_on: cred.issued_on,
            expires_on: k === 'CCHN' ? null : cred.expires_on,
            expired: k === 'CCHN' ? false : Boolean(cred.expired),
            reference: cred.reference,
            issuer: cred.issuer,
          })
        }
      })

    // 7. Xây dựng danh sách ghép cặp đối chiếu (Pairing: Cũ 🆚 Mới)
    // Mỗi kind chỉ hiển thị DUY NHẤT 1 bản cập nhật mới nhất
    const unverifiedCreds = creds.filter((c) => !c.verified)
    const verifiedCreds = creds.filter((c) => Boolean(c.verified))

    // Sắp xếp các bản unverified mới nhất lên đầu để lấy đúng bản mới nhất
    const sortedUnverified = [...unverifiedCreds].sort(
      (a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0)
    )

    const seenKindsInPairs = new Set()
    const rawPairs = []

    sortedUnverified.forEach((newCred) => {
      const kind = getCanonicalKind(newCred.kind, newCred.title)
      if (seenKindsInPairs.has(kind)) return
      seenKindsInPairs.add(kind)

      // Tìm bản cũ (verified mới nhất cùng kind)
      const sortedVerified = [...verifiedCreds]
        .filter((c) => getCanonicalKind(c.kind, c.title) === kind)
        .sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0))
      let oldCred = sortedVerified[0]

      // Nếu không có trong pharmacist_credentials, fallback sang application/profile gốc
      if (!oldCred) {
        if (kind === 'CCHN') {
          const cPath = appData?.certificate_path || profileData?.certificate_path
          if (cPath) {
            oldCred = {
              title: 'Chứng chỉ hành nghề (CCHN)',
              file_path: cPath,
              reference: profileData?.licence_number || appData?.licence_number,
              issuer: profileData?.licence_issuer || appData?.licence_issuer,
              issued_on: profileData?.licence_issued_on || appData?.licence_issued_on,
              verified: true,
            }
          }
        } else if (kind === 'CCCD_FRONT') {
          const idPath = appData?.id_document_paths?.[0] || profileData?.id_document_paths?.[0]
          if (idPath) {
            oldCred = {
              title: 'Căn cước công dân (Mặt trước)',
              file_path: idPath,
              verified: true,
            }
          }
        } else if (kind === 'DEGREE') {
          const ePath = appData?.extra_certificate_paths?.[0] || profileData?.extra_certificate_paths?.[0]
          if (ePath) {
            oldCred = {
              title: 'Chứng chỉ đào tạo / Bổ sung',
              file_path: ePath,
              verified: true,
            }
          }
        }
      }

      let pairTitle = 'Tài liệu cập nhật'
      if (kind === 'CCHN') pairTitle = 'Chứng chỉ hành nghề (CCHN)'
      else if (kind === 'CCCD_FRONT') pairTitle = 'Căn cước công dân (Mặt trước)'
      else if (kind === 'CCCD_BACK') pairTitle = 'Căn cước công dân (Mặt sau)'
      else if (kind === 'DEGREE') pairTitle = 'Bằng cấp / Chứng chỉ đào tạo'
      else if (newCred.title) pairTitle = newCred.title

      rawPairs.push({
        id: newCred.id,
        kind: kind,
        title: pairTitle,
        oldDoc: oldCred ? { ...oldCred, path: oldCred.file_path || oldCred.path } : null,
        newDoc: {
          ...newCred,
          path: newCred.file_path || newCred.path,
          reference:
            newCred.reference ||
            newCred.licence_number ||
            newCred.license_number ||
            newCred.certificate_number ||
            newCred.certificateNumber ||
            newCred.credential_number ||
            newCred.cchn ||
            (kind === 'CCHN' ? (oldCred?.reference || profileData?.licence_number || appData?.licence_number) : null),
          issuer:
            newCred.issuer ||
            newCred.licence_issuer ||
            newCred.issued_by ||
            newCred.issue_place ||
            (kind === 'CCHN' ? (oldCred?.issuer || profileData?.licence_issuer || appData?.licence_issuer) : null),
          issued_on:
            newCred.issued_on ||
            newCred.issued_at ||
            newCred.issue_date ||
            (kind === 'CCHN'
              ? oldCred?.issued_on ||
                oldCred?.issued_at ||
                profileData?.licence_issued_on ||
                appData?.licence_issued_on ||
                profileData?.licence_year ||
                appData?.licence_year
              : null),
        },
      })
    })

    // Tải đồng thời signed URL cho cả docList và comparisonPairs
    const [resolvedDocs, resolvedPairs] = await Promise.all([
      Promise.all(
        rawDocs.map(async (doc) => {
          if (!doc.path) return { ...doc, url: null, error: 'Không có đường dẫn tệp' }
          if (doc.path.startsWith('http://') || doc.path.startsWith('https://')) {
            return { ...doc, url: doc.path, error: null }
          }
          try {
            const signedUrl = await getDocumentSignedUrl(doc.path)
            return {
              ...doc,
              url: signedUrl,
              error: signedUrl ? null : 'Không thể lấy liên kết ảnh bảo mật',
            }
          } catch (err) {
            return { ...doc, url: null, error: err.message || 'Lỗi tải ảnh' }
          }
        })
      ),
      Promise.all(
        rawPairs.map(async (pair) => {
          let oldUrl = null
          let newUrl = null

          if (pair.oldDoc?.path) {
            try {
              oldUrl = pair.oldDoc.path.startsWith('http')
                ? pair.oldDoc.path
                : await getDocumentSignedUrl(pair.oldDoc.path)
            } catch (e) {
              console.warn('Lỗi lấy url oldDoc:', e)
            }
          }

          if (pair.newDoc?.path) {
            try {
              newUrl = pair.newDoc.path.startsWith('http')
                ? pair.newDoc.path
                : await getDocumentSignedUrl(pair.newDoc.path)
            } catch (e) {
              console.warn('Lỗi lấy url newDoc:', e)
            }
          }

          return {
            ...pair,
            oldDoc: pair.oldDoc ? { ...pair.oldDoc, url: oldUrl } : null,
            newDoc: pair.newDoc ? { ...pair.newDoc, url: newUrl } : null,
          }
        })
      ),
    ])

    // Đảm bảo mỗi kind chỉ xuất hiện duy nhất 1 lần trong gallery
    // và KHÔNG lặp lại tài liệu đã nằm trong khung đối chiếu (ví dụ CCHN)
    const pairKinds = new Set(resolvedPairs.map((p) => p.kind))
    const pairPaths = new Set(
      resolvedPairs.flatMap((p) => [p.oldDoc?.path, p.newDoc?.path, p.oldDoc?.url, p.newDoc?.url]).filter(Boolean)
    )
    const uniqueDocsByKind = []
    const seenFinalKinds = new Set()
    for (const doc of resolvedDocs) {
      const cKind = getCanonicalKind(doc.kind, doc.title)
      if (
        pairKinds.has(cKind) ||
        (doc.path && pairPaths.has(doc.path)) ||
        (doc.url && pairPaths.has(doc.url))
      ) {
        continue
      }
      if (!seenFinalKinds.has(cKind)) {
        seenFinalKinds.add(cKind)
        uniqueDocsByKind.push({ ...doc, kind: cKind })
      }
    }

    setDocList(uniqueDocsByKind)
    setComparisonPairs(resolvedPairs)
    if (Boolean(profileData?.suspended) && resolvedPairs.length > 0) {
      setActiveTab('docs')
    }
    setDocLoading(false)
  }

  if (!open || !pharmacist) return null

  const p = detail
    ? {
        ...detail,
        is_clinical_reviewer: pharmacist.is_clinical_reviewer ?? detail.is_clinical_reviewer,
        suspended: pharmacist.suspended ?? detail.suspended,
      }
    : pharmacist
  const app = application || {}

  const fullName = p.users?.full_name || p.fullName || 'Dược sĩ'
  const email = p.users?.email || p.email || '—'
  const phone = p.users?.phone || p.phone || 'Chưa cập nhật'
  const licenceNumber = p.licence_number || app.licence_number || p.license || '—'
  const licenceIssuer = app.licence_issuer || p.licence_issuer || '—'
  const workplace = p.workplace || app.workplace || 'Chưa cập nhật nơi công tác'
  const expYears = p.years_experience ?? app.years_experience ?? 0
  const isSuspended = Boolean(p.suspended)
  const isOnDuty = Boolean(p.on_duty)
  const isReviewer = Boolean(p.is_clinical_reviewer)
  const pharmacistId = p.user_id || p.id
  const isTogglingReviewer = Boolean(pharmacistId && togglingReviewerIds[pharmacistId])
  const reviewerToggleDisabled = (isSuspended && !isReviewer) || isTogglingReviewer
  const reviewerTooltip =
    isSuspended && !isReviewer
      ? 'Không thể cấp quyền kiểm duyệt cho dược sĩ đang bị tạm ngưng'
      : isReviewer
      ? 'Bấm để thu hồi quyền kiểm duyệt chuyên môn'
      : 'Bấm để cấp quyền kiểm duyệt chuyên môn'
  const specialties = Array.isArray(p.specialties) && p.specialties.length > 0 ? p.specialties : app.specialties || []
  const createdAt = p.created_at || p.users?.created_at
  const appCreatedAt = app.created_at || createdAt

  // ── Ngày cấp CCHN (CCHN không có ngày hết hạn theo quy định pháp lý) & Chứng chỉ khác ──
  const licenceIssuedOn =
    p.licence_issued_on ??
    app.licence_issued_on ??
    p.issued_on ??
    app.issued_on ??
    null

  const nonCchnCreds = Array.isArray(p.pharmacist_credentials)
    ? p.pharmacist_credentials.filter((c) => String(c?.kind || '').toUpperCase() !== 'CCHN')
    : []
  const hasExpiredNonCchn = nonCchnCreds.some(
    (c) => c?.expired === true || isExpired(c?.expires_on)
  )

  const hasExpiredField = hasExpiredNonCchn
  const expiredReason = hasExpiredNonCchn ? 'Chứng chỉ / CME quá hạn' : ''

  // Thông tin ngân hàng lấy từ application hoặc profile
  const bankName = app.bank_name || p.bank_name || 'Chưa liên kết ngân hàng'
  const accountNumber = app.account_number || p.account_number || '—'
  const accountHolder = app.account_holder_name || p.account_holder_name || fullName

  const portraitDoc = docList.find((d) => d.kind === 'PORTRAIT')
  // Ưu tiên chính xác avatar profile của tài khoản để đồng bộ hoàn toàn với table list
  const profileAvatarUrl =
    p?.users?.avatar_url ||
    p?.avatar_url ||
    p?.avatar ||
    p?.photo_url ||
    portraitDoc?.url ||
    (portraitDoc?.path && portraitDoc.path.startsWith('http') ? portraitDoc.path : null) ||
    (p?.portrait_url && p.portrait_url.startsWith('http') ? p.portrait_url : null)

  const handleCopyLicence = () => {
    if (licenceNumber && licenceNumber !== '—') {
      navigator.clipboard.writeText(licenceNumber)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  const renderReviewerControl = () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <div
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 8,
          flexWrap: 'wrap',
        }}
      >
        {isReviewer ? (
          <span
            className={`ud-state ${isSuspended ? 'warn' : 'ok'}`}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
            }}
          >
            <ShieldCheck style={{ width: 13, height: 13, flexShrink: 0 }} />
            <span>Kiểm duyệt viên</span>
          </span>
        ) : (
          <span className="ud-state neutral">Không</span>
        )}
      </div>

      {isSuspended && isReviewer && (
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'flex-start',
            gap: 6,
            fontSize: 11.5,
            lineHeight: 1.4,
            color: '#b45309',
            background: '#fffbeb',
            border: '1px solid #fde68a',
            borderRadius: 6,
            padding: '5px 9px',
          }}
        >
          <AlertTriangle
            style={{
              width: 13,
              height: 13,
              color: '#d97706',
              flexShrink: 0,
              marginTop: 1,
            }}
          />
          <span>Quyền kiểm duyệt đang bị vô hiệu hóa do tài khoản tạm ngưng</span>
        </div>
      )}
    </div>
  )

  return (
    <>
      <div
        className="backdrop"
        style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(10, 20, 12, 0.72)',
          backdropFilter: 'blur(5px)',
          WebkitBackdropFilter: 'blur(5px)',
          zIndex: 999,
          display: 'grid',
          placeItems: 'center',
          padding: '20px 16px',
        }}
        onClick={onClose}
      >
        <div
          className="modal"
          style={{
            position: 'relative',
            background: '#fff',
            borderRadius: 10,
            width: 'min(880px, 100%)',
            maxHeight: '90vh',
            display: 'flex',
            flexDirection: 'column',
            textAlign: 'left',
            boxShadow: '0 24px 60px rgba(0,0,0,0.25)',
            borderTop: '4px solid var(--forest)',
            padding: 0,
            overflow: 'hidden',
          }}
          onClick={(e) => e.stopPropagation()}
        >
          {/* ── 1. MODAL HEADER ── */}
          <div
            style={{
              padding: '14px 20px',
              borderBottom: '1px solid var(--line)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              background: '#fff',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <h2 style={{ fontSize: 16, fontWeight: 600, color: 'var(--forest)', margin: 0 }}>
                Hồ sơ Dược sĩ
              </h2>
            </div>

            <div className="ud-head-actions">
              {isSuspended ? (
                <>
                  <button
                    type="button"
                    className="ud-head-btn warn"
                    onClick={() => setKeepSuspendOpen(true)}
                    title="Giữ tạm ngưng & Cập nhật lý do"
                  >
                    <UserX aria-hidden="true" />
                    <span>Giữ tạm ngưng</span>
                  </button>
                  <button
                    type="button"
                    className="ud-head-btn"
                    onClick={() => setConfirmActivateOpen(true)}
                    style={{ color: '#15803d', borderColor: '#bbf7d0', background: '#f0fdf4' }}
                  >
                    <UserCheck aria-hidden="true" />
                    <span>Duyệt & Kích hoạt</span>
                  </button>
                </>
              ) : (
                <>
                  {comparisonPairs.length > 0 && (
                    <button
                      type="button"
                      className="ud-head-btn"
                      onClick={() => setConfirmActivateOpen(true)}
                      style={{ color: '#15803d', borderColor: '#bbf7d0', background: '#f0fdf4' }}
                    >
                      <CheckCircle2 aria-hidden="true" />
                      <span>Duyệt tài liệu mới</span>
                    </button>
                  )}
                  <button
                    type="button"
                    className={`ud-head-btn ${hasExpiredField ? 'danger' : 'warn'}`}
                    onClick={() => {
                      onClose()
                      onAction(p, 'suspend', expiredReason)
                    }}
                  >
                    <UserX aria-hidden="true" />
                    <span>Tạm ngưng</span>
                  </button>
                </>
              )}

              <button
                type="button"
                className="ud-head-close"
                onClick={onClose}
                aria-label="Đóng"
              >
                <X style={{ width: 16, height: 16 }} />
              </button>
            </div>
          </div>

          {/* ── 2. THANH TAB ĐIỀU HƯỚNG ── */}
          <div className="pm-modal-tabs">
            <button
              type="button"
              className={`pm-modal-tab ${activeTab === 'general' ? 'active' : ''}`}
              onClick={() => setActiveTab('general')}
            >
              <User className="icon-sm" />
              <span>Thông tin chung</span>
            </button>
            <button
              type="button"
              className={`pm-modal-tab ${activeTab === 'docs' ? 'active' : ''}`}
              onClick={() => setActiveTab('docs')}
            >
              <FileCheck className="icon-sm" />
              <span>Đơn đăng ký & Tệp ảnh</span>
              {comparisonPairs.length > 0 ? (
                <span
                  style={{
                    marginLeft: 6,
                    fontSize: 11,
                    fontWeight: 600,
                    color: '#92400e',
                    background: '#fef3c7',
                    border: '1px solid #fde68a',
                    padding: '0px 6px',
                    borderRadius: 10,
                  }}
                >
                  {comparisonPairs.length}
                </span>
              ) : hasExpiredField ? (
                <span
                  style={{
                    marginLeft: 6,
                    width: 6,
                    height: 6,
                    borderRadius: '50%',
                    background: '#dc2626',
                    display: 'inline-block',
                  }}
                />
              ) : null}
            </button>
            <button
              type="button"
              className={`pm-modal-tab ${activeTab === 'profile' ? 'active' : ''}`}
              onClick={() => setActiveTab('profile')}
            >
              <Stethoscope className="icon-sm" />
              <span>Hành nghề & Chuyên môn</span>
              {hasExpiredField && (
                <span
                  style={{
                    marginLeft: 6,
                    width: 6,
                    height: 6,
                    borderRadius: '50%',
                    background: '#dc2626',
                    display: 'inline-block',
                  }}
                />
              )}
            </button>
            <button
              type="button"
              className={`pm-modal-tab ${activeTab === 'bank' ? 'active' : ''}`}
              onClick={() => setActiveTab('bank')}
            >
              <CreditCard className="icon-sm" />
              <span>Tài khoản thụ hưởng</span>
            </button>
          </div>

          {/* ── 3. BODY NỘI DUNG THEO TAB ── */}
          <div
            style={{
              padding: 24,
              overflowY: 'auto',
              flex: 1,
              background: '#ffffff',
            }}
          >
            {/* ════════ TAB 1: THÔNG TIN CHUNG (THEO DESIGN USERGENERALTAB) ════════ */}
            {activeTab === 'general' && (
              <div className="ud-stack">
                <header className="ud-hero">
                  <HeroAvatar src={profileAvatarUrl} name={fullName} />
                  <div className="ud-hero-text">
                    <h3>DS. {fullName}</h3>
                    <p>{workplace !== 'Chưa cập nhật nơi công tác' ? workplace : 'Dược sĩ chuyên môn'}</p>
                  </div>
                  <button type="button" className="ud-hero-copy" onClick={handleCopyLicence} title="Sao chép số CCHN">
                    <Copy aria-hidden="true" />
                    {copied ? 'Đã sao chép' : 'Sao chép CCHN'}
                  </button>
                </header>

                {comparisonPairs.length > 0 && (
                  <div
                    style={{
                      background: '#fffbeb',
                      border: '1px solid #fde68a',
                      borderRadius: 8,
                      padding: '12px 16px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 12,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <div
                        style={{
                          width: 32,
                          height: 32,
                          borderRadius: '50%',
                          background: '#fef3c7',
                          color: '#d97706',
                          display: 'grid',
                          placeItems: 'center',
                          flexShrink: 0,
                        }}
                      >
                        <AlertTriangle style={{ width: 17, height: 17 }} />
                      </div>
                      <div>
                        <strong style={{ fontSize: 13, color: '#92400e', display: 'block' }}>
                          Dược sĩ đã nộp {comparisonPairs.length} tài liệu cập nhật mới (Chờ phê duyệt)
                        </strong>
                        <span style={{ fontSize: 11.5, color: '#b45309' }}>
                          Vui lòng đối chiếu tài liệu mới với tài liệu hiện tại trước khi kích hoạt lại.
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      className="btn secondary"
                      style={{
                        height: 30,
                        fontSize: 12,
                        whiteSpace: 'nowrap',
                        background: '#fff',
                        borderColor: '#fcd34d',
                        color: '#92400e',
                        fontWeight: 600,
                      }}
                      onClick={() => setActiveTab('docs')}
                    >
                      Xem đối chiếu ({comparisonPairs.length}) →
                    </button>
                  </div>
                )}

                <div className="ud-stack">
                  <section className="ud-section" aria-labelledby="ud-ph-contact">
                    <h3 id="ud-ph-contact">Thông tin liên hệ & Cơ bản</h3>
                    <dl className="ud-list">
                      <Row label="Họ và tên">DS. {fullName}</Row>
                      <Row label="Số điện thoại">{phone}</Row>
                      <Row label="Email">{email}</Row>
                      <Row label="Giá tư vấn">{vndText(p.consultation_fee_vnd)}</Row>
                      {feeHistory.length > 0 && (
                        <Row label="Lịch sử đổi giá">
                          <ul style={{ margin: 0, paddingLeft: 16 }}>
                            {feeHistory.map((h) => (
                              <li key={h.id}>
                                {formatDateTime(h.reviewedAt)}: {vndText(h.currentFeeVnd)} → {vndText(h.requestedFeeVnd)}
                              </li>
                            ))}
                          </ul>
                        </Row>
                      )}
                    </dl>
                  </section>

                  <section className="ud-section" aria-labelledby="ud-ph-account">
                    <h3 id="ud-ph-account">Tài khoản & Pháp lý</h3>
                    <dl className="ud-list">
                      <Row label="Trạng thái">
                        <span className={`ud-state ${isSuspended ? 'danger' : 'ok'}`}>
                          {isSuspended ? 'Tạm ngưng' : 'Đang hoạt động'}
                        </span>
                      </Row>
                      <Row label="Trực tuyến tư vấn">
                        <span className={`ud-state ${isOnDuty ? 'ok' : 'warn'}`}>
                          {isOnDuty ? 'Đang trực tuyến' : 'Ngoại tuyến'}
                        </span>
                      </Row>
                      <Row label="Quyền kiểm duyệt chuyên môn">
                        {renderReviewerControl()}
                      </Row>
                      <Row label="Cảnh báo khiếu nại">
                        {p.flagStatus === 'FLAGGED' ? (
                          <span className="ud-state warn">Cần chú ý</span>
                        ) : p.flagStatus === 'DISMISSED' ? (
                          <span className="ud-state neutral">Đã bỏ qua</span>
                        ) : (
                          <span className="ud-state ok">Bình thường</span>
                        )}
                      </Row>
                      <Row label="Ngày tham gia">{formatDateTime(createdAt)}</Row>
                      <Row label="Cập nhật lần cuối">{formatDateTime(p.updated_at || createdAt)}</Row>
                    </dl>
                  </section>
                </div>
              </div>
            )}

            {/* ════════ TAB 2: ĐƠN ĐĂNG KÝ & TỆP ẢNH TÀI LIỆU ════════ */}
            {activeTab === 'docs' && (
              <div className="ud-stack">
                {/* ── Lý do tạm ngưng hiện tại (Hiển thị ngay trên khung đối chiếu) ── */}
                {isSuspended && (
                  <div
                    style={{
                      background: '#fff',
                      border: '1px solid #fecaca',
                      borderLeft: '4px solid #dc2626',
                      borderRadius: 8,
                      padding: '12px 16px',
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: 12,
                    }}
                  >
                    <AlertCircle style={{ width: 18, height: 18, color: '#dc2626', flexShrink: 0, marginTop: 1 }} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 13, fontWeight: 600, color: '#991b1b', marginBottom: 2 }}>
                        Tài khoản đang tạm ngưng hoạt động
                      </div>
                      <div style={{ fontSize: 12.5, color: '#475569', lineHeight: 1.5 }}>
                        <strong style={{ color: '#1e293b' }}>Lý do tạm ngưng:</strong>{' '}
                        {p.suspension_reason || p.suspended_reason || p.reason || expiredReason || 'Đang tạm ngưng hoạt động.'}
                      </div>
                    </div>
                  </div>
                )}

                {/* ── Khối Đối chiếu Tài liệu Cập nhật (Trọng tâm) ── */}
                {comparisonPairs.length > 0 && (
                  <section className="ud-section">
                    <h3 style={{ margin: '0 0 12px' }}>
                      Đối chiếu tài liệu cập nhật
                    </h3>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                      {comparisonPairs.map((pair, idx) => {
                        const isOldExpired =
                          pair.kind !== 'CCHN' && isExpired(pair.oldDoc?.expires_on)

                        const oldRef = pair.oldDoc?.reference || licenceNumber || '—'
                        const rawNewRef =
                          pair.newDoc?.reference ||
                          pair.newDoc?.licence_number ||
                          pair.newDoc?.license_number ||
                          pair.newDoc?.certificate_number ||
                          pair.newDoc?.certificateNumber ||
                          pair.newDoc?.credential_number ||
                          pair.newDoc?.cchn ||
                          pair.newDoc?.code ||
                          pair.newDoc?.number
                        const newRef = rawNewRef || (pair.kind === 'CCHN' ? (oldRef !== '—' ? oldRef : licenceNumber) : '—')
                        const isRefDiff = Boolean(rawNewRef && rawNewRef !== oldRef && oldRef !== '—')

                        const oldIssuer = pair.oldDoc?.issuer || licenceIssuer || '—'
                        const rawNewIssuer =
                          pair.newDoc?.issuer ||
                          pair.newDoc?.licence_issuer ||
                          pair.newDoc?.issued_by ||
                          pair.newDoc?.issue_place ||
                          pair.newDoc?.place_of_issue ||
                          pair.newDoc?.authority
                        const newIssuer = rawNewIssuer || (pair.kind === 'CCHN' ? (oldIssuer !== '—' ? oldIssuer : licenceIssuer) : '—')
                        const isIssuerDiff = Boolean(rawNewIssuer && rawNewIssuer !== oldIssuer && oldIssuer !== '—')

                        const oldIssueDate =
                          formatDateOnly(pair.oldDoc?.issued_on || pair.oldDoc?.issued_at || pair.oldDoc?.issue_date) ||
                          pair.oldDoc?.licence_year ||
                          (licenceYear !== '—' ? licenceYear : null) ||
                          '—'
                        const rawNewIssueDate =
                          formatDateOnly(
                            pair.newDoc?.issued_on ||
                            pair.newDoc?.issued_at ||
                            pair.newDoc?.issue_date ||
                            pair.newDoc?.grant_date ||
                            pair.newDoc?.date_of_issue
                          ) ||
                          pair.newDoc?.licence_year ||
                          pair.newDoc?.year
                        const newIssueDate = rawNewIssueDate || (pair.kind === 'CCHN' && oldIssueDate !== '—' ? oldIssueDate : '—')
                        const isIssueDateDiff = Boolean(rawNewIssueDate && rawNewIssueDate !== oldIssueDate && oldIssueDate !== '—')

                        const oldExpiry =
                          pair.kind === 'CCHN'
                            ? 'Không thời hạn'
                            : formatDateOnly(pair.oldDoc?.expires_on) || 'Không thời hạn'
                        const rawNewExpiry =
                          pair.newDoc?.expires_on ||
                          pair.newDoc?.expiry_date ||
                          pair.newDoc?.expire_at
                        const newExpiry =
                          pair.kind === 'CCHN'
                            ? 'Không thời hạn'
                            : formatDateOnly(rawNewExpiry) || 'Không thời hạn'
                        const isExpiryDiff = pair.kind !== 'CCHN' && newExpiry !== 'Không thời hạn' && newExpiry !== oldExpiry

                        return (
                          <div
                            key={pair.id || idx}
                            style={{
                              border: '1px solid #e2e8f0',
                              borderRadius: 10,
                              overflow: 'hidden',
                              background: '#fff',
                            }}
                          >
                            {/* Card Sub-header: Chỉ giữ 1 lần tên tài liệu, không lặp nhãn CCHN */}
                            <div
                              style={{
                                background: '#f8fafc',
                                padding: '10px 16px',
                                borderBottom: '1px solid #e2e8f0',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                              }}
                            >
                              <strong style={{ fontSize: 13, color: '#1e293b' }}>
                                {pair.title || 'Chứng chỉ hành nghề (CCHN)'}
                              </strong>
                              {pair.newDoc?.created_at && (
                                <span style={{ fontSize: 11.5, color: '#64748b' }}>
                                  Gửi ngày: {formatDate(pair.newDoc.created_at)}
                                </span>
                              )}
                            </div>

                            {/* 2 Cột so sánh */}
                            <div
                              style={{
                                display: 'grid',
                                gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
                                gap: 16,
                                padding: 16,
                                background: '#fff',
                              }}
                            >
                              {/* CỘT 1: BẢN HIỆN TẠI */}
                              <div
                                style={{
                                  background: '#fafafa',
                                  border: '1px solid #e2e8f0',
                                  borderRadius: 8,
                                  padding: 14,
                                  display: 'flex',
                                  flexDirection: 'column',
                                  gap: 12,
                                }}
                              >
                                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                  <span style={{ fontSize: 12, fontWeight: 700, color: '#475569' }}>
                                    Bản hiện tại
                                  </span>
                                  {isOldExpired ? (
                                    <span
                                      style={{
                                        fontSize: 11,
                                        fontWeight: 600,
                                        color: '#dc2626',
                                        background: '#fee2e2',
                                        border: '1px solid #fecaca',
                                        padding: '2px 8px',
                                        borderRadius: 4,
                                      }}
                                    >
                                      Hết hạn: {formatDateOnly(pair.oldDoc?.expires_on) || 'Đã hết hạn'}
                                    </span>
                                  ) : (
                                    <span
                                      style={{
                                        fontSize: 11,
                                        fontWeight: 500,
                                        color: '#475569',
                                        background: '#f1f5f9',
                                        padding: '2px 8px',
                                        borderRadius: 4,
                                      }}
                                    >
                                      Đang lưu hành
                                    </span>
                                  )}
                                </div>

                                {/* Ảnh bản cũ - Nền trung tính, to rõ, object-contain, bấm để phóng to */}
                                {pair.oldDoc?.url ? (
                                  <div
                                    style={{
                                      height: 240,
                                      borderRadius: 6,
                                      border: '1px solid #e2e8f0',
                                      background: '#f8fafc',
                                      position: 'relative',
                                      cursor: 'pointer',
                                      overflow: 'hidden',
                                      display: 'grid',
                                      placeItems: 'center',
                                    }}
                                    onClick={() => setZoomImage({ url: pair.oldDoc.url, title: `${pair.title} (Bản hiện tại)` })}
                                    title="Bấm để phóng to xem ảnh"
                                  >
                                    <img
                                      src={pair.oldDoc.url}
                                      alt="Bản hiện tại"
                                      style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                                    />
                                  </div>
                                ) : (
                                  <div
                                    style={{
                                      height: 240,
                                      borderRadius: 6,
                                      border: '1px dashed #cbd5e1',
                                      background: '#f8fafc',
                                      display: 'flex',
                                      alignItems: 'center',
                                      justifyContent: 'center',
                                      color: '#94a3b8',
                                      fontSize: 12,
                                      textAlign: 'center',
                                      padding: 12,
                                    }}
                                  >
                                    {pair.oldDoc ? 'Không tìm thấy tệp ảnh bản cũ' : 'Không có tài liệu cũ đối chiếu'}
                                  </div>
                                )}

                                {/* Chi tiết bản cũ: Cùng các dòng đồng bộ */}
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 12 }}>
                                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '4px 6px' }}>
                                    <span style={{ color: '#64748b' }}>Số hiệu:</span>
                                    <strong style={{ color: '#1e293b' }}>{oldRef}</strong>
                                  </div>
                                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '4px 6px' }}>
                                    <span style={{ color: '#64748b' }}>Nơi cấp:</span>
                                    <span style={{ color: '#334155' }}>{oldIssuer}</span>
                                  </div>
                                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '4px 6px' }}>
                                    <span style={{ color: '#64748b' }}>Ngày cấp:</span>
                                    <span style={{ color: '#334155' }}>{oldIssueDate}</span>
                                  </div>
                                  {pair.kind !== 'CCHN' && (
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '4px 6px' }}>
                                      <span style={{ color: '#64748b' }}>Hạn dùng:</span>
                                      <strong style={{ color: isOldExpired ? '#dc2626' : '#1e293b' }}>{oldExpiry}</strong>
                                    </div>
                                  )}
                                </div>
                              </div>

                              {/* CỘT 2: BẢN MỚI ĐỀ XUẤT (Trung tính, không tô xanh lá khi chưa verify) */}
                              <div
                                style={{
                                  background: '#fafafa',
                                  border: '1px solid #e2e8f0',
                                  borderRadius: 8,
                                  padding: 14,
                                  display: 'flex',
                                  flexDirection: 'column',
                                  gap: 12,
                                }}
                              >
                                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                  <span style={{ fontSize: 12, fontWeight: 700, color: '#475569' }}>
                                    Bản mới đề xuất
                                  </span>
                                  <span
                                    style={{
                                      fontSize: 11,
                                      fontWeight: 600,
                                      color: '#92400e',
                                      background: '#fef3c7',
                                      padding: '2px 8px',
                                      borderRadius: 4,
                                      border: '1px solid #fde68a',
                                    }}
                                  >
                                    Chờ duyệt
                                  </span>
                                </div>

                                {/* Ảnh bản mới - Nền trung tính, to rõ, object-contain, bấm để phóng to */}
                                {pair.newDoc?.url ? (
                                  <div
                                    style={{
                                      height: 240,
                                      borderRadius: 6,
                                      border: '1px solid #e2e8f0',
                                      background: '#f8fafc',
                                      position: 'relative',
                                      cursor: 'pointer',
                                      overflow: 'hidden',
                                      display: 'grid',
                                      placeItems: 'center',
                                    }}
                                    onClick={() => setZoomImage({ url: pair.newDoc.url, title: `${pair.title} (Bản mới đề xuất)` })}
                                    title="Bấm để phóng to xem ảnh"
                                  >
                                    <img
                                      src={pair.newDoc.url}
                                      alt="Bản mới đề xuất"
                                      style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                                    />
                                  </div>
                                ) : (
                                  <div
                                    style={{
                                      height: 240,
                                      borderRadius: 6,
                                      border: '1px dashed #cbd5e1',
                                      background: '#f8fafc',
                                      display: 'flex',
                                      alignItems: 'center',
                                      justifyContent: 'center',
                                      color: '#64748b',
                                      fontSize: 12,
                                    }}
                                  >
                                    Đang tải tệp ảnh bản mới...
                                  </div>
                                )}

                                {/* Chi tiết bản mới: Cùng 4 dòng đồng bộ, tô nhẹ dòng có sự thay đổi */}
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 12 }}>
                                  <div
                                    style={{
                                      display: 'flex',
                                      justifyContent: 'space-between',
                                      alignItems: 'center',
                                      padding: '4px 6px',
                                      borderRadius: 4,
                                      background: isRefDiff ? '#fefce8' : 'transparent',
                                      border: isRefDiff ? '1px dashed #fde047' : '1px solid transparent',
                                    }}
                                  >
                                    <span style={{ color: '#64748b' }}>Số hiệu:</span>
                                    <strong style={{ color: isRefDiff ? '#854d0e' : '#1e293b' }}>{newRef}</strong>
                                  </div>
                                  <div
                                    style={{
                                      display: 'flex',
                                      justifyContent: 'space-between',
                                      alignItems: 'center',
                                      padding: '4px 6px',
                                      borderRadius: 4,
                                      background: isIssuerDiff ? '#fefce8' : 'transparent',
                                      border: isIssuerDiff ? '1px dashed #fde047' : '1px solid transparent',
                                    }}
                                  >
                                    <span style={{ color: '#64748b' }}>Nơi cấp:</span>
                                    <span style={{ color: isIssuerDiff ? '#854d0e' : '#334155', fontWeight: isIssuerDiff ? 600 : 400 }}>
                                      {newIssuer}
                                    </span>
                                  </div>
                                  <div
                                    style={{
                                      display: 'flex',
                                      justifyContent: 'space-between',
                                      alignItems: 'center',
                                      padding: '4px 6px',
                                      borderRadius: 4,
                                      background: isIssueDateDiff ? '#fefce8' : 'transparent',
                                      border: isIssueDateDiff ? '1px dashed #fde047' : '1px solid transparent',
                                    }}
                                  >
                                    <span style={{ color: '#64748b' }}>Ngày cấp:</span>
                                    <span style={{ color: isIssueDateDiff ? '#854d0e' : '#334155', fontWeight: isIssueDateDiff ? 600 : 400 }}>
                                      {newIssueDate}
                                    </span>
                                  </div>
                                  {pair.kind !== 'CCHN' && (
                                    <div
                                      style={{
                                        display: 'flex',
                                        justifyContent: 'space-between',
                                        alignItems: 'center',
                                        padding: '4px 6px',
                                        borderRadius: 4,
                                        background: isExpiryDiff ? '#fefce8' : 'transparent',
                                        border: isExpiryDiff ? '1px dashed #fde047' : '1px solid transparent',
                                      }}
                                    >
                                      <span style={{ color: '#64748b' }}>Hạn dùng:</span>
                                      <strong style={{ color: isExpiryDiff ? '#854d0e' : '#1e293b' }}>{newExpiry}</strong>
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </section>
                )}

                {/* ── Lưới Tài liệu đính kèm còn lại (Thu gọn, trung tính, không lặp tài liệu đối chiếu) ── */}
                <section className="ud-section">
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      marginBottom: 12,
                    }}
                  >
                    <h3 style={{ margin: 0 }}>
                      Tài liệu đính kèm
                    </h3>
                    {docLoading && (
                      <span style={{ fontSize: 12, color: 'var(--muted)', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                        <RefreshCcw className="icon-sm" style={{ animation: 'spin 1s linear infinite' }} />
                        Đang lấy ảnh...
                      </span>
                    )}
                  </div>

                  {docList.length === 0 ? (
                    <div
                      style={{
                        padding: '28px 20px',
                        background: '#f8fafc',
                        borderRadius: 8,
                        border: '1px dashed #e2e8f0',
                        textAlign: 'center',
                        color: 'var(--muted)',
                      }}
                    >
                      <FileText style={{ width: 32, height: 32, margin: '0 auto 6px', opacity: 0.4 }} />
                      <p style={{ margin: 0, fontSize: 12.5 }}>
                        Không có tài liệu đính kèm bổ sung nào khác.
                      </p>
                    </div>
                  ) : (
                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
                        gap: 12,
                      }}
                    >
                      {docList.map((doc) => (
                        <div
                          key={doc.id || doc.kind}
                          style={{
                            border: '1px solid #e2e8f0',
                            borderRadius: 8,
                            background: '#fff',
                            overflow: 'hidden',
                            display: 'flex',
                            flexDirection: 'column',
                            boxShadow: '0 1px 2px rgba(0, 0, 0, 0.03)',
                          }}
                        >
                          {/* Card Header: Tên tài liệu bên trái, icon mở tab mới bên phải */}
                          <div
                            style={{
                              padding: '8px 12px',
                              borderBottom: '1px solid #f1f5f9',
                              background: '#fafafa',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              gap: 6,
                            }}
                          >
                            <span
                              style={{
                                fontSize: 12,
                                fontWeight: 600,
                                color: '#1e293b',
                                whiteSpace: 'nowrap',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                              }}
                              title={doc.title}
                            >
                              {doc.title}
                            </span>
                            {doc.url && (
                              <a
                                href={doc.url}
                                target="_blank"
                                rel="noreferrer"
                                style={{
                                  color: '#64748b',
                                  display: 'grid',
                                  placeItems: 'center',
                                  padding: 2,
                                  borderRadius: 4,
                                }}
                                title="Mở trong tab mới"
                                aria-label="Mở trong tab mới"
                              >
                                <ExternalLink style={{ width: 13, height: 13 }} />
                              </a>
                            )}
                          </div>

                          {/* Image Display: Nền xám nhạt trung tính, bấm vào để mở lightbox */}
                          <div
                            style={{
                              height: 140,
                              background: '#f8fafc',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              position: 'relative',
                              overflow: 'hidden',
                              cursor: doc.url ? 'pointer' : 'default',
                            }}
                            onClick={() => doc.url && setZoomImage(doc)}
                            title={doc.url ? 'Bấm để phóng to xem ảnh' : ''}
                          >
                            {doc.url ? (
                              <img
                                src={doc.url}
                                alt={doc.title}
                                loading="lazy"
                                style={{
                                  width: '100%',
                                  height: '100%',
                                  objectFit: 'contain',
                                }}
                              />
                            ) : (
                              <div style={{ padding: 12, textAlign: 'center', color: '#94a3b8', fontSize: 11.5 }}>
                                <FileText style={{ width: 24, height: 24, margin: '0 auto 4px', opacity: 0.5 }} />
                                <span>{doc.error || 'Đang tải tệp...'}</span>
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              </div>
            )}

            {/* ════════ TAB 3: HÀNH NGHỀ & CHUYÊN MÔN (THEO DESIGN USERDETAILMODAL) ════════ */}
            {activeTab === 'profile' && (
              <div className="ud-stack">
                {hasExpiredField && (
                  <div
                    style={{
                      background: '#fff1f2',
                      border: '1px solid #fecaca',
                      borderRadius: 8,
                      padding: '12px 16px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                    }}
                  >
                    <AlertTriangle style={{ width: 18, height: 18, color: '#dc2626', flexShrink: 0 }} />
                    <span style={{ fontSize: 13, color: '#991b1b', fontWeight: 500 }}>
                      {expiredReason}
                    </span>
                  </div>
                )}

                <div className="ud-stack">
                  <section className="ud-section" aria-labelledby="ud-ph-cchn">
                    <h3 id="ud-ph-cchn">Chứng chỉ hành nghề (CCHN)</h3>
                    <dl className="ud-list">
                      <Row label="Số CCHN" isMono>{licenceNumber}</Row>
                      <Row label="Cơ quan cấp">{licenceIssuer}</Row>
                      <Row label="Ngày cấp CCHN">
                        {licenceIssuedOn ? formatDateOnly(licenceIssuedOn) : '-'}
                      </Row>
                      <Row label="Trạng thái pháp lý">
                        <span className={`ud-state ${hasExpiredField || isSuspended ? 'danger' : 'ok'}`}>
                          {hasExpiredField
                            ? 'Chứng chỉ / CME quá hạn'
                            : isSuspended
                            ? 'Đang tạm ngưng'
                            : 'Đủ điều kiện hành nghề'}
                        </span>
                      </Row>
                      <div className="ud-row" style={{ alignItems: 'center' }}>
                        <dt>Cảnh báo khiếu nại</dt>
                        <dd
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: 12,
                            flexWrap: 'wrap',
                            margin: 0,
                          }}
                        >
                          {p.flagStatus === 'FLAGGED' ? (
                            <span className="ud-state warn" style={{ color: '#b45309' }}>
                              Cần chú ý ({p.upheldCount30d ?? 0} khiếu nại / 30 ngày)
                            </span>
                          ) : p.flagStatus === 'DISMISSED' ? (
                            <span className="ud-state neutral">
                              Đã bỏ qua{(p.upheldCount30d ?? 0) > 0 ? ` (${p.upheldCount30d} khiếu nại / 30 ngày)` : ''}
                            </span>
                          ) : (
                            <span className="ud-state ok">
                              Bình thường{(p.upheldCount30d ?? 0) > 0 ? ` (${p.upheldCount30d} khiếu nại / 30 ngày)` : ''}
                            </span>
                          )}

                          <button
                            type="button"
                            className="ud-copy"
                            onClick={() => setShowFlagDetail((prev) => !prev)}
                            style={{
                              borderRadius: 9999,
                              padding: '3px 12px',
                              fontSize: 12,
                              color: showFlagDetail ? 'var(--forest)' : undefined,
                              borderColor: showFlagDetail ? 'var(--forest)' : undefined,
                              background: showFlagDetail ? 'var(--pale)' : '#fff',
                            }}
                          >
                            <span>{showFlagDetail ? 'Ẩn chi tiết cờ' : 'Xem chi tiết cờ'}</span>
                          </button>
                        </dd>
                      </div>
                    </dl>

                    {showFlagDetail && (
                      <div style={{ marginTop: 8 }}>
                        <PharmacistFlagPanel
                          pharmacist={p}
                          onClose={() => setShowFlagDetail(false)}
                          onDismissSuccess={() => {
                            setDetail((prev) => (prev ? { ...prev, flagStatus: 'DISMISSED' } : prev))
                            if (onFlagDismissSuccess) onFlagDismissSuccess()
                          }}
                        />
                      </div>
                    )}
                  </section>

                  <section className="ud-section" aria-labelledby="ud-ph-spec">
                    <h3 id="ud-ph-spec">Chuyên môn & Thực hành</h3>
                    <dl className="ud-list">
                      <Row label="Nơi công tác">{workplace}</Row>
                      <Row label="Thâm niên">
                        <YearsEditor key={`${pharmacistId}-${expYears}`} pharmacistId={pharmacistId} years={expYears} />
                      </Row>
                      <Row label="Danh mục chuyên môn">
                        {specialties.length > 0 ? (
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                            {specialties.map((s, i) => (
                              <span
                                key={i}
                                style={{
                                  fontSize: 12,
                                  padding: '2px 8px',
                                  background: '#f2f6f2',
                                  border: '1px solid #d4e2d3',
                                  color: 'var(--forest)',
                                  borderRadius: 4,
                                  fontWeight: 500,
                                }}
                              >
                                {s}
                              </span>
                            ))}
                          </div>
                        ) : (
                          'Chưa cập nhật chuyên môn'
                        )}
                      </Row>
                      <Row label="Trực tuyến tư vấn">
                        <span className={`ud-state ${isOnDuty ? 'ok' : 'warn'}`}>
                          {isOnDuty ? 'Sẵn sàng nhận ca tư vấn' : 'Tạm nghỉ tư vấn'}
                        </span>
                      </Row>
                      <Row label="Quyền kiểm duyệt chuyên môn">
                        {renderReviewerControl()}
                      </Row>
                    </dl>
                  </section>
                </div>
              </div>
            )}

            {/* ════════ TAB 4: TÀI KHOẢN THỤ HƯỞNG (THEO DESIGN USERDETAILMODAL) ════════ */}
            {activeTab === 'bank' && (
              <div className="ud-stack">
                <div className="ud-stack">
                  <section className="ud-section" aria-labelledby="ud-ph-bank">
                    <h3 id="ud-ph-bank">Thông tin tài khoản ngân hàng</h3>
                    <dl className="ud-list">
                      <Row label="Ngân hàng thụ hưởng">{bankName}</Row>
                      <Row label="Số tài khoản" isMono>
                        <span style={{ color: 'var(--forest)', fontWeight: 600, fontSize: 14 }}>
                          {accountNumber}
                        </span>
                      </Row>
                      <Row label="Tên chủ tài khoản">{accountHolder}</Row>
                      <Row label="Loại tài khoản">Tài khoản nhận thù lao tư vấn chính thức</Row>
                      <Row label="Trạng thái xác thực">
                        <span className="ud-state ok">Đã xác thực</span>
                      </Row>
                    </dl>
                  </section>

                  <section className="ud-section" aria-labelledby="ud-ph-policy">
                    <h3 id="ud-ph-policy">Chính sách & Đối soát thù lao</h3>
                    <dl className="ud-list">
                      <Row label="Chu kỳ đối soát">Định kỳ hàng tuần (Thứ Hai)</Row>
                      <Row label="Phương thức chi trả">Chuyển khoản trực tiếp Napas 24/7</Row>
                      <Row label="Khấu trừ thuế TNCN">Biểu mẫu theo quy định Bộ Tài Chính</Row>
                      <Row label="Bộ phận kế toán">finance@drfamilyoi.com</Row>
                    </dl>
                  </section>
                </div>

                <div
                  style={{
                    background: '#f8faf9',
                    border: '1px solid var(--line)',
                    borderRadius: 8,
                    padding: '14px 18px',
                    fontSize: 12.5,
                    color: 'var(--muted)',
                    lineHeight: 1.6,
                  }}
                >
                  <p style={{ margin: 0 }}>
                    Thù lao từ các ca tư vấn dược lâm sàng sẽ được hệ thống DrFamilyOi đối soát định kỳ và tự động giải ngân về tài khoản thụ hưởng này sau khi được Quản trị viên đối chiếu hợp lệ.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── Dialog Xác nhận Duyệt & Kích hoạt lại ── */}
      {confirmActivateOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0, 0, 0, 0.45)',
            backdropFilter: 'blur(2px)',
            zIndex: 1200,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
          }}
          onClick={() => setConfirmActivateOpen(false)}
        >
          <div
            style={{
              background: '#fff',
              borderRadius: 12,
              padding: '20px 24px',
              maxWidth: 440,
              width: '100%',
              boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
              <div
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: '50%',
                  background: '#eef7ee',
                  color: 'var(--forest)',
                  display: 'grid',
                  placeItems: 'center',
                  flexShrink: 0,
                }}
              >
                <CheckCircle2 style={{ width: 20, height: 20 }} />
              </div>
              <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: 'var(--ink)' }}>
                Xác nhận duyệt & kích hoạt lại
              </h3>
            </div>

            <p style={{ fontSize: 13, color: '#475569', lineHeight: 1.5, margin: '0 0 16px' }}>
              Tài khoản của dược sĩ <strong style={{ color: 'var(--ink)' }}>{fullName}</strong> sẽ được kích hoạt lại hoạt động bình thường trên hệ thống DrFamilyOi.
            </p>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button
                type="button"
                className="btn secondary"
                style={{ height: 34, fontSize: 12.5 }}
                onClick={() => setConfirmActivateOpen(false)}
              >
                Hủy
              </button>
              <button
                type="button"
                className="btn"
                style={{
                  height: 34,
                  fontSize: 12.5,
                  background: 'var(--forest)',
                  borderColor: 'var(--forest)',
                  color: '#fff',
                }}
                onClick={() => {
                  setConfirmActivateOpen(false)
                  onClose()
                  onAction(p, 'activate')
                }}
              >
                Xác nhận kích hoạt
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Dialog Giữ tạm ngưng & Chỉnh sửa lý do (Dựng UI, TODO API) ── */}
      {keepSuspendOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0, 0, 0, 0.45)',
            backdropFilter: 'blur(2px)',
            zIndex: 1200,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
          }}
          onClick={() => setKeepSuspendOpen(false)}
        >
          <div
            style={{
              background: '#fff',
              borderRadius: 12,
              padding: '20px 24px',
              maxWidth: 480,
              width: '100%',
              boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
              <div
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: '50%',
                  background: '#fee2e2',
                  color: '#dc2626',
                  display: 'grid',
                  placeItems: 'center',
                  flexShrink: 0,
                }}
              >
                <UserX style={{ width: 20, height: 20 }} />
              </div>
              <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: 'var(--ink)' }}>
                Giữ tạm ngưng & Cập nhật lý do
              </h3>
            </div>

            <p style={{ fontSize: 12.5, color: '#64748b', margin: '0 0 12px' }}>
              Tài khoản dược sĩ <strong style={{ color: 'var(--ink)' }}>{fullName}</strong> sẽ tiếp tục ở trạng thái tạm ngưng. Bạn có thể cập nhật lý do yêu cầu dược sĩ bổ sung tài liệu:
            </p>

            <div style={{ marginBottom: 16 }}>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#334155', marginBottom: 6 }}>
                Lý do tạm ngưng / Yêu cầu tài liệu:
              </label>
              <textarea
                rows={3}
                value={keepSuspendReason || p.suspension_reason || p.suspended_reason || p.reason || expiredReason || ''}
                onChange={(e) => setKeepSuspendReason(e.target.value)}
                placeholder="Nhập lý do tài liệu chưa hợp lệ hoặc cần bổ sung..."
                style={{
                  width: '100%',
                  padding: '8px 10px',
                  fontSize: 12.5,
                  border: '1px solid #cbd5e1',
                  borderRadius: 6,
                  outline: 'none',
                  resize: 'vertical',
                  fontFamily: 'inherit',
                  boxSizing: 'border-box',
                }}
              />
              <span style={{ fontSize: 11, color: '#94a3b8', marginTop: 4, display: 'block' }}>
                * Dược sĩ sẽ nhìn thấy lý do này trên ứng dụng để nộp lại tài liệu chính xác.
              </span>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button
                type="button"
                className="btn secondary"
                style={{ height: 34, fontSize: 12.5 }}
                onClick={() => setKeepSuspendOpen(false)}
              >
                Hủy
              </button>
              <button
                type="button"
                className="btn red-btn"
                style={{
                  height: 34,
                  fontSize: 12.5,
                  background: 'var(--red)',
                  borderColor: 'var(--red)',
                  color: '#fff',
                }}
                onClick={() => {
                  // TODO: Kết nối API cập nhật lý do tạm ngưng chuyên biệt khi backend hỗ trợ
                  const finalReason = keepSuspendReason || p.suspension_reason || p.suspended_reason || p.reason || expiredReason
                  setKeepSuspendOpen(false)
                  onClose()
                  onAction(p, 'suspend', finalReason)
                }}
              >
                Lưu & Giữ tạm ngưng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Lightbox phóng to ảnh toàn màn hình ── */}
      {zoomImage && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(5, 10, 6, 0.9)',
            backdropFilter: 'blur(6px)',
            WebkitBackdropFilter: 'blur(6px)',
            zIndex: 1100,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 20,
          }}
          onClick={() => setZoomImage(null)}
        >
          <div
            style={{
              position: 'relative',
              maxWidth: '92vw',
              maxHeight: '90vh',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              style={{
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                color: '#fff',
                marginBottom: 10,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontSize: 14, fontWeight: 500 }}>{zoomImage.title}</span>
                {zoomImage.kind !== 'CCHN' && !/cchn|chứng chỉ hành nghề/i.test(zoomImage.title) && (zoomImage.expired || isExpired(zoomImage.expires_on)) && (
                  <span style={{ background: '#dc2626', color: '#fff', fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 4, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <AlertTriangle style={{ width: 12, height: 12 }} /> ĐÃ HẾT HẠN
                  </span>
                )}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <a
                  href={zoomImage.url}
                  target="_blank"
                  rel="noreferrer"
                  style={{
                    color: '#cadac8',
                    textDecoration: 'none',
                    fontSize: 12,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 4,
                  }}
                >
                  <ExternalLink style={{ width: 14, height: 14 }} /> Xem kích thước gốc
                </a>
                <button
                  type="button"
                  onClick={() => setZoomImage(null)}
                  style={{
                    background: 'rgba(255,255,255,0.15)',
                    border: 0,
                    borderRadius: '50%',
                    color: '#fff',
                    width: 32,
                    height: 32,
                    cursor: 'pointer',
                    display: 'grid',
                    placeItems: 'center',
                  }}
                >
                  <X style={{ width: 18, height: 18 }} />
                </button>
              </div>
            </div>

            <img
              src={zoomImage.url}
              alt={zoomImage.title}
              style={{
                maxWidth: '100%',
                maxHeight: '82vh',
                objectFit: 'contain',
                borderRadius: 6,
                boxShadow: '0 20px 50px rgba(0,0,0,0.5)',
              }}
            />
          </div>
        </div>
      )}
    </>
  )
}
