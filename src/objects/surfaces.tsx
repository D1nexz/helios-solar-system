import { useEffect, useMemo, useRef } from 'react'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import * as THREE from 'three'
import type { PlanetData } from '../data/planets'
import { useSolarStore } from '../store/useSolarStore'
import { useSmartTexture } from '../utils/textures'
import { useLodSphere } from '../utils/lod'

const nightVertex = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vWorldPos;
  varying vec3 vNormalW;
  void main() {
    vUv = uv;
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorldPos = world.xyz;
    vNormalW = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`

const nightFragment = /* glsl */ `
  uniform sampler2D uMap;
  varying vec2 vUv;
  varying vec3 vWorldPos;
  varying vec3 vNormalW;
  void main() {
    vec3 n = normalize(vNormalW);
    vec3 sunDir = normalize(-vWorldPos);
    float night = smoothstep(0.12, -0.22, dot(n, sunDir));
    vec3 lights = texture2D(uMap, vUv).rgb;
    // Warm sodium-vapor tint, with a gentle atmospheric diffusion.
    vec3 color = mix(lights, vec3(1.0, 0.72, 0.38), 0.35);
    gl_FragColor = vec4(color * night * 1.9, 1.0);
  }
`

interface EarthSurfaceProps {
  planet: PlanetData
  meshRef: React.RefObject<THREE.Mesh | null>
  onPointerOver: (e: ThreeEvent<PointerEvent>) => void
  onPointerOut: () => void
  onClick: (e: ThreeEvent<MouseEvent>) => void
}

function EarthSurface({ planet, meshRef, onPointerOver, onPointerOut, onClick }: EarthSurfaceProps) {
  const spinRef = useRef<THREE.Group>(null)
  const cloudsRef = useRef<THREE.Mesh>(null)
  const nightRef = useRef<THREE.Mesh>(null)
  const dayGeometry = useLodSphere(meshRef, planet.radius)
  const nightGeometry = useLodSphere(nightRef, planet.radius * 1.001)
  const cloudsGeometry = useLodSphere(cloudsRef, planet.radius * 1.012)
  const [day, night, clouds, normal] = useSmartTexture([
    planet.texture,
    planet.nightTexture!,
    planet.cloudsTexture!,
    planet.normalTexture!,
  ])

  useEffect(() => {
    day.colorSpace = THREE.SRGBColorSpace
    day.anisotropy = 8
    night.colorSpace = THREE.SRGBColorSpace
    clouds.colorSpace = THREE.SRGBColorSpace
    normal.colorSpace = THREE.NoColorSpace
  }, [day, night, clouds, normal])

  const nightUniforms = useMemo(() => ({ uMap: { value: night } }), [night])

  useFrame((_, delta) => {
    const step = Math.min(delta, 0.05) * useSolarStore.getState().timeScale
    if (spinRef.current) spinRef.current.rotation.y += step * planet.rotationSpeed
    if (cloudsRef.current) cloudsRef.current.rotation.y += step * planet.rotationSpeed * 0.22
  })

  return (
    <group ref={spinRef}>
      <mesh
        ref={meshRef}
        geometry={dayGeometry}
        scale={planet.radius}
        onPointerOver={onPointerOver}
        onPointerOut={onPointerOut}
        onClick={onClick}
      >
        <meshStandardMaterial
          map={day}
          normalMap={normal}
          normalScale={new THREE.Vector2(0.55, 0.55)}
          roughness={0.72}
          metalness={0.02}
        />
      </mesh>

      <mesh ref={nightRef} geometry={nightGeometry} scale={planet.radius * 1.001}>
        <shaderMaterial
          uniforms={nightUniforms}
          vertexShader={nightVertex}
          fragmentShader={nightFragment}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </mesh>

      <mesh ref={cloudsRef} geometry={cloudsGeometry} scale={planet.radius * 1.012}>
        <meshStandardMaterial
          map={clouds}
          alphaMap={clouds}
          transparent
          opacity={0.88}
          depthWrite={false}
          roughness={1}
          metalness={0}
        />
      </mesh>
    </group>
  )
}

interface GenericSurfaceProps {
  planet: PlanetData
  meshRef: React.RefObject<THREE.Mesh | null>
  onPointerOver: (e: ThreeEvent<PointerEvent>) => void
  onPointerOut: () => void
  onClick: (e: ThreeEvent<MouseEvent>) => void
}

function GenericSurface({ planet, meshRef, onPointerOver, onPointerOut, onClick }: GenericSurfaceProps) {
  const spinRef = useRef<THREE.Group>(null)
  const texture = useSmartTexture(planet.texture)
  const lodGeometry = useLodSphere(meshRef, planet.radius)

  useEffect(() => {
    texture.colorSpace = THREE.SRGBColorSpace
    texture.anisotropy = 4
  }, [texture])

  useFrame((_, delta) => {
    if (spinRef.current) spinRef.current.rotation.y += Math.min(delta, 0.05) * planet.rotationSpeed * useSolarStore.getState().timeScale
  })

  return (
    <group ref={spinRef}>
      <mesh
        ref={meshRef}
        geometry={lodGeometry}
        scale={planet.radius}
        onPointerOver={onPointerOver}
        onPointerOut={onPointerOut}
        onClick={onClick}
      >
        <meshStandardMaterial
          map={texture}
          roughness={planet.ring ? 0.85 : 0.92}
          metalness={planet.atmosphere ? 0.05 : 0.12}
        />
      </mesh>
    </group>
  )
}

export { EarthSurface, GenericSurface }
export type { EarthSurfaceProps }
