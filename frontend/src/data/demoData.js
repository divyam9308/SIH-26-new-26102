const baseProjects = [
  {
    id: 'MPL-DEL-1042', name: 'Community Health Centre Upgrade', district: 'New Delhi', state: 'Delhi', sector: 'Public Health',
    sanctioned_cost_lakh: 86, reported_cost_lakh: 103.4, progress_pct: 61, delay_probability: 0.82, duplicate_similarity: 0.18,
    risk_score: 78, risk_level: 'HIGH', anomalies: ['Cost deviation > 20%', 'Delay probability above threshold'],
    officer: 'District Authority, New Delhi', sanctioned_date: '12 Feb 2024', target_date: '30 Sep 2025', last_updated: '18 Aug 2026',
    map: { x: 174, y: 119 }, category: 'Infrastructure', funds_released_pct: 96,
  },
  {
    id: 'MPL-PB-2207', name: 'Rural Road Strengthening', district: 'Patiala', state: 'Punjab', sector: 'Roads & Bridges',
    sanctioned_cost_lakh: 54, reported_cost_lakh: 56.8, progress_pct: 73, delay_probability: 0.47, duplicate_similarity: 0.76,
    risk_score: 58, risk_level: 'MEDIUM', anomalies: ['Possible duplicate work description'],
    officer: 'District Authority, Patiala', sanctioned_date: '08 Jun 2024', target_date: '15 Mar 2026', last_updated: '16 Aug 2026',
    map: { x: 152, y: 88 }, category: 'Connectivity', funds_released_pct: 88,
  },
  {
    id: 'MPL-UP-5101', name: 'Government School Science Lab', district: 'Gautam Buddha Nagar', state: 'Uttar Pradesh', sector: 'Education',
    sanctioned_cost_lakh: 24, reported_cost_lakh: 23.6, progress_pct: 91, delay_probability: 0.16, duplicate_similarity: 0.09,
    risk_score: 21, risk_level: 'LOW', anomalies: [], officer: 'District Authority, Gautam Buddha Nagar',
    sanctioned_date: '19 Mar 2025', target_date: '20 Sep 2026', last_updated: '20 Aug 2026',
    map: { x: 201, y: 130 }, category: 'Education', funds_released_pct: 100,
  },
  {
    id: 'MPL-RJ-3310', name: 'Drinking Water Infrastructure', district: 'Jaipur', state: 'Rajasthan', sector: 'Water & Sanitation',
    sanctioned_cost_lakh: 41.5, reported_cost_lakh: 50.9, progress_pct: 49, delay_probability: 0.71, duplicate_similarity: 0.31,
    risk_score: 74, risk_level: 'HIGH', anomalies: ['Cost deviation > 20%', 'Slow physical progress'],
    officer: 'District Authority, Jaipur', sanctioned_date: '27 Nov 2023', target_date: '30 Jun 2025', last_updated: '14 Aug 2026',
    map: { x: 142, y: 160 }, category: 'Public Utilities', funds_released_pct: 92,
  },
  {
    id: 'MPL-MH-1844', name: 'Primary School Digital Learning Centres', district: 'Nagpur', state: 'Maharashtra', sector: 'Education',
    sanctioned_cost_lakh: 68, reported_cost_lakh: 70.1, progress_pct: 42, delay_probability: 0.68, duplicate_similarity: 0.91,
    risk_score: 83, risk_level: 'HIGH', anomalies: ['High description similarity within 18 km', 'Milestone evidence overdue'],
    officer: 'District Authority, Nagpur', sanctioned_date: '04 Jan 2024', target_date: '31 Dec 2025', last_updated: '21 Aug 2026',
    map: { x: 214, y: 236 }, category: 'Education', funds_released_pct: 86,
  },
  {
    id: 'MPL-AS-0932', name: 'Flood Resilient Community Shelters', district: 'Dibrugarh', state: 'Assam', sector: 'Disaster Resilience',
    sanctioned_cost_lakh: 112, reported_cost_lakh: 114.3, progress_pct: 77, delay_probability: 0.32, duplicate_similarity: 0.22,
    risk_score: 36, risk_level: 'LOW', anomalies: ['Utilisation certificate pending'], officer: 'District Authority, Dibrugarh',
    sanctioned_date: '11 Aug 2024', target_date: '28 Feb 2026', last_updated: '19 Aug 2026',
    map: { x: 384, y: 155 }, category: 'Infrastructure', funds_released_pct: 79,
  },
  {
    id: 'MPL-KA-4018', name: 'Solar Street Lighting Corridor', district: 'Mysuru', state: 'Karnataka', sector: 'Renewable Energy',
    sanctioned_cost_lakh: 37.5, reported_cost_lakh: 44.8, progress_pct: 54, delay_probability: 0.63, duplicate_similarity: 0.48,
    risk_score: 67, risk_level: 'MEDIUM', anomalies: ['Unit cost above district benchmark', 'Installation pace declining'],
    officer: 'District Authority, Mysuru', sanctioned_date: '23 Sep 2024', target_date: '31 Mar 2026', last_updated: '17 Aug 2026',
    map: { x: 188, y: 354 }, category: 'Public Utilities', funds_released_pct: 90,
  },
  {
    id: 'MPL-OD-2716', name: 'Community Sports Complex', district: 'Cuttack', state: 'Odisha', sector: 'Sports & Youth',
    sanctioned_cost_lakh: 76, reported_cost_lakh: 79.4, progress_pct: 68, delay_probability: 0.44, duplicate_similarity: 0.67,
    risk_score: 52, risk_level: 'MEDIUM', anomalies: ['Tender description resembles adjacent work'], officer: 'District Authority, Cuttack',
    sanctioned_date: '15 May 2024', target_date: '31 Jan 2026', last_updated: '15 Aug 2026',
    map: { x: 280, y: 250 }, category: 'Community Assets', funds_released_pct: 82,
  },
]

const projectDefaults = {
  state: 'Not specified', sector: 'Public Infrastructure', officer: 'District Authority',
  sanctioned_date: 'Not recorded', target_date: 'Not recorded', last_updated: '18 Aug 2026',
  map: { x: 225, y: 210 }, category: 'Infrastructure', funds_released_pct: 80,
}

export const demoProjects = baseProjects

export function enrichProject(project) {
  const known = baseProjects.find((item) => item.id === project.id) ?? {}
  return {
    ...projectDefaults,
    ...known,
    ...project,
    map: project.map ?? known.map ?? projectDefaults.map,
    anomalies: project.anomalies ?? known.anomalies ?? [],
  }
}
