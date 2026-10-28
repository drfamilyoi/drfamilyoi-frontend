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
}) {
  return (
    <article className={`stat dash-stat${danger ? ' danger' : ''}`} aria-busy={loading}>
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

