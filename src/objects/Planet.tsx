import { useEffect, useMemo, useRef } from 'react'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import * as THREE from 'three'
import type { MoonData, PlanetData } from '../data/planets'
import { useSolarStore } from '../store/useSolarStore'
import { objectRegistry } from '../systems/registry'
import { sim } from '../systems/simClock'
import { orbitPosition, type OrbitParams } from '../utils/orbits'
import { useSmartTexture } from '../utils/textures'
import { useLodSphere } from '../utils/lod'
import { Atmosphere } from './Atmosphere'
import { Rings } from './Rings'
import { RingShadow } from './RingShadow'
import { EarthSurface, GenericSurface } from './surfaces'

const tmpPosition = new THREE.Vector3()

function Moon({
  moon,
  parentRadius,
  planetId,
  occluder,
}: {
  moon: MoonData
  parentRadius: number
  planetId: string
  occluder: React.RefObject<THREE.Mesh | null>
}) {
  const groupRef = useRef<THREE.Group>(null)
  const meshRef = useRef<THREE.Mesh>(null)
  const texture = useSmartTexture(moon.texture ?? '/textures/2k_moon.jpg')
  const moonGeometry = useLodSphere(meshRef, moon.radius, 8, 26)
  const focusId = useSolarStore((s) => s.focus?.id)
  const showLabels = useSolarStore((s) => s.showLabels)
  const show = showLabels && focusId === planetId

  useEffect(() => {
    texture.colorSpace = THREE.SRGBColorSpace
  }, [texture])

  useFrame((_, delta) => {
    if (!groupRef.current) return
    // Moons are visually slowed down: the true periods would blur at system scale.
    const phase = (sim.days * 0.16 / moon.periodDays) * Math.PI * 2 + moon.distance * 1.7
    const inc = (moon.inclination ?? 8) * (Math.PI / 180)
    const distance = moon.distance * parentRadius
    groupRef.current.position.set(
      Math.cos(phase) * distance,
      Math.sin(phase) * Math.sin(inc) * distance * 0.18,
      Math.sin(phase) * distance,
    )
    if (meshRef.current) meshRef.current.rotation.y += Math.min(delta, 0.05) * 0.35 * useSolarStore.getState().timeScale
  })

  return (
    <group ref={groupRef}>
      <mesh ref={meshRef} geometry={moonGeometry} scale={moon.radius}>
        <meshStandardMaterial
          map={moon.texture ? texture : undefined}
          color={moon.texture ? '#ffffff' : moon.color}
          roughness={0.95}
          metalness={0.02}
        />
      </mesh>
      {show && (
        <Html
          center
          position={[0, moon.radius * 2.6 + 0.06, 0]}
          zIndexRange={[18, 0]}
          occlude={[occluder as React.RefObject<THREE.Object3D>]}
          style={{ pointerEvents: 'none', userSelect: 'none' }}
        >
          <div className="moon-label">{moon.name}</div>
        </Html>
      )}
    </group>
  )
}

export function Planet({ planet }: { planet: PlanetData }) {
  const orbitRef = useRef<THREE.Group>(null)
  const meshRef = useRef<THREE.Mesh>(null)
  const setFocus = useSolarStore((s) => s.setFocus)
  const setHovered = useSolarStore((s) => s.setHovered)
  const setEarthPoint = useSolarStore((s) => s.setEarthPoint)
  const showLabels = useSolarStore((s) => s.showLabels)

  const params = useMemo<OrbitParams>(
    () => ({
      radius: planet.orbitRadius,
      eccentricity: planet.eccentricity,
      inclination: planet.inclination,
      node: planet.node,
      perihelion: planet.perihelion,
    }),
    [planet],
  )

  const initialPosition = useMemo(
    () => orbitPosition(new THREE.Vector3(), params, planet.phase),
    [params, planet.phase],
  )

  useEffect(() => {
    const group = orbitRef.current
    if (!group) return
    objectRegistry.set(planet.id, group)
    return () => {
      if (objectRegistry.get(planet.id) === group) objectRegistry.delete(planet.id)
    }
  }, [planet.id])

  useEffect(() => {
    if (planet.id !== 'earth' || !meshRef.current) return
    const mesh = meshRef.current
    objectRegistry.set('earth-surface', mesh)
    return () => {
      if (objectRegistry.get('earth-surface') === mesh) objectRegistry.delete('earth-surface')
    }
  }, [planet.id])

  useFrame(() => {
    if (!orbitRef.current) return
    const meanAnomaly = (sim.days / planet.periodDays) * Math.PI * 2 + planet.phase
    orbitPosition(tmpPosition, params, meanAnomaly)
    orbitRef.current.position.copy(tmpPosition)
  })

  const handlePointerOver = (event: ThreeEvent<PointerEvent>) => {
    event.stopPropagation()
    document.body.style.cursor = 'pointer'
    setHovered(planet.id)
  }

  const handlePointerOut = () => {
    document.body.style.cursor = 'auto'
    setHovered(null)
  }

  const handleClick = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation()
    if (event.delta > 6) return
    setFocus({ id: planet.id, kind: 'planet', nonce: 0, radius: planet.radius })
  }

  const handleEarthClick = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation()
    if (event.delta > 6) return
    const mesh = meshRef.current
    if (!mesh) return
    const local = mesh.worldToLocal(event.point.clone()).normalize()
    const lat = THREE.MathUtils.radToDeg(Math.asin(THREE.MathUtils.clamp(local.y, -1, 1)))
    const lon = THREE.MathUtils.radToDeg(Math.atan2(local.z, local.x))
    const earth = { lat, lon, local: [local.x, local.y, local.z] as [number, number, number] }
    setEarthPoint(earth)
    setFocus({ id: 'earth', kind: 'earth-point', nonce: 0, radius: planet.radius, earth })
  }

  return (
    <group ref={orbitRef} position={initialPosition}>
      <group rotation={[0, 0, THREE.MathUtils.degToRad(planet.axialTilt)]}>
        {planet.id === 'earth' ? (
          <EarthSurface
            planet={planet}
            meshRef={meshRef}
            onPointerOver={handlePointerOver}
            onPointerOut={handlePointerOut}
            onClick={handleEarthClick}
          />
        ) : (
          <GenericSurface
            planet={planet}
            meshRef={meshRef}
            onPointerOver={handlePointerOver}
            onPointerOut={handlePointerOut}
            onClick={handleClick}
          />
        )}

        {planet.ring && <Rings ring={planet.ring} planetRadius={planet.radius} />}

        {planet.atmosphere && (
          <Atmosphere
            radius={planet.radius}
            color={planet.atmosphere.color}
            intensity={planet.atmosphere.intensity}
            power={planet.atmosphere.power}
          />
        )}

        {planet.ring && <RingShadow radius={planet.radius} ring={planet.ring} />}
      </group>

      {planet.moons.map((moon) => (
        <Moon key={moon.id} moon={moon} parentRadius={planet.radius} planetId={planet.id} occluder={meshRef} />
      ))}

      {showLabels && (
        <Html
          center
          position={[0, planet.radius * 1.5 + 0.45, 0]}
          zIndexRange={[20, 0]}
          style={{ pointerEvents: 'none', userSelect: 'none' }}
        >
          <div className="planet-label">{planet.name}</div>
        </Html>
      )}
    </group>
  )
}
