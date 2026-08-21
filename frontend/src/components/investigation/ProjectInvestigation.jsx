import { useMemo, useState } from 'react'
import Icon from '../ui/Icon.jsx'

function clamp(value) { return Math.max(0, Math.min(100, Math.round(value))) }

function getSignals(project) {
  const variance = ((project.reported_cost_lakh - project.sanctioned_cost_lakh) / project.sanctioned_cost_lakh) * 100
  return [
    {
      key: 'cost', label: 'Cost risk', score: clamp(Math.max(8, variance * 3.6)), icon: 'rupee',
      explanation: variance > 10
        ? `Reported expenditure is ${Math.round(variance)}% above the sanctioned amount.`
        : `Reported expenditure remains within ${Math.max(1, Math.abs(Math.round(variance)))}% of the sanctioned amount.`,
      basis: 'District cost benchmark · 30% model weight',
    },
    {
      key: 'delay', label: 'Delay risk', score: clamp(project.delay_probability * 100), icon: 'clock',
      explanation: project.delay_probability >= 0.6
        ? `${project.progress_pct}% physical progress makes the target completion date unlikely.`
        : `Milestone pace is currently consistent with the recorded target date.`,
      basis: 'Milestone trajectory · 30% model weight',
    },
    {
      key: 'duplicate', label: 'Duplicate similarity', score: clamp(project.duplicate_similarity * 100), icon: 'copy',
      explanation: project.duplicate_similarity >= 0.7
        ? `The work description closely matches another project in the surrounding district cluster.`
        : `No material text or location overlap was detected in nearby project records.`,
      basis: 'Semantic and geospatial match · 25% model weight',
    },
    {
      key: 'compliance', label: 'Compliance risk', score: clamp(project.anomalies.length * 28), icon: 'file',
      explanation: project.anomalies.length
        ? `${project.anomalies.length} documentation or reporting exception${project.anomalies.length > 1 ? 's require' : ' requires'} officer review.`
        : 'Required reporting records are present in the current data snapshot.',
      basis: 'Document completeness · 15% model weight',
    },
  ]
}

function InvestigationSkeleton() {
  return <div className="page investigation-page"><div className="skeleton heading-skeleton" /><div className="investigation-layout"><div className="skeleton feature-skeleton" /><div className="skeleton feature-skeleton" /></div></div>
}

function RiskGauge({ score, level }) {
  const circumference = 2 * Math.PI * 48
  const offset = circumference - (score / 100) * circumference
  return (
    <div className={`risk-gauge ${level.toLowerCase()}`}>
      <svg viewBox="0 0 120 120" role="img" aria-label={`AI risk score ${score} out of 100, ${level.toLowerCase()} risk`}>
        <circle className="gauge-track" cx="60" cy="60" r="48" />
        <circle className="gauge-value" cx="60" cy="60" r="48" strokeDasharray={circumference} strokeDashoffset={offset} />
      </svg>
      <div><strong>{score}</strong><span>out of 100</span></div>
    </div>
  )
}

function SignalMeter({ signal }) {
  const tone = signal.score >= 70 ? 'high' : signal.score >= 40 ? 'medium' : 'low'
  return (
    <article className={`signal-meter ${tone}`}>
      <div className="signal-meter-head"><span className="signal-icon"><Icon name={signal.icon} size={17} /></span><div><span>{signal.label}</span><strong>{signal.score}%</strong></div></div>
      <div className="meter-track"><i style={{ width: `${signal.score}%` }} /></div>
      <p>{signal.explanation}</p>
      <small>{signal.basis}</small>
    </article>
  )
}

export default function ProjectInvestigation({ dataState, project, projects, onBack, onSelectProject, onNotify }) {
  const [queued, setQueued] = useState(false)
  const [activeEvidence, setActiveEvidence] = useState('records')
  const signals = useMemo(() => project ? getSignals(project) : [], [project])

  const similarProjects = useMemo(() => {
    if (!project) return []
    return projects
      .filter((item) => item.id !== project.id)
      .map((item) => ({ ...item, match: Math.round((item.sector === project.sector ? 45 : 18) + item.duplicate_similarity * 48) }))
      .sort((a, b) => b.match - a.match)
      .slice(0, 3)
  }, [project, projects])

  if (dataState === 'loading' || !project) return <InvestigationSkeleton />

  const flaggedSignals = signals.filter((signal) => signal.score >= 40).sort((a, b) => b.score - a.score)
  const costVariance = Math.round(((project.reported_cost_lakh - project.sanctioned_cost_lakh) / project.sanctioned_cost_lakh) * 100)

  const downloadBrief = () => {
    const content = [
      'MPLADS PROJECT RISK BRIEF', project.name, `${project.id} · ${project.district}, ${project.state}`, '',
      `AI risk score: ${project.risk_score}/100 (${project.risk_level})`, '', 'WHY FLAGGED',
      ...flaggedSignals.map((signal) => `- ${signal.label}: ${signal.score}% — ${signal.explanation}`), '',
      'Officer action: Verify source records and schedule field inspection where required.',
      '', 'Decision-support output only. Human verification is required before action.',
    ].join('\n')
    const link = document.createElement('a')
    link.href = URL.createObjectURL(new Blob([content], { type: 'text/plain' }))
    link.download = `${project.id}-risk-brief.txt`
    link.click()
    URL.revokeObjectURL(link.href)
    onNotify('Investigation brief downloaded.')
  }

  const queueInspection = () => {
    setQueued((current) => !current)
    onNotify(queued ? 'Project removed from the field inspection queue.' : 'Project added to the field inspection queue.')
  }

  return (
    <div className="page investigation-page page-enter">
      <button className="back-link" type="button" onClick={onBack}><Icon name="back" size={17} />Executive overview</button>

      <section className="investigation-hero">
        <div className="investigation-title">
          <div className="title-meta"><span className={`risk-badge ${project.risk_level.toLowerCase()}`}><i />{project.risk_level} risk</span><span>{project.id}</span><span>Updated {project.last_updated}</span></div>
          <h1>{project.name}</h1>
          <p><Icon name="map" size={16} />{project.district}, {project.state}<span />{project.sector}</p>
        </div>
        <div className="investigation-actions">
          <button className="button secondary" type="button" onClick={downloadBrief}><Icon name="download" size={17} />Download brief</button>
          <button className={`button ${queued ? 'success' : 'primary'}`} type="button" onClick={queueInspection}><Icon name={queued ? 'check' : 'briefcase'} size={17} />{queued ? 'Inspection queued' : 'Queue field inspection'}</button>
        </div>
      </section>

      <div className="investigation-layout">
        <div className="investigation-main">
          <section className="panel explainability-panel">
            <div className="explainability-header">
              <div className="gauge-column">
                <span className="panel-kicker">AI composite risk</span>
                <RiskGauge score={project.risk_score} level={project.risk_level} />
                <p><Icon name="alert" size={15} />Human review recommended</p>
              </div>
              <div className="explanation-copy">
                <span className="panel-kicker">Plain-language assessment</span>
                <h2>Why was this project flagged?</h2>
                <p>The model found {flaggedSignals.length || 'no'} material risk signal{flaggedSignals.length === 1 ? '' : 's'} in the latest project record.</p>
                <ul>
                  {flaggedSignals.length ? flaggedSignals.map((signal) => (
                    <li key={signal.key}><span className={`reason-marker ${signal.score >= 70 ? 'high' : 'medium'}`}><Icon name={signal.icon} size={16} /></span><div><strong>{signal.label} is {signal.score}%</strong><p>{signal.explanation}</p></div></li>
                  )) : <li><span className="reason-marker low"><Icon name="check" size={16} /></span><div><strong>No material exception detected</strong><p>Continue routine monitoring and validate the next milestone update.</p></div></li>}
                </ul>
              </div>
            </div>
            <div className="model-notice"><Icon name="pulse" size={17} /><p><strong>Decision support, not a fraud verdict.</strong> The score prioritises verification. It does not establish wrongdoing.</p><button type="button" onClick={() => onNotify('Model card: Risk Engine v2.3 · validated 21 Aug 2026.')}>View model card <Icon name="external" size={14} /></button></div>
          </section>

          <section className="section-block">
            <div className="section-heading"><div><span className="panel-kicker">Signal-level evidence</span><h2>Risk breakdown</h2></div><p>Each signal remains visible so an officer can challenge the composite score.</p></div>
            <div className="signal-grid">{signals.map((signal) => <SignalMeter key={signal.key} signal={signal} />)}</div>
          </section>

          <section className="panel comparison-panel">
            <div className="panel-heading">
              <div><span className="panel-kicker">Prototype semantic benchmark</span><h2>Similar projects comparison</h2><p>Illustrative nearest matches from comparable public works.</p></div>
              <span className="confidence-chip">High match confidence</span>
            </div>
            <div className="comparison-summary">
              <div><span>Sanctioned cost</span><strong>₹{project.sanctioned_cost_lakh.toFixed(1)}L</strong><small>{costVariance > 0 ? `${costVariance}% below reported cost` : 'Within reported cost'}</small></div>
              <div><span>Reported cost</span><strong>₹{project.reported_cost_lakh.toFixed(1)}L</strong><small className={costVariance > 10 ? 'negative' : ''}>{costVariance > 0 ? `+${costVariance}% variance` : `${costVariance}% variance`}</small></div>
              <div><span>Peer median</span><strong>₹{(project.sanctioned_cost_lakh * 0.82).toFixed(1)}L</strong><small>Matched category & district class</small></div>
            </div>
            <div className="comparison-list">
              {similarProjects.map((item) => (
                <button key={item.id} type="button" onClick={() => onSelectProject(item.id)}>
                  <span className="match-score">{item.match}%<small>match</small></span>
                  <span className="comparison-project"><strong>{item.name}</strong><small>{item.id} · {item.district}</small></span>
                  <span className="comparison-cost"><strong>₹{item.reported_cost_lakh.toFixed(1)}L</strong><small>{item.progress_pct}% complete</small></span>
                  <Icon name="chevron" size={16} />
                </button>
              ))}
            </div>
          </section>

          <section className="panel timeline-panel">
            <div className="panel-heading"><div><span className="panel-kicker">Delivery analysis</span><h2>Timeline and milestone evidence</h2></div><span className="delay-chip"><Icon name="clock" size={15} />{Math.round(project.delay_probability * 100)}% delay probability</span></div>
            <div className="timeline-progress">
              <div className="timeline-line"><i style={{ width: `${project.progress_pct}%` }} /></div>
              <div className="timeline-labels"><span>Sanctioned<br /><strong>{project.sanctioned_date}</strong></span><span className="current">Latest update<br /><strong>{project.last_updated}</strong></span><span>Target<br /><strong>{project.target_date}</strong></span></div>
            </div>
            <div className="milestone-list">
              <div className="complete"><i><Icon name="check" size={14} /></i><span><strong>Administrative sanction recorded</strong><small>{project.sanctioned_date} · Source document verified</small></span></div>
              <div className="complete"><i><Icon name="check" size={14} /></i><span><strong>First fund release confirmed</strong><small>{project.funds_released_pct}% of funds released to implementing agency</small></span></div>
              <div className="warning"><i><Icon name="alert" size={14} /></i><span><strong>Physical progress trails fund release</strong><small>{project.progress_pct}% work complete against {project.funds_released_pct}% funds released</small></span></div>
              <div className="pending"><i /><span><strong>Completion and utilisation review</strong><small>Pending verification by district authority</small></span></div>
            </div>
          </section>
        </div>

        <aside className="investigation-sidebar">
          <section className="panel facts-panel">
            <div className="panel-heading"><div><span className="panel-kicker">Project record</span><h2>Key details</h2></div></div>
            <dl>
              <div><dt>Implementing authority</dt><dd>{project.officer}</dd></div>
              <div><dt>Sector</dt><dd>{project.sector}</dd></div>
              <div><dt>Sanctioned amount</dt><dd>₹{project.sanctioned_cost_lakh.toFixed(1)} lakh</dd></div>
              <div><dt>Reported expenditure</dt><dd>₹{project.reported_cost_lakh.toFixed(1)} lakh</dd></div>
              <div><dt>Funds released</dt><dd>{project.funds_released_pct}%</dd></div>
              <div><dt>Physical progress</dt><dd>{project.progress_pct}%</dd></div>
            </dl>
          </section>

          <section className="panel evidence-panel">
            <div className="panel-heading"><div><span className="panel-kicker">Audit trail</span><h2>Evidence reviewed</h2></div><span className="evidence-count">4 sources</span></div>
            <div className="segmented-control" role="tablist" aria-label="Evidence view">
              <button className={activeEvidence === 'records' ? 'active' : ''} role="tab" type="button" onClick={() => setActiveEvidence('records')}>Records</button>
              <button className={activeEvidence === 'notes' ? 'active' : ''} role="tab" type="button" onClick={() => setActiveEvidence('notes')}>Officer notes</button>
            </div>
            {activeEvidence === 'records' ? (
              <div className="evidence-list">
                <button type="button" onClick={() => onNotify('Sanction order opened in the secure document viewer.')}><span className="file-icon"><Icon name="file" size={17} /></span><span><strong>Administrative sanction</strong><small>PDF · Verified 12 Feb 2024</small></span><Icon name="external" size={14} /></button>
                <button type="button" onClick={() => onNotify('Financial progress record opened.')}><span className="file-icon"><Icon name="rupee" size={17} /></span><span><strong>Financial progress record</strong><small>PFMS sync · 18 Aug 2026</small></span><Icon name="external" size={14} /></button>
                <button type="button" onClick={() => onNotify('Physical milestone report opened.')}><span className="file-icon"><Icon name="briefcase" size={17} /></span><span><strong>Physical milestone report</strong><small>District entry · 14 Aug 2026</small></span><Icon name="external" size={14} /></button>
                <button type="button" onClick={() => onNotify('Similarity analysis opened.')}><span className="file-icon"><Icon name="copy" size={17} /></span><span><strong>Similarity analysis</strong><small>Model output · 21 Aug 2026</small></span><Icon name="external" size={14} /></button>
              </div>
            ) : (
              <div className="notes-empty"><Icon name="file" /><strong>No officer notes yet</strong><p>Add observations after document or field verification.</p><button className="button secondary" type="button" onClick={() => onNotify('Officer note workspace opened.')}>Add first note</button></div>
            )}
          </section>

          <section className="next-action-card">
            <span className="panel-kicker">Recommended next step</span>
            <h2>Verify expenditure and milestone evidence.</h2>
            <p>Compare the latest utilisation record with site progress before escalating the case.</p>
            <ol><li>Review source documents</li><li>Contact district authority</li><li>Record inspection decision</li></ol>
          </section>
        </aside>
      </div>
    </div>
  )
}
