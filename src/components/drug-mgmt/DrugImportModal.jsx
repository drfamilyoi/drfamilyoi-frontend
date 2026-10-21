import { useState, useRef } from 'react'
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FileText,
  Info,
  Loader2,
  RefreshCw,
  UploadCloud,
  X,
} from 'lucide-react'
import { downloadDrugImportTemplate, importDrugCsv } from '../../services/api'

export default function DrugImportModal({
  open = false,
  onClose,
  onImportSuccess,
}) {
  const [file, setFile] = useState(null)
  const [downloadingTemplate, setDownloadingTemplate] = useState(false)
  const [importing, setImporting] = useState(false)
  const [errorMsg, setErrorMsg] = useState(null)
  const [report, setReport] = useState(null)
  const [isDragOver, setIsDragOver] = useState(false)

  const fileInputRef = useRef(null)

  if (!open) return null

  const handleDownloadTemplate = async () => {
    setDownloadingTemplate(true)
    setErrorMsg(null)
    try {
      await downloadDrugImportTemplate()
    } catch (err) {
      console.error('[DrugImportModal] Lỗi tải file template:', err)
      setErrorMsg(`Không thể tải file mẫu: ${err.message || 'Lỗi kết nối máy chủ'}`)
    } finally {
      setDownloadingTemplate(false)
    }
  }

  const handleFileChange = (e) => {
    const selected = e.target.files?.[0]
    if (selected) {
      if (!selected.name.toLowerCase().endsWith('.csv')) {
        setErrorMsg('Vui lòng chỉ chọn tệp định dạng .csv')
        return
      }
      setFile(selected)
      setErrorMsg(null)
    }
  }

  const handleDrop = (e) => {
    e.preventDefault()
    setIsDragOver(false)
    const dropped = e.dataTransfer.files?.[0]
    if (dropped) {
      if (!dropped.name.toLowerCase().endsWith('.csv')) {
        setErrorMsg('Vui lòng chỉ thả tệp định dạng .csv')
        return
      }
      setFile(dropped)
      setErrorMsg(null)
    }
  }

  const handleDragOver = (e) => {
    e.preventDefault()
    setIsDragOver(true)
  }

  const handleDragLeave = () => {
    setIsDragOver(false)
  }

  const handleStartImport = async () => {
    if (!file) {
      setErrorMsg('Vui lòng chọn hoặc kéo thả một tệp CSV trước khi nhập.')
      return
    }

    setImporting(true)
    setErrorMsg(null)
    setReport(null)

    try {
      const res = await importDrugCsv(file)
      const data = res?.data || res
      setReport(data)
      if (onImportSuccess) {
        onImportSuccess(data)
      }
    } catch (err) {
      console.error('[DrugImportModal] Lỗi khi import:', err)
      setErrorMsg(err.message || 'Nhập dữ liệu không thành công. Vui lòng kiểm tra lại cấu trúc file.')
    } finally {
      setImporting(false)
    }
  }

  const handleReset = () => {
    setFile(null)
    setReport(null)
    setErrorMsg(null)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const handleClose = () => {
    handleReset()
    onClose && onClose()
  }

  return (
    <div
      className="drawer-bg"
      onClick={handleClose}
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(24, 32, 24, 0.45)',
        backdropFilter: 'blur(3px)',
        zIndex: 9999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
      }}
    >
      <div
        className="modal"
        style={{
          position: 'relative',
          background: '#fff',
          borderRadius: 10,
          width: 'min(760px, 100%)',
          maxHeight: '92vh',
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
            padding: '16px 20px',
            borderBottom: '1px solid var(--line)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: '#fff',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <FileSpreadsheet style={{ width: 20, height: 20, color: 'var(--forest)' }} />
            <h2 style={{ fontSize: 17, fontWeight: 600, color: 'var(--forest)', margin: 0 }}>
              Nhập dữ liệu thuốc từ CSV
            </h2>
          </div>
          <button
            type="button"
            className="ud-head-close"
            onClick={handleClose}
            aria-label="Đóng"
          >
            <X style={{ width: 16, height: 16 }} />
          </button>
        </div>

        {/* ── 2. MODAL BODY (SCROLLABLE) ── */}
        <div
          style={{
            padding: '20px 24px',
            overflowY: 'auto',
            display: 'flex',
            flexDirection: 'column',
            gap: 20,
          }}
        >
          {errorMsg && (
            <div
              style={{
                padding: '12px 16px',
                background: '#fef2f2',
                border: '1px solid #fecaca',
                color: '#b91c1c',
                borderRadius: 6,
                fontSize: 13,
                display: 'flex',
                alignItems: 'center',
                gap: 10,
              }}
            >
              <AlertCircle style={{ width: 18, height: 18, flexShrink: 0 }} />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Nếu đã có kết quả report */}
          {report ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div
                style={{
                  padding: '16px',
                  borderRadius: 8,
                  backgroundColor: '#f0fdf4',
                  border: '1px solid #bbf7d0',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                  <CheckCircle2 style={{ width: 20, height: 20, color: '#16a34a' }} />
                  <strong style={{ fontSize: 15, color: '#15803d' }}>
                    Quá trình xử lý tệp CSV đã hoàn tất
                  </strong>
                </div>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))',
                    gap: 12,
                  }}
                >
                  <div style={{ background: '#fff', padding: '10px 14px', borderRadius: 6, border: '1px solid var(--line)' }}>
                    <small style={{ color: 'var(--muted)', fontSize: 11, display: 'block' }}>TỔNG DÒNG</small>
                    <strong style={{ fontSize: 20, color: 'var(--ink)' }}>{report.total_rows ?? 0}</strong>
                  </div>
                  <div style={{ background: '#fff', padding: '10px 14px', borderRadius: 6, border: '1px solid var(--line)' }}>
                    <small style={{ color: '#15803d', fontSize: 11, display: 'block' }}>TẠO MỚI</small>
                    <strong style={{ fontSize: 20, color: '#16a34a' }}>{report.created ?? 0}</strong>
                  </div>
                  <div style={{ background: '#fff', padding: '10px 14px', borderRadius: 6, border: '1px solid var(--line)' }}>
                    <small style={{ color: '#0369a1', fontSize: 11, display: 'block' }}>CẬP NHẬT</small>
                    <strong style={{ fontSize: 20, color: '#0284c7' }}>{report.updated ?? 0}</strong>
                  </div>
                  <div style={{ background: '#fff', padding: '10px 14px', borderRadius: 6, border: '1px solid var(--line)' }}>
                    <small style={{ color: '#b91c1c', fontSize: 11, display: 'block' }}>BỊ TỪ CHỐI</small>
                    <strong style={{ fontSize: 20, color: (report.rejected || 0) > 0 ? '#dc2626' : 'var(--muted)' }}>
                      {report.rejected ?? 0}
                    </strong>
                  </div>
                </div>
              </div>

              {/* Bảng chi tiết các dòng bị từ chối nếu có */}
              {Array.isArray(report.rejected_rows) && report.rejected_rows.length > 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <AlertTriangle style={{ width: 16, height: 16, color: '#dc2626' }} />
                    <strong style={{ fontSize: 13, color: '#b91c1c' }}>
                      Chi tiết {report.rejected_rows.length} dòng không thể nhập:
                    </strong>
                  </div>
                  <div
                    style={{
                      maxHeight: 220,
                      overflowY: 'auto',
                      border: '1px solid var(--line)',
                      borderRadius: 6,
                    }}
                  >
                    <table style={{ width: '100%', fontSize: 12, margin: 0 }}>
                      <thead style={{ position: 'sticky', top: 0, background: '#f9fafb' }}>
                        <tr>
                          <th style={{ width: 70, padding: '7px 10px' }}>DÒNG</th>
                          <th style={{ width: 140, padding: '7px 10px' }}>SỐ ĐĂNG KÝ</th>
                          <th style={{ padding: '7px 10px' }}>LÝ DO TỪ CHỐI</th>
                        </tr>
                      </thead>
                      <tbody>
                        {report.rejected_rows.map((rowErr, idx) => (
                          <tr key={idx}>
                            <td style={{ padding: '7px 10px', fontWeight: 600 }}>{rowErr.row ?? idx + 1}</td>
                            <td style={{ padding: '7px 10px', fontSize: 12.5, fontWeight: 500 }}>
                              {rowErr.so_dang_ky || '—'}
                            </td>
                            <td style={{ padding: '7px 10px', color: '#b91c1c' }}>
                              {rowErr.reason || 'Dữ liệu không hợp lệ'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <>
              {/* ── Khu vực tải file mẫu ── */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '14px 16px',
                  backgroundColor: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  borderRadius: 8,
                  gap: 16,
                  flexWrap: 'wrap',
                }}
              >
                <div>
                  <strong style={{ fontSize: 13.5, color: 'var(--ink)', display: 'block' }}>
                    Tệp mẫu chuẩn Dược thư (CSV)
                  </strong>
                  <span style={{ fontSize: 12, color: 'var(--muted)' }}>
                    Chứa đầy đủ cấu trúc 38 cột thuốc thương mại và chi tiết chuyên luận theo chuẩn y tế.
                  </span>
                </div>
                <button
                  type="button"
                  className="btn secondary"
                  onClick={handleDownloadTemplate}
                  disabled={downloadingTemplate}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12.5 }}
                >
                  {downloadingTemplate ? (
                    <>
                      <Loader2 className="spinner" style={{ width: 14, height: 14 }} /> Đang tải mẫu…
                    </>
                  ) : (
                    <>
                      <Download style={{ width: 14, height: 14 }} /> Tải template mẫu
                    </>
                  )}
                </button>
              </div>

              {/* ── Khu vực Kéo thả / Chọn file ── */}
              <div
                onDrop={handleDrop}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onClick={() => fileInputRef.current?.click()}
                style={{
                  border: `2px dashed ${isDragOver ? 'var(--forest)' : file ? '#16a34a' : 'var(--line)'}`,
                  backgroundColor: isDragOver ? '#f4f8f4' : file ? '#f0fdf4' : '#fafafa',
                  borderRadius: 8,
                  padding: '32px 20px',
                  textAlign: 'center',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 10,
                }}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv"
                  onChange={handleFileChange}
                  style={{ display: 'none' }}
                />

                {file ? (
                  <>
                    <FileSpreadsheet style={{ width: 40, height: 40, color: '#16a34a' }} />
                    <strong style={{ fontSize: 14, color: '#15803d' }}>
                      {file.name}
                    </strong>
                    <span style={{ fontSize: 12, color: 'var(--muted)' }}>
                      {(file.size / 1024).toFixed(1)} KB · Bấm để chọn tệp khác
                    </span>
                  </>
                ) : (
                  <>
                    <UploadCloud style={{ width: 44, height: 44, color: 'var(--muted)', opacity: 0.7 }} />
                    <strong style={{ fontSize: 14, color: 'var(--forest)' }}>
                      Kéo thả tệp CSV vào đây hoặc bấm để chọn tệp
                    </strong>
                    <span style={{ fontSize: 12, color: 'var(--muted)' }}>
                      Hỗ trợ tệp định dạng .csv (tối đa 20MB, tối đa 10.000 dòng)
                    </span>
                  </>
                )}
              </div>

              {/* ── Note / Hướng dẫn chi tiết bên dưới ── */}
              <div
                style={{
                  padding: '14px 16px',
                  backgroundColor: '#f9fafb',
                  border: '1px solid var(--line)',
                  borderRadius: 8,
                  fontSize: 12.5,
                  lineHeight: 1.6,
                  color: 'var(--ink)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8, color: 'var(--forest)' }}>
                  <Info style={{ width: 15, height: 15 }} />
                  <strong style={{ fontSize: 13 }}>Quy chuẩn & Lưu ý khi nhập dữ liệu:</strong>
                </div>
                <ul style={{ margin: 0, paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <li>
                    <strong>Mã hóa ký tự:</strong> File CSV cần được lưu dưới dạng <code>UTF-8</code> (hoặc <code>UTF-8 with BOM</code>) để giữ nguyên vẹn dấu tiếng Việt.
                  </li>
                  <li>
                    <strong>Quy tắc nhận diện SĐK:</strong> Cột <code>so_dang_ky</code> là khóa định danh duy nhất. Nếu số đăng ký đã có trong hệ thống, hệ thống sẽ tự động <em>cập nhật</em>; nếu chưa có sẽ <em>tạo mới</em>.
                  </li>
                  <li>
                    <strong>Trường bắt buộc:</strong> <code>so_dang_ky</code> và <code>ten_thuoc</code> không được để trống.
                  </li>
                  <li>
                    <strong>Định dạng ngày tháng:</strong> Chuẩn <code>yyyy-MM-dd</code> (ví dụ: <code>2028-12-31</code>) cho các cột ngày hết hạn SĐK.
                  </li>
                  <li>
                    <strong>Phân loại thuốc:</strong> Điền <code>ETC</code> (Thuốc kê đơn) hoặc <code>OTC</code> (Thuốc không kê đơn).
                  </li>
                  <li>
                    <strong>Giới hạn xử lý:</strong> Tối đa 20MB và 10.000 dòng mỗi tệp.
                  </li>
                </ul>
              </div>
            </>
          )}
        </div>

        {/* ── 3. MODAL FOOTER ── */}
        <div
          style={{
            padding: '14px 24px',
            borderTop: '1px solid var(--line)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'flex-end',
            gap: 10,
            background: '#fff',
          }}
        >
          {report ? (
            <>
              <button
                type="button"
                className="btn secondary"
                onClick={handleReset}
              >
                Nhập tệp khác
              </button>
              <button
                type="button"
                className="btn primary"
                onClick={handleClose}
              >
                Hoàn tất
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                className="btn secondary"
                onClick={handleClose}
                disabled={importing}
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                className="btn primary"
                disabled={!file || importing}
                onClick={handleStartImport}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
              >
                {importing ? (
                  <>
                    <Loader2 className="spinner" style={{ width: 14, height: 14 }} /> Đang xử lý & lưu dữ liệu…
                  </>
                ) : (
                  <>
                    <UploadCloud style={{ width: 14, height: 14 }} /> Bắt đầu tải lên
                  </>
                )}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
