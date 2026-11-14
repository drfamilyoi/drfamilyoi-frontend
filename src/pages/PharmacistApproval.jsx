import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import {
  activatePharmacist,
  getPharmacistApplications,
  recheckPharmacistApplication,
  reviewPharmacistApplication,
  requestChangesPharmacistApplication,
  suspendPharmacist,
} from '../services/api'
import ApprovalHeader from '../components/pharmacist/ApprovalHeader'
import ApprovalQueue from '../components/pharmacist/ApprovalQueue'
import ApprovalDetail from '../components/pharmacist/ApprovalDetail'
import DocumentModal from '../components/pharmacist/DocumentModal'
import ReviewModal from '../components/pharmacist/ReviewModal'
import PharmacistDetailModal from '../components/pharmacist-mgmt/PharmacistDetailModal'
import PharmacistActionModal from '../components/pharmacist-mgmt/PharmacistActionModal'
import {
  getDocumentSignedUrl,
  getAppEmail,
  getAppLicenceNumber,
  getAppName,
  getAppWorkplace,
  canApprove,
} from '../components/pharmacist/approvalUtils'

export default function PharmacistApproval() {
  const location = useLocation()
  const [targetOpenId] = useState(() => location.state?.openId || null)
  const [allApps, setAllApps] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [toast, setToast] = useState(null)
  const [filter, setFilter] = useState('ALL')
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState(() => location.state?.openItem || null)
  const [previewDoc, setPreviewDoc] = useState(null)
  const [ackMark, setAckMark] = useState(null) // { id, at }
  const [rechecking, setRechecking] = useState(null) // id đang kiểm
  const [readyOnly, setReadyOnly] = useState(false)
  const [loadingDoc, setLoadingDoc] = useState(false)

  // Modal chi tiết hồ sơ khi chuyển từ Dashboard sang
  const [detailModal, setDetailModal] = useState(() => {
    const openItem = location.state?.openItem
    const openId = location.state?.openId
    if (openItem || openId) {
      return {
        open: true,
        pharmacist: openItem || { id: openId, user_id: openId },
      }
    }
    return { open: false, pharmacist: null }
  })
  const [actionModal, setActionModal] = useState({
    open: false,
    type: 'suspend',
    pharmacist: null,
    defaultReason: '',
    submitting: false,
  })

  useEffect(() => {
    if (location.state?.openId || location.state?.openItem) {
      window.history.replaceState({}, '')
    }
  }, [location.state])

  // Review confirmation modal state
  const [reviewModal, setReviewModal] = useState({
    open: false,
    action: 'approve', // 'approve' | 'reject' | 'changes_requested'
    approve: true,
    notes: '',
    submitting: false,
  })

  // Document preview handler
  const handleOpenDoc = async (doc) => {
    setLoadingDoc(true)
    setPreviewDoc({ ...doc, url: null, error: null })
    try {
      const signedUrl = await getDocumentSignedUrl(doc.path)
      if (signedUrl) {
        setPreviewDoc({ ...doc, url: signedUrl, error: null })
      } else {
        setPreviewDoc({
          ...doc,
          url: null,
          error: 'Tệp không khả dụng hoặc chưa được tải lên kho lưu trữ.',
        })
      }
    } catch (err) {
      setPreviewDoc({ ...doc, url: null, error: err.message || 'Lỗi khi tải ảnh' })
    } finally {
      setLoadingDoc(false)
    }
  }

  // Load applications from backend
  const fetchApps = async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await getPharmacistApplications({ status: 'ALL' })
      const list = Array.isArray(data) ? data : data?.content || []
      setAllApps(list)
      if (list.length > 0) {
        setSelected((prev) => {
          if (targetOpenId) {
            const matchedTarget = list.find(
              (a) =>
                String(a.id) === String(targetOpenId) ||
                String(a.user_id) === String(targetOpenId) ||
                String(a.users?.id) === String(targetOpenId)
            )
            if (matchedTarget) return matchedTarget
          }
          if (!prev) return list[0]
          const found = list.find(
            (a) => a.id === prev.id || (prev.user_id && a.user_id === prev.user_id)
          )
          return found || list[0]
        })
      } else {
        setSelected(null)
      }
    } catch (err) {
      console.error('[PharmacistApproval] Fetch error:', err)
      setError(err.message || 'Không thể tải danh sách hồ sơ dược sĩ từ máy chủ.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchApps()
  }, [])

  // Calculate counts for tab badges
  const counts = {
    ALL: allApps.length,
    PENDING: allApps.filter((a) => a.status === 'PENDING').length,
    CHANGES_REQUESTED: allApps.filter((a) => a.status === 'CHANGES_REQUESTED').length,
    APPROVED: allApps.filter((a) => a.status === 'APPROVED').length,
    REJECTED: allApps.filter((a) => a.status === 'REJECTED').length,
  }

  // Tab change with immediate selected sync
  const handleTabChange = (newFilter) => {
    setFilter(newFilter)
    const nextVisible = allApps.filter((a) => {
      if (newFilter !== 'ALL' && a.status !== newFilter) return false
      if (!search) return true
      const q = search.toLowerCase().trim()
      const name = getAppName(a).toLowerCase()
      const email = getAppEmail(a).toLowerCase()
      const licence = getAppLicenceNumber(a).toLowerCase()
      const workplace = getAppWorkplace(a).toLowerCase()
      return name.includes(q) || email.includes(q) || licence.includes(q) || workplace.includes(q)
    })
    setSelected(nextVisible[0] || null)
  }

  // Filtered list based on active tab and search query
  const visible = allApps.filter((a) => {
    // The open application stays listed, so a recheck that turns it FAILED does not yank it away.
    if (readyOnly && a.id !== selected?.id && !(a.status === 'PENDING' && (canApprove(a, false) || a.precheck_status === 'NEEDS_REVIEW'))) return false
    if (filter !== 'ALL' && a.status !== filter) return false
    if (!search) return true
    const q = search.toLowerCase().trim()
    const name = getAppName(a).toLowerCase()
    const email = getAppEmail(a).toLowerCase()
    const licence = getAppLicenceNumber(a).toLowerCase()
    const workplace = getAppWorkplace(a).toLowerCase()
    return name.includes(q) || email.includes(q) || licence.includes(q) || workplace.includes(q)
  })

  // Ensure selected state matches current visible items when filter/list changes
  useEffect(() => {
    if (visible.length === 0) {
      setSelected(null)
    } else if (!selected || !visible.some((a) => a.id === selected.id)) {
      setSelected(visible[0] || null)
    }
  }, [filter, visible.length])

  const acknowledged = !!selected && ackMark?.id === selected.id && ackMark?.at === selected.precheck_at
  const onAcknowledge = (v) => setAckMark(v ? { id: selected.id, at: selected.precheck_at } : null)

  const handleRecheck = async () => {
    if (!selected) return
    const id = selected.id
    setRechecking(id)
    try {
      const r = await recheckPharmacistApplication(id)
      const patch = {
        precheck_status: r?.precheck_status,
        precheck_detail: r?.precheck_detail,
        precheck_at: r?.precheck_at || new Date().toISOString(),
        precheck_acknowledged_by: null,
      }
      setAllApps((prev) => prev.map((a) => (a.id === id ? { ...a, ...patch } : a)))
      setSelected((prev) => (prev?.id === id ? { ...prev, ...patch } : prev))
    } catch (err) {
      if (err.code === 'ECONNABORTED') fetchApps()
      alert(`Không chạy lại được: ${err.response?.data?.error || err.message}`)
    } finally {
      setRechecking((cur) => (cur === id ? null : cur))
    }
  }

  // Handle Review action submit
  const handleReviewSubmit = async (e) => {
    e.preventDefault()
    if (!selected) return

    setReviewModal((m) => ({ ...m, submitting: true }))
    try {
      const isChangesRequested = reviewModal.action === 'changes_requested'
      let newStatus = 'APPROVED'

      if (isChangesRequested) {
        await requestChangesPharmacistApplication(selected.id, {
          notes: reviewModal.notes,
        })
        newStatus = 'CHANGES_REQUESTED'
        setToast(`Đã gửi yêu cầu bổ sung hồ sơ Dược sĩ ${getAppName(selected)}.`)
      } else {
        const isApprove = reviewModal.action === 'approve' || reviewModal.approve
        await reviewPharmacistApplication(selected.id, {
          approve: isApprove,
          notes: reviewModal.notes,
          acknowledged: reviewModal.acknowledged,
        })
        newStatus = isApprove ? 'APPROVED' : 'REJECTED'
        setToast(
          isApprove
            ? `Đã phê duyệt hồ sơ Dược sĩ ${getAppName(selected)}.`
            : `Đã từ chối hồ sơ Dược sĩ ${getAppName(selected)}.`
        )
      }

      setAllApps((prev) =>
        prev.map((item) =>
          item.id === selected.id
            ? {
                ...item,
                status: newStatus,
                rejection_reason: reviewModal.notes,
                reviewed_at: new Date().toISOString(),
              }
            : item
        )
      )
      setSelected((prev) =>
        prev
          ? {
              ...prev,
              status: newStatus,
              rejection_reason: reviewModal.notes,
              reviewed_at: new Date().toISOString(),
            }
          : null
      )
      setReviewModal({ open: false, action: 'approve', approve: true, notes: '', submitting: false })
      fetchApps()
    } catch (err) {
      const msg = err.response?.data?.error || err.message || ''
      if (msg.includes('precheck not passed')) {
        alert('Hồ sơ chưa qua kiểm tra trước — tải lại để xem kết quả mới nhất.')
        fetchApps()
      } else {
        alert(`Thao tác không thành công: ${msg}`)
      }
      setReviewModal((m) => ({ ...m, submitting: false }))
    }
  }

  return (
    <>
      <ApprovalHeader
        filter={filter}
        onTabChange={handleTabChange}
        counts={counts}
        onRefresh={fetchApps}
      />

      {toast && (
        <div className="pa-toast" role="status">
          <span>✓ {toast}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            style={{ background: 'transparent', border: 0, cursor: 'pointer', color: 'inherit' }}
          >
            ✕
          </button>
        </div>
      )}

      {error && (
        <div className="error-strip" role="alert">
          <span>⚠ {error}</span>
        </div>
      )}

      <div className="pa-layout">
        <ApprovalQueue
          visible={visible}
          loading={loading}
          hasLoadedApps={allApps.length > 0}
          selectedId={selected?.id}
          onSelect={setSelected}
          search={search}
          onSearchChange={setSearch}
          readyOnly={readyOnly}
          onReadyOnlyChange={setReadyOnly}
        />

        <ApprovalDetail
          selected={selected}
          filter={filter}
          onOpenDoc={handleOpenDoc}
          acknowledged={acknowledged}
          onAcknowledge={onAcknowledge}
          rechecking={rechecking === selected?.id}
          onRecheck={handleRecheck}
          onOpenReviewModal={({ action = 'approve', approve = true, notes = '', acknowledged: ack = false }) =>
            setReviewModal({ open: true, action, approve, notes, acknowledged: ack, submitting: false })
          }
        />
      </div>

      <DocumentModal
        doc={previewDoc}
        loading={loadingDoc}
        onClose={() => setPreviewDoc(null)}
      />

      <ReviewModal
        modalState={reviewModal}
        applicantName={selected ? getAppName(selected) : ''}
        onChangeNotes={(notes) => setReviewModal((m) => ({ ...m, notes }))}
        onSubmit={handleReviewSubmit}
        onClose={() => setReviewModal((m) => ({ ...m, open: false }))}
      />

      <PharmacistDetailModal
        open={detailModal.open}
        pharmacist={detailModal.pharmacist}
        onClose={() => setDetailModal({ open: false, pharmacist: null })}
        onAction={(pharmacist, actionType, defaultReason) => {
          setActionModal({
            open: true,
            type: actionType,
            pharmacist,
            defaultReason: defaultReason || '',
            submitting: false,
          })
        }}
      />

      <PharmacistActionModal
        open={actionModal.open}
        type={actionModal.type}
        pharmacist={actionModal.pharmacist}
        defaultReason={actionModal.defaultReason}
        submitting={actionModal.submitting}
        onConfirm={async (reason) => {
          const { pharmacist, type } = actionModal
          if (!pharmacist) return
          const id = pharmacist.user_id || pharmacist.id
          const fullName = pharmacist.users?.full_name || pharmacist.fullName || 'Dược sĩ'
          setActionModal((m) => ({ ...m, submitting: true }))
          try {
            if (type === 'suspend') {
              await suspendPharmacist(id, reason)
              setToast(`Đã tạm ngưng tài khoản DS. ${fullName}.`)
            } else {
              await activatePharmacist(id)
              setToast(`Đã kích hoạt lại tài khoản DS. ${fullName}.`)
            }
            setActionModal({
              open: false,
              type: 'suspend',
              pharmacist: null,
              defaultReason: '',
              submitting: false,
            })
            fetchApps()
          } catch (err) {
            alert(`Thao tác không thành công: ${err.message}`)
            setActionModal((m) => ({ ...m, submitting: false }))
          }
        }}
        onClose={() => setActionModal((m) => ({ ...m, open: false, defaultReason: '' }))}
      />
    </>
  )
}
