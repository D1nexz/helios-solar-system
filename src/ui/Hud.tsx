import { PLANET_BY_ID, SUN } from '../data/planets'
import { useSolarStore } from '../store/useSolarStore'

function focusName(id: string | undefined) {
  if (!id) return null
  if (id === 'sun') return SUN.name
  return PLANET_BY_ID[id]?.name ?? null
}

export function Hud() {
  const showOrbits = useSolarStore((s) => s.showOrbits)
  const showLabels = useSolarStore((s) => s.showLabels)
  const timeScale = useSolarStore((s) => s.timeScale)
  const mouseSensitivity = useSolarStore((s) => s.mouseSensitivity)
  const setMouseSensitivity = useSolarStore((s) => s.setMouseSensitivity)
  const focus = useSolarStore((s) => s.focus)
  const freeFly = useSolarStore((s) => s.freeFly)
  const toggleOrbits = useSolarStore((s) => s.toggleOrbits)
  const toggleLabels = useSolarStore((s) => s.toggleLabels)
  const toggleFreeFly = useSolarStore((s) => s.toggleFreeFly)
  const setTimeScale = useSolarStore((s) => s.setTimeScale)
  const resetView = useSolarStore((s) => s.resetView)
  const select = useSolarStore((s) => s.select)

  const activeName = focus && focus.kind !== 'system' ? focusName(focus.id) : null
  const isPaused = timeScale === 0

  return (
    <>
      <header className="hud-top">
        <div className="brand" onClick={resetView} role="button" tabIndex={0}>
          <span className="brand-orb" />
          <div>
            <h1>HELIOS</h1>
            <p>интерактивная Солнечная система</p>
          </div>
        </div>

        <nav className="top-actions">
          <button className={`chip ${showOrbits ? 'is-active' : ''}`} onClick={toggleOrbits}>
            Орбиты
          </button>
          <button className={`chip ${showLabels ? 'is-active' : ''}`} onClick={toggleLabels}>
            Подписи
          </button>
          <button
            className={`chip ${freeFly ? 'is-active' : ''}`}
            onClick={toggleFreeFly}
            title="Свободный полёт (F)"
          >
            {freeFly ? 'Полёт: вкл' : 'Свободный полёт'}
          </button>
          <button className="chip chip-accent" onClick={resetView}>
            Сбросить вид
          </button>
        </nav>
      </header>

      {activeName && (
        <div className="focus-badge">
          <span className="focus-dot" />
          <span>В фокусе · {activeName}</span>
          <button
            onClick={() => {
              resetView()
              select(null)
            }}
          >
            выйти
          </button>
        </div>
      )}

      <div className="hud-time">
        <div className="hud-time-head">
          <span>Скорость времени</span>
          <strong>×{timeScale.toFixed(1)}</strong>
        </div>
        <input
          type="range"
          min={0}
          max={4}
          step={0.1}
          value={timeScale}
          onChange={(event) => setTimeScale(Number(event.target.value))}
          aria-label="Скорость времени"
        />
        <div className="hud-time-scale">
          <span>{isPaused ? 'пауза' : '0'}</span>
          <span>×4</span>
        </div>

        <div className="hud-divider" />

        <div className="hud-time-head">
          <span>Чувствительность мыши</span>
          <strong>{mouseSensitivity.toFixed(2)}</strong>
        </div>
        <input
          type="range"
          min={0.2}
          max={1.2}
          step={0.05}
          value={mouseSensitivity}
          onChange={(event) => setMouseSensitivity(Number(event.target.value))}
          aria-label="Чувствительность мыши"
        />
      </div>

      {freeFly ? (
        <div className="hud-flight">
          <span>
            <kbd>W A S D</kbd> движение
          </span>
          <span>
            <kbd>Q</kbd>
            <kbd>E</kbd> вниз / вверх
          </span>
          <span>
            <kbd>Shift</kbd> ускорение
          </span>
          <span>
            <kbd>ЛКМ</kbd> обзор
          </span>
          <button onClick={toggleFreeFly}>выход · Esc</button>
        </div>
      ) : (
        <div className="hud-hint">
          <span>
            <b>ЛКМ</b> вращение
          </span>
          <span>
            <b>Колесо</b> зум
          </span>
          <span>
            <b>Клик</b> фокус на объекте
          </span>
          <span className="hint-earth">Нажмите на Землю, чтобы найти место</span>
        </div>
      )}

      <div className="hud-credit">
        Текстуры: Solar System Scope · NASA · Wikipedia · GeoJSON: Natural Earth
      </div>
    </>
  )
}
