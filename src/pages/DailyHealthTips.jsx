import { useEffect, useMemo, useRef, useState } from 'react'
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Edit3,
  EyeOff,
  ImagePlus,
  LayoutGrid,
  Lightbulb,
  List,
  Loader2,
  Plus,
  RefreshCcw,
  Search,
  Smartphone,
  Trash2,
  X,
} from 'lucide-react'
import {
  createDailyTip,
  deleteDailyTip,
  listDailyTips,
  setDailyTipActive,
  updateDailyTip,
  validateTipImage,
} from '../services/healthTipsService'
import { sanitizeApiErrorMessage } from '../services/api'
import './DailyHealthTips.css'
import { useToast } from '../hooks/useToast'

const emptyForm = {
  title: '',
  content: '',
  isActive: true,
  imageFile: null,
  currentImageUrl: null,
  removeImage: false,
}

function friendlyError(error) {
  const message = error?.message || ''
  if (/row-level security|permission denied|403/i.test(message)) {
    return 'Bạn không có quyền quản lý mẹo sức khỏe. Vui lòng kiểm tra lại quyền của tài khoản.'
  }
  if (/bucket.*not found/i.test(message)) {
    return 'Kho lưu trữ ảnh hệ thống hiện chưa sẵn sàng. Vui lòng thử lại sau.'
  }
  return sanitizeApiErrorMessage(error)
}

function formatDate(value) {
  if (!value) return '—'
  return new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(value))
}

export default function DailyHealthTips() {
  const toast = useToast()
  const [tips, setTips] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [modalError, setModalError] = useState('')
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('all')
  const [viewMode, setViewMode] = useState('list')
  const [pageSize, setPageSize] = useState(10)
  const [page, setPage] = useState(1)
  const [editing, setEditing] = useState(undefined)
  const [form, setForm] = useState(emptyForm)
  const [previewUrl, setPreviewUrl] = useState(null)
  const [saving, setSaving] = useState(false)
  const [busyId, setBusyId] = useState(null)
  const [deleting, setDeleting] = useState(null)
  const [deleteError, setDeleteError] = useState('')
  const fileInputRef = useRef(null)

  const load = async () => {
    setLoading(true)
    setError('')
    try {
      const data = await listDailyTips()
      setTips(Array.isArray(data) ? data : [])
    } catch (caught) {
      setError(friendlyError(caught))
      setTips([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    let active = true
    listDailyTips()
      .then((data) => {
        if (active) setTips(Array.isArray(data) ? data : [])
      })
      .catch((caught) => {
        if (active) {
          setError(friendlyError(caught))
          setTips([])
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  useEffect(
    () => () => {
      if (previewUrl?.startsWith('blob:')) URL.revokeObjectURL(previewUrl)
    },
    [previewUrl]
  )

  const filteredTips = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase('vi')
    return tips.filter((tip) => {
      if (filter === 'active' && !tip.is_active) return false
      if (filter === 'inactive' && tip.is_active) return false
      if (!normalized) return true
      return `${tip.title} ${tip.content}`.toLocaleLowerCase('vi').includes(normalized)
    })
  }, [filter, query, tips])

  const effectivePageSize = viewMode === 'tiles' ? 9 : pageSize
  const pageCount = Math.max(1, Math.ceil(filteredTips.length / effectivePageSize))
  const currentPage = Math.min(page, pageCount)
  const pageStart = (currentPage - 1) * effectivePageSize
  const visibleTips = filteredTips.slice(pageStart, pageStart + effectivePageSize)

  const openCreate = () => {
    setEditing(null)
    setForm(emptyForm)
    setPreviewUrl(null)
    setModalError('')
  }

  const openEdit = (tip) => {
    setEditing(tip)
    setForm({
      title: tip.title || '',
      content: tip.content || '',
      isActive: Boolean(tip.is_active),
      imageFile: null,
      currentImageUrl: tip.image_url || null,
      removeImage: false,
    })
    setPreviewUrl(tip.image_url || null)
    setModalError('')
  }

  const closeEditor = () => {
    setEditing(undefined)
    setForm(emptyForm)
    setPreviewUrl(null)
    setModalError('')
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const chooseImage = (event) => {
    const file = event.target.files?.[0]
    if (!file) return
    try {
      validateTipImage(file)
      setModalError('')
      setForm((current) => ({ ...current, imageFile: file, removeImage: false }))
      setPreviewUrl(URL.createObjectURL(file))
    } catch (caught) {
      event.target.value = ''
      setModalError(friendlyError(caught))
    }
  }

  const removeSelectedImage = () => {
    setForm((current) => ({
      ...current,
      imageFile: null,
      removeImage: Boolean(current.currentImageUrl),
    }))
    setPreviewUrl(null)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const submit = async (event) => {
    event?.preventDefault?.()
    if (!form.title.trim() || !form.content.trim()) {
      setModalError('Vui lòng nhập đầy đủ tiêu đề và nội dung mẹo sức khỏe.')
      return
    }
    setSaving(true)
    setModalError('')
    try {
      const saved = editing
        ? await updateDailyTip(editing.id, form)
        : await createDailyTip(form)
      setTips((current) =>
        editing
          ? current.map((tip) => (tip.id === saved.id ? saved : tip))
          : [saved, ...current]
      )
      toast.success(editing ? 'Đã cập nhật mẹo sức khỏe thành công.' : 'Đã tạo mẹo sức khỏe mới thành công.')
      closeEditor()
    } catch (caught) {
      setModalError(friendlyError(caught))
    } finally {
      setSaving(false)
    }
  }

  const toggleActive = async (tip, e) => {
    e?.stopPropagation?.()
    setBusyId(tip.id)
    try {
      const saved = await setDailyTipActive(tip.id, !tip.is_active)
      setTips((current) => current.map((item) => (item.id === saved.id ? saved : item)))
      toast.success(
        saved.is_active
          ? 'Đã bật hiển thị mẹo sức khỏe trong vòng phân phối hằng ngày.'
          : 'Đã tạm ẩn mẹo sức khỏe khỏi vòng hiển thị hằng ngày.'
      )
    } catch (caught) {
      toast.error(friendlyError(caught))
    } finally {
      setBusyId(null)
    }
  }

  const openDelete = (tip) => {
    setDeleteError('')
    setDeleting(tip)
  }

  const confirmDelete = async () => {
    if (!deleting) return
    setBusyId(deleting.id)
    setDeleteError('')
    try {
      await deleteDailyTip(deleting)
      setTips((current) => current.filter((tip) => tip.id !== deleting.id))
      toast.success('Đã xóa vĩnh viễn mẹo sức khỏe.')
      setDeleting(null)
    } catch (caught) {
      setDeleteError(friendlyError(caught))
    } finally {
      setBusyId(null)
    }
  }

  const totalCount = tips.length
  const activeCount = tips.filter((tip) => tip.is_active).length
  const inactiveCount = totalCount - activeCount
  const activeRate = totalCount > 0 ? Math.round((activeCount / totalCount) * 100) : 0
  const editorOpen = editing !== undefined

  const statItems = [
    {
      label: 'TỔNG SỐ MẸO',
      value: totalCount,
      detail: `${activeCount} nội dung đang trong vòng phân phối`,
      icon: Lightbulb,
    },
    {
      label: 'ĐANG HIỂN THỊ',
      value: activeCount,
      detail: `${activeRate}% tỷ lệ nội dung đang hoạt động`,
      icon: CheckCircle2,
    },
    {
      label: 'ĐANG TẠM ẨN',
      value: inactiveCount,
      detail: 'Lưu trữ trong hệ thống, tạm ngừng hiển thị',
      icon: EyeOff,
    },
  ]

  return (
    <>
      {/* ── PAGE HEADER ĐỒNG BỘ HỆ THỐNG ── */}
      <header className="page-header">
        <div>
          <h1>Mẹo sức khỏe hằng ngày</h1>
          <p>Quản lý nội dung cẩm nang sức khỏe hiển thị mỗi ngày trên ứng dụng DrFamilyOi.</p>
        </div>

        <div className="header-actions" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button
            type="button"
            className="btn secondary"
            onClick={load}
            disabled={loading}
            title="Tải lại danh sách"
          >
            <RefreshCcw
              className="icon-sm"
              style={{
                width: 14,
                height: 14,
                animation: loading ? 'spin 1s linear infinite' : 'none',
              }}
              aria-hidden="true"
            />
            <span>Làm mới</span>
          </button>

          <button type="button" className="btn" onClick={openCreate}>
            <Plus style={{ width: 15, height: 15 }} aria-hidden="true" />
            <span>Thêm mẹo mới</span>
          </button>
        </div>
      </header>

      {/* ── LỖI TẢI DANH SÁCH ── */}
      {error && (
        <div className="error-strip" role="alert" style={{ marginBottom: 14 }}>
          <AlertCircle style={{ width: 15, height: 15, flexShrink: 0 }} />
          <span>{error}</span>
          <button type="button" className="btn secondary sm" onClick={load} style={{ marginLeft: 'auto' }}>
            Thử lại
          </button>
        </div>
      )}

      {/* ── 3 THẺ CHỈ SỐ TỔNG QUAN (.stats.three) ── */}
      <section className="stats three" aria-label="Tổng quan mẹo sức khỏe">
        {statItems.map((it) => {
          const Icon = it.icon
          return (
            <article key={it.label} className="stat" style={{ borderRadius: 6 }}>
              <div className="stat-icon" aria-hidden="true">
                <Icon style={{ width: 17, height: 17 }} />
              </div>
              <small style={{ fontWeight: 600, letterSpacing: '0.08em' }}>{it.label}</small>
              <strong style={{ fontSize: 28, margin: '14px 0 6px' }}>{it.value}</strong>
              <p style={{ fontSize: 12 }}>{it.detail}</p>
            </article>
          )
        })}
      </section>

      {/* ── BẢNG DỮ LIỆU & THANH CÔNG CỤ (.panel) ── */}
      <section className="panel" style={{ borderRadius: 8, overflow: 'hidden' }}>
        {/* Thanh Tab lọc trạng thái */}
        <div className="pm-modal-tabs" style={{ padding: '0 16px' }}>
          {[
            { key: 'all', label: 'Tất cả nội dung', count: totalCount },
            { key: 'active', label: 'Đang hiển thị', count: activeCount },
            { key: 'inactive', label: 'Đang tạm ẩn', count: inactiveCount },
          ].map((tab) => {
            const isActive = filter === tab.key
            return (
              <button
                key={tab.key}
                type="button"
                className={`pm-modal-tab ${isActive ? 'active' : ''}`}
                onClick={() => {
                  setFilter(tab.key)
                  setPage(1)
                }}
              >
                <span>{tab.label}</span>
                <span className="pa-tab-badge">{tab.count}</span>
              </button>
            )
          })}
        </div>

        {/* Toolbar tìm kiếm & chế độ xem */}
        <div
          className="toolbar"
          style={{
            flexWrap: 'wrap',
            gap: 10,
            padding: '12px 16px',
            borderBottom: '1px solid var(--line)',
            backgroundColor: '#fff',
          }}
        >
          <div className="search" style={{ flex: '1 1 260px', minWidth: 200 }}>
            <Search aria-hidden="true" style={{ width: 15, height: 15, color: 'var(--muted)' }} />
            <input
              type="search"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value)
                setPage(1)
              }}
              placeholder="Tìm theo tiêu đề hoặc nội dung mẹo sức khỏe..."
              aria-label="Tìm kiếm mẹo sức khỏe"
            />
          </div>

          {viewMode === 'list' && (
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value))
                setPage(1)
              }}
              aria-label="Số dòng mỗi trang"
              style={{ minWidth: 130, borderRadius: 6 }}
            >
              <option value={10}>10 mẹo / trang</option>
              <option value={20}>20 mẹo / trang</option>
              <option value={50}>50 mẹo / trang</option>
            </select>
          )}

          <div className="ht-view-switch" role="group" aria-label="Chế độ hiển thị">
            <button
              type="button"
              className={`ht-view-btn ${viewMode === 'list' ? 'active' : ''}`}
              onClick={() => {
                setViewMode('list')
                setPage(1)
              }}
              title="Xem dạng bảng danh sách"
            >
              <List style={{ width: 14, height: 14 }} aria-hidden="true" />
              <span>Danh sách</span>
            </button>
            <button
              type="button"
              className={`ht-view-btn ${viewMode === 'tiles' ? 'active' : ''}`}
              onClick={() => {
                setViewMode('tiles')
                setPage(1)
              }}
              title="Xem dạng thẻ ảnh"
            >
              <LayoutGrid style={{ width: 14, height: 14 }} aria-hidden="true" />
              <span>Thẻ ảnh</span>
            </button>
          </div>
        </div>

        {/* Nội dung danh sách / lưới */}
        {loading ? (
          <div style={{ textAlign: 'center', padding: '44px 16px', color: 'var(--muted)', fontSize: 13 }}>
            Đang tải danh sách mẹo sức khỏe từ máy chủ…
          </div>
        ) : filteredTips.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '44px 16px', color: 'var(--muted)', fontSize: 13 }}>
            Không tìm thấy mẹo sức khỏe phù hợp. Hãy thêm mẹo mới hoặc thay đổi bộ lọc.
          </div>
        ) : viewMode === 'list' ? (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th style={{ width: '48%' }}>NỘI DUNG MẸO SỨC KHỎE</th>
                  <th style={{ width: '14%' }}>MINH HỌA</th>
                  <th style={{ width: '15%' }}>CẬP NHẬT</th>
                  <th style={{ width: '13%' }}>TRẠNG THÁI</th>
                  <th style={{ textAlign: 'right', width: '10%', minWidth: 110 }}>THAO TÁC</th>
                </tr>
              </thead>
              <tbody>
                {visibleTips.map((tip) => {
                  const isBusy = busyId === tip.id
                  return (
                    <tr
                      key={tip.id}
                      onClick={() => openEdit(tip)}
                      style={{ cursor: 'pointer' }}
                    >
                      {/* 1. Nội dung mẹo */}
                      <td>
                        <div className="ht-row-main">
                          <div className="ht-thumb">
                            {tip.image_url ? (
                              <img src={tip.image_url} alt="" loading="lazy" />
                            ) : (
                              <Lightbulb style={{ width: 16, height: 16, color: 'var(--forest)' }} />
                            )}
                          </div>
                          <div className="ut-person-text" style={{ minWidth: 0 }}>
                            <strong title={tip.title}>{tip.title}</strong>
                            <span title={tip.content}>{tip.content}</span>
                          </div>
                        </div>
                      </td>

                      {/* 2. Minh họa */}
                      <td className="ut-cell-text">
                        {tip.image_url ? (
                          <span>Có ảnh đính kèm</span>
                        ) : (
                          <span className="ut-cell-muted">Không có ảnh</span>
                        )}
                      </td>

                      {/* 3. Thời gian cập nhật */}
                      <td className="ut-cell-text">
                        <span className="ut-cell-muted">
                          {formatDate(tip.updated_at || tip.created_at)}
                        </span>
                      </td>

                      {/* 4. Trạng thái */}
                      <td>
                        <button
                          type="button"
                          className="ht-status-btn"
                          disabled={isBusy}
                          onClick={(e) => toggleActive(tip, e)}
                          title={tip.is_active ? 'Nhấn để tạm ẩn mẹo này' : 'Nhấn để bật hiển thị mẹo này'}
                        >
                          <span className={`ut-state ${tip.is_active ? 'ok' : ''}`}>
                            {tip.is_active ? 'Đang hiển thị' : 'Tạm ẩn'}
                          </span>
                        </button>
                      </td>

                      {/* 5. Thao tác */}
                      <td style={{ textAlign: 'right' }}>
                        <div className="ut-actions">
                          <button
                            type="button"
                            className="user-row-expand-btn"
                            onClick={(e) => {
                              e.stopPropagation()
                              openEdit(tip)
                            }}
                            title="Chỉnh sửa mẹo sức khỏe"
                            aria-label={`Chỉnh sửa ${tip.title}`}
                          >
                            <Edit3 style={{ width: 14, height: 14 }} />
                          </button>

                          <button
                            type="button"
                            className="user-row-expand-btn ht-delete-btn"
                            onClick={(e) => {
                              e.stopPropagation()
                              openDelete(tip)
                            }}
                            title="Xóa mẹo sức khỏe"
                            aria-label={`Xóa ${tip.title}`}
                          >
                            <Trash2 style={{ width: 14, height: 14 }} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="ht-cards-grid">
            {visibleTips.map((tip) => {
              const isBusy = busyId === tip.id
              return (
                <article
                  key={tip.id}
                  className={`ht-card ${tip.is_active ? '' : 'is-inactive'}`}
                  onClick={() => openEdit(tip)}
                >
                  <div className="ht-card-media">
                    {tip.image_url ? (
                      <img src={tip.image_url} alt="" loading="lazy" />
                    ) : (
                      <div className="ht-card-placeholder">
                        <Lightbulb style={{ width: 28, height: 28, color: 'var(--forest)', opacity: 0.65 }} />
                      </div>
                    )}
                    <span className={`ht-card-badge ${tip.is_active ? 'ok' : ''}`}>
                      {tip.is_active ? 'Đang hiển thị' : 'Tạm ẩn'}
                    </span>
                  </div>

                  <div className="ht-card-body">
                    <div className="ht-card-date">
                      Cập nhật {formatDate(tip.updated_at || tip.created_at)}
                    </div>
                    <h3 className="ht-card-title" title={tip.title}>
                      {tip.title}
                    </h3>
                    <p className="ht-card-desc">{tip.content}</p>
                  </div>

                  <footer className="ht-card-footer" onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      className="tip-toggle"
                      disabled={isBusy}
                      onClick={(e) => toggleActive(tip, e)}
                    >
                      <span className={tip.is_active ? 'on' : ''}>
                        <i />
                      </span>
                      <span>{tip.is_active ? 'Đang hiển thị' : 'Đang tạm ẩn'}</span>
                    </button>

                    <div style={{ display: 'flex', gap: 6 }}>
                      <button
                        type="button"
                        className="user-row-expand-btn"
                        onClick={() => openEdit(tip)}
                        title="Chỉnh sửa"
                        aria-label={`Chỉnh sửa ${tip.title}`}
                      >
                        <Edit3 style={{ width: 14, height: 14 }} />
                      </button>
                      <button
                        type="button"
                        className="user-row-expand-btn ht-delete-btn"
                        onClick={() => openDelete(tip)}
                        title="Xóa"
                        aria-label={`Xóa ${tip.title}`}
                      >
                        <Trash2 style={{ width: 14, height: 14 }} />
                      </button>
                    </div>
                  </footer>
                </article>
              )
            })}
          </div>
        )}

        {/* ── PHÂN TRANG ĐỒNG BỘ ── */}
        {filteredTips.length > 0 && (
          <div
            className="toolbar"
            style={{
              justifyContent: 'space-between',
              padding: '11px 16px',
              borderTop: '1px solid var(--line)',
              backgroundColor: '#fff',
            }}
          >
            <span className="muted" style={{ fontSize: 12 }}>
              Tổng số <strong>{filteredTips.length}</strong> mẹo sức khỏe · Trang{' '}
              <strong>{currentPage}</strong> / {pageCount}
            </span>

            <div style={{ display: 'flex', gap: 6 }}>
              <button
                type="button"
                className="btn secondary"
                disabled={currentPage <= 1 || loading}
                onClick={() => setPage(currentPage - 1)}
                style={{ padding: '5px 11px', fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 4 }}
              >
                <ChevronLeft style={{ width: 14, height: 14 }} aria-hidden="true" />
                <span>Trước</span>
              </button>
              <button
                type="button"
                className="btn secondary"
                disabled={currentPage >= pageCount || loading}
                onClick={() => setPage(currentPage + 1)}
                style={{ padding: '5px 11px', fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 4 }}
              >
                <span>Sau</span>
                <ChevronRight style={{ width: 14, height: 14 }} aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </section>

      {/* ── MODAL THÊM / CẬP NHẬT MẸO SỨC KHỎE (ĐỒNG BỘ DESIGN SYSTEM) ── */}
      {editorOpen && (
        <div
          className="backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="tips-editor-title"
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 25, 18, 0.45)',
            backdropFilter: 'blur(2px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px 16px',
            zIndex: 1000,
          }}
          onMouseDown={(event) => event.target === event.currentTarget && closeEditor()}
        >
          <div
            className="modal"
            style={{
              position: 'relative',
              background: '#fff',
              borderRadius: 10,
              width: 'min(980px, 100%)',
              maxHeight: 'min(94vh, 790px)',
              display: 'flex',
              flexDirection: 'column',
              textAlign: 'left',
              boxShadow: '0 24px 60px rgba(0,0,0,0.25)',
              borderTop: '4px solid var(--forest)',
              padding: 0,
              overflow: 'hidden',
            }}
            onMouseDown={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <header
              style={{
                padding: '11px 20px',
                borderBottom: '1px solid var(--line)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                background: '#fff',
              }}
            >
              <div>
                <h2
                  id="tips-editor-title"
                  style={{ fontSize: 16, fontWeight: 600, color: 'var(--forest)', margin: 0 }}
                >
                  {editing ? 'Chỉnh sửa mẹo sức khỏe' : 'Thêm mẹo sức khỏe mới'}
                </h2>
              </div>

              <button
                type="button"
                className="ud-head-close"
                onClick={closeEditor}
                aria-label="Đóng"
              >
                <X style={{ width: 16, height: 16 }} />
              </button>
            </header>

            {/* Body (2 cột: Form bên trái + Xem trước trên Mobile bên phải) */}
            <form
              id="health-tip-form"
              onSubmit={submit}
              className="ht-modal-grid"
            >
              <div className="ht-modal-form-col">
                {modalError && (
                  <div className="error-strip" role="alert" style={{ margin: 0 }}>
                    <AlertCircle style={{ width: 15, height: 15, flexShrink: 0 }} />
                    <span>{modalError}</span>
                  </div>
                )}

                {/* Tiêu đề */}
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                    <label
                      htmlFor="tip-title-input"
                      style={{ fontSize: 12.5, fontWeight: 500, color: 'var(--ink)' }}
                    >
                      Tiêu đề mẹo sức khỏe
                    </label>
                    <span style={{ fontSize: 11.5, color: 'var(--muted)' }}>
                      {form.title.length} / 120 ký tự
                    </span>
                  </div>
                  <input
                    id="tip-title-input"
                    type="text"
                    maxLength={120}
                    value={form.title}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, title: event.target.value }))
                    }
                    placeholder="Ví dụ: Vận động nhẹ sau mỗi 45 phút ngồi làm việc"
                    autoFocus
                    style={{
                      width: '100%',
                      padding: '9px 12px',
                      borderRadius: 6,
                      border: '1px solid var(--line)',
                      fontSize: 13,
                      color: 'var(--ink)',
                      background: '#fff',
                      boxSizing: 'border-box',
                      outline: 'none',
                    }}
                  />
                </div>

                {/* Nội dung */}
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                    <label
                      htmlFor="tip-content-textarea"
                      style={{ fontSize: 12.5, fontWeight: 500, color: 'var(--ink)' }}
                    >
                      Nội dung hướng dẫn
                    </label>
                    <span style={{ fontSize: 11.5, color: 'var(--muted)' }}>
                      {form.content.length} / 2000 ký tự
                    </span>
                  </div>
                  <textarea
                    id="tip-content-textarea"
                    maxLength={2000}
                    rows={4}
                    value={form.content}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, content: event.target.value }))
                    }
                    placeholder="Viết nội dung ngắn gọn, dễ hiểu và hữu ích cho người dùng mỗi ngày..."
                    style={{
                      width: '100%',
                      padding: '9px 12px',
                      borderRadius: 6,
                      border: '1px solid var(--line)',
                      fontSize: 13,
                      lineHeight: 1.55,
                      color: 'var(--ink)',
                      background: '#fff',
                      resize: 'none',
                      boxSizing: 'border-box',
                      outline: 'none',
                      fontFamily: 'inherit',
                    }}
                  />
                </div>

                {/* Ảnh minh họa */}
                <div
                  style={{
                    background: '#fafbf9',
                    border: '1px solid var(--line)',
                    borderRadius: 8,
                    padding: '12px 14px',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'baseline',
                      flexWrap: 'wrap',
                      gap: 8,
                      marginBottom: 8,
                    }}
                  >
                    <span style={{ fontSize: 12.5, fontWeight: 500, color: 'var(--ink)' }}>
                      Ảnh minh họa
                    </span>
                    <span style={{ fontSize: 11.5, color: 'var(--muted)' }}>
                      Không bắt buộc · JPG, PNG, WEBP hoặc GIF (tối đa 5 MB)
                    </span>
                  </div>

                  {previewUrl ? (
                    <div className="ht-modal-preview">
                      <img src={previewUrl} alt="Xem trước ảnh mẹo sức khỏe" />
                      <div className="ht-modal-preview-actions">
                        <button
                          type="button"
                          className="btn secondary sm"
                          onClick={() => fileInputRef.current?.click()}
                        >
                          Đổi ảnh khác
                        </button>
                        <button
                          type="button"
                          className="btn secondary sm ht-remove-img-btn"
                          onClick={removeSelectedImage}
                        >
                          <Trash2 style={{ width: 13, height: 13 }} />
                          <span>Gỡ ảnh</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      className="ht-upload-dropzone"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <ImagePlus style={{ width: 20, height: 20, color: 'var(--forest)' }} />
                      <span>Chọn ảnh minh họa từ máy tính</span>
                      <small>Khuyến nghị ảnh tỷ lệ ngang (16:9 hoặc 4:3)</small>
                    </button>
                  )}

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    onChange={chooseImage}
                    hidden
                  />
                </div>

                {/* Trạng thái phân phối */}
                <div
                  style={{
                    background: '#fafbf9',
                    border: '1px solid var(--line)',
                    borderRadius: 8,
                    padding: '10px 14px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 14,
                  }}
                >
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                    <span style={{ fontSize: 13, fontWeight: 500, color: 'var(--ink)' }}>
                      Đưa vào vòng hiển thị hằng ngày
                    </span>
                    <span style={{ fontSize: 12, color: 'var(--muted)' }}>
                      Cho phép hệ thống chọn ngẫu nhiên nội dung này để hiển thị mỗi ngày trên ứng dụng.
                    </span>
                  </div>

                  <button
                    type="button"
                    className="tip-toggle"
                    onClick={() =>
                      setForm((current) => ({ ...current, isActive: !current.isActive }))
                    }
                    aria-pressed={form.isActive}
                  >
                    <span className={form.isActive ? 'on' : ''}>
                      <i />
                    </span>
                    <span>{form.isActive ? 'Đang bật' : 'Tạm ẩn'}</span>
                  </button>
                </div>
              </div>

              {/* Cột phải: Mô phỏng hiển thị trên thiết bị (đồng bộ hình dáng mobile với trang Broadcast Notification) */}
              <aside className="dash-panel device-preview-box ht-device-preview-box" aria-label="Mô phỏng hiển thị trên thiết bị">
                <div className="device-preview-header" style={{ marginBottom: 8, width: '100%' }}>
                  <div className="preview-label-group">
                    <Smartphone className="icon-sm" aria-hidden="true" />
                    <span className="preview-title">Mô phỏng hiển thị trên thiết bị</span>
                  </div>
                </div>

                <div className="phone-shell ht-phone-shell">
                  <div className="phone-screen app-bg ht-phone-screen">
                    <div className="phone-notch">
                      <span className="notch-camera" />
                      <span className="notch-speaker" />
                    </div>

                    {/* Header ứng dụng trong màn hình */}
                    <div className="ht-phone-app-header">
                      <div>
                        <small>Xin chào gia đình bạn</small>
                        <strong>DrFamilyOi</strong>
                      </div>
                      <span className={`ht-phone-state-dot ${form.isActive ? 'on' : ''}`}>
                        {form.isActive ? 'Đang hiển thị' : 'Đang tạm ẩn'}
                      </span>
                    </div>

                    {/* Thẻ Mẹo sức khỏe trên màn hình chính ứng dụng */}
                    <div className="ht-phone-tip-card">
                      <div className="ht-phone-tip-media">
                        {previewUrl ? (
                          <img src={previewUrl} alt="Ảnh minh họa trên mobile" />
                        ) : (
                          <div className="ht-phone-tip-placeholder">
                            <Lightbulb style={{ width: 22, height: 22, color: 'var(--forest)' }} />
                            <span>Mẹo sức khỏe mỗi ngày</span>
                          </div>
                        )}
                      </div>

                      <div className="ht-phone-tip-content">
                        <div className="ht-phone-tip-tag">
                          <Lightbulb style={{ width: 12, height: 12 }} />
                          <span>Cẩm nang sức khỏe hôm nay</span>
                        </div>
                        <h4 className={form.title.trim() ? '' : 'is-placeholder'}>
                          {form.title.trim() || 'Tiêu đề mẹo sức khỏe sẽ hiển thị tại đây'}
                        </h4>
                        <p className={form.content.trim() ? '' : 'is-placeholder'}>
                          {form.content.trim() ||
                            'Nội dung hướng dẫn chăm sóc sức khỏe ngắn gọn, dễ hiểu dành cho người dùng và gia đình sẽ xuất hiện tại đây…'}
                        </p>
                      </div>
                    </div>

                    {/* Khung mô phỏng ứng dụng phía dưới (như trang broadcast notification) */}
                    <div className="ht-phone-mock-content">
                      <div className="ht-phone-mock-pills">
                        <div className="ht-phone-mock-pill" />
                        <div className="ht-phone-mock-pill short" />
                        <div className="ht-phone-mock-pill" />
                      </div>
                      <div className="ht-phone-mock-item" />
                      <div className="ht-phone-mock-item short" />
                    </div>

                    <div className="phone-bottom-bar" style={{ paddingTop: 4 }}>
                      <div className="home-indicator" />
                    </div>
                  </div>
                </div>
              </aside>
            </form>

            {/* Footer */}
            <footer
              style={{
                padding: '10px 20px',
                borderTop: '1px solid var(--line)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'flex-end',
                gap: 8,
                background: '#fff',
              }}
            >
              <button
                type="button"
                className="btn secondary"
                onClick={closeEditor}
                disabled={saving}
                style={{ padding: '7px 16px', fontSize: 13 }}
              >
                Hủy
              </button>
              <button
                type="submit"
                form="health-tip-form"
                className="btn"
                disabled={saving}
                style={{
                  padding: '7px 20px',
                  fontSize: 13,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                {saving ? (
                  <>
                    <Loader2 style={{ width: 14, height: 14, animation: 'spin 1s linear infinite' }} />
                    <span>Đang lưu...</span>
                  </>
                ) : (
                  <span>{editing ? 'Lưu thay đổi' : 'Tạo mẹo mới'}</span>
                )}
              </button>
            </footer>
          </div>
        </div>
      )}

      {/* ── MODAL XÁC NHẬN XÓA VĨNH VIỄN (ĐỒNG BỘ DESIGN SYSTEM) ── */}
      {deleting && (
        <div
          className="backdrop"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="delete-tip-title"
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 25, 18, 0.45)',
            backdropFilter: 'blur(2px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px 16px',
            zIndex: 1000,
          }}
          onMouseDown={(event) => event.target === event.currentTarget && setDeleting(null)}
        >
          <div
            className="modal"
            style={{
              position: 'relative',
              background: '#fff',
              borderRadius: 10,
              width: 'min(460px, 100%)',
              display: 'flex',
              flexDirection: 'column',
              textAlign: 'left',
              boxShadow: '0 24px 60px rgba(0,0,0,0.25)',
              borderTop: '4px solid #dc2626',
              padding: 0,
              overflow: 'hidden',
            }}
            onMouseDown={(e) => e.stopPropagation()}
          >
            <header
              style={{
                padding: '14px 20px',
                borderBottom: '1px solid var(--line)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                background: '#fff',
              }}
            >
              <h2
                id="delete-tip-title"
                style={{ fontSize: 16, fontWeight: 600, color: '#b91c1c', margin: 0 }}
              >
                Xóa vĩnh viễn mẹo sức khỏe
              </h2>
              <button
                type="button"
                className="ud-head-close"
                onClick={() => setDeleting(null)}
                aria-label="Đóng"
              >
                <X style={{ width: 16, height: 16 }} />
              </button>
            </header>

            <div style={{ padding: '18px 20px', display: 'flex', flexDirection: 'column', gap: 12 }}>
              <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.6, color: 'var(--ink)' }}>
                Bạn có chắc chắn muốn xóa vĩnh viễn mẹo sức khỏe dưới đây? Hình ảnh đính kèm cũng sẽ bị gỡ khỏi hệ thống và không thể hoàn tác.
              </p>
              <div
                style={{
                  padding: '10px 14px',
                  borderRadius: 6,
                  background: '#fafbf9',
                  border: '1px solid var(--line)',
                  fontSize: 13,
                  color: 'var(--ink)',
                  lineHeight: 1.5,
                }}
              >
                <strong>{deleting.title}</strong>
              </div>
              {deleteError && (
                <div className="error-strip" role="alert" style={{ margin: 0 }}>
                  <AlertCircle className="icon-sm" aria-hidden="true" />
                  <span>{deleteError}</span>
                </div>
              )}
            </div>

            <footer
              style={{
                padding: '12px 20px',
                borderTop: '1px solid var(--line)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'flex-end',
                gap: 8,
                background: '#fff',
              }}
            >
              <button
                type="button"
                className="btn secondary"
                onClick={() => setDeleting(null)}
                disabled={busyId === deleting.id}
                style={{ padding: '7px 16px', fontSize: 13 }}
              >
                Hủy
              </button>
              <button
                type="button"
                className="btn red-btn"
                disabled={busyId === deleting.id}
                onClick={confirmDelete}
                style={{ padding: '7px 18px', fontSize: 13 }}
              >
                {busyId === deleting.id ? 'Đang xóa…' : 'Xóa vĩnh viễn'}
              </button>
            </footer>
          </div>
        </div>
      )}
    </>
  )
}
