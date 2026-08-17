/* eslint-disable react-refresh/only-export-components */
import { useState } from 'react'
import { NavLink, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import {
  AlertTriangle, ArrowDownLeft, ArrowRight, ArrowUpRight, Bell, BookOpen,
  Bot, CalendarDays, Camera, Check, ChevronRight, CircleDollarSign, ClipboardList,
  Clock, Download, FileText, HeartPulse, Home, LogOut, Menu, MessageSquare,
  Mic, Pill, Plus, RefreshCw, ScanLine, Search, Send, Settings, ShieldCheck, Star,
  Stethoscope, Upload, UserCheck, UserRound, Users, Video, Wallet, X,
} from 'lucide-react'
import './Portal.css'

export const demoAccounts = [
  { role: 'patient', label: 'Bệnh nhân', name: 'Nguyễn Thị Lan', email: 'lan@anduoc.vn', code: 'BN-1042', detail: 'Lịch thuốc và sức khỏe cá nhân' },
  { role: 'caregiver', label: 'Người nhà', name: 'Trần Minh Hoàng', email: 'hoang@anduoc.vn', code: 'CG-0388', detail: 'Theo dõi 2 thành viên gia đình' },
  { role: 'pharmacist', label: 'Dược sĩ', name: 'DS. Trần Minh', email: 'duocsi@anduoc.vn', code: 'DS-0284', detail: 'Nhận ca và quản lý thu nhập' },
  { role: 'admin', label: 'Admin', name: 'Administrator', email: 'admin@anduoc.vn', code: 'ADM-001', detail: 'Vận hành toàn bộ hệ thống' },
]

export function roleHome(role) {
  if (role === 'patient') return '/care/home'
  if (role === 'caregiver') return '/care/family'
  if (role === 'pharmacist') return '/pharmacist/dashboard'
  return '/dashboard'
}

const roleCopy = {
  patient: ['BỆNH NHÂN', 'Chủ động từng liều thuốc.', 'Theo dõi lịch uống, sức khỏe và nhận hỗ trợ đúng lúc.'],
  caregiver: ['NGƯỜI NHÀ', 'Ở xa nhưng vẫn an tâm.', 'Theo dõi người thân, nhận cảnh báo trễ liều và cùng quản lý lịch thuốc.'],
  pharmacist: ['DƯỢC SĨ', 'Chuyên môn đến đúng người.', 'Nhận ca tư vấn, xem hồ sơ được cấp quyền và quản lý thu nhập.'],
  admin: ['QUẢN TRỊ', 'Vận hành an toàn.', 'Kiểm soát người dùng, dữ liệu, thanh toán và chất lượng hệ thống.'],
}

function Brand() { return <div className="aio-brand"><span>AN</span> DƯỢC</div> }

export function AuthPage({ onLogin }) {
  const navigate = useNavigate()
  const [email, setEmail] = useState('lan@anduoc.vn')
  const [password, setPassword] = useState('Demo@2026')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const selected = demoAccounts.find((account) => account.email === email) || demoAccounts[0]
  const submit = (event) => {
    event.preventDefault()
    setError('')
    if (!email || !password) return setError('Vui lòng nhập đầy đủ email và mật khẩu.')
    setLoading(true)
    window.setTimeout(() => {
      const account = demoAccounts.find((item) => item.email.toLowerCase() === email.toLowerCase())
      if (!account) {
        setLoading(false)
        return setError('Tài khoản prototype chưa tồn tại. Hãy chọn một tài khoản demo.')
      }
      onLogin(account)
      navigate(roleHome(account.role))
    }, 450)
  }
  return <main className="aio-auth">
    <section className="aio-auth-story">
      <Brand />
      <div className="aio-rule-copy">
        <small>MEDICATION ADHERENCE · TELEPHARMACY</small>
        <h1>Chăm đúng thuốc.<br />Gần nhau hơn.</h1>
        <p>Một hệ sinh thái kết nối Bệnh nhân, Người nhà, Dược sĩ và đội ngũ vận hành trên cùng một hành trình chăm sóc.</p>
      </div>
      <div className="aio-trust"><ShieldCheck /> Prototype bảo mật theo vai trò · Dữ liệu minh họa</div>
    </section>
    <section className="aio-auth-form">
      <form onSubmit={submit}>
        <div className="aio-kicker">DFOI-01 · AUTHENTICATION</div>
        <h2>Đăng nhập An Dược</h2>
        <p>Vai trò được nhận diện từ tài khoản sau khi xác thực.</p>
        <label>Email hoặc số điện thoại<input value={email} onChange={(event) => setEmail(event.target.value)} type="email" /></label>
        <label>Mật khẩu<input value={password} onChange={(event) => setPassword(event.target.value)} type="password" /></label>
        <div className="aio-auth-row"><label className="aio-check"><input type="checkbox" defaultChecked /> Ghi nhớ đăng nhập</label><button type="button" onClick={() => navigate('/forgot')}>Quên mật khẩu?</button></div>
        {error && <div className="aio-form-error"><AlertTriangle /> {error}</div>}
        <button className="aio-primary aio-auth-submit" disabled={loading}>{loading ? 'Đang xác thực…' : `Đăng nhập với vai trò ${selected.label}`}<ArrowRight /></button>
        <div className="aio-or"><span>hoặc chọn tài khoản demo</span></div>
        <div className="aio-demo-grid">{demoAccounts.map((account) => <button type="button" className={email === account.email ? 'active' : ''} key={account.role} onClick={() => { setEmail(account.email); setPassword('Demo@2026'); setError('') }}><strong>{account.label}</strong><small>{account.name}</small><span>{account.email}</span></button>)}</div>
        <p className="aio-register-line">Chưa có tài khoản? <button type="button" onClick={() => navigate('/register')}>Đăng ký ngay</button></p>
      </form>
    </section>
  </main>
}

export function ForgotPage() {
  const navigate = useNavigate()
  const [sent, setSent] = useState(false)
  return <main className="aio-centered-auth"><section>
    <Brand /><div className="aio-kicker">DFOI-01 · RECOVERY</div><h1>Khôi phục mật khẩu</h1>
    {!sent ? <><p>Nhập email hoặc số điện thoại đã đăng ký. Chúng tôi sẽ gửi mã OTP xác thực.</p><label>Email hoặc số điện thoại<input defaultValue="lan@anduoc.vn" /></label><button className="aio-primary" onClick={() => setSent(true)}>Gửi mã OTP <ArrowRight /></button></> : <><div className="aio-success"><Check /><strong>Đã gửi mã xác thực</strong><span>Mã OTP prototype: 246810</span></div><label>Mã OTP<input defaultValue="246810" /></label><label>Mật khẩu mới<input type="password" defaultValue="Demo@2026" /></label><button className="aio-primary" onClick={() => navigate('/login')}>Đặt lại mật khẩu</button></>}
    <button className="aio-text-button" onClick={() => navigate('/login')}>← Quay lại đăng nhập</button>
  </section></main>
}

export function RegisterPage({ onRegister }) {
  const navigate = useNavigate()
  const [step, setStep] = useState(1)
  const [role, setRole] = useState('patient')
  const [name, setName] = useState('Nguyễn Thị Lan')
  const [uploaded, setUploaded] = useState(false)
  const [otp, setOtp] = useState('246810')
  const finish = () => {
    if (role === 'pharmacist') return setStep(4)
    const base = demoAccounts.find((item) => item.role === role)
    const account = { ...base, name, email: role === 'patient' ? 'lan.moi@anduoc.vn' : 'nguoimoi@anduoc.vn' }
    onRegister(account)
    navigate(roleHome(role))
  }
  return <main className="aio-register"><header><Brand /><button onClick={() => navigate('/login')}>Đã có tài khoản? <strong>Đăng nhập</strong></button></header><section className="aio-register-card">
    <div className="aio-stepper">{['Vai trò', 'Thông tin', 'Xác thực'].map((label, index) => <div className={step >= index + 1 ? 'active' : ''} key={label}><span>{index + 1}</span><small>{label}</small></div>)}</div>
    {step === 1 && <div className="aio-register-body"><div className="aio-kicker">DFOI-02 · ROLE ONBOARDING</div><h1>Bạn sử dụng An Dược với vai trò nào?</h1><p>Vai trò quyết định không gian làm việc và quyền truy cập sau khi đăng nhập.</p><div className="aio-role-cards">{demoAccounts.filter((item) => item.role !== 'admin').map((item) => { const copy = roleCopy[item.role]; return <button className={role === item.role ? 'active' : ''} key={item.role} onClick={() => setRole(item.role)}><span>{item.role === 'patient' ? <UserRound /> : item.role === 'caregiver' ? <Users /> : <Stethoscope />}</span><small>{copy[0]}</small><strong>{item.label}</strong><p>{copy[2]}</p>{role === item.role && <Check />}</button> })}</div><button className="aio-primary" onClick={() => setStep(2)}>Tiếp tục <ArrowRight /></button><div className="aio-admin-note"><ShieldCheck /> Tài khoản Admin do hệ thống cấp và không thể đăng ký công khai.</div></div>}
    {step === 2 && <div className="aio-register-body narrow"><div className="aio-kicker">THÔNG TIN TÀI KHOẢN</div><h1>{role === 'pharmacist' ? 'Hồ sơ hành nghề' : 'Tạo tài khoản của bạn'}</h1><div className="aio-two-fields"><label>Họ và tên<input value={name} onChange={(event) => setName(event.target.value)} /></label><label>Số điện thoại<input defaultValue="090 123 4567" /></label></div><label>Email<input type="email" defaultValue={role === 'pharmacist' ? 'duocsi.moi@anduoc.vn' : 'nguoidung@anduoc.vn'} /></label><label>Mật khẩu<input type="password" defaultValue="Demo@2026" /></label>{role === 'pharmacist' && <><div className="aio-two-fields"><label>Số chứng chỉ hành nghề<input defaultValue="CCHN 024981/HCM" /></label><label>Chuyên môn<select defaultValue="Dược lâm sàng"><option>Dược lâm sàng</option><option>Tim mạch</option><option>Đái tháo đường</option></select></label></div><button className={`aio-upload ${uploaded ? 'done' : ''}`} onClick={() => setUploaded(true)} type="button">{uploaded ? <Check /> : <Upload />}<span><strong>{uploaded ? 'Đã tải đủ 3 tài liệu' : 'Tải bằng cấp và CCHN'}</strong><small>PDF, JPG hoặc PNG · tối đa 10 MB/tệp</small></span></button></>}<div className="aio-form-actions"><button className="aio-secondary" onClick={() => setStep(1)}>Quay lại</button><button className="aio-primary" onClick={() => setStep(3)} disabled={role === 'pharmacist' && !uploaded}>Gửi mã OTP</button></div></div>}
    {step === 3 && <div className="aio-register-body narrow"><div className="aio-success-icon"><ShieldCheck /></div><div className="aio-kicker">OTP VERIFICATION</div><h1>Xác thực số điện thoại</h1><p>Nhập mã gồm 6 số đã gửi tới 090 *** 4567. Trong prototype, mã mặc định là 246810.</p><label>Mã OTP<input className="aio-otp" value={otp} maxLength="6" onChange={(event) => setOtp(event.target.value)} /></label><button className="aio-primary" disabled={otp.length !== 6} onClick={finish}>Xác thực & hoàn tất</button><button className="aio-text-button">Gửi lại mã sau 00:42</button></div>}
    {step === 4 && <div className="aio-register-body narrow"><div className="aio-success-icon pending"><Clock /></div><div className="aio-kicker">UC-PHAR-01 · PENDING APPROVAL</div><h1>Hồ sơ đang chờ duyệt</h1><p>Admin sẽ kiểm tra chứng chỉ hành nghề và tài liệu đã gửi. Trạng thái mới sẽ được thông báo qua email và FCM.</p><div className="aio-review-summary"><span>Mã hồ sơ</span><strong>DS-0285</strong><span>Thời gian dự kiến</span><strong>1–2 ngày làm việc</strong></div><button className="aio-primary" onClick={() => navigate('/login')}>Về trang đăng nhập</button></div>}
  </section></main>
}

const careNav = [
  ['/care/home', 'Hôm nay', Home], ['/care/medications', 'Thuốc & lịch nhắc', Pill], ['/care/scan', 'Quét đơn & an toàn', ScanLine],
  ['/care/assistant', 'Trợ lý AI', Bot], ['/care/consultations', 'Tư vấn dược sĩ', MessageSquare], ['/care/dictionary', 'Dược thư', BookOpen],
  ['/care/family', 'Gia đình', Users], ['/care/health', 'Sức khỏe & báo cáo', HeartPulse], ['/care/wallet', 'Ví & giao dịch', Wallet], ['/care/support', 'Hỗ trợ & cài đặt', Settings],
]
const pharmacistNav = [
  ['/pharmacist/dashboard', 'Tổng quan', Home], ['/pharmacist/queue', 'Hàng đợi tư vấn', ClipboardList], ['/pharmacist/consultation', 'Phòng tư vấn', MessageSquare],
  ['/pharmacist/profile', 'Hồ sơ & đánh giá', UserCheck], ['/pharmacist/wallet', 'Ví & rút tiền', Wallet],
]

function PortalShell({ account, onLogout, onAccountChange, children }) {
  const [open, setOpen] = useState(false)
  const location = useLocation()
  const nav = account.role === 'pharmacist' ? pharmacistNav : careNav
  const current = nav.find(([path]) => location.pathname === path)?.[1] || 'Tổng quan'
  const modeLabel = account.role === 'patient' ? 'BỆNH NHÂN' : account.role === 'caregiver' ? 'NGƯỜI NHÀ' : 'DƯỢC SĨ'
  return <div className={`aio-shell ${open ? 'nav-open' : ''}`}>
    <aside className="aio-side"><header><Brand /><button onClick={() => setOpen(false)}><X /></button></header><div className="aio-role-stamp">{account.role === 'pharmacist' ? <Stethoscope /> : account.role === 'caregiver' ? <Users /> : <UserRound />}<span>{modeLabel}<small>{account.code}</small></span></div><nav>{nav.map(([path, label, Icon]) => <NavLink key={path} to={path} onClick={() => setOpen(false)}><Icon /><span>{label}</span><ChevronRight /></NavLink>)}</nav><footer><div className="aio-profile"><span>{initials(account.name)}</span><div><strong>{account.name}</strong><small>{account.email}</small></div></div><button onClick={onLogout}><LogOut /> Đăng xuất</button></footer></aside>
    <section className="aio-work"><header className="aio-top"><button className="aio-menu" onClick={() => setOpen(true)}><Menu /></button><div><small>AN DƯỢC / {modeLabel}</small><strong>{current}</strong></div><div className="aio-top-actions"><label><Search /><input placeholder="Tìm thuốc, người thân, cuộc tư vấn…" /></label><button><Bell /><i>3</i></button><select value={account.role} onChange={(event) => onAccountChange(demoAccounts.find((item) => item.role === event.target.value))}><option value="patient">Demo: Bệnh nhân</option><option value="caregiver">Demo: Người nhà</option><option value="pharmacist">Demo: Dược sĩ</option></select></div></header><main className="aio-content">{children}</main></section>
  </div>
}

function initials(name) { return name.replace('DS. ', '').split(' ').slice(-2).map((part) => part[0]).join('') }
function PageHead({ kicker, title, text, action }) { return <header className="aio-page-head"><div><small>{kicker}</small><h1>{title}</h1><p>{text}</p></div>{action}</header> }
function Metric({ label, value, note, tone = '' }) { return <article className={`aio-metric ${tone}`}><small>{label}</small><strong>{value}</strong><span>{note}</span></article> }
function Tag({ children, tone = 'green' }) { return <span className={`aio-tag ${tone}`}><i />{children}</span> }
function MiniBar({ value }) { return <div className="aio-mini-bar"><i style={{ width: `${value}%` }} /></div> }

export function RolePortal({ account, onLogout, onAccountChange }) {
  const [toast, setToast] = useState('')
  const notify = (message) => { setToast(message); window.setTimeout(() => setToast(''), 2600) }
  const portal = <Routes>
    <Route path="home" element={<CareHome account={account} notify={notify} />} />
    <Route path="medications" element={<Medications notify={notify} />} />
    <Route path="scan" element={<ScanSafety notify={notify} />} />
    <Route path="assistant" element={<Assistant notify={notify} />} />
    <Route path="consultations" element={<Consultations notify={notify} />} />
    <Route path="dictionary" element={<Dictionary notify={notify} />} />
    <Route path="family" element={<Family account={account} notify={notify} />} />
    <Route path="health" element={<Health notify={notify} />} />
    <Route path="wallet" element={account.role === 'pharmacist' ? <PharmacistWallet notify={notify} /> : <CareWallet notify={notify} />} />
    <Route path="support" element={<Support notify={notify} />} />
    <Route path="dashboard" element={<PharmacistDashboard notify={notify} />} />
    <Route path="queue" element={<PharmacistQueue notify={notify} />} />
    <Route path="consultation" element={<PharmacistRoom notify={notify} />} />
    <Route path="profile" element={<PharmacistProfile notify={notify} />} />
    <Route path="*" element={<Navigate to={roleHome(account.role)} replace />} />
  </Routes>
  return <PortalShell account={account} onLogout={onLogout} onAccountChange={onAccountChange}>{portal}{toast && <div className="aio-toast"><Check />{toast}</div>}</PortalShell>
}

function CareHome({ account, notify }) {
  const [taken, setTaken] = useState(() => JSON.parse(localStorage.getItem('anduoc-doses') || '[true,true,false,false]'))
  const meds = [['07:00', 'Metformin 500mg', '1 viên · sau ăn sáng'], ['07:00', 'Amlodipine 5mg', '1 viên · huyết áp'], ['12:00', 'Insulin Mixtard', '10 đơn vị · tiêm dưới da'], ['21:00', 'Atorvastatin 10mg', '1 viên · trước khi ngủ']]
  const mark = (index) => { const next = taken.map((item, i) => i === index ? !item : item); setTaken(next); localStorage.setItem('anduoc-doses', JSON.stringify(next)); notify(next[index] ? 'Đã ghi nhận liều thuốc.' : 'Đã hoàn tác ghi nhận liều.') }
  const isCaregiver = account.role === 'caregiver'
  return <><PageHead kicker="DFOI-06 · TODAY" title={isCaregiver ? 'Gia đình hôm nay' : 'Chào bà Lan'} text={isCaregiver ? 'Theo dõi lịch thuốc và cảnh báo của những người bạn đang chăm sóc.' : 'Thứ Ba, 04 tháng 08 · Một ngày khỏe mạnh bắt đầu từ đúng liều.'} action={isCaregiver ? <button className="aio-secondary"><Users /> Đang xem: Mẹ Lan</button> : <button className="aio-secondary"><CalendarDays /> Lịch tháng</button>} />
    <div className="aio-alert"><AlertTriangle /><div><small>CẢNH BÁO AN TOÀN · DFOI-11</small><strong>Amoxicillin xung đột với dị ứng Penicillin</strong><p>Đơn mới cần được xác nhận với Dược sĩ trước khi lưu.</p></div><button onClick={() => notify('Đã mở chi tiết cảnh báo xung đột.')}>Xem cảnh báo</button></div>
    <section className="aio-metrics"><Metric label="TUÂN THỦ HÔM NAY" value={`${taken.filter(Boolean).length}/4 liều`} note="Mục tiêu 100%" /><Metric label="LIỀU TIẾP THEO" value="12:00" note="Insulin Mixtard" /><Metric label={isCaregiver ? 'CẢNH BÁO NGƯỜI THÂN' : 'CHỈ SỐ GẦN NHẤT'} value={isCaregiver ? '1' : '138/86'} note={isCaregiver ? 'Bố Tâm trễ 32 phút' : 'Huyết áp · hơi cao'} tone={isCaregiver ? 'red' : ''} /><Metric label="LỊCH TƯ VẤN" value="15:30" note="DS. Trần Minh" /></section>
    <section className="aio-dashboard-columns"><article className="aio-card aio-timeline"><div className="aio-card-head"><div><small>TIMELINE HÔM NAY</small><h2>Lịch uống thuốc</h2></div><Tag>{Math.round(taken.filter(Boolean).length / taken.length * 100)}% hoàn tất</Tag></div>{meds.map((med, index) => <div className={`aio-dose ${taken[index] ? 'done' : ''}`} key={`${med[0]}${med[1]}`}><time>{med[0]}</time><span><Pill /></span><div><strong>{med[1]}</strong><small>{med[2]}</small></div><button onClick={() => mark(index)}>{taken[index] ? <><Check /> Đã uống</> : 'Ghi nhận'}</button></div>)}</article><aside className="aio-card aio-family-status"><div className="aio-card-head"><div><small>GIA ĐÌNH</small><h2>Người đang theo dõi</h2></div></div>{[['Nguyễn Thị Lan', '75% hôm nay', 75, 'green'], ['Lê Văn Tâm', 'Trễ Metformin 32 phút', 42, 'red']].map(([name, note, value, tone]) => <button key={name} onClick={() => notify(`Đang mở hồ sơ ${name}.`)}><span>{initials(name)}</span><div><strong>{name}</strong><small>{note}</small><MiniBar value={value} /></div><Tag tone={tone}>{tone === 'red' ? 'Cần gọi' : 'Ổn định'}</Tag></button>)}<button className="aio-wide-action" onClick={() => notify('Đã gửi lời nhắc nhẹ tới Bố Tâm.')}><Bell /> Gửi lời nhắc cho người thân</button></aside></section>
  </>
}

function Medications({ notify }) {
  const [open, setOpen] = useState(false)
  const [paused, setPaused] = useState(false)
  const meds = [['Metformin', '500mg', '07:00 · 19:00', 'Sau ăn', 'Còn 18 viên'], ['Amlodipine', '5mg', '07:00', 'Huyết áp', 'Còn 24 viên'], ['Insulin Mixtard', '10 đơn vị', '12:00', 'Tiêm dưới da', 'Còn 6 liều'], ['Atorvastatin', '10mg', '21:00', 'Trước khi ngủ', 'Còn 12 viên']]
  return <><PageHead kicker="DFOI-09 / 12 / 32 · MEDICATION" title="Thuốc & lịch nhắc" text="Quản lý đơn thuốc, giờ uống, báo thức ngoại tuyến và lượng thuốc còn lại." action={<div className="aio-head-actions"><button className="aio-secondary" onClick={() => notify('Đang mở mô phỏng quét đơn thuốc.')}><ScanLine /> Quét đơn</button><button className="aio-primary" onClick={() => setOpen(true)}><Plus /> Thêm thuốc</button></div>} /><section className="aio-card"><div className="aio-card-head"><div><small>ĐƠN ĐANG SỬ DỤNG</small><h2>Đơn điều trị tiểu đường & huyết áp</h2></div><Tag>4 thuốc · 5 giờ nhắc</Tag></div><div className="aio-med-grid">{meds.map((med, index) => <article key={med[0]}><header><span>{String(index + 1).padStart(2, '0')}</span><Tag tone={index === 2 ? 'gold' : 'green'}>{med[4]}</Tag></header><h3>{med[0]} <small>{med[1]}</small></h3><p>{med[3]}</p><div><Clock />{med[2]}</div><footer><button onClick={() => notify(`Đang sửa lịch ${med[0]}.`)}>Sửa lịch</button><button onClick={() => notify(`Đã bật nhắc mua thêm cho ${med[0]}.`)}>Nhắc mua</button></footer></article>)}</div></section><section className="aio-split"><article className="aio-card aio-offline"><div><small>DFOI-12 · OFFLINE ALARM</small><h2>Báo thức vẫn chạy khi mất mạng</h2><p>4 lịch nhắc đã được lưu trên thiết bị này. Thay đổi mới sẽ đồng bộ khi có kết nối.</p></div><span><Bell /><strong>21:00</strong><small>Atorvastatin 10mg</small></span><button className={paused ? 'paused' : ''} onClick={() => { setPaused(!paused); notify(paused ? 'Đã bật lại toàn bộ báo thức.' : 'Đã tạm dừng báo thức trong hôm nay.') }}>{paused ? 'Bật lại báo thức' : 'Tạm dừng hôm nay'}</button></article><article className="aio-card aio-refill"><div className="aio-card-head"><div><small>NHẮC MUA THÊM · DFOI-32</small><h2>Sắp hết thuốc</h2></div></div><div><Pill /><span><strong>Insulin Mixtard</strong><small>Còn 6 liều · đủ dùng 3 ngày</small></span><button onClick={() => notify('Đã ghi nhận yêu cầu nhắc lại sau 2 ngày.')}>Nhắc tôi sau</button></div></article></section>{open && <SimpleModal title="Thêm thuốc thủ công" onClose={() => setOpen(false)} onConfirm={() => { setOpen(false); notify('Đã thêm thuốc vào bản nháp lịch uống.') }}><label>Tên thuốc<input defaultValue="Losartan" /></label><div className="aio-two-fields"><label>Hàm lượng<input defaultValue="50mg" /></label><label>Số lượng<input defaultValue="1 viên" /></label></div><label>Giờ uống<input type="time" defaultValue="08:00" /></label><label>Hướng dẫn<textarea defaultValue="Uống sau bữa sáng" /></label></SimpleModal>}</>
}

function ScanSafety({ notify }) {
  const [stage, setStage] = useState('ready')
  const run = () => { setStage('processing'); window.setTimeout(() => setStage('result'), 800) }
  return <><PageHead kicker="DFOI-10 / 11 / 31 · OCR & SAFETY" title="Quét đơn & kiểm tra an toàn" text="Số hóa đơn giấy bằng OCR, đối chiếu dị ứng và kiểm tra tương tác đa thuốc." />
    <section className="aio-scan-layout"><article className="aio-card aio-scanner"><div className="aio-card-head"><div><small>OCR · HUMAN IN THE LOOP</small><h2>Đơn thuốc mới</h2></div><Tag tone={stage === 'result' ? 'green' : 'gold'}>{stage === 'ready' ? 'Chưa xử lý' : stage === 'processing' ? 'AI đang đọc' : 'Cần xác nhận'}</Tag></div>{stage === 'ready' && <button className="aio-drop" onClick={run}><Camera /><strong>Chụp hoặc tải ảnh đơn thuốc</strong><small>Prototype sử dụng ảnh mẫu · JPG, PNG hoặc PDF</small></button>}{stage === 'processing' && <div className="aio-processing"><RefreshCw /><strong>Đang nhận diện nội dung…</strong><MiniBar value={68} /><small>Phân tích tên thuốc, hàm lượng và hướng dẫn sử dụng</small></div>}{stage === 'result' && <div className="aio-ocr-result"><div className="aio-prescription-paper"><small>ĐƠN THUỐC · BV ĐA KHOA</small><h3>Nguyễn Thị Lan</h3><p>1. Amoxicillin 500mg · 3 lần/ngày</p><p>2. Paracetamol 500mg · khi đau</p><p>3. Metformin 500mg · 2 lần/ngày</p></div><div className="aio-extracted"><small>KẾT QUẢ TRÍCH XUẤT</small>{[['Amoxicillin', '500mg · 3 lần/ngày', '98%'], ['Paracetamol', '500mg · khi đau', '96%'], ['Metformin', '500mg · 2 lần/ngày', '99%']].map((item) => <div key={item[0]}><span><strong>{item[0]}</strong><small>{item[1]}</small></span><Tag>{item[2]}</Tag></div>)}<button className="aio-primary" onClick={() => notify('Đã xác nhận nội dung OCR và chuyển sang kiểm tra an toàn.')}>Xác nhận nội dung</button></div></div>}</article><aside className="aio-card aio-safety-result"><div className="aio-card-head"><div><small>RAG SAFETY CHECK</small><h2>Cảnh báo hồ sơ</h2></div></div><div className="aio-danger-block"><AlertTriangle /><div><strong>Nguy cơ dị ứng nghiêm trọng</strong><p>Amoxicillin thuộc nhóm Beta-lactam, liên quan trực tiếp tới dị ứng Penicillin trong hồ sơ của bà Lan.</p></div></div><dl><div><dt>Nguồn hồ sơ</dt><dd>Dị ứng Penicillin · mức độ nặng</dd></div><div><dt>Nguồn tham chiếu</dt><dd>Dược thư Quốc gia 2026 · tr. 412</dd></div><div><dt>Hành động</dt><dd>Không tự dùng thuốc · hỏi Dược sĩ</dd></div></dl><button className="aio-primary red" onClick={() => notify('Đã chuyển cảnh báo và đơn thuốc tới DS. Trần Minh.')}>Hỏi Dược sĩ ngay</button><button className="aio-secondary" onClick={() => notify('Đã lưu bản nháp; thuốc cảnh báo chưa được kích hoạt.')}>Lưu bản nháp</button></aside></section>
  </>
}

function Assistant({ notify }) {
  const [messages, setMessages] = useState([{ from: 'ai', text: 'Chào bà Lan. Tôi có thể giúp tra cứu thông tin thuốc hoặc chuẩn bị một lịch nhắc để bà xác nhận.' }])
  const [value, setValue] = useState('Nhắc tôi uống Metformin 500mg lúc 7 giờ sáng và 7 giờ tối sau ăn')
  const [draft, setDraft] = useState(false)
  const send = () => { if (!value.trim()) return; setMessages((items) => [...items, { from: 'user', text: value }, { from: 'ai', text: 'Tôi đã hiểu. Tôi tạo bản nháp lịch nhắc bên cạnh để bạn kiểm tra trước khi lưu.' }]); setDraft(true); setValue('') }
  return <><PageHead kicker="DFOI-14 / 15 / 28 · AI ASSISTANT" title="Trợ lý thuốc An Dược" text="Tra cứu thông tin và tạo lịch nhắc bằng hội thoại. AI không chẩn đoán hoặc tự kê đơn." action={<Tag tone="gold"><ShieldCheck /> Lớp an toàn đang bật</Tag>} /><section className="aio-assistant-layout"><article className="aio-card aio-chat"><div className="aio-chat-messages">{messages.map((message, index) => <div className={message.from} key={`${message.text}${index}`}>{message.from === 'ai' && <Bot />}<p>{message.text}{message.from === 'ai' && index > 0 && <small>Nguồn: hướng dẫn sử dụng thuốc trong hồ sơ</small>}</p></div>)}</div><div className="aio-suggestions">{['Metformin uống khi nào?', 'Kiểm tra tương tác thuốc', 'Tạo lịch bằng giọng nói'].map((item) => <button key={item} onClick={() => setValue(item)}>{item}</button>)}</div><div className="aio-chat-compose"><button onClick={() => notify('Đang mô phỏng ghi âm giọng nói…')}><Mic /></button><input value={value} onChange={(event) => setValue(event.target.value)} placeholder="Hỏi về thuốc hoặc nói lịch bạn muốn tạo…" onKeyDown={(event) => event.key === 'Enter' && send()} /><button onClick={send}><Send /></button></div></article><aside className="aio-card aio-ai-draft"><div className="aio-card-head"><div><small>AGENT DRAFT · DFOI-15</small><h2>Lịch AI đề xuất</h2></div>{draft ? <Tag>Mới tạo</Tag> : <Tag tone="gray">Chưa có</Tag>}</div>{draft ? <><div className="aio-draft-med"><Pill /><span><strong>Metformin 500mg</strong><small>1 viên · sau ăn</small></span></div>{['07:00 · Sau bữa sáng', '19:00 · Sau bữa tối'].map((time) => <div className="aio-draft-time" key={time}><Clock />{time}<button>Chỉnh sửa</button></div>)}<div className="aio-ai-warning"><AlertTriangle />AI chỉ tạo bản nháp. Bạn phải xác nhận trước khi lịch được kích hoạt.</div><button className="aio-primary" onClick={() => { setDraft(false); notify('Đã xác nhận và lưu 2 lịch nhắc Metformin.') }}><Check /> Xác nhận & tạo lịch</button></> : <div className="aio-empty"><Bot /><strong>Chưa có lịch đề xuất</strong><span>Gửi yêu cầu trong khung chat để AI chuẩn bị bản nháp.</span></div>}</aside></section></>
}

function Consultations({ notify }) {
  const [matching, setMatching] = useState(false)
  const pharmacists = [['DS. Trần Minh', 'Dược lâm sàng', '4,9', 'Đang trực tuyến', '50.000₫'], ['DS. Nguyễn Hoa', 'Tim mạch', '4,8', 'Rảnh lúc 16:00', '40.000₫'], ['DS. Phạm Duy Anh', 'Đái tháo đường', '4,9', 'Đang trực tuyến', '55.000₫']]
  return <><PageHead kicker="DFOI-16 / 17 / 18 / 27 · CONSULTATION" title="Tư vấn dược sĩ" text="Nhận hỗ trợ về cách dùng thuốc qua chat, thoại hoặc video với Dược sĩ đã xác thực." action={<button className="aio-primary" onClick={() => setMatching(true)}><Stethoscope /> Ghép Dược sĩ ngay</button>} /><section className="aio-consult-layout"><article className="aio-card"><div className="aio-card-head"><div><small>DƯỢC SĨ PHÙ HỢP</small><h2>Đang sẵn sàng</h2></div><button className="aio-text-button">Xem tất cả</button></div><div className="aio-pharmacist-list">{pharmacists.map((item, index) => <button key={item[0]} onClick={() => notify(`Đã chọn ${item[0]} cho ca tư vấn.`)}><span>{initials(item[0])}</span><div><strong>{item[0]}</strong><small>{item[1]} · <Star /> {item[2]}</small></div><Tag tone={index === 1 ? 'gold' : 'green'}>{item[3]}</Tag><b>{item[4]}</b><ChevronRight /></button>)}</div></article><aside className="aio-card aio-upcoming"><div className="aio-card-head"><div><small>LỊCH SẮP TỚI</small><h2>Hôm nay · 15:30</h2></div><Tag>Đã xác nhận</Tag></div><div className="aio-upcoming-person"><span>TM</span><div><strong>DS. Trần Minh</strong><small>Dược lâm sàng · Ca #CS-8841</small></div></div><p>Trao đổi về dị ứng Penicillin và đơn thuốc mới.</p><div className="aio-call-actions"><button onClick={() => notify('Đang mở phòng chat prototype…')}><MessageSquare /> Chat</button><button onClick={() => notify('Đang mở phòng video prototype…')}><Video /> Vào cuộc gọi</button></div><small>Tiền cọc 50.000₫ đang được tạm giữ trong ví.</small></aside></section><section className="aio-card aio-history"><div className="aio-card-head"><div><small>LỊCH SỬ</small><h2>Ca tư vấn gần đây</h2></div></div>{[['04.08', 'DS. Trần Minh', '13 phút', 'Đã đánh giá 5/5'], ['21.07', 'DS. Nguyễn Hoa', '15 phút', 'Đã hoàn tất']].map((item) => <div key={item[0]}><time>{item[0]}</time><span><strong>{item[1]}</strong><small>Chat & video · {item[2]}</small></span><Tag>{item[3]}</Tag><button onClick={() => notify('Đã mở ghi chú ca tư vấn.')}>Xem lại</button></div>)}</section>{matching && <SimpleModal title="Đang ghép Dược sĩ" onClose={() => setMatching(false)} onConfirm={() => { setMatching(false); notify('Đã ghép ca với DS. Trần Minh.') }} confirmLabel="Vào phòng tư vấn"><div className="aio-match"><RefreshCw /><strong>Đã tìm thấy DS. Trần Minh</strong><p>Dược lâm sàng · phản hồi trung bình 45 giây</p><dl><div><dt>Phí tư vấn</dt><dd>50.000₫</dd></div><div><dt>Tạm giữ trong ví</dt><dd>50.000₫</dd></div></dl></div></SimpleModal>}</>
}

function Dictionary({ notify }) {
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState(null)
  const drugs = [['Amoxicillin', 'Amoxicillinum', 'Kháng sinh Beta-lactam', 'Cảnh báo dị ứng'], ['Metformin', 'Metformin hydrochloride', 'Đái tháo đường', 'Đang sử dụng'], ['Amlodipine', 'Amlodipine besilate', 'Tim mạch & huyết áp', 'Đang sử dụng'], ['Paracetamol', 'Paracetamolum', 'Giảm đau, hạ sốt', 'Thông dụng']]
  const filtered = drugs.filter((item) => item.join(' ').toLowerCase().includes(query.toLowerCase()))
  return <><PageHead kicker="DFOI-19 · DRUG DICTIONARY" title="Tra cứu dược thư" text="Thông tin thuốc được Admin nhập từ nguồn tham chiếu và lập chỉ mục cho tìm kiếm." /><section className="aio-card aio-dictionary"><label><Search /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Tên thuốc, hoạt chất hoặc nhóm thuốc…" /></label><div className="aio-category-row">{['Kháng sinh', 'Tim mạch', 'Đái tháo đường', 'Giảm đau'].map((item) => <button key={item} onClick={() => setQuery(item)}>{item}</button>)}</div><div className="aio-drug-list">{filtered.map((item) => <button key={item[0]} onClick={() => setSelected(item)}><span><Pill /></span><div><strong>{item[0]}</strong><small>{item[1]} · {item[2]}</small></div><Tag tone={item[3].includes('dị ứng') ? 'red' : 'green'}>{item[3]}</Tag><ChevronRight /></button>)}</div></section>{selected && <SimpleModal title={`${selected[0]} · Chi tiết thuốc`} onClose={() => setSelected(null)} onConfirm={() => { setSelected(null); notify(`Đã thêm ${selected[0]} vào bản nháp lịch thuốc.`) }} confirmLabel="Thêm vào lịch"><div className="aio-drug-detail"><Tag tone={selected[3].includes('dị ứng') ? 'red' : 'green'}>{selected[2]}</Tag><h3>Chỉ định</h3><p>Thông tin chỉ định chung từ Dược thư Quốc gia. Sử dụng theo đơn và hướng dẫn của nhân viên y tế.</p><h3>Lưu ý an toàn</h3><p>Không tự điều chỉnh liều. Hỏi Dược sĩ khi có dị ứng, bệnh nền hoặc đang dùng nhiều thuốc.</p><small>Nguồn: Dược thư Quốc gia Việt Nam 2026</small></div></SimpleModal>}</>
}

function Family({ account, notify }) {
  const [invite, setInvite] = useState(false)
  const members = [['Nguyễn Thị Lan', 'Mẹ · Bệnh nhân', '5 thuốc', '75% hôm nay', 'Toàn quyền'], ['Lê Văn Tâm', 'Bố · Bệnh nhân', '3 thuốc', '42% hôm nay', 'Chỉ xem'], ['Trần Minh Hoàng', 'Bạn · Người nhà', '—', 'Hoạt động', 'Quản trị']]
  return <><PageHead kicker="DFOI-05 / 13 · FAMILY & CAREGIVER" title="Gia đình & quyền chăm sóc" text="Liên kết thành viên bằng QR hoặc số điện thoại và kiểm soát quyền truy cập từng hồ sơ." action={<button className="aio-primary" onClick={() => setInvite(true)}><Plus /> Thêm thành viên</button>} /><section className="aio-family-hero"><article><small>CHẾ ĐỘ HIỆN TẠI</small><h2>{account.role === 'caregiver' ? 'Người nhà chăm sóc' : 'Bệnh nhân tự quản lý'}</h2><p>Người nhà chỉ xem hoặc chỉnh sửa dữ liệu khi được Bệnh nhân cấp quyền.</p><Tag>{account.role === 'caregiver' ? 'Đang theo dõi 2 người' : '2 người nhà đã liên kết'}</Tag></article><aside><div className="aio-qr">AN<br />DƯỢC</div><span><strong>Mã liên kết của bà Lan</strong><small>Hết hạn sau 09:42 · chỉ dùng một lần</small><button onClick={() => notify('Đã sao chép mã liên kết AN-1042-86.')}>Sao chép mã</button></span></aside></section><section className="aio-card aio-family-table"><div className="aio-card-head"><div><small>THÀNH VIÊN ĐÃ LIÊN KẾT</small><h2>Gia đình của bạn</h2></div></div>{members.map((item) => <div key={item[0]}><span>{initials(item[0])}</span><div><strong>{item[0]}</strong><small>{item[1]}</small></div><p><small>LỊCH THUỐC</small>{item[2]}</p><p><small>TUÂN THỦ</small>{item[3]}</p><Tag tone={item[4] === 'Chỉ xem' ? 'gold' : 'green'}>{item[4]}</Tag><button onClick={() => notify(`Đang chỉnh quyền của ${item[0]}.`)}>Quản lý quyền</button></div>)}</section>{invite && <SimpleModal title="Thêm thành viên gia đình" onClose={() => setInvite(false)} onConfirm={() => { setInvite(false); notify('Đã gửi lời mời liên kết gia đình.') }} confirmLabel="Gửi lời mời"><div className="aio-tabs"><button className="active">Số điện thoại</button><button onClick={() => notify('Đã mở mô phỏng quét QR.')}>Quét QR</button></div><label>Số điện thoại<input defaultValue="091 765 4432" /></label><label>Mối quan hệ<select><option>Bố</option><option>Mẹ</option><option>Vợ / Chồng</option><option>Khác</option></select></label><label>Quyền ban đầu<select><option>Chỉ xem lịch thuốc</option><option>Xem và chỉnh sửa</option></select></label></SimpleModal>}</>
}

function Health({ notify }) {
  const [tab, setTab] = useState('Huyết áp')
  return <><PageHead kicker="DFOI-04 / 30 / 33 · HEALTH RECORD" title="Sức khỏe & báo cáo" text="Theo dõi chỉ số, hồ sơ dị ứng và xuất báo cáo cho nhân viên y tế." action={<button className="aio-secondary" onClick={() => notify('Đã tạo bao-cao-suc-khoe-0408.pdf (prototype).')}><Download /> Xuất báo cáo PDF</button>} /><section className="aio-metrics"><Metric label="HUYẾT ÁP GẦN NHẤT" value="138/86" note="Hơi cao · mạch 78" tone="red" /><Metric label="ĐƯỜNG HUYẾT" value="6,8 mmol/L" note="Trước ăn sáng" /><Metric label="CÂN NẶNG" value="62,4 kg" note="Giảm 0,6 kg tháng này" /><Metric label="TUÂN THỦ 30 NGÀY" value="91%" note="Tăng 4%" /></section><section className="aio-health-grid"><article className="aio-card aio-chart-card"><div className="aio-card-head"><div><small>CHỈ SỐ THEO DÕI</small><h2>{tab} · 7 ngày</h2></div><div className="aio-tabs"><button className={tab === 'Huyết áp' ? 'active' : ''} onClick={() => setTab('Huyết áp')}>Huyết áp</button><button className={tab === 'Đường huyết' ? 'active' : ''} onClick={() => setTab('Đường huyết')}>Đường huyết</button></div></div><div className="aio-line-chart">{[45, 61, 54, 70, 57, 67, 74].map((value, index) => <div key={index}><i style={{ height: `${value}%` }} /><small>{['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'][index]}</small></div>)}</div><button className="aio-primary" onClick={() => notify(`Đã mở form thêm chỉ số ${tab}.`)}><Plus /> Thêm chỉ số</button></article><aside className="aio-card aio-health-profile"><div className="aio-card-head"><div><small>HỒ SƠ SỨC KHỎE</small><h2>Thông tin an toàn thuốc</h2></div><button onClick={() => notify('Đang chỉnh sửa hồ sơ sức khỏe.')}>Chỉnh sửa</button></div><dl><div><dt>Nhóm máu</dt><dd>O+</dd></div><div><dt>Bệnh mãn tính</dt><dd>ĐTĐ type 2 · Tăng huyết áp</dd></div><div><dt>Dị ứng</dt><dd><Tag tone="red">Penicillin · nặng</Tag></dd></div><div><dt>Chiều cao / cân nặng</dt><dd>158 cm / 62,4 kg</dd></div></dl><div className="aio-ai-warning"><ShieldCheck />Thông tin này được dùng để kiểm tra xung đột trước khi lưu đơn.</div></aside></section></>
}

function CareWallet({ notify }) {
  const [topup, setTopup] = useState(false)
  return <><PageHead kicker="DFOI-20 / 21 · WALLET" title="Ví & giao dịch" text="Nạp tiền, theo dõi tiền cọc tư vấn và lịch sử hoàn tiền." action={<button className="aio-primary" onClick={() => setTopup(true)}><Plus /> Nạp tiền</button>} /><section className="aio-wallet-hero"><div><small>SỐ DƯ KHẢ DỤNG</small><strong>440.000₫</strong><span>Đang tạm giữ 50.000₫</span></div><Wallet /><footer><span>Ví An Dược</span><b>•••• 1042</b></footer></section><section className="aio-card aio-transactions"><div className="aio-card-head"><div><small>LỊCH SỬ GIAO DỊCH</small><h2>Gần đây</h2></div><button className="aio-text-button">Xuất sao kê</button></div>{[['in', 'Nạp qua MoMo', '04.08 · 12:52', '+200.000₫', 'Thành công'], ['out', 'Ca tư vấn · DS. Trần Minh', '04.08 · 12:41', '−50.000₫', 'Tạm giữ'], ['in', 'Hoàn cọc ca hủy', '28.07 · 09:12', '+40.000₫', 'Đã hoàn'], ['out', 'Ca tư vấn · DS. Nguyễn Hoa', '21.07 · 20:14', '−40.000₫', 'Thành công']].map((item) => <div key={`${item[1]}${item[2]}`}><span className={item[0]}>{item[0] === 'in' ? <ArrowDownLeft /> : <ArrowUpRight />}</span><p><strong>{item[1]}</strong><small>{item[2]}</small></p><b>{item[3]}</b><Tag tone={item[4] === 'Tạm giữ' ? 'gold' : 'green'}>{item[4]}</Tag></div>)}</section>{topup && <SimpleModal title="Nạp tiền vào ví" onClose={() => setTopup(false)} onConfirm={() => { setTopup(false); notify('Đã mô phỏng nạp 200.000₫ qua MoMo.') }} confirmLabel="Nạp 200.000₫"><div className="aio-amounts">{['50.000₫', '100.000₫', '200.000₫'].map((item) => <button className={item === '200.000₫' ? 'active' : ''} key={item}>{item}</button>)}</div><label>Phương thức<select><option>Ví MoMo · •••• 4471</option><option>VNPay QR</option><option>Thẻ ATM / Visa</option></select></label><div className="aio-total"><span>Số dư sau nạp</span><strong>640.000₫</strong></div></SimpleModal>}</>
}

function Support({ notify }) {
  const [syncing, setSyncing] = useState(false)
  const [report, setReport] = useState('')
  const sync = () => { setSyncing(true); window.setTimeout(() => { setSyncing(false); notify('Đã đồng bộ 3 thay đổi ngoại tuyến.') }, 700) }
  return <><PageHead kicker="DFOI-24 / 25 / 26 · SUPPORT & SYNC" title="Hỗ trợ & cài đặt" text="Theo dõi hàng đợi ngoại tuyến, cấu hình thông báo và gửi khiếu nại." /><section className="aio-support-grid"><article className="aio-card aio-sync"><div className="aio-card-head"><div><small>OFFLINE-TO-ONLINE</small><h2>Đồng bộ dữ liệu</h2></div><Tag tone="gold">3 thay đổi chờ</Tag></div>{['Đã uống Insulin · 12:04', 'Thêm huyết áp 138/86', 'Sửa Metformin 19:00 → 19:30'].map((item) => <div key={item}><RefreshCw /><span><strong>{item}</strong><small>Tạo khi ngoại tuyến · chờ máy chủ</small></span></div>)}<button className="aio-primary" onClick={sync}>{syncing ? <RefreshCw className="spin" /> : <RefreshCw />}{syncing ? 'Đang đồng bộ…' : 'Đồng bộ ngay'}</button><small>Quy tắc xung đột prototype: bản ghi cập nhật sau được ưu tiên.</small></article><article className="aio-card aio-settings"><div className="aio-card-head"><div><small>THÔNG BÁO</small><h2>Nhắc thuốc & cảnh báo</h2></div></div>{[['Báo thức uống thuốc', 'Chạy cả khi ngoại tuyến'], ['Cảnh báo chéo cho người nhà', 'FCM khi trễ 30 phút'], ['Báo thức đa thiết bị', 'Web + mobile'], ['Mẹo sức khỏe mỗi ngày', '08:00 hằng ngày']].map((item, index) => <label key={item[0]}><span><strong>{item[0]}</strong><small>{item[1]}</small></span><input type="checkbox" defaultChecked={index < 3} /></label>)}</article><article className="aio-card aio-report"><div className="aio-card-head"><div><small>KHIẾU NẠI & HỖ TRỢ</small><h2>Gửi yêu cầu</h2></div></div><label>Loại yêu cầu<select><option>Chất lượng tư vấn</option><option>Thanh toán</option><option>Lỗi ứng dụng</option></select></label><label>Mô tả<textarea value={report} onChange={(event) => setReport(event.target.value)} placeholder="Mô tả điều đã xảy ra…" /></label><button className="aio-primary" disabled={!report} onClick={() => { setReport(''); notify('Đã gửi khiếu nại #RP-2295 tới Admin.') }}><Send /> Gửi khiếu nại</button><p><strong>#RP-2291 · Thanh toán trùng</strong><Tag>Đã xử lý</Tag></p></article></section>
  </>
}

function PharmacistDashboard({ notify }) {
  const [online, setOnline] = useState(true)
  return <><PageHead kicker="UC-PHAR-04 · DASHBOARD" title="Chào DS. Trần Minh" text="Theo dõi hàng đợi, lịch tư vấn và hiệu suất hành nghề hôm nay." action={<button className={`aio-presence ${online ? 'online' : ''}`} onClick={() => { setOnline(!online); notify(online ? 'Bạn đã chuyển sang ngoại tuyến.' : 'Bạn đang trực tuyến và có thể nhận ca.') }}><i />{online ? 'Đang trực tuyến' : 'Đang ngoại tuyến'}</button>} /><section className="aio-metrics"><Metric label="CA HÔM NAY" value="8" note="6 hoàn tất · 1 đang chờ" /><Metric label="THU NHẬP HÔM NAY" value="420.000₫" note="Sau phí nền tảng" /><Metric label="ĐIỂM ĐÁNH GIÁ" value="4,9 / 5" note="428 lượt đánh giá" /><Metric label="THỜI GIAN PHẢN HỒI" value="45 giây" note="Nhanh hơn 18%" /></section><section className="aio-dashboard-columns"><article className="aio-card aio-pharma-schedule"><div className="aio-card-head"><div><small>LỊCH HÔM NAY</small><h2>Ca tư vấn</h2></div><Tag>3 ca tiếp theo</Tag></div>{[['13:15', 'Nguyễn Thị Lan', 'Dị ứng thuốc · ưu tiên cao', 'red'], ['14:00', 'Lê Văn Tâm', 'Cách dùng Metformin', 'green'], ['15:30', 'Phạm Thu Hà', 'Tư vấn đơn thuốc mới', 'green']].map((item) => <div key={item[0]}><time>{item[0]}</time><span>{initials(item[1])}</span><p><strong>{item[1]}</strong><small>{item[2]}</small></p><Tag tone={item[3]}>{item[3] === 'red' ? 'Cần xử lý' : 'Đã đặt'}</Tag><button onClick={() => notify(`Đang mở ca của ${item[1]}.`)}>Mở ca</button></div>)}</article><aside className="aio-card aio-performance"><div className="aio-card-head"><div><small>HIỆU SUẤT · 30 NGÀY</small><h2>Chất lượng tư vấn</h2></div></div>{[['Tỷ lệ nhận ca', '96%', 96], ['Hoàn tất đúng quy trình', '99%', 99], ['Người dùng hài lòng', '98%', 98]].map((item) => <div key={item[0]}><span>{item[0]}<b>{item[1]}</b></span><MiniBar value={item[2]} /></div>)}<div className="aio-quote"><Star /><p>“Dược sĩ giải thích rất rõ vấn đề dị ứng và hướng dẫn tôi liên hệ bác sĩ.”<small>— Nguyễn Thị Lan · 04.08</small></p></div></aside></section>
  </>
}

function PharmacistQueue({ notify }) {
  const [items, setItems] = useState([['CS-8842', 'Nguyễn Thị Lan', 'Dị ứng Amoxicillin / Penicillin', '1 phút', 'Cao'], ['CS-8843', 'Lê Văn Tâm', 'Hỏi cách dùng Metformin', '3 phút', 'Vừa'], ['CS-8844', 'Nguyễn Ngọc Mai', 'Tương tác đa thuốc', '5 phút', 'Vừa']])
  const accept = (item) => { setItems((list) => list.filter((candidate) => candidate[0] !== item[0])); notify(`Đã nhận ca ${item[0]} của ${item[1]}.`) }
  return <><PageHead kicker="UC-PHAR-05 / 06 · CONSULTATION QUEUE" title="Hàng đợi tư vấn" text="Ưu tiên ca có cảnh báo an toàn và xem hồ sơ sức khỏe trong phạm vi được cấp quyền." /><div className="aio-alert green"><Bell /><div><small>FCM · LIVE QUEUE</small><strong>{items.length} yêu cầu đang chờ</strong><p>Ca nguy cơ cao được đưa lên đầu hàng đợi.</p></div></div><section className="aio-card aio-queue-table"><div className="aio-card-head"><div><small>YÊU CẦU MỚI</small><h2>Chờ Dược sĩ nhận ca</h2></div></div>{items.map((item) => <div key={item[0]}><strong>{item[0]}</strong><span>{initials(item[1])}</span><p><strong>{item[1]}</strong><small>{item[2]}</small></p><time><Clock />{item[3]}</time><Tag tone={item[4] === 'Cao' ? 'red' : 'gold'}>{item[4]}</Tag><button className="aio-secondary" onClick={() => notify(`Đang xem EMR được cấp quyền của ${item[1]}.`)}>Xem EMR</button><button className="aio-primary" onClick={() => accept(item)}>Nhận ca</button></div>)}{items.length === 0 && <div className="aio-empty"><Check /><strong>Đã xử lý hết hàng đợi</strong><span>Yêu cầu mới sẽ xuất hiện tại đây.</span></div>}</section>
  </>
}

function PharmacistRoom({ notify }) {
  const [text, setText] = useState('')
  const [messages, setMessages] = useState([{ from: 'patient', text: 'Dược sĩ ơi, đơn mới của tôi có Amoxicillin nhưng ứng dụng báo dị ứng.' }, { from: 'pharmacist', text: 'Chào cô Lan. Cô chưa nên dùng thuốc này. Tôi đang kiểm tra hồ sơ dị ứng và đơn thuốc của cô.' }])
  const [notes, setNotes] = useState('Bệnh nhân có tiền sử dị ứng Penicillin mức độ nặng. Khuyến nghị không sử dụng Amoxicillin và liên hệ bác sĩ kê đơn.')
  const send = () => { if (!text.trim()) return; setMessages((items) => [...items, { from: 'pharmacist', text }]); setText('') }
  return <><PageHead kicker="UC-PHAR-06 / 07 / 08 · CONSULTATION ROOM" title="Phòng tư vấn · CS-8842" text="Nguyễn Thị Lan · bắt đầu lúc 13:15 · quyền xem hồ sơ có hiệu lực trong ca." action={<div className="aio-head-actions"><button className="aio-secondary" onClick={() => notify('Đã bật mô phỏng cuộc gọi video.')}><Video /> Gọi video</button><button className="aio-primary red" onClick={() => notify('Đã kết thúc ca và chuyển sang bước ghi chú.')}>Kết thúc ca</button></div>} /><section className="aio-room"><aside className="aio-card aio-emr"><div className="aio-card-head"><div><small>EMR ĐƯỢC CẤP QUYỀN</small><h2>Nguyễn Thị Lan</h2></div><Tag>Trong ca này</Tag></div><dl><div><dt>Tuổi</dt><dd>67</dd></div><div><dt>Bệnh nền</dt><dd>ĐTĐ type 2 · Tăng huyết áp</dd></div><div><dt>Dị ứng</dt><dd><Tag tone="red">Penicillin · nặng</Tag></dd></div><div><dt>Thuốc đang dùng</dt><dd>Metformin · Amlodipine · Insulin</dd></div></dl><div className="aio-danger-block compact"><AlertTriangle /><div><strong>Cảnh báo đơn mới</strong><p>Amoxicillin 500mg liên quan nhóm dị ứng.</p></div></div></aside><article className="aio-card aio-room-chat"><div className="aio-card-head"><div><small>CHAT REAL-TIME</small><h2>Trao đổi với Bệnh nhân</h2></div><Tag>Đang kết nối</Tag></div><div className="aio-chat-messages">{messages.map((message, index) => <div className={message.from === 'pharmacist' ? 'user' : 'ai'} key={index}>{message.from !== 'pharmacist' && <UserRound />}<p>{message.text}<small>{message.from === 'pharmacist' ? 'Đã gửi · 13:18' : 'Nguyễn Thị Lan · 13:16'}</small></p></div>)}</div><div className="aio-chat-compose"><button onClick={() => notify('Đã mở mô phỏng gửi tệp.') }><FileText /></button><input value={text} onChange={(event) => setText(event.target.value)} placeholder="Nhập tin nhắn tư vấn…" onKeyDown={(event) => event.key === 'Enter' && send()} /><button onClick={send}><Send /></button></div></article><aside className="aio-card aio-notes"><div className="aio-card-head"><div><small>GHI CHÚ CHUYÊN MÔN</small><h2>Tóm tắt ca</h2></div></div><textarea value={notes} onChange={(event) => setNotes(event.target.value)} /><label><input type="checkbox" defaultChecked /> Chia sẻ ghi chú này với Bệnh nhân</label><button className="aio-primary" onClick={() => notify('Đã lưu ghi chú chuyên môn của ca CS-8842.')}><Check /> Lưu ghi chú</button><small>Ghi chú được ghi vào lịch sử ca tư vấn, không thay thế đơn thuốc.</small></aside></section>
  </>
}

function PharmacistProfile({ notify }) {
  return <><PageHead kicker="UC-PHAR-03 / 09 · PROFILE & REVIEWS" title="Hồ sơ Dược sĩ" text="Thông tin hành nghề, lịch trực và đánh giá từ người dùng." action={<button className="aio-secondary" onClick={() => notify('Đang mở form cập nhật hồ sơ Dược sĩ.')}><Settings /> Chỉnh sửa hồ sơ</button>} /><section className="aio-profile-hero"><span>TM</span><div><small>DS-0284 · ĐÃ XÁC THỰC</small><h1>DS. Trần Minh</h1><p>Dược sĩ đại học · Chuyên khoa Dược lâm sàng</p><div><Tag><ShieldCheck /> CCHN đã xác minh</Tag><Tag>Đang nhận ca</Tag></div></div><aside><strong>4,9</strong><Star /><small>428 đánh giá</small></aside></section><section className="aio-profile-grid"><article className="aio-card"><div className="aio-card-head"><div><small>THÔNG TIN HÀNH NGHỀ</small><h2>Chứng chỉ & chuyên môn</h2></div></div><dl className="aio-detail-list"><div><dt>Số CCHN</dt><dd>CCHN 024981/HCM</dd></div><div><dt>Nơi cấp</dt><dd>Sở Y tế TP. Hồ Chí Minh</dd></div><div><dt>Hiệu lực</dt><dd>12.06.2021 — 12.06.2026</dd></div><div><dt>Chuyên môn</dt><dd>Dược lâm sàng · Đái tháo đường</dd></div></dl><button className="aio-upload done" onClick={() => notify('Đã mở chứng chỉ hành nghề PDF.')}><FileText /><span><strong>Chứng chỉ hành nghề</strong><small>cchn-tran-minh.pdf · đã xác minh</small></span></button></article><article className="aio-card aio-reviews"><div className="aio-card-head"><div><small>ĐÁNH GIÁ GẦN ĐÂY</small><h2>Phản hồi người dùng</h2></div></div>{[['Nguyễn Thị Lan', '5,0', 'Giải thích rõ ràng và rất cẩn thận với dị ứng thuốc.'], ['Lê Văn Tâm', '5,0', 'Phản hồi nhanh, hướng dẫn dễ hiểu.'], ['Phạm Thu Hà', '4,0', 'Tư vấn tốt, cuộc gọi hơi ngắn.']].map((item) => <div key={item[0]}><span>{initials(item[0])}</span><p><strong>{item[0]} · <Star /> {item[1]}</strong><small>{item[2]}</small></p></div>)}</article></section>
  </>
}

function PharmacistWallet({ notify }) {
  const [withdraw, setWithdraw] = useState(false)
  return <><PageHead kicker="UC-PHAR-10 / 11 · SETTLEMENT" title="Ví Dược sĩ" text="Theo dõi thu nhập tư vấn, đối soát và gửi yêu cầu rút tiền." action={<button className="aio-primary" onClick={() => setWithdraw(true)}><ArrowUpRight /> Yêu cầu rút tiền</button>} /><section className="aio-wallet-hero pharmacist"><div><small>SỐ DƯ CÓ THỂ RÚT</small><strong>5.120.000₫</strong><span>Chờ đối soát 420.000₫</span></div><CircleDollarSign /><footer><span>Thu nhập tháng 08</span><b>8.640.000₫</b></footer></section><section className="aio-metrics three"><Metric label="CA HOÀN TẤT" value="184" note="Tháng 08" /><Metric label="PHÍ NỀN TẢNG" value="864.000₫" note="10% doanh thu" /><Metric label="ĐÃ RÚT" value="2.400.000₫" note="Lần cuối 28.07" /></section><section className="aio-card aio-transactions"><div className="aio-card-head"><div><small>ĐỐI SOÁT GẦN ĐÂY</small><h2>Thu nhập tư vấn</h2></div></div>{[['Ca CS-8841 · Nguyễn Thị Lan', '04.08 · 13 phút', '+45.000₫', 'Đã đối soát'], ['Ca CS-8838 · Lê Văn Tâm', '04.08 · 18 phút', '+45.000₫', 'Đã đối soát'], ['Yêu cầu rút WD-2298', '04.08 · 10:28', '−4.850.000₫', 'Chờ Admin']].map((item) => <div key={item[0]}><span className={item[2].startsWith('+') ? 'in' : 'out'}>{item[2].startsWith('+') ? <ArrowDownLeft /> : <ArrowUpRight />}</span><p><strong>{item[0]}</strong><small>{item[1]}</small></p><b>{item[2]}</b><Tag tone={item[3].includes('Chờ') ? 'gold' : 'green'}>{item[3]}</Tag></div>)}</section>{withdraw && <SimpleModal title="Yêu cầu rút tiền" onClose={() => setWithdraw(false)} onConfirm={() => { setWithdraw(false); notify('Đã gửi yêu cầu WD-2299 tới Admin.') }} confirmLabel="Gửi yêu cầu"><label>Số tiền<input defaultValue="4.850.000₫" /></label><label>Tài khoản nhận<select><option>Vietcombank · •••• 0389</option><option>Thêm tài khoản ngân hàng</option></select></label><div className="aio-total"><span>Số dư còn lại</span><strong>270.000₫</strong></div><div className="aio-ai-warning"><Clock />Admin sẽ kiểm tra và phê duyệt yêu cầu trước khi chuyển tiền.</div></SimpleModal>}</>
}

function SimpleModal({ title, children, onClose, onConfirm, confirmLabel = 'Xác nhận' }) {
  return <div className="aio-modal-bg" onMouseDown={onClose}><section className="aio-modal" onMouseDown={(event) => event.stopPropagation()}><button className="aio-modal-close" onClick={onClose}><X /></button><div className="aio-kicker">PROTOTYPE ACTION</div><h2>{title}</h2>{children}<footer><button className="aio-secondary" onClick={onClose}>Quay lại</button><button className="aio-primary" onClick={onConfirm}>{confirmLabel}</button></footer></section></div>
}
