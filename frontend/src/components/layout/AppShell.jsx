import { useEffect, useState } from 'react'
import Icon from '../ui/Icon.jsx'

const navItems = [
  { id: 'dashboard', label: 'Executive overview', icon: 'dashboard' },
  { id: 'investigations', label: 'Investigations', icon: 'investigation' },
]

export default function AppShell({ activePage, children, dataState, onNavigate, onNotify, projects, summary }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [query, setQuery] = useState('')

  useEffect(() => setMenuOpen(false), [activePage])

  const results = query.trim()
    ? projects.filter((project) => `${project.name} ${project.id} ${project.district}`.toLowerCase().includes(query.toLowerCase())).slice(0, 4)
    : []

  return (
    <div className="app-frame">
      <aside className={`side-rail ${menuOpen ? 'is-open' : ''}`}>
        <div className="brand-lockup">
          <div className="brand-mark" aria-hidden="true"><span className="brand-wheel">✦</span></div>
          <div><strong>Nirikshan</strong><span>MPLADS Intelligence</span></div>
          <button className="icon-button rail-close" type="button" onClick={() => setMenuOpen(false)} aria-label="Close navigation"><Icon name="close" /></button>
        </div>

        <div className="rail-context">
          <span className="rail-context-label">Operations desk</span>
          <strong>National portfolio</strong>
          <span>FY 2026–27</span>
        </div>

        <nav className="primary-nav" aria-label="Primary navigation">
          {navItems.map((item) => (
            <button className={activePage === item.id ? 'active' : ''} key={item.id} onClick={() => onNavigate(item.id)} type="button">
              <Icon name={item.icon} /><span>{item.label}</span>
              {item.id === 'investigations' ? <em>{summary?.high_risk_projects?.toLocaleString('en-IN') ?? projects.filter((project) => project.risk_level === 'HIGH').length}</em> : null}
            </button>
          ))}
          <button type="button" onClick={() => onNotify('No unresolved system alerts. Model monitoring is healthy.')}>
            <Icon name="alert" /><span>System alerts</span>
          </button>
        </nav>

        <div className="rail-note">
          <div className="rail-note-head"><Icon name="pulse" size={17} /><span>Model assurance</span></div>
          <strong>All checks operational</strong>
          <p>Scoring pipeline last validated on 21 Aug 2026.</p>
        </div>

        <div className="officer-card">
          <div className="avatar">AK</div>
          <div><strong>Arun Kumar</strong><span>Programme Officer</span></div>
          <Icon name="chevron" size={16} />
        </div>
      </aside>

      {menuOpen ? <button className="rail-scrim" aria-label="Close navigation" onClick={() => setMenuOpen(false)} type="button" /> : null}

      <div className="workspace">
        <header className="topbar">
          <div className="mobile-brand">
            <button className="icon-button" type="button" onClick={() => setMenuOpen(true)} aria-label="Open navigation"><Icon name="menu" /></button>
            <strong>Nirikshan</strong>
          </div>
          <div className="topbar-breadcrumb">
            <span>Ministry monitoring cell</span><Icon name="chevron" size={14} />
            <strong>{activePage === 'dashboard' ? 'Executive overview' : 'Project investigation'}</strong>
          </div>
          <div className="topbar-actions">
            <div className={`global-search ${searchOpen ? 'is-open' : ''}`}>
              <Icon name="search" size={18} />
              <input
                aria-label="Search projects"
                onBlur={() => window.setTimeout(() => setSearchOpen(false), 160)}
                onChange={(event) => setQuery(event.target.value)}
                onFocus={() => setSearchOpen(true)}
                placeholder="Search project or district"
                value={query}
              />
              {searchOpen && query ? (
                <div className="search-results">
                  {results.length ? results.map((project) => (
                    <button key={project.id} type="button" onClick={() => onNavigate('investigations', project.id)}>
                      <span><strong>{project.name}</strong><small>{project.id} · {project.district}</small></span>
                      <span className={`risk-dot ${project.risk_level.toLowerCase()}`} />
                    </button>
                  )) : <p>No projects match “{query}”.</p>}
                </div>
              ) : null}
            </div>
            <button className="icon-button notification-button" type="button" onClick={() => onNotify(`${summary?.high_risk_projects?.toLocaleString('en-IN') ?? 0} public records are in the high-priority review band.`)} aria-label="View notifications">
              <Icon name="bell" size={19} /><span>!</span>
            </button>
            <div className={`data-state ${dataState}`}><i />{dataState === 'live' ? `Real data · ${summary?.dataset?.snapshot_date?.slice(0, 4) ?? 'trained'}` : dataState === 'error' ? 'Data unavailable' : 'Connecting'}</div>
          </div>
        </header>

        <main>{children}</main>
      </div>
    </div>
  )
}
