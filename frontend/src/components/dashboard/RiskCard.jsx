export default function RiskCard({ title, value, detail }) {
  return (
    <article className="metric-card">
      <p>{title}</p>
      <strong>{value}</strong>
      {detail ? <span>{detail}</span> : null}
    </article>
  )
}
