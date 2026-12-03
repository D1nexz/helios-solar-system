import * as THREE from 'three'

export interface OrbitParams {
  radius: number
  eccentricity: number
  inclination: number
  node: number
  perihelion: number
}

const DEG = Math.PI / 180

export function solveKepler(meanAnomaly: number, eccentricity: number): number {
  const M = ((meanAnomaly + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI
  let E = M
  for (let i = 0; i < 5; i++) {
    E -= (E - eccentricity * Math.sin(E) - M) / (1 - eccentricity * Math.cos(E))
  }
  return E
}

/** Position on the orbital plane for a given eccentric anomaly. */
export function positionFromEccentricAnomaly(out: THREE.Vector3, params: OrbitParams, E: number): THREE.Vector3 {
  const { radius: a, eccentricity: e, inclination, node, perihelion } = params
  const x0 = a * (Math.cos(E) - e)
  const z0 = a * Math.sqrt(1 - e * e) * Math.sin(E)

  const w = perihelion * DEG
  const x1 = x0 * Math.cos(w) - z0 * Math.sin(w)
  const z1 = x0 * Math.sin(w) + z0 * Math.cos(w)

  const inc = inclination * DEG
  const y2 = z1 * Math.sin(inc)
  const z2 = z1 * Math.cos(inc)

  const n = node * DEG
  return out.set(x1 * Math.cos(n) + z2 * Math.sin(n), y2, -x1 * Math.sin(n) + z2 * Math.cos(n))
}

/** World position of a body for a mean anomaly (radians). */
export function orbitPosition(out: THREE.Vector3, params: OrbitParams, meanAnomaly: number): THREE.Vector3 {
  return positionFromEccentricAnomaly(out, params, solveKepler(meanAnomaly, params.eccentricity))
}

export function orbitPoints(params: OrbitParams, segments = 256): THREE.Vector3[] {
  const points: THREE.Vector3[] = []
  const v = new THREE.Vector3()
  for (let i = 0; i <= segments; i++) {
    const E = (i / segments) * Math.PI * 2
    points.push(positionFromEccentricAnomaly(v.clone(), params, E))
  }
  return points
}
