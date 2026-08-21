export default function RiskMap({ projects, onOpenProject }) {
  return (
    <div className="risk-map">
      <svg role="img" aria-labelledby="risk-map-title" viewBox="0 0 500 430">
        <title id="risk-map-title">India project risk map</title>
        <defs>
          <pattern id="mapGrid" width="24" height="24" patternUnits="userSpaceOnUse"><path d="M 24 0 L 0 0 0 24" fill="none" stroke="#dce5e1" strokeWidth=".7" /></pattern>
          <filter id="markerShadow" x="-100%" y="-100%" width="300%" height="300%"><feDropShadow dx="0" dy="3" stdDeviation="4" floodColor="#102a43" floodOpacity=".2" /></filter>
        </defs>
        <rect width="500" height="430" fill="url(#mapGrid)" />
        <path className="india-outline" d="M147 31l20 11 9 19 20 8 13 19 21-2 21 13 21-5 11 20 26 5 17 19 56-9 29 9 24-8 14 12-23 17-19-2-16 12-29 3-13 15-20 5-15 25-20 8-10 22-24 12-9 25-20 19-7 28-17 26-7 37-15 35-12 47-15 8-10-29-15-18-9-33-24-15-18-26-24-10-15-19-26-9-9-18-27-12-4-25-20-18-6-27 9-29-13-27 4-28-13-18 8-20-13-15 11-16-5-19 18-12 2-22 20-12 10-24 18-8 9-23 21-8 6-20 16-4 2-22 18-13-2-24 16-4 1-21 15-10 5-21 17-2 11-20Z" />
        <path className="map-river" d="M204 99c35 29 48 54 92 55 36 1 62-9 98-4" />
        <path className="map-river" d="M218 178c-2 46 20 73 23 116 2 32-14 54-12 82" />
        <g className="map-labels"><text x="104" y="145">RAJASTHAN</text><text x="221" y="136">UTTAR PRADESH</text><text x="176" y="246">MAHARASHTRA</text><text x="159" y="347">KARNATAKA</text><text x="358" y="142">ASSAM</text><text x="277" y="256">ODISHA</text></g>
        {projects.map((project) => (
          <g
            className={`map-marker ${project.risk_level.toLowerCase()}`}
            key={project.id}
            onClick={() => onOpenProject(project.id)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault()
                onOpenProject(project.id)
              }
            }}
            role="button"
            tabIndex="0"
            transform={`translate(${project.map.x} ${project.map.y})`}
          >
            {project.risk_level === 'HIGH' ? <circle className="marker-pulse" r="19" /> : null}
            <circle className="marker-halo" r="10" />
            <circle className="marker-core" filter="url(#markerShadow)" r="5" />
            <title>{project.name} — {project.risk_score} {project.risk_level}</title>
          </g>
        ))}
      </svg>
    </div>
  )
}
