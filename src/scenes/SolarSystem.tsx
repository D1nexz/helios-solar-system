import { useFrame } from '@react-three/fiber'
import { PLANETS, SUN } from '../data/planets'
import { useSolarStore } from '../store/useSolarStore'
import { DAYS_PER_SECOND, sim } from '../systems/simClock'
import { OrbitLine } from '../objects/OrbitLine'
import { Planet } from '../objects/Planet'
import { Sun } from '../objects/Sun'
import { AsteroidBelt } from '../objects/AsteroidBelt'
import { Starfield } from '../objects/Starfield'
import type { OrbitParams } from '../utils/orbits'

function SimulationClock() {
  useFrame((_, delta) => {
    const timeScale = useSolarStore.getState().timeScale
    const step = Math.min(delta, 0.05)
    sim.seconds += step
    sim.days += step * DAYS_PER_SECOND * timeScale
  })
  return null
}

export function SolarSystem() {
  const showOrbits = useSolarStore((s) => s.showOrbits)
  const selectedId = useSolarStore((s) => s.selectedId)
  const focus = useSolarStore((s) => s.focus)
  const inFocus = !!focus && focus.kind !== 'system'

  return (
    <>
      <SimulationClock />
      <Starfield />

      <ambientLight intensity={0.055} color="#9fb6d8" />
      <Sun />

      {PLANETS.map((planet) => {
        const params: OrbitParams = {
          radius: planet.orbitRadius,
          eccentricity: planet.eccentricity,
          inclination: planet.inclination,
          node: planet.node,
          perihelion: planet.perihelion,
        }
        return (
          <group key={planet.id}>
            {showOrbits && !inFocus && (
              <OrbitLine
                params={params}
                color={planet.color}
                visible
                highlighted={selectedId === planet.id}
              />
            )}
            <Planet planet={planet} />
          </group>
        )
      })}

      <AsteroidBelt />

      {/* Soft fill from the galactic core so night sides never go pure black. */}
      <hemisphereLight args={['#2a3b66', '#05060a', 0.22]} />
      <spotLight position={[SUN.radius * 3, SUN.radius * 6, SUN.radius * 2]} intensity={0.35} color="#8866ff" decay={0} angle={1.2} penumbra={1} />
    </>
  )
}
