import { useState } from 'react'
import { BadgeCheck, Check, ChevronRight, ClipboardList, FileCheck, MessageSquareWarning, PillBottle, ShieldCheck } from 'lucide-react'
import { getOperationsAttention } from '../../services/api'
import { ErrorStrip } from '../finance/financeUi'
import { number } from './operationsFormat'
import OperationsLoading from './OperationsLoading'
import useOperationsResource from './useOperationsResource'

const GROUPS = [
  ['ALL', 'Tất cả', ClipboardList],
  ['PHARMACISTS', 'Hồ sơ và chứng chỉ dược sĩ', ShieldCheck],
  ['REPORTS', 'Khiếu nại và hỗ trợ', MessageSquareWarning],
  ['DRUGS', 'Thuốc hết hạn SĐK', PillBottle],
]
const EMPTY_GROUP_MESSAGES = {
  ALL: 'Không có việc cần xử lý',
  PHARMACISTS: 'Không có hồ sơ chờ duyệt hoặc chứng chỉ cần xử lý',
  REPORTS: 'Không có khiếu nại hoặc yêu cầu hỗ trợ cần xử lý',
  DRUGS: 'Không có thuốc hết hạn số đăng ký',
}
const SOURCES = {
  APPLICATION: { label: 'Hồ sơ chờ duyệt', icon: FileCheck, path: '/pharmacists/approval' },
  CREDENTIAL: { label: 'Chứng chỉ dược sĩ', icon: BadgeCheck, path: '/pharmacists/suspension', expires: true },
  REPORT: { label: 'Khiếu nại', icon: MessageSquareWarning, path: '/tickets' },
  DRUG: { label: 'Dược thư', icon: PillBottle, path: '/drugs', expires: true },
}

export default function PriorityTasks({ refresh, navigate }) {
  const [filter, setFilter] = useState({ params: { group: 'ALL' }, version: 0 })
  const { group } = filter.params
  const { data, loading, error, retry } = useOperationsResource(getOperationsAttention, filter, refresh)
  const total = data?.totals[group]
  const visible = data?.items.length ?? 0

  function selectGroup(nextGroup) {
    setFilter((previous) => previous.params.group === nextGroup ? previous : {
      params: { group: nextGroup },
      version: previous.version + 1,
    })
  }

  function openTask(task) {
    const { path } = SOURCES[task.kind]
    const id = task.targetId
    const state = task.kind === 'APPLICATION' ? { applicationId: id } : { openId: id }
    navigate(path, { state })
  }

  return (
    <section className="panel dash-panel operations-panel operations-attention" aria-labelledby="operations-attention">
      <header className="dash-panel-head operations-attention-header">
        <h2 id="operations-attention">Cần xử lý</h2>
      </header>
      <div className="operations-attention-filters" aria-label="Lọc việc cần xử lý" role="group">
        {GROUPS.map(([key, label, Icon]) => (
          <button
            key={key}
            type="button"
            className={`dash-attention-chip ${key === group ? 'selected' : ''}`}
            aria-pressed={key === group}
            onClick={() => selectGroup(key)}
          >
            <Icon size={15} aria-hidden="true" />
            <span>{label}</span>
            {!loading && (data?.totals[key] === 0 ? (
              <strong title={EMPTY_GROUP_MESSAGES[key]}>
                <Check size={14} aria-hidden="true" />
                <span className="sr-only">{EMPTY_GROUP_MESSAGES[key]}</span>
              </strong>
            ) : <strong>{data?.totals[key] == null ? 'Lỗi tải' : number(data.totals[key])}</strong>)}
          </button>
        ))}
      </div>

      {loading && <OperationsLoading label="Đang tải công việc" block />}
      {error && <ErrorStrip error="Không tải được công việc cần xử lý." onRetry={retry} />}
      {data && data.failedSources.length > 0 && (
        <ErrorStrip
          error={`Không tải được ${data.failedSources.map((kind) => SOURCES[kind].label.toLowerCase()).join(', ')}.`}
          onRetry={retry}
        />
      )}
      {data && visible === 0 && (
        <p className={total === 0 ? 'operations-attention-clear' : 'dash-block-state'}>
          {total === 0 && <Check size={16} aria-hidden="true" />}
          {total === 0 ? EMPTY_GROUP_MESSAGES[group] : 'Chưa có dữ liệu công việc của nhóm này.'}
        </p>
      )}
      {visible > 0 && (
        <ul className="operations-tasks">
          {data.items.map((task) => {
            const { label, expires, icon: Icon } = SOURCES[task.kind]
            return (
              <li key={`${task.kind}:${task.id}`}>
                <button type="button" onClick={() => openTask(task)}>
                  <span className="operations-task-symbol"><Icon size={16} aria-hidden="true" /></span>
                  <span className="operations-task-name"><strong>{task.label}</strong><small>{label}</small></span>
                  <span className="operations-task-actions">
                    {expires && task.overdue && <span className="operations-expired">Hết hạn</span>}
                    <ChevronRight size={16} aria-hidden="true" />
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      )}
      {total != null && total > visible && visible > 0 && (
        <p className="operations-attention-count">Hiển thị {number(visible)} trong {number(total)} mục ưu tiên</p>
      )}
    </section>
  )
}
