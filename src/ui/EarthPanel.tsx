import { useEffect, useState } from 'react'
import { useSolarStore } from '../store/useSolarStore'
import { lookupRegion, type RegionInfo } from '../services/geo'

function formatCoordinate(value: number, positive: string, negative: string) {
  const hemisphere = value >= 0 ? positive : negative
  return `${Math.abs(value).toFixed(2)}° ${hemisphere}`
}

export function EarthPanel() {
  const earthPoint = useSolarStore((s) => s.earthPoint)
  const setEarthPoint = useSolarStore((s) => s.setEarthPoint)
  const [info, setInfo] = useState<RegionInfo | null>(null)
  const [loading, setLoading] = useState(false)
  const [imageFailed, setImageFailed] = useState(false)

  useEffect(() => {
    if (!earthPoint) {
      setInfo(null)
      return
    }
    let cancelled = false
    setLoading(true)
    setImageFailed(false)
    setInfo(null)

    lookupRegion(earthPoint.lat, earthPoint.lon)
      .then((result) => {
        if (!cancelled) setInfo(result)
      })
      .catch(() => {
        if (!cancelled) {
          setInfo({
            lat: earthPoint.lat,
            lon: earthPoint.lon,
            placeTitle: 'Не удалось получить данные',
            extract: 'Сервис геоданных недоступен. Попробуйте другую точку или повторите попытку позже.',
          })
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [earthPoint])

  if (!earthPoint) return null

  const place = info?.placeTitle ?? (loading ? 'Определяем место…' : 'Точка на поверхности')
  const country = info?.countryRu ?? info?.country
  const region = [info?.region, info?.locality].filter(Boolean).join(', ')

  return (
    <aside className="panel earth-panel">
      <button className="panel-close" onClick={() => setEarthPoint(null)} aria-label="Закрыть">
        ✕
      </button>

      <p className="eyebrow">Точка на Земле</p>
      <h2 className="earth-title">{place}</h2>

      <div className="coords">
        <span>{formatCoordinate(earthPoint.lat, 'N', 'S')}</span>
        <span>{formatCoordinate(earthPoint.lon, 'E', 'W')}</span>
        {info?.cached && <span className="cached-tag">из кэша</span>}
      </div>

      {(country || region) && (
        <p className="earth-region">
          {country}
          {country && region ? ' · ' : ''}
          {region}
        </p>
      )}

      {loading && (
        <div className="earth-loading">
          <span className="spinner" />
          <span>Ищем ближайшее место и фото…</span>
        </div>
      )}

      {info?.image && !imageFailed && (
        <figure className="earth-photo">
          <img src={info.image} alt={info.placeTitle ?? 'Фото места'} onError={() => setImageFailed(true)} loading="lazy" />
          <figcaption>Wikimedia Commons</figcaption>
        </figure>
      )}

      {info?.extract && <p className="earth-extract">{info.extract}</p>}

      {info?.wikiUrl && (
        <a className="button-ghost earth-link" href={info.wikiUrl} target="_blank" rel="noreferrer">
          Открыть в Википедии
        </a>
      )}
    </aside>
  )
}
