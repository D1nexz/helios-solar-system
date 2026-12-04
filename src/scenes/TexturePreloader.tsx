import { useEffect } from 'react'
import { useLoader, useThree } from '@react-three/fiber'
import { PLANETS } from '../data/planets'
import { getSmartTextureLoader } from '../utils/textures'

/**
 * Warm every texture promise in parallel behind the single scene Suspense
 * boundary. Without this, each suspended component starts its texture only
 * after the previous one resolves, turning a slow KTX2 fallback into a
 * minute-long cascade.
 */
const URLS = Array.from(
  new Set([
    '/textures/4k_sun.jpg',
    '/textures/2k_stars_milky_way.jpg',
    '/textures/2k_moon.jpg',
    ...PLANETS.flatMap((planet) => [
      planet.texture,
      ...(planet.nightTexture ? [planet.nightTexture] : []),
      ...(planet.cloudsTexture ? [planet.cloudsTexture] : []),
      ...(planet.normalTexture ? [planet.normalTexture] : []),
    ]),
  ]),
)

export function TexturePreloader() {
  const gl = useThree((state) => state.gl)
  const loader = getSmartTextureLoader(gl)

  useEffect(() => {
    URLS.forEach((url) => useLoader.preload(loader, url))
  }, [loader])

  return null
}
