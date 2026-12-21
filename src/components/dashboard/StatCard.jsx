/**
 * StatCard component
 * Hiển thị chỉ số thống kê đơn lẻ: chỉ gồm nhãn, số lớn và một dòng phụ.
 * Nếu block bị lỗi (error = true), hiển thị trạng thái lỗi cô lập tại thẻ đó.
 */
export default function StatCard({
  label,
  value,
  detail,
  danger = false,
  loading = false,
  error = false,
  headerRight = null,
}) {
  return (
    <article
      className={`stat dash-stat${danger ? ' danger' : ''}`}
      style={{ position: 'relative' }}
      aria-busy={loading}
    >
      {headerRight && (
        <div
          style={{
            position: 'absolute',
            top: 12,
            right: 14,
            display: 'inline-flex',
            alignItems: 'center',
            gap: 4,
          }}
        >
          {headerRight}
        </div>
      )}
      <small>{label}</small>
      {loading ? (
        <>
          <span className="stat-loading" aria-label="Đang tải dữ liệu" />
          <span className="stat-sub-loading" aria-hidden="true" />
        </>
      ) : error ? (
        <>
          <strong className="dash-stat-err-val">—</strong>
          <p className="dash-stat-err-msg" role="status">
            Không tải được số liệu
          </p>
        </>
      ) : (
        <>
          <strong>{value ?? '—'}</strong>
          <p>{detail ?? '—'}</p>
        </>
      )}
    </article>
  )
}

