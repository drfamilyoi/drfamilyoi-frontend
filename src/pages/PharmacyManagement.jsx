import { useMemo, useState } from 'react'
import { AlertCircle, AlertTriangle, CircleCheck, CircleStop, PauseCircle, PillBottle, Search } from 'lucide-react'
import { ErrorStrip } from '../components/finance/financeUi'
import { getDocumentSignedUrl } from '../components/pharmacist/approvalUtils'
import {
  PAGE_SIZE, PharmacyDialog, PharmacyPageHeader, PharmacyRows, PharmacySummary, PharmacyTable, ViewButton,
} from '../components/pharmacy/PharmacyUi'
import { loadPharmacyChoices, loadPharmacySummary, usePharmacyData } from '../components/pharmacy/usePharmacyData'
import { useToast } from '../hooks/useToast'
import {
  activateAdminPharmacy, deactivateAdminPharmacy, getAdminPharmacies, getAdminPharmacy,
  moveAdminPharmacist, updateAdminPharmacy,
} from '../services/api'

const loadPharmacies = ({ active, page }) => getAdminPharmacies({ active, page, size: PAGE_SIZE })
const loadPharmacy = ({ id }) => getAdminPharmacy(id)
const loadLogo = ({ path }) => getDocumentSignedUrl(path)
const headings = ['Nhà thuốc', 'Địa chỉ', 'Số điện thoại', 'Số GPP', 'Trạng thái', 'Thao tác']

function normalizeSearch(value = '') {
  return String(value ?? '').toLowerCase().normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replaceAll('đ', 'd')
    .trim()
}

function matchesPharmacy(pharmacy, query, phoneQuery) {
  return [pharmacy.name, pharmacy.address, pharmacy.phone, pharmacy.gpp_number]
    .some((value) => normalizeSearch(value).includes(query)) ||
    (phoneQuery && String(pharmacy.phone ?? '').replace(/\D/g, '').includes(phoneQuery))
}

const summaryCards = [
  {
    key: 'active',
    title: 'Đang hoạt động',
    detail: 'Nhà thuốc được bật để nhận đơn trên hệ thống.',
    icon: CircleCheck,
  },
  {
    key: 'inactive',
    title: 'Đã ngừng hoạt động',
    detail: 'Nhà thuốc đã ngừng nhận đơn mới.',
    icon: CircleStop,
  },
  {
    key: 'needsDetails',
    title: 'Thiếu thông tin nhà thuốc',
    detail: 'Nhà thuốc đang hoạt động cần bổ sung hồ sơ hoặc logo.',
    icon: AlertCircle,
    tone: 'warn',
  },
]

export default function PharmacyManagement() {
  const [active, setActive] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(0)
  const [version, setVersion] = useState(0)
  const [selected, setSelected] = useState(null)
  const [activityChange, setActivityChange] = useState(null)
  const query = normalizeSearch(search)
  const hasSearch = Boolean(query)
  const list = usePharmacyData(loadPharmacies, { active, page, version }, !hasSearch)
  const searchList = usePharmacyData(loadPharmacyChoices, { active, version }, hasSearch)
  const matchingPharmacies = useMemo(() => {
    if (!searchList.data || !query) return null
    const phoneQuery = /^[\d\s+().-]+$/.test(query) ? query.replace(/\D/g, '') : ''
    return searchList.data.filter((pharmacy) => matchesPharmacy(pharmacy, query, phoneQuery))
  }, [searchList.data, query])
  const currentPage = matchingPharmacies
    ? Math.min(page, Math.max(0, Math.ceil(matchingPharmacies.length / PAGE_SIZE) - 1))
    : page
  const result = hasSearch
    ? {
        loading: searchList.loading,
        error: searchList.error,
        data: matchingPharmacies && {
          total: matchingPharmacies.length,
          content: matchingPharmacies.slice(currentPage * PAGE_SIZE, (currentPage + 1) * PAGE_SIZE),
        },
      }
    : list
  const summary = usePharmacyData(loadPharmacySummary, { version })
  const refresh = () => setVersion((value) => value + 1)

  return (
    <>
      <PharmacyPageHeader
        title="Quản lý nhà thuốc"
        description="Quản lý hồ sơ nhà thuốc, trạng thái nhận đơn và dược sĩ trực thuộc."
        onRefresh={refresh}
        loading={result.loading || summary.loading}
      />
      <PharmacySummary label="Tổng quan nhà thuốc" cards={summaryCards} result={summary} onRetry={refresh} />
      <section className="panel pharmacy-list-panel pharmacy-locations">
        <div className="toolbar pharmacy-filters pharmacy-location-filters">
          <div className="search pharmacy-location-search">
            <Search aria-hidden="true" />
            <input
              type="search"
              placeholder="Tìm theo tên, địa chỉ, số điện thoại hoặc GPP…"
              aria-label="Tìm nhà thuốc"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value)
                setPage(0)
              }}
            />
          </div>
          <select
            value={active}
            aria-label="Lọc nhà thuốc theo trạng thái"
            onChange={(event) => {
              setActive(event.target.value)
              setPage(0)
            }}
          >
            <option value="">Tất cả trạng thái</option>
            <option value="true">Đang hoạt động</option>
            <option value="false">Đã ngừng hoạt động</option>
          </select>
        </div>
        <PharmacyTable
          headings={headings}
          result={result}
          page={currentPage}
          onPage={setPage}
          onRetry={refresh}
          unit="nhà thuốc"
          emptyIcon={PillBottle}
          emptyTitle={hasSearch || active ? 'Không tìm thấy nhà thuốc phù hợp' : 'Chưa có nhà thuốc'}
          emptyText={hasSearch || active ? 'Thử đổi từ khóa hoặc trạng thái.' : undefined}
        >
          {result.data?.content?.map((pharmacy) => (
            <tr key={pharmacy.id}>
              <td className="ut-cell-text">
                <strong className="pharmacy-row-title">{pharmacy.name || 'Chưa có tên'}</strong>
                {pharmacy.needs_admin_details && (
                  <span className="pharmacist-pharmacy-note">
                    <AlertCircle aria-hidden="true" /> Thiếu thông tin nhà thuốc
                  </span>
                )}
              </td>
              <td className="ut-cell-text">{pharmacy.address || '—'}</td>
              <td className="ut-cell-text pharmacy-table-nowrap">{pharmacy.phone || '—'}</td>
              <td className="ut-cell-text">{pharmacy.gpp_number || '—'}</td>
              <td><PharmacyStatus pharmacy={pharmacy} /></td>
              <td>
                <div className="ut-actions pharmacy-location-actions">
                  <button
                      type="button"
                      className={`ut-act pharmacy-suspend-btn${pharmacy.is_active ? ' danger' : ''}`}
                      onClick={() => setActivityChange(pharmacy)}
                      aria-label={`${pharmacy.is_active ? 'Tạm ngưng' : 'Mở lại'} ${pharmacy.name || 'nhà thuốc'}`}
                      title={pharmacy.is_active ? 'Tạm ngưng nhà thuốc' : 'Mở lại nhà thuốc'}
                      aria-haspopup="dialog"
                    >
                      {pharmacy.is_active && <PauseCircle aria-hidden="true" />} {pharmacy.is_active ? 'Tạm ngưng' : 'Mở lại'}
                  </button>
                  <ViewButton label={`Xem ${pharmacy.name || 'nhà thuốc'}`} onClick={() => setSelected(pharmacy.id)} />
                </div>
              </td>
            </tr>
          ))}
        </PharmacyTable>
      </section>
      {selected && <PharmacyDetails id={selected} refresh={refresh} onClose={() => setSelected(null)} />}
      {activityChange && (
        <PharmacyActivityDialog
          pharmacy={activityChange}
          onClose={() => setActivityChange(null)}
          onDone={() => {
            setActivityChange(null)
            refresh()
          }}
        />
      )}
    </>
  )
}

function PharmacyStatus({ pharmacy }) {
  return (
    <span className={`ut-state ${pharmacy.is_active ? 'ok' : 'neutral'}`}>
      {pharmacy.is_active ? 'Đang hoạt động' : 'Đã ngừng hoạt động'}
    </span>
  )
}

function PharmacyActivityDialog({ pharmacy, onClose, onDone }) {
  const toast = useToast()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)

  const activate = !pharmacy.is_active
  async function saveActivity() {
    setBusy(true)
    setError(null)
    try {
      await (activate ? activateAdminPharmacy : deactivateAdminPharmacy)(pharmacy.id)
      toast.success(activate ? 'Đã mở lại nhà thuốc.' : 'Đã tạm ngưng nhà thuốc.')
      onDone()
    } catch (failure) {
      setError(failure.message || 'Không thể cập nhật trạng thái nhà thuốc. Vui lòng thử lại.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <PharmacyDialog
      title={activate ? 'Mở lại nhà thuốc?' : 'Tạm ngưng nhà thuốc?'}
      className="pharmacy-suspend-dialog"
      busy={busy}
      onClose={onClose}
      confirmation={{ label: activate ? 'Xác nhận mở lại' : 'Xác nhận tạm ngưng', onConfirm: saveActivity }}
    >
      <div className="pharmacy-suspend-description">
        <span><AlertTriangle aria-hidden="true" /></span>
        <p><strong>{pharmacy.name || 'Nhà thuốc này'}</strong> {activate ? 'sẽ có thể nhận đơn mới.' : 'sẽ ngừng nhận đơn mới.'}</p>
      </div>
      <ErrorStrip error={error} />
    </PharmacyDialog>
  )
}

function PharmacyDetails({ id, refresh, onClose }) {
  const toast = useToast()
  const [version, setVersion] = useState(0)
  const [mode, setMode] = useState('view')
  const [moving, setMoving] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const detail = usePharmacyData(loadPharmacy, { id, version })
  const pharmacy = detail.data
  const logo = usePharmacyData(loadLogo, { path: pharmacy?.logo_path }, !!pharmacy?.logo_path)
  const choices = usePharmacyData(loadPharmacyChoices, { active: true, version }, mode === 'move')

  function changeMode(next) {
    setError(null)
    setMode(next)
  }

  async function save(action, message) {
    setBusy(true)
    setError(null)
    try {
      await action()
      setMode('view')
      setVersion((value) => value + 1)
      refresh()
      toast.success(message)
    } catch (failure) {
      setError(failure.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <PharmacyDialog
      title={pharmacy?.name || 'Chi tiết nhà thuốc'}
      status={pharmacy && <PharmacyStatus pharmacy={pharmacy} />}
      onClose={onClose}
      busy={busy}
    >
      {detail.loading && <p className="pharmacy-dialog-loading" role="status">Đang tải chi tiết nhà thuốc…</p>}
      <ErrorStrip error={detail.error} onRetry={() => setVersion((value) => value + 1)} />
      <ErrorStrip error={error} />
      {pharmacy && mode === 'view' && (
        <>
          <section className="pharmacy-section">
            <div className="pharmacy-section-heading">
              <h3>Thông tin nhà thuốc</h3>
              {logo.data && <img className="pharmacy-logo" src={logo.data} alt="Logo nhà thuốc" />}
            </div>
            <PharmacyRows rows={[
              ['Địa chỉ', pharmacy.address], ['Số điện thoại', pharmacy.phone], ['Số GPP', pharmacy.gpp_number],
              pharmacy.needs_admin_details && ['Hồ sơ', 'Cần bổ sung thông tin hoặc logo'],
            ]} />
            <div className="pharmacy-actions">
              <button type="button" className="btn primary" onClick={() => changeMode('edit')}>Chỉnh sửa</button>
            </div>
          </section>
          <section className="pharmacy-section">
            <h3>Dược sĩ tại nhà thuốc</h3>
            {pharmacy.members?.length ? pharmacy.members.map((member) => (
              <div className="pharmacy-member" key={member.pharmacist_id}>
                <span>{member.profile?.users?.full_name || member.pharmacist_id}</span>
                <button type="button" className="btn secondary" onClick={() => { setMoving(member); changeMode('move') }}>
                  Chuyển nhà thuốc
                </button>
              </div>
            )) : <p className="muted">Chưa có dược sĩ tại nhà thuốc này.</p>}
          </section>
        </>
      )}
      {pharmacy && mode === 'edit' && (
        <form className="pharmacy-form" onSubmit={(event) => {
          event.preventDefault()
          const form = new FormData(event.currentTarget)
          const original = { name: pharmacy.name, address: pharmacy.address, phone: pharmacy.phone, gppNumber: pharmacy.gpp_number }
          for (const [field, value] of Object.entries(original)) {
            if (form.get(field)?.trim() === (value || '').trim()) form.delete(field)
          }
          if (!form.get('logo')?.size) form.delete('logo')
          save(() => updateAdminPharmacy(id, form), 'Đã cập nhật nhà thuốc.')
        }}>
          <h3>Chỉnh sửa thông tin nhà thuốc</h3>
          <label className="pharmacy-field">Tên nhà thuốc<input name="name" defaultValue={pharmacy.name || ''} required={!!pharmacy.name} maxLength={150} /></label>
          <div className="pharmacy-field">
            <label htmlFor="pharmacy-address">Địa chỉ</label>
            <textarea id="pharmacy-address" name="address" defaultValue={pharmacy.address || ''} required={!!pharmacy.address} maxLength={300} rows={2} />
          </div>
          <label className="pharmacy-field">Số điện thoại<input name="phone" type="tel" defaultValue={pharmacy.phone || ''} required={!!pharmacy.phone} maxLength={25} /></label>
          <label className="pharmacy-field">Số GPP<input name="gppNumber" defaultValue={pharmacy.gpp_number || ''} required={!!pharmacy.gpp_number} maxLength={80} /></label>
          <label className="pharmacy-field">Logo (JPG, PNG hoặc WebP, tối đa 5 MB)<input name="logo" type="file" accept="image/jpeg,image/png,image/webp" /></label>
          <div className="pharmacy-actions">
            <button type="button" className="btn secondary" disabled={busy} onClick={() => changeMode('view')}>Hủy</button>
            <button type="submit" className="btn primary" disabled={busy}>{busy ? 'Đang lưu…' : 'Lưu thay đổi'}</button>
          </div>
        </form>
      )}
      {mode === 'move' && (
        <form className="pharmacy-form" onSubmit={(event) => {
          event.preventDefault()
          const target = new FormData(event.currentTarget).get('target')
          save(() => moveAdminPharmacist(moving.pharmacist_id, target), 'Đã chuyển nhà thuốc cho dược sĩ.')
        }}>
          <h3>Chuyển {moving.profile?.users?.full_name || 'dược sĩ'}</h3>
          <ErrorStrip error={choices.error} onRetry={() => setVersion((value) => value + 1)} />
          <label className="pharmacy-field">
            Nhà thuốc đích
            <select name="target" required defaultValue="" disabled={choices.loading || busy}>
              <option value="" disabled>{choices.loading ? 'Đang tải nhà thuốc…' : 'Chọn nhà thuốc đang hoạt động'}</option>
              {choices.data?.filter((target) => target.id !== id).map((target) => (
                <option key={target.id} value={target.id}>
                  {target.name || 'Nhà thuốc chưa có tên'}{target.address && ` · ${target.address}`}
                </option>
              ))}
            </select>
          </label>
          {choices.data && !choices.data.some((target) => target.id !== id) && <p>Không có nhà thuốc khác đang hoạt động.</p>}
          <div className="pharmacy-actions">
            <button type="button" className="btn secondary" disabled={busy} onClick={() => changeMode('view')}>Hủy</button>
            <button type="submit" className="btn primary" disabled={busy || !choices.data?.some((target) => target.id !== id)}>
              {busy ? 'Đang chuyển…' : 'Xác nhận chuyển'}
            </button>
          </div>
        </form>
      )}
    </PharmacyDialog>
  )
}
