import { useEffect, useState } from 'react'
import {
  getPharmacistApplications,
  reviewPharmacistApplication,
  requestChangesPharmacistApplication,
} from '../services/api'
import ApprovalHeader from '../components/pharmacist/ApprovalHeader'
import ApprovalQueue from '../components/pharmacist/ApprovalQueue'
import ApprovalDetail from '../components/pharmacist/ApprovalDetail'
import DocumentModal from '../components/pharmacist/DocumentModal'
import ReviewModal from '../components/pharmacist/ReviewModal'
import {
  getDocumentSignedUrl,
  getAppEmail,
  getAppLicenceNumber,
  getAppName,
  getAppWorkplace,
} from '../components/pharmacist/approvalUtils'

export default function PharmacistApproval() {
  const [allApps, setAllApps] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [toast, setToast] = useState(null)
  const [filter, setFilter] = useState('ALL')
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState(null)
  const [previewDoc, setPreviewDoc] = useState(null)
  const [loadingDoc, setLoadingDoc] = useState(false)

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
          if (!prev) return list[0]
          const found = list.find((a) => a.id === prev.id)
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
      alert(`Thao tác không thành công: ${err.message}`)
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
        />

        <ApprovalDetail
          selected={selected}
          filter={filter}
          onOpenDoc={handleOpenDoc}
          onOpenReviewModal={({ action = 'approve', approve = true, notes = '' }) =>
            setReviewModal({ open: true, action, approve, notes, submitting: false })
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
    </>
  )
}
