/**
 * StatCard component
 * Hiển thị chỉ số thống kê đơn lẻ với icon, tiêu đề, giá trị chính và thông tin tăng trưởng/cảnh báo.
 */
export default function StatCard({
  icon: Icon,
  label,
  value,
  detail,
  danger = false,
  loading = false,
}) {
  return (
    <article className={`stat${danger ? ' danger' : ''}`}>
      <span className="stat-icon" aria-hidden="true">
        {Icon && <Icon />}
      </span>
      <small>{label}</small>
      {loading ? (
        <strong className="stat-loading" aria-label="Đang tải dữ liệu">
          —
        </strong>
      ) : (
        <strong>{value}</strong>
      )}
      <p>{detail}</p>
    </article>
  )
}
