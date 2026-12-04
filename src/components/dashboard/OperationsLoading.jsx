import { LoaderCircle } from 'lucide-react'

export default function OperationsLoading({ label, block = false }) {
  return (
    <span
      className={block ? 'operations-loading operations-loading-block' : 'operations-loading'}
      role="status"
      aria-label={label}
    >
      <LoaderCircle className="operations-spin" size={block ? 26 : 20} aria-hidden="true" />
    </span>
  )
}
