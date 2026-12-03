import { useEffect, useState } from 'react'
import { useProgress } from '@react-three/drei'

export function LoadingScreen() {
  const { progress, active } = useProgress()
  const [hidden, setHidden] = useState(false)
  const [started, setStarted] = useState(false)

  useEffect(() => {
    if (active || progress > 0) setStarted(true)
  }, [active, progress])

  useEffect(() => {
    const timer = setTimeout(() => setHidden(true), 15000)
    return () => clearTimeout(timer)
  }, [])

  useEffect(() => {
    if (!started || active || progress < 100) return
    const timer = setTimeout(() => setHidden(true), 750)
    return () => clearTimeout(timer)
  }, [started, active, progress])

  if (hidden) return null

  const rounded = Math.round(progress)

  return (
    <div className={`loading-screen ${!active && progress >= 100 ? 'is-done' : ''}`}>
      <div className="loading-stars" />
      <div className="loading-inner">
        <div className="loading-orbit">
          <span className="loading-sun" />
          <span className="loading-planet" />
        </div>
        <h1 className="loading-title">HELIOS</h1>
        <p className="loading-subtitle">Интерактивная Солнечная система</p>
        <div className="loading-bar">
          <div className="loading-bar-fill" style={{ width: `${Math.max(rounded, 6)}%` }} />
        </div>
        <div className="loading-meta">
          <span>Загрузка текстур и сцены</span>
          <span>{rounded}%</span>
        </div>
      </div>
    </div>
  )
}
