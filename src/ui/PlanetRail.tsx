import { PLANET_BY_ID, PLANETS, SUN } from '../data/planets'
import { useSolarStore } from '../store/useSolarStore'

export function PlanetRail() {
  const focus = useSolarStore((s) => s.focus)
  const setFocus = useSolarStore((s) => s.setFocus)
  const activeId = focus && focus.kind !== 'system' ? focus.id : null

  const focusPlanet = (id: string) => {
    if (id === 'sun') {
      setFocus({ id: 'sun', kind: 'sun', nonce: 0, radius: SUN.radius })
      return
    }
    const planet = PLANET_BY_ID[id]
    if (planet) setFocus({ id, kind: 'planet', nonce: 0, radius: planet.radius })
  }

  return (
    <div className="planet-rail">
      <button
        className={`rail-item ${activeId === 'sun' ? 'is-active' : ''}`}
        onClick={() => focusPlanet('sun')}
        title="Солнце"
      >
        <span className="rail-dot" style={{ background: SUN.color, boxShadow: `0 0 12px ${SUN.color}` }} />
        <span className="rail-label">Солнце</span>
      </button>

      {PLANETS.map((planet) => (
        <button
          key={planet.id}
          className={`rail-item ${activeId === planet.id ? 'is-active' : ''}`}
          onClick={() => focusPlanet(planet.id)}
          title={planet.name}
        >
          <span
            className="rail-dot"
            style={{
              background: planet.color,
              boxShadow: activeId === planet.id ? `0 0 14px ${planet.color}` : undefined,
            }}
          />
          <span className="rail-label">{planet.name}</span>
        </button>
      ))}
    </div>
  )
}
