import { lazy, Suspense, useEffect, useMemo, useState } from 'react'
import '@fontsource-variable/manrope'
import '@fontsource-variable/newsreader'
import AppShell from './components/layout/AppShell.jsx'
import { enrichProject } from './data/demoData.js'

const ExecutiveDashboard = lazy(() => import('./components/dashboard/ExecutiveDashboard.jsx'))
const ProjectInvestigation = lazy(() => import('./components/investigation/ProjectInvestigation.jsx'))

function readRoute() {
  const hash = window.location.hash.replace(/^#\/?/, '')
  if (hash.startsWith('projects/')) {
    return { page: 'investigations', projectId: hash.split('/')[1] }
  }
  return { page: hash === 'investigations' ? 'investigations' : 'dashboard' }
}

export default function App() {
  const [projects, setProjects] = useState([])
  const [summary, setSummary] = useState(null)
  const [route, setRoute] = useState(readRoute)
  const [dataState, setDataState] = useState('loading')
  const [toast, setToast] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    Promise.all([
      fetch('/api/projects/?limit=100', { signal: controller.signal }),
      fetch('/api/analytics/summary', { signal: controller.signal }),
    ])
      .then(async ([projectsResponse, summaryResponse]) => {
        if (!projectsResponse.ok || !summaryResponse.ok) throw new Error('Trained registry unavailable')
        return [await projectsResponse.json(), await summaryResponse.json()]
      })
      .then(([records, analytics]) => {
        setProjects(records.map(enrichProject))
        setSummary(analytics)
        setDataState('live')
      })
      .catch((error) => {
        if (error.name === 'AbortError') return
        setProjects([])
        setSummary(null)
        setDataState('error')
      })
    return () => controller.abort()
  }, [])

  useEffect(() => {
    const handleRouteChange = () => setRoute(readRoute())
    window.addEventListener('hashchange', handleRouteChange)
    return () => window.removeEventListener('hashchange', handleRouteChange)
  }, [])

  useEffect(() => {
    if (!toast) return undefined
    const timer = window.setTimeout(() => setToast(''), 3200)
    return () => window.clearTimeout(timer)
  }, [toast])

  const selectedProject = useMemo(() => {
    if (!projects.length) return null
    return projects.find((project) => project.id === route.projectId)
      ?? [...projects].sort((a, b) => b.risk_score - a.risk_score)[0]
  }, [projects, route.projectId])

  const navigate = (page, projectId) => {
    const nextHash = page === 'dashboard'
      ? '#/dashboard'
      : projectId
        ? `#/projects/${projectId}`
        : '#/investigations'
    if (window.location.hash === nextHash) setRoute(readRoute())
    else window.location.hash = nextHash
    window.scrollTo({
      top: 0,
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
    })
  }

  return (
    <AppShell
      activePage={route.page}
      dataState={dataState}
      onNavigate={navigate}
      onNotify={setToast}
      projects={projects}
      summary={summary}
    >
      <Suspense fallback={<div className="page"><div className="skeleton heading-skeleton" /><div className="skeleton table-skeleton" /></div>}>
        {route.page === 'dashboard' ? (
          <ExecutiveDashboard
            dataState={dataState}
            projects={projects}
            onOpenProject={(id) => navigate('investigations', id)}
          onNotify={setToast}
          summary={summary}
          />
        ) : (
          <ProjectInvestigation
            dataState={dataState}
            project={selectedProject}
            projects={projects}
            onBack={() => navigate('dashboard')}
            onSelectProject={(id) => navigate('investigations', id)}
            onNotify={setToast}
          />
        )}
      </Suspense>
      {toast ? <div className="toast" role="status">{toast}</div> : null}
    </AppShell>
  )
}
