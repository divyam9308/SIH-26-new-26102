import { useMemo, useState } from 'react'
import Icon from '../ui/Icon.jsx'

function clamp(value) { return Math.max(0, Math.min(100, Math.round(value))) }

function getSignals(project) {
  const variance = project.cost_variance_pct ?? 0
  return [
    {
      key: 'cost', label: 'Allocation outlier', score: clamp(project.cost_risk_score ?? 0), icon: 'rupee',
      explanation: Math.abs(variance) >= 20
        ? `Allocation is ${Math.abs(Math.round(variance))}% ${variance > 0 ? 'above' : 'below'} the trained peer expectation.`
        : 'Allocation is broadly consistent with comparable work descriptions and locations.',
      basis: 'Peer-allocation regression residual · 35% model weight',
    },
    {
      key: 'delay', label: 'Delivery-risk proxy', score: clamp(project.delay_probability * 100), icon: 'clock',
      explanation: project.delay_probability >= 0.6
        ? `${project.status} status and elapsed time resemble records that remained incomplete.`
        : `The public workflow status does not currently indicate elevated non-completion risk.`,
      basis: 'Public-record status proxy · 35% model weight',
    },
    {
      key: 'duplicate', label: 'Duplicate similarity', score: clamp(project.duplicate_similarity * 100), icon: 'copy',
      explanation: project.duplicate_similarity >= 0.7
        ? `The work description closely matches another project in the surrounding district cluster.`
        : `No material text or location overlap was detected in nearby project records.`,
      basis: 'Description and locality match · 20% model weight',
    },
    {
      key: 'compliance', label: 'Authority action status', score: clamp(project.approval_risk_score ?? 0), icon: 'file',
      explanation: project.approval_status === 'Action Pending'
        ? 'The implementing district authority had not completed action at the dataset snapshot.'
        : `Public register status: ${project.approval_status}.`,
      basis: 'Transparent approval-status rule · 10% model weight',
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
  const costVariance = Math.round(project.cost_variance_pct ?? 0)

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
              <div><span>Recommended allocation</span><strong>₹{project.allocation_amount_lakh.toFixed(1)}L</strong><small>Recorded public amount</small></div>
              <div><span>Modelled peer amount</span><strong>₹{project.expected_cost_lakh.toFixed(1)}L</strong><small>Text, state and category model</small></div>
              <div><span>Allocation variance</span><strong>{costVariance > 0 ? '+' : ''}{costVariance}%</strong><small className={Math.abs(costVariance) > 20 ? 'negative' : ''}>Against trained expectation</small></div>
            </div>
            <div className="comparison-list">
              {similarProjects.map((item) => (
                <button key={item.id} type="button" onClick={() => onSelectProject(item.id)}>
                  <span className="match-score">{item.match}%<small>match</small></span>
                  <span className="comparison-project"><strong>{item.name}</strong><small>{item.id} · {item.district}</small></span>
                  <span className="comparison-cost"><strong>₹{item.allocation_amount_lakh.toFixed(1)}L</strong><small>{item.status}</small></span>
                  <Icon name="chevron" size={16} />
                </button>
              ))}
            </div>
          </section>

          <section className="panel timeline-panel">
            <div className="panel-heading"><div><span className="panel-kicker">Public workflow analysis</span><h2>Recommendation and authority status</h2></div><span className="delay-chip"><Icon name="clock" size={15} />{Math.round(project.delay_probability * 100)}% delivery-risk proxy</span></div>
            <div className="timeline-progress">
              <div className="timeline-line"><i style={{ width: `${project.progress_pct}%` }} /></div>
              <div className="timeline-labels"><span>Recommended<br /><strong>{project.recommended_date}</strong></span><span className="current">Dataset snapshot<br /><strong>{project.last_updated}</strong></span><span>Published target<br /><strong>{project.target_date}</strong></span></div>
            </div>
            <div className="milestone-list">
              <div className="complete"><i><Icon name="check" size={14} /></i><span><strong>Work recommendation recorded</strong><small>{project.recommended_date} · MPLADS public register</small></span></div>
              <div className={project.approval_status === 'Approved by IDA' ? 'complete' : 'warning'}><i><Icon name={project.approval_status === 'Approved by IDA' ? 'check' : 'alert'} size={14} /></i><span><strong>{project.approval_status}</strong><small>Implementing district authority status</small></span></div>
              <div className={project.status === 'Completed' ? 'complete' : 'warning'}><i><Icon name={project.status === 'Completed' ? 'check' : 'clock'} size={14} /></i><span><strong>Workflow status: {project.status}</strong><small>No physical-progress percentage is published in this source</small></span></div>
              <div className="pending"><i /><span><strong>Officer verification</strong><small>Validate against current district records before action</small></span></div>
            </div>
          </section>
        </div>

        <aside className="investigation-sidebar">
          <section className="panel facts-panel">
            <div className="panel-heading"><div><span className="panel-kicker">Project record</span><h2>Key details</h2></div></div>
            <dl>
              <div><dt>Implementing authority</dt><dd>{project.officer}</dd></div>
              <div><dt>Sector</dt><dd>{project.sector}</dd></div>
              <div><dt>Recommended allocation</dt><dd>₹{project.allocation_amount_lakh.toFixed(1)} lakh</dd></div>
              <div><dt>Constituency</dt><dd>{project.constituency}</dd></div>
              <div><dt>Authority action</dt><dd>{project.approval_status}</dd></div>
              <div><dt>Workflow status</dt><dd>{project.status}</dd></div>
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
                <button type="button" onClick={() => window.open(project.source.original_portal, '_blank', 'noopener,noreferrer')}><span className="file-icon"><Icon name="file" size={17} /></span><span><strong>MPLADS public work register</strong><small>Source snapshot · {project.last_updated}</small></span><Icon name="external" size={14} /></button>
                <button type="button" onClick={() => onNotify('Peer-allocation model evidence loaded.')}><span className="file-icon"><Icon name="rupee" size={17} /></span><span><strong>Peer-allocation estimate</strong><small>Trained Ridge model · residual percentile</small></span><Icon name="external" size={14} /></button>
                <button type="button" onClick={() => onNotify('Delivery proxy evidence loaded.')}><span className="file-icon"><Icon name="briefcase" size={17} /></span><span><strong>Delivery-risk proxy</strong><small>Trained logistic model · public fields</small></span><Icon name="external" size={14} /></button>
                <button type="button" onClick={() => onNotify('Local similarity evidence loaded.')}><span className="file-icon"><Icon name="copy" size={17} /></span><span><strong>Local similarity analysis</strong><small>TF-IDF nearest-neighbour index</small></span><Icon name="external" size={14} /></button>
              </div>
            ) : (
              <div className="notes-empty"><Icon name="file" /><strong>No officer notes yet</strong><p>Add observations after document or field verification.</p><button className="button secondary" type="button" onClick={() => onNotify('Officer note workspace opened.')}>Add first note</button></div>
            )}
          </section>

          <section className="next-action-card">
            <span className="panel-kicker">Recommended next step</span>
            <h2>Verify the public record against current district evidence.</h2>
            <p>The source snapshot is historical and contains no adjudicated fraud outcome.</p>
            <ol><li>Review source documents</li><li>Contact district authority</li><li>Record inspection decision</li></ol>
          </section>
        </aside>
      </div>
    </div>
  )
}
