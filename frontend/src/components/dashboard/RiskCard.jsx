import Icon from '../ui/Icon.jsx'

export default function RiskCard({ icon, label, value, detail, tone }) {
  return (
    <article className={`metric-card tone-${tone}`}>
      <div className="metric-card-top"><span className="metric-icon"><Icon name={icon} size={18} /></span><span className="metric-status">Current</span></div>
      <strong className="metric-value">{String(value).padStart(2, '0')}</strong>
      <h2>{label}</h2>
      <p>{detail}</p>
    </article>
  )
}
