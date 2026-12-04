import { publicUrl } from '../utils/publicUrl'

export interface RegionInfo {
  lat: number
  lon: number
  country?: string
  countryRu?: string
  region?: string
  locality?: string
  placeTitle?: string
  extract?: string
  image?: string
  wikiUrl?: string
  cached?: boolean
}

interface CountryFeature {
  properties: { ADMIN: string; NAME_RU?: string; ISO_A2?: string; CONTINENT?: string }
  bbox?: [number, number, number, number]
  geometry: { type: 'Polygon' | 'MultiPolygon'; coordinates: number[][][] | number[][][][] }
}

const CACHE_PREFIX = 'solar-earth-'
const CACHE_TTL = 1000 * 60 * 60 * 24 * 7
const memory = new Map<string, RegionInfo>()

let countriesPromise: Promise<CountryFeature[]> | null = null

function cacheKey(lat: number, lon: number) {
  return `${CACHE_PREFIX}${lat.toFixed(2)},${lon.toFixed(2)}`
}

function readCache(lat: number, lon: number): RegionInfo | null {
  const key = cacheKey(lat, lon)
  const inMemory = memory.get(key)
  if (inMemory) return { ...inMemory, cached: true }
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return null
    const parsed = JSON.parse(raw) as { saved: number; data: RegionInfo }
    if (Date.now() - parsed.saved > CACHE_TTL) {
      localStorage.removeItem(key)
      return null
    }
    memory.set(key, parsed.data)
    return { ...parsed.data, cached: true }
  } catch {
    return null
  }
}

function writeCache(info: RegionInfo) {
  const key = cacheKey(info.lat, info.lon)
  memory.set(key, info)
  try {
    localStorage.setItem(key, JSON.stringify({ saved: Date.now(), data: info }))
  } catch {
    /* storage full or unavailable — memory cache is enough */
  }
}

async function fetchJson<T>(url: string, timeoutMs = 9000): Promise<T | null> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const response = await fetch(url, { signal: controller.signal })
    if (!response.ok) return null
    return (await response.json()) as T
  } catch {
    return null
  } finally {
    clearTimeout(timer)
  }
}

async function loadCountries(): Promise<CountryFeature[]> {
  if (!countriesPromise) {
    countriesPromise = fetch(publicUrl('/data/countries.geojson'))
      .then((r) => (r.ok ? r.json() : { features: [] }))
      .then((data: { features: CountryFeature[] }) => data.features ?? [])
      .catch(() => [])
  }
  return countriesPromise
}

function pointInRing(lon: number, lat: number, ring: number[][]): boolean {
  let inside = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0]
    const yi = ring[i][1]
    const xj = ring[j][0]
    const yj = ring[j][1]
    const intersects = yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi
    if (intersects) inside = !inside
  }
  return inside
}

function pointInPolygon(lon: number, lat: number, polygon: number[][][]): boolean {
  if (!polygon.length || !pointInRing(lon, lat, polygon[0])) return false
  for (let i = 1; i < polygon.length; i++) {
    if (pointInRing(lon, lat, polygon[i])) return false
  }
  return true
}

async function countryAt(lat: number, lon: number): Promise<CountryFeature['properties'] | null> {
  const features = await loadCountries()
  for (const feature of features) {
    const bbox = feature.bbox
    if (bbox && (lon < bbox[0] || lon > bbox[2] || lat < bbox[1] || lat > bbox[3])) continue
    const geometry = feature.geometry
    if (geometry.type === 'Polygon') {
      if (pointInPolygon(lon, lat, geometry.coordinates as number[][][])) return feature.properties
    } else {
      for (const polygon of geometry.coordinates as number[][][][]) {
        if (pointInPolygon(lon, lat, polygon)) return feature.properties
      }
    }
  }
  return null
}

interface ReverseGeocode {
  countryName?: string
  principalSubdivision?: string
  city?: string
  locality?: string
}

interface WikiDetailsResponse {
  query?: {
    pages?: Record<
      string,
      {
        title?: string
        extract?: string
        fullurl?: string
        thumbnail?: { source: string }
      }
    >
  }
}

async function wikiSearch(query: string, lang: 'ru' | 'en') {
  const details = await fetchJson<WikiDetailsResponse>(
    `https://${lang}.wikipedia.org/w/api.php?action=query&format=json&origin=*&${query}&prop=extracts%7Cpageimages%7Cinfo&inprop=url&piprop=thumbnail&pithumbsize=960&exintro=1&explaintext=1&exsentences=3&redirects=1`,
  )
  const pages = details?.query?.pages ? Object.values(details.query.pages) : []
  const page = pages.find((p) => p.extract?.trim() && p.title) ?? pages.find((p) => p.title)
  if (!page?.title) return null

  return {
    title: page.title,
    extract: page.extract?.trim(),
    image: page.thumbnail?.source,
    url: page.fullurl ?? `https://${lang}.wikipedia.org/?curid=${encodeURIComponent(page.title)}`,
  }
}

async function wikiNearby(lat: number, lon: number, lang: 'ru' | 'en') {
  return wikiSearch(
    `generator=geosearch&ggscoord=${lat.toFixed(4)}%7C${lon.toFixed(4)}&ggsradius=10000&ggslimit=6`,
    lang,
  )
}

async function wikiByTitle(title: string, lang: 'ru' | 'en') {
  return wikiSearch(`titles=${encodeURIComponent(title)}`, lang)
}

function oceanFallback(lat: number, lon: number): RegionInfo {
  return {
    lat,
    lon,
    placeTitle: 'Открытый океан',
    extract: 'В этой точке нет суши. Ближайшие острова и континенты могут находиться в сотнях километров.',
  }
}

export async function lookupRegion(lat: number, lon: number): Promise<RegionInfo> {
  const cached = readCache(lat, lon)
  if (cached) return cached

  const [country, reverse] = await Promise.all([
    countryAt(lat, lon),
    fetchJson<ReverseGeocode>(
      `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=ru`,
    ),
  ])

  const city = reverse?.city ?? reverse?.locality
  const wikiRu =
    (city ? await wikiByTitle(city, 'ru') : null) ?? (await wikiNearby(lat, lon, 'ru'))
  const wiki = wikiRu ?? (await wikiNearby(lat, lon, 'en'))

  const info: RegionInfo = {
    lat,
    lon,
    country: country?.ADMIN,
    countryRu: country?.NAME_RU,
    region: reverse?.principalSubdivision,
    locality: reverse?.city ?? reverse?.locality,
    placeTitle: wiki?.title,
    extract: wiki?.extract,
    image: wiki?.image,
    wikiUrl: wiki?.url,
  }

  if (!info.placeTitle) {
    if (!country && !reverse?.countryName) {
      const fallback = oceanFallback(lat, lon)
      writeCache(fallback)
      return fallback
    }
    info.placeTitle = info.locality ?? info.region ?? info.countryRu ?? info.country ?? 'Неизвестный регион'
    info.extract =
      'Для этой точки нет статьи в Википедии рядом, но координаты определены по локальному GeoJSON стран и данных обратного геокодирования.'
  }

  writeCache(info)
  return info
}
