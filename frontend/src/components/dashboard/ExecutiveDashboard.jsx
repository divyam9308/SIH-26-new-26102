import { useMemo, useState } from 'react'
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts'
import Icon from '../ui/Icon.jsx'
import RiskCard from './RiskCard.jsx'
import RiskMap from './RiskMap.jsx'

const trendData = [
  { week: '03 Jun', cost: 7, delay: 4, duplicate: 2 },
  { week: '17 Jun', cost: 8, delay: 5, duplicate: 3 },
  { week: '01 Jul', cost: 7, delay: 7, duplicate: 3 },
  { week: '15 Jul', cost: 10, delay: 6, duplicate: 4 },
  { week: '29 Jul', cost: 9, delay: 8, duplicate: 5 },
  { week: '12 Aug', cost: 12, delay: 9, duplicate: 6 },
  { week: '21 Aug', cost: 11, delay: 10, duplicate: 7 },
]

const riskColours = { HIGH: '#b93844', MEDIUM: '#d88b2b', LOW: '#168071' }

function DashboardSkeleton() {
  return (
    <div className="page dashboard-page" aria-label="Loading dashboard">
      <div className="skeleton heading-skeleton" />
      <div className="kpi-grid">{Array.from({ length: 5 }, (_, index) => <div className="skeleton kpi-skeleton" key={index} />)}</div>
      <div className="dashboard-feature-grid"><div className="skeleton feature-skeleton" /><div className="skeleton feature-skeleton" /></div>
      <div className="skeleton table-skeleton" />
    </div>
  )
}

export default function ExecutiveDashboard({ dataState, projects, onOpenProject, onNotify }) {
  const [riskFilter, setRiskFilter] = useState('ALL')
  const [query, setQuery] = useState('')

  const metrics = useMemo(() => ({
    total: projects.length,
    high: projects.filter((project) => project.risk_level === 'HIGH').length,
    cost: projects.filter((project) => project.reported_cost_lakh > project.sanctioned_cost_lakh * 1.1).length,
    delay: projects.filter((project) => project.delay_probability >= 0.6).length,
    duplicate: projects.filter((project) => project.duplicate_similarity >= 0.7).length,
  }), [projects])

  const riskDistribution = useMemo(() => ['HIGH', 'MEDIUM', 'LOW'].map((level) => ({
    level,
    count: projects.filter((project) => project.risk_level === level).length,
  })), [projects])

  const filteredProjects = useMemo(() => projects
    .filter((project) => riskFilter === 'ALL' || project.risk_level === riskFilter)
    .filter((project) => `${project.name} ${project.id} ${project.district}`.toLowerCase().includes(query.toLowerCase()))
    .sort((a, b) => b.risk_score - a.risk_score), [projects, query, riskFilter])

  const exportRegister = () => {
    const rows = [['Project ID', 'Project', 'District', 'Risk score', 'Risk level'], ...filteredProjects.map((project) => [project.id, project.name, project.district, project.risk_score, project.risk_level])]
    const csv = rows.map((row) => row.map((value) => `"${String(value).replaceAll('"', '""')}"`).join(',')).join('\n')
    const link = document.createElement('a')
    link.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
    link.download = 'mplads-priority-register.csv'
    link.click()
    URL.revokeObjectURL(link.href)
    onNotify('Priority register downloaded.')
  }

  if (dataState === 'loading') return <DashboardSkeleton />

  return (
    <div className="page dashboard-page page-enter">
      <section className="page-heading dashboard-heading">
        <div>
          <span className="section-kicker">Decision intelligence · 22 August 2026</span>
          <h1>See the risk before<br />it becomes a finding.</h1>
          <p>AI-assisted monitoring across cost, delivery, duplication and compliance signals—built to focus human review, not replace it.</p>
        </div>
        <div className="heading-actions">
          <button className="button secondary" type="button" onClick={exportRegister}><Icon name="download" size={17} />Export register</button>
          <button className="button primary" type="button" onClick={() => onOpenProject([...projects].sort((a, b) => b.risk_score - a.risk_score)[0]?.id)}>
            Review highest risk <Icon name="arrow" size={17} />
          </button>
        </div>
      </section>

      {dataState === 'demo' ? (
        <div className="context-banner" role="status">
          <Icon name="alert" size={18} />
          <div><strong>Demonstration dataset in use</strong><span>The live registry is not connected. All projects and risk signals shown are synthetic.</span></div>
        </div>
      ) : null}

      <section className="kpi-grid" aria-label="Portfolio indicators">
        <RiskCard icon="briefcase" label="Projects analysed" value={metrics.total} detail="Across the current portfolio" tone="navy" />
        <RiskCard icon="alert" label="High-risk projects" value={metrics.high} detail="Composite score 70 or above" tone="red" />
        <RiskCard icon="rupee" label="Cost anomalies" value={metrics.cost} detail="Reported variance above 10%" tone="saffron" />
        <RiskCard icon="clock" label="Delay predictions" value={metrics.delay} detail="Probability at or above 60%" tone="violet" />
        <RiskCard icon="copy" label="Duplicate work alerts" value={metrics.duplicate} detail="Similarity at or above 70%" tone="teal" />
      </section>

      <section className="dashboard-feature-grid">
        <article className="panel risk-field-panel">
          <div className="panel-heading">
            <div><span className="panel-kicker">Geospatial triage</span><h2>Active risk field</h2></div>
            <div className="map-legend"><span><i className="high" />High</span><span><i className="medium" />Medium</span><span><i className="low" />Low</span></div>
          </div>
          <RiskMap projects={projects} onOpenProject={onOpenProject} />
          <div className="map-summary">
            <Icon name="map" size={18} />
            <p><strong>{metrics.high} projects need priority review.</strong> Markers show project locations, not affected geographic areas.</p>
            <button type="button" onClick={() => setRiskFilter('HIGH')}>View queue <Icon name="arrow" size={15} /></button>
          </div>
        </article>

        <article className="panel signal-panel">
          <div className="panel-heading">
            <div><span className="panel-kicker">Demo signal history</span><h2>Signals detected over time</h2></div>
            <button className="text-button" type="button" onClick={() => onNotify('Model methodology last reviewed on 21 Aug 2026.')}>Methodology <Icon name="external" size={14} /></button>
          </div>
          <div className="trend-chart" aria-label="Cost, delay and duplicate signals over seven reporting periods">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trendData} margin={{ top: 18, right: 6, bottom: 0, left: -22 }}>
                <defs>
                  <linearGradient id="costFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#b93844" stopOpacity=".2" /><stop offset="100%" stopColor="#b93844" stopOpacity="0" /></linearGradient>
                </defs>
                <CartesianGrid stroke="#e5e9e7" strokeDasharray="2 5" vertical={false} />
                <XAxis axisLine={false} dataKey="week" fontSize={10} tickLine={false} tick={{ fill: '#73808a' }} />
                <YAxis axisLine={false} allowDecimals={false} fontSize={10} tickLine={false} tick={{ fill: '#73808a' }} />
                <Tooltip contentStyle={{ borderRadius: 10, border: '1px solid #dce2df', boxShadow: '0 8px 30px rgba(20,42,55,.12)', fontSize: 12 }} />
                <Area dataKey="cost" name="Cost signals" fill="url(#costFill)" stroke="#b93844" strokeWidth={2.3} type="monotone" />
                <Area dataKey="delay" name="Delay signals" fill="transparent" stroke="#6b5aa6" strokeWidth={2} type="monotone" />
                <Area dataKey="duplicate" name="Duplicate signals" fill="transparent" stroke="#168071" strokeWidth={2} type="monotone" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <div className="chart-legend"><span><i className="cost" />Cost</span><span><i className="delay" />Delay</span><span><i className="duplicate" />Duplicate</span></div>

          <div className="distribution-block">
            <div><span className="panel-kicker">Current portfolio</span><h3>Risk distribution</h3></div>
            <div className="distribution-chart">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={riskDistribution} layout="vertical" margin={{ left: -12, right: 10, top: 0, bottom: 0 }}>
                  <XAxis type="number" hide domain={[0, 'dataMax']} />
                  <YAxis type="category" dataKey="level" axisLine={false} tickLine={false} fontSize={10} tick={{ fill: '#66747e' }} width={55} />
                  <Tooltip cursor={{ fill: '#f4f6f5' }} contentStyle={{ borderRadius: 8, fontSize: 12 }} />
                  <Bar dataKey="count" radius={[0, 5, 5, 0]} barSize={10}>{riskDistribution.map((entry) => <Cell key={entry.level} fill={riskColours[entry.level]} />)}</Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </article>
      </section>

      <section className="panel priority-panel">
        <div className="panel-heading priority-heading">
          <div><span className="panel-kicker">Inspection queue</span><h2>Projects requiring attention</h2><p>Ranked by composite risk. Select a project to open its evidence trail.</p></div>
          <div className="table-tools">
            <label className="table-search"><Icon name="search" size={16} /><input aria-label="Filter priority projects" placeholder="Filter projects" value={query} onChange={(event) => setQuery(event.target.value)} /></label>
            <label className="select-control"><Icon name="filter" size={16} /><select aria-label="Filter by risk level" value={riskFilter} onChange={(event) => setRiskFilter(event.target.value)}><option value="ALL">All risk levels</option><option value="HIGH">High risk</option><option value="MEDIUM">Medium risk</option><option value="LOW">Low risk</option></select></label>
          </div>
        </div>
        <div className="table-scroll">
          <table className="project-table">
            <thead><tr><th scope="col">Project</th><th scope="col">Location</th><th scope="col">Physical progress</th><th scope="col">Primary signal</th><th scope="col">AI risk</th><th aria-label="Open" /></tr></thead>
            <tbody>
              {filteredProjects.map((project) => (
                <tr key={project.id} onClick={() => onOpenProject(project.id)}>
                  <td><div className="project-cell"><span className={`sector-icon ${project.risk_level.toLowerCase()}`}><Icon name={project.sector === 'Education' ? 'file' : 'briefcase'} size={17} /></span><div><strong>{project.name}</strong><small>{project.id} · {project.sector}</small></div></div></td>
                  <td><strong className="cell-primary">{project.district}</strong><small>{project.state}</small></td>
                  <td><div className="progress-cell"><span><strong>{project.progress_pct}%</strong><small>Target {project.target_date}</small></span><div className="progress-track"><i style={{ width: `${project.progress_pct}%` }} /></div></div></td>
                  <td><span className="signal-copy">{project.anomalies[0] ?? 'No material signal'}</span></td>
                  <td><span className={`risk-badge ${project.risk_level.toLowerCase()}`}><i />{project.risk_score} · {project.risk_level}</span></td>
                  <td><button className="row-open" type="button" aria-label={`Open ${project.name}`}><Icon name="chevron" size={17} /></button></td>
                </tr>
              ))}
            </tbody>
          </table>
          {!filteredProjects.length ? <div className="empty-state"><Icon name="search" /><strong>No projects found</strong><p>Change the search or risk filter to see more projects.</p></div> : null}
        </div>
        <div className="table-footer"><span>Showing {filteredProjects.length} of {projects.length} projects</span><span>Risk scores refreshed 21 Aug 2026 · 18:30 IST</span></div>
      </section>
    </div>
  )
}
