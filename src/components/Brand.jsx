import logo from '../assets/drfamilyoi-logo.svg'

export default function Brand() {
  return (
    <div className="aio-brand" aria-label="DrFamilyOi">
      <img src={logo} alt="" aria-hidden="true" />
      <span>DrFamilyOi</span>
    </div>
  )
}
