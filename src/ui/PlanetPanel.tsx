import { PLANET_BY_ID, SUN } from '../data/planets'
import { useSolarStore } from '../store/useSolarStore'

export function PlanetPanel() {
  const selectedId = useSolarStore((s) => s.selectedId)
  const select = useSolarStore((s) => s.select)
  const setFocus = useSolarStore((s) => s.setFocus)
  const setEarthPoint = useSolarStore((s) => s.setEarthPoint)
  const earthPoint = useSolarStore((s) => s.earthPoint)

  if (!selectedId) return null

  const isSun = selectedId === 'sun'
  const planet = isSun ? null : PLANET_BY_ID[selectedId]
  if (!isSun && !planet) return null

  const name = isSun ? SUN.name : planet!.name
  const type = isSun ? SUN.type : planet!.type
  const description = isSun ? SUN.description : planet!.description
  const facts = isSun ? SUN.facts : planet!.facts
  const radius = isSun ? SUN.radius : planet!.radius
  const color = isSun ? SUN.color : planet!.color
  const moons = isSun ? [] : planet!.moons

  const close = () => {
    select(null)
    if (selectedId === 'earth') setEarthPoint(null)
  }

  return (
    <aside className={`panel planet-panel ${earthPoint ? 'with-earth' : ''}`}>
      <div className="panel-glow" style={{ background: `radial-gradient(circle at 30% 0%, ${color}66, transparent 65%)` }} />
      <button className="panel-close" onClick={close} aria-label="Закрыть">
        ✕
      </button>

      <div className="planet-head">
        <span className="planet-swatch" style={{ background: color }} />
        <div>
          <p className="eyebrow">{type}</p>
          <h2>{name}</h2>
          {!isSun && <p className="planet-latin">{planet!.nameEn}</p>}
        </div>
      </div>

      <p className="planet-description">{description}</p>

      <div className="facts">
        {facts.map((fact) => (
          <div className="fact" key={fact.label}>
            <span>{fact.label}</span>
            <strong>{fact.value}</strong>
          </div>
        ))}
      </div>

      {moons.length > 0 && (
        <div className="moons">
          <p className="eyebrow">Крупные спутники</p>
          <div className="moon-chips">
            {moons.map((moon) => (
              <span className="moon-chip" key={moon.id}>
                {moon.name}
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="panel-actions">
        <button
          className="button-primary"
          onClick={() => setFocus({ id: selectedId, kind: isSun ? 'sun' : 'planet', nonce: 0, radius })}
        >
          {isSun ? 'Приблизиться к Солнцу' : `Приблизиться к ${name === 'Земля' ? 'Земле' : name}`}
        </button>
        <button className="button-ghost" onClick={close}>
          Закрыть
        </button>
      </div>

      {selectedId === 'earth' && (
        <p className="panel-tip">Совет: нажмите на любую точку поверхности Земли — покажем, что там находится.</p>
      )}
    </aside>
  )
}
