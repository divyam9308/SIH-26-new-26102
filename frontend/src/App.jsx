import { useEffect, useMemo, useState } from 'react'
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'
import RiskCard from './components/dashboard/RiskCard.jsx'

const fallbackProjects = [
  { id: 'MPL-DEL-1042', name: 'Community Health Centre Upgrade', district: 'New Delhi', progress_pct: 61, risk_score: 78, risk_level: 'HIGH', anomalies: ['Cost deviation > 20%', 'Delay probability above threshold'] },
  { id: 'MPL-PB-2207', name: 'Rural Road Strengthening', district: 'Patiala', progress_pct: 73, risk_score: 58, risk_level: 'MEDIUM', anomalies: ['Possible duplicate work description'] },
  { id: 'MPL-UP-5101', name: 'Government School Science Lab', district: 'Gautam Buddha Nagar', progress_pct: 91, risk_score: 21, risk_level: 'LOW', anomalies: [] },
]

export default function App() {
  const [projects, setProjects] = useState(fallbackProjects)
  const [summary, setSummary] = useState(null)
  const [backendOnline, setBackendOnline] = useState(false)

  useEffect(() => {
    Promise.all([fetch('/api/projects/'), fetch('/api/analytics/summary')])
      .then(async ([projectResponse, summaryResponse]) => {
        if (!projectResponse.ok || !summaryResponse.ok) throw new Error('API unavailable')
        setProjects(await projectResponse.json())
        setSummary(await summaryResponse.json())
        setBackendOnline(true)
      })
      .catch(() => setBackendOnline(false))
  }, [])

  const riskData = useMemo(() => ['LOW', 'MEDIUM', 'HIGH'].map((level) => ({
    name: level,
    value: projects.filter((project) => project.risk_level === level).length,
  })), [projects])

  const computed = summary ?? {
    total_projects: projects.length,
    high_risk_projects: projects.filter((project) => project.risk_level === 'HIGH').length,
    anomalies_detected: projects.reduce((sum, project) => sum + project.anomalies.length, 0),
    average_risk_score: Math.round(projects.reduce((sum, project) => sum + project.risk_score, 0) / projects.length),
  }

  return (
    <div className="app-shell">
      <header className="hero">
        <div>
          <span className="eyebrow">SIH 2026 · SIH260102</span>
          <h1>MPLADS AI Guardian</h1>
          <p>Prioritise inspections using explainable cost, delay, duplicate-work and compliance risk signals.</p>
        </div>
        <div className={`status ${backendOnline ? 'online' : ''}`}>
          {backendOnline ? 'Live API connected' : 'Demo mode'}
        </div>
      </header>

      <section className="metrics">
        <RiskCard title="Projects monitored" value={computed.total_projects} detail="MPLADS works" />
        <RiskCard title="High-risk works" value={computed.high_risk_projects} detail="Needs review" />
        <RiskCard title="Anomalies" value={computed.anomalies_detected} detail="Detected signals" />
        <RiskCard title="Average risk" value={`${computed.average_risk_score}/100`} detail="Composite score" />
      </section>

      <section className="grid-two">
        <article className="panel chart-panel">
          <div className="panel-heading"><h2>Risk distribution</h2><span>Portfolio view</span></div>
          <div className="chart-wrap">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={riskData} dataKey="value" nameKey="name" innerRadius={58} outerRadius={88} paddingAngle={4}>
                  {riskData.map((entry) => <Cell key={entry.name} className={`slice slice-${entry.name.toLowerCase()}`} />)}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </article>

        <article className="panel">
          <div className="panel-heading"><h2>Why this helps</h2><span>Inspection triage</span></div>
          <ul className="signal-list">
            <li><b>Cost anomaly:</b> flags unusual expenditure against sanctioned value.</li>
            <li><b>Delay prediction:</b> surfaces works likely to miss planned completion.</li>
            <li><b>Duplicate detection:</b> identifies unusually similar work descriptions.</li>
            <li><b>Explainable score:</b> preserves the individual signals behind each risk score.</li>
          </ul>
        </article>
      </section>

      <section className="panel table-panel">
        <div className="panel-heading"><h2>Priority projects</h2><span>Highest concern first</span></div>
        <div className="table-scroll">
          <table>
            <thead><tr><th>Work</th><th>District</th><th>Progress</th><th>Risk</th><th>Detected signal</th></tr></thead>
            <tbody>
              {[...projects].sort((a, b) => b.risk_score - a.risk_score).map((project) => (
                <tr key={project.id}>
                  <td><b>{project.name}</b><small>{project.id}</small></td>
                  <td>{project.district}</td>
                  <td>{project.progress_pct}%</td>
                  <td><span className={`risk-pill ${project.risk_level.toLowerCase()}`}>{project.risk_score} · {project.risk_level}</span></td>
                  <td>{project.anomalies[0] ?? 'No major anomaly'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
