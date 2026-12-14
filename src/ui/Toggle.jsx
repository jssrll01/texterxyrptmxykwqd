export default function Toggle({ checked, onChange, label, disabled }) {
  return (
    <button type="button" role="switch" className="tg" aria-checked={!!checked} aria-label={label} disabled={disabled} onClick={() => onChange(!checked)}>
      <i />
    </button>
  )
}
