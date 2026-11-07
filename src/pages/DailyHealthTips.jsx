import { useEffect, useMemo, useRef, useState } from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Edit3,
  ImagePlus,
  Lightbulb,
  List,
  LayoutGrid,
  Plus,
  RefreshCw,
  Search,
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

const emptyForm = {
  title: '',
  content: '',
  isActive: true,
  imageFile: null,
  currentImageUrl: null,
  removeImage: false,
}

const LIST_POSTS_PER_GROUP = 10
const MIN_TILE_WIDTH = 240
const TILE_GAP = 14
const GRID_PADDING = 32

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

function TipsDropdown({ label, ariaLabel, icon: Icon, value, options, onChange, className = '' }) {
  const menuRef = useRef(null)

  useEffect(() => {
    const closeOutside = (event) => {
      if (!menuRef.current.contains(event.target)) menuRef.current.open = false
    }
    document.addEventListener('pointerdown', closeOutside)
    return () => document.removeEventListener('pointerdown', closeOutside)
  }, [])

  const close = () => {
    menuRef.current.open = false
    menuRef.current.querySelector('summary').focus()
  }

  return (
    <details
      className={`tips-view-menu ${className}`}
      ref={menuRef}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.preventDefault()
          close()
        }
        if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
          event.preventDefault()
          event.currentTarget.open = true
          const buttons = Array.from(event.currentTarget.querySelectorAll('button'))
          const index = buttons.indexOf(document.activeElement)
          const next = event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1
            : event.key === 'ArrowDown' ? (index + 1) % buttons.length
              : (index <= 0 ? buttons.length : index) - 1
          buttons[next].focus()
        }
      }}
    >
      <summary aria-label={`${ariaLabel}: ${label}`}>{Icon && <Icon aria-hidden="true" />}<span>{label}</span><ChevronDown aria-hidden="true" /></summary>
      <div className="tips-view-options" role="group" aria-label={ariaLabel}>
        {options.map(({ value: optionValue, label: optionLabel, icon: OptionIcon }) => (
          <button key={optionValue} type="button" aria-pressed={value === optionValue} onClick={() => { onChange(optionValue); close() }}>
            {OptionIcon && <OptionIcon aria-hidden="true" />}<span>{optionLabel}</span>{value === optionValue && <Check aria-hidden="true" />}
          </button>
        ))}
      </div>
    </details>
  )
}

export default function DailyHealthTips() {
  const [tips, setTips] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('all')
  const [viewMode, setViewMode] = useState('list')
  const [tileColumns, setTileColumns] = useState(1)
  const [rowsPerPage, setRowsPerPage] = useState(3)
  const [page, setPage] = useState(1)
  const [editing, setEditing] = useState(undefined)
  const [form, setForm] = useState(emptyForm)
  const [previewUrl, setPreviewUrl] = useState(null)
  const [saving, setSaving] = useState(false)
  const [busyId, setBusyId] = useState(null)
  const [deleting, setDeleting] = useState(null)
  const [notice, setNotice] = useState('')
  const fileInputRef = useRef(null)
  const panelRef = useRef(null)

  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => {
      const columns = Math.max(1, Math.min(6,
        Math.floor((entry.contentRect.width - GRID_PADDING + TILE_GAP) / (MIN_TILE_WIDTH + TILE_GAP)),
      ))
      setTileColumns(columns)
    })
    observer.observe(panelRef.current)
    return () => observer.disconnect()
  }, [])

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

  useEffect(() => () => {
    if (previewUrl?.startsWith('blob:')) URL.revokeObjectURL(previewUrl)
  }, [previewUrl])

  const filteredTips = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase('vi')
    return tips.filter((tip) => {
      if (filter === 'active' && !tip.is_active) return false
      if (filter === 'inactive' && tip.is_active) return false
      if (!normalized) return true
      return `${tip.title} ${tip.content}`.toLocaleLowerCase('vi').includes(normalized)
    })
  }, [filter, query, tips])

  const postsPerRow = viewMode === 'tiles' ? tileColumns : LIST_POSTS_PER_GROUP
  const pageSize = postsPerRow * rowsPerPage
  const pageCount = Math.max(1, Math.ceil(filteredTips.length / pageSize))
  const currentPage = Math.min(page, pageCount)
  const pageStart = (currentPage - 1) * pageSize
  const visibleTips = filteredTips.slice(pageStart, pageStart + pageSize)
  const firstPageButton = Math.max(1, Math.min(currentPage - 2, pageCount - 4))
  const pageButtons = Array.from(
    { length: Math.min(5, pageCount) },
    (_, index) => firstPageButton + index,
  )

  const openCreate = () => {
    setEditing(null)
    setForm(emptyForm)
    setPreviewUrl(null)
  }

  const openEdit = (tip) => {
    setEditing(tip)
    setForm({
      title: tip.title,
      content: tip.content,
      isActive: tip.is_active,
      imageFile: null,
      currentImageUrl: tip.image_url,
      removeImage: false,
    })
    setPreviewUrl(tip.image_url)
  }

  const closeEditor = () => {
    setEditing(undefined)
    setForm(emptyForm)
    setPreviewUrl(null)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const chooseImage = (event) => {
    const file = event.target.files?.[0]
    if (!file) return
    try {
      validateTipImage(file)
      setError('')
      setForm((current) => ({ ...current, imageFile: file, removeImage: false }))
      setPreviewUrl(URL.createObjectURL(file))
    } catch (caught) {
      event.target.value = ''
      setError(friendlyError(caught))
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
    event.preventDefault()
    if (!form.title.trim() || !form.content.trim()) {
      setError('Vui lòng nhập tiêu đề và nội dung mẹo sức khỏe.')
      return
    }
    setSaving(true)
    setError('')
    try {
      const saved = editing
        ? await updateDailyTip(editing.id, form)
        : await createDailyTip(form)
      setTips((current) => editing
        ? current.map((tip) => (tip.id === saved.id ? saved : tip))
        : [saved, ...current])
      setNotice(editing ? 'Đã cập nhật mẹo sức khỏe.' : 'Đã tạo mẹo sức khỏe mới.')
      closeEditor()
    } catch (caught) {
      setError(friendlyError(caught))
    } finally {
      setSaving(false)
    }
  }

  const toggleActive = async (tip) => {
    setBusyId(tip.id)
    setError('')
    try {
      const saved = await setDailyTipActive(tip.id, !tip.is_active)
      setTips((current) => current.map((item) => (item.id === saved.id ? saved : item)))
      setNotice(saved.is_active ? 'Mẹo đã được đưa lại vào vòng hiển thị.' : 'Mẹo đã được ẩn khỏi các ngày tiếp theo.')
    } catch (caught) {
      setError(friendlyError(caught))
    } finally {
      setBusyId(null)
    }
  }

  const confirmDelete = async () => {
    if (!deleting) return
    setBusyId(deleting.id)
    setError('')
    try {
      await deleteDailyTip(deleting)
      setTips((current) => current.filter((tip) => tip.id !== deleting.id))
      setNotice('Đã xóa vĩnh viễn mẹo sức khỏe.')
      setDeleting(null)
    } catch (caught) {
      setError(friendlyError(caught))
    } finally {
      setBusyId(null)
    }
  }

  const activeCount = tips.filter((tip) => tip.is_active).length
  const editorOpen = editing !== undefined

  return (
    <>
      <header className="page-header">
        <div>
          <div className="kicker">QUẢN LÝ NỘI DUNG</div>
          <h1>Mẹo sức khỏe hằng ngày</h1>
          <p>Tạo nội dung ngắn, hữu ích để hiển thị mỗi ngày trong ứng dụng DrFamilyOi.</p>
        </div>
        <button className="btn" type="button" onClick={openCreate}>
          <Plus aria-hidden="true" /> Thêm mẹo mới
        </button>
      </header>

      {error && <div className="error-strip" role="alert"><AlertTriangle /> {error}</div>}
      {notice && (
        <div className="tips-notice" role="status">
          <CheckCircle2 aria-hidden="true" /> {notice}
          <button type="button" onClick={() => setNotice('')} aria-label="Đóng thông báo"><X /></button>
        </div>
      )}

      <section className="tips-summary" aria-label="Tổng quan mẹo sức khỏe">
        <article><small>TỔNG SỐ MẸO</small><strong>{tips.length}</strong><span>Nội dung đã tạo</span></article>
        <article><small>ĐANG HOẠT ĐỘNG</small><strong>{activeCount}</strong><span>Có thể được chọn mỗi ngày</span></article>
        <article><small>TẠM ẨN</small><strong>{tips.length - activeCount}</strong><span>Vẫn được lưu trong hệ thống</span></article>
      </section>

      <section className="panel tips-panel" ref={panelRef}>
        <div className="tips-toolbar">
          <label className="search">
            <Search aria-hidden="true" />
            <input value={query} onChange={(event) => { setQuery(event.target.value); setPage(1) }} placeholder="Tìm theo tiêu đề hoặc nội dung…" />
          </label>
          <TipsDropdown
            label={filter === 'active' ? 'Đang hoạt động' : filter === 'inactive' ? 'Tạm ẩn' : 'Tất cả trạng thái'}
            ariaLabel="Lọc trạng thái"
            value={filter}
            options={[
              { value: 'all', label: 'Tất cả trạng thái' },
              { value: 'active', label: 'Đang hoạt động' },
              { value: 'inactive', label: 'Tạm ẩn' },
            ]}
            onChange={(value) => { setFilter(value); setPage(1) }}
          />
          <TipsDropdown
            label="View"
            ariaLabel="Chế độ hiển thị"
            icon={List}
            value={viewMode}
            options={[
              { value: 'list', label: 'Danh sách (List)', icon: List },
              { value: 'tiles', label: 'Ô ảnh (Tiles)', icon: LayoutGrid },
            ]}
            onChange={(value) => { setViewMode(value); setPage(1) }}
          />
          <button className="icon-btn" type="button" onClick={load} title="Tải lại" aria-label="Tải lại danh sách">
            <RefreshCw className={loading ? 'tips-spin' : ''} />
          </button>
        </div>

        {loading ? (
          <div className="tips-state"><RefreshCw className="tips-spin" /><strong>Đang tải nội dung…</strong></div>
        ) : filteredTips.length === 0 ? (
          <div className="tips-state"><Lightbulb /><strong>Chưa có mẹo phù hợp</strong><span>Thêm mẹo đầu tiên hoặc thay đổi bộ lọc.</span></div>
        ) : (
          <>
          <div className={viewMode === 'tiles' ? 'tips-grid' : 'tips-list'} style={{ '--tip-columns': tileColumns }} aria-label={viewMode === 'tiles' ? 'Mẹo sức khỏe dạng ô ảnh' : 'Mẹo sức khỏe dạng danh sách'}>
            {visibleTips.map((tip) => (
              <article className={`tip-card ${tip.is_active ? '' : 'inactive'}`} key={tip.id}>
                <div className="tip-image">
                  {tip.image_url ? <img src={tip.image_url} alt="" loading="lazy" /> : <Lightbulb aria-hidden="true" />}
                  <span className={`tip-state ${tip.is_active ? 'active' : ''}`}>{tip.is_active ? 'Đang hoạt động' : 'Tạm ẩn'}</span>
                </div>
                <div className="tip-body">
                  {viewMode === 'list' && <span className={`tip-list-state ${tip.is_active ? 'active' : ''}`}>{tip.is_active ? 'Đang hoạt động' : 'Tạm ẩn'}</span>}
                  <small>CẬP NHẬT {formatDate(tip.updated_at || tip.created_at)}</small>
                  <h2 title={viewMode === 'list' ? tip.title : undefined}>{tip.title}</h2>
                  <p title={viewMode === 'list' ? tip.content : undefined}>{tip.content}</p>
                </div>
                <footer>
                  <button type="button" className="tip-toggle" disabled={busyId === tip.id} onClick={() => toggleActive(tip)}>
                    <span className={tip.is_active ? 'on' : ''}><i /></span>{tip.is_active ? 'Đang bật' : 'Đang tắt'}
                  </button>
                  <div>
                    <button type="button" className="icon-btn" onClick={() => openEdit(tip)} title="Chỉnh sửa" aria-label={`Chỉnh sửa ${tip.title}`}><Edit3 /></button>
                    <button type="button" className="icon-btn danger" onClick={() => setDeleting(tip)} title="Xóa" aria-label={`Xóa ${tip.title}`}><Trash2 /></button>
                  </div>
                </footer>
              </article>
            ))}
          </div>
          <footer className="tips-pagination">
            <div className="tips-page-info">
              <span>Hiển thị {pageStart + 1}–{pageStart + visibleTips.length} / {filteredTips.length} mẹo</span>
              <div className="tips-size-control">
                <span>{viewMode === 'tiles' ? 'Số hàng / trang' : 'Số mẹo / trang'}</span>
                <TipsDropdown
                  label={viewMode === 'tiles' ? `${rowsPerPage} hàng · ${pageSize} mẹo` : `${pageSize} mẹo`}
                  ariaLabel={viewMode === 'tiles' ? 'Số hàng / trang' : 'Số mẹo / trang'}
                  icon={List}
                  value={rowsPerPage}
                  className="tips-size-menu"
                  options={[1, 2, 3, 5].map((rows) => ({ value: rows, label: viewMode === 'tiles' ? `${rows} hàng · ${rows * postsPerRow} mẹo` : `${rows * postsPerRow} mẹo` }))}
                  onChange={(value) => { setRowsPerPage(value); setPage(1) }}
                />
              </div>
              {viewMode === 'tiles' && <small>{tileColumns} mẹo / hàng · Tự điều chỉnh theo chiều rộng</small>}
            </div>
            <nav className="tips-page-controls" aria-label="Phân trang mẹo sức khỏe">
              <span>Trang {currentPage} / {pageCount}</span>
              <button type="button" className="icon-btn" disabled={currentPage === 1} onClick={() => setPage(1)} aria-label="Trang đầu">«</button>
              <button type="button" className="icon-btn" disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)} aria-label="Trang trước"><ChevronLeft /></button>
              {pageButtons.map((number) => <button key={number} type="button" className={`icon-btn ${number === currentPage ? 'selected' : ''}`} aria-label={`Trang ${number}`} aria-current={number === currentPage ? 'page' : undefined} onClick={() => setPage(number)}>{number}</button>)}
              <button type="button" className="icon-btn" disabled={currentPage === pageCount} onClick={() => setPage(currentPage + 1)} aria-label="Trang sau"><ChevronRight /></button>
              <button type="button" className="icon-btn" disabled={currentPage === pageCount} onClick={() => setPage(pageCount)} aria-label="Trang cuối">»</button>
            </nav>
          </footer>
          </>
        )}
      </section>

      {editorOpen && (
        <div className="backdrop tips-dialog-bg" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && closeEditor()}>
          <section className="tips-editor" role="dialog" aria-modal="true" aria-labelledby="tips-editor-title">
            <header>
              <div><span>{editing ? 'CHỈNH SỬA NỘI DUNG' : 'NỘI DUNG MỚI'}</span><h2 id="tips-editor-title">{editing ? 'Cập nhật mẹo sức khỏe' : 'Thêm mẹo sức khỏe'}</h2></div>
              <button className="icon-btn" type="button" onClick={closeEditor} aria-label="Đóng"><X /></button>
            </header>
            {error && <div className="tips-editor-error" role="alert"><AlertTriangle /> {error}</div>}
            <form onSubmit={submit}>
              <label>Tiêu đề <span>{form.title.length}/120</span>
                <input maxLength="120" value={form.title} onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))} placeholder="Ví dụ: Đứng dậy sau khi ngồi lâu" autoFocus />
              </label>
              <label>Nội dung <span>{form.content.length}/2000</span>
                <textarea maxLength="2000" rows="8" value={form.content} onChange={(event) => setForm((current) => ({ ...current, content: event.target.value }))} placeholder="Viết nội dung ngắn gọn, dễ hiểu và phù hợp với người dùng…" />
              </label>
              <div className="tips-upload">
                <div className="tips-upload-label"><strong>Ảnh minh họa</strong><small>Không bắt buộc · JPG, PNG, WEBP hoặc GIF · tối đa 5 MB</small></div>
                {previewUrl ? (
                  <div className="tips-image-preview"><img src={previewUrl} alt="Xem trước ảnh mẹo sức khỏe" /><button type="button" onClick={removeSelectedImage}><Trash2 /> Xóa ảnh</button></div>
                ) : (
                  <button className="tips-file-button" type="button" onClick={() => fileInputRef.current?.click()}><ImagePlus /><strong>Chọn ảnh từ máy</strong><span>Ảnh ngang sẽ hiển thị đẹp nhất</span></button>
                )}
                <input ref={fileInputRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={chooseImage} hidden />
                {previewUrl && <button className="tips-change-image" type="button" onClick={() => fileInputRef.current?.click()}>Chọn ảnh khác</button>}
              </div>
              <label className="tips-active-check"><input type="checkbox" checked={form.isActive} onChange={(event) => setForm((current) => ({ ...current, isActive: event.target.checked }))} /><span><strong>Đưa vào vòng hiển thị hằng ngày</strong><small>Có thể tắt sau mà không xóa nội dung.</small></span></label>
              <footer><button className="btn secondary" type="button" onClick={closeEditor}>Hủy</button><button className="btn" type="submit" disabled={saving}>{saving ? 'Đang lưu…' : editing ? 'Lưu thay đổi' : 'Tạo mẹo'}</button></footer>
            </form>
          </section>
        </div>
      )}

      {deleting && (
        <div className="backdrop" role="presentation">
          <section className="modal" role="alertdialog" aria-modal="true" aria-labelledby="delete-tip-title">
            <div className="modal-icon red"><Trash2 /></div>
            <h2 id="delete-tip-title">Xóa vĩnh viễn mẹo?</h2>
            <p>“{deleting.title}” và ảnh do hệ thống quản lý sẽ bị xóa. Thao tác này không thể hoàn tác.</p>
            <div><button className="btn secondary" type="button" onClick={() => setDeleting(null)}>Hủy</button><button className="btn red-btn" type="button" disabled={busyId === deleting.id} onClick={confirmDelete}>{busyId === deleting.id ? 'Đang xóa…' : 'Xóa vĩnh viễn'}</button></div>
          </section>
        </div>
      )}
    </>
  )
}
