import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import type { RingData } from '../data/planets'
import { SPHERE_LOD } from '../utils/lod'

const vertexShader = /* glsl */ `
  varying vec3 vLocal;
  void main() {
    vLocal = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const fragmentShader = /* glsl */ `
  uniform float uRadius;
  uniform float uInner;
  uniform float uOuter;
  uniform float uStrength;
  uniform vec3 uSunDir;
  varying vec3 vLocal;

  void main() {
    vec3 n = normalize(vLocal);
    vec3 s = normalize(uSunDir);

    float shadow = 0.0;
    if (abs(s.y) > 0.0001) {
      vec3 p = n * uRadius;
      float t = -p.y / s.y;
      if (t > 0.0) {
        vec3 q = p + s * t;
        float r = length(q.xz);
        float band = smoothstep(uInner, uInner + 0.4, r) * (1.0 - smoothstep(uOuter - 0.5, uOuter, r));
        float ringlets = 0.55 + 0.45 * sin(r * 34.0);
        float norm = (r - uInner) / max(uOuter - uInner, 0.001);
        float cassini = 1.0 - (smoothstep(0.56, 0.59, norm) * (1.0 - smoothstep(0.62, 0.66, norm)));
        float lit = smoothstep(-0.05, 0.35, dot(n, s));
        shadow = band * ringlets * cassini * lit * uStrength;
      }
    }

    gl_FragColor = vec4(0.0, 0.0, 0.0, clamp(shadow, 0.0, 0.85));
  }
`

interface RingShadowProps {
  radius: number
  ring: RingData
}

/**
 * A shell just above the planet that darkens the surface where the rings
 * block the sunlight. It lives outside the spin group, so it does not rotate.
 */
export function RingShadow({ radius, ring }: RingShadowProps) {
  const meshRef = useRef<THREE.Mesh>(null)
  const sunLocal = useMemo(() => new THREE.Vector3(0.4, 0.2, 0.6).normalize(), [])
  const uniforms = useMemo(
    () => ({
      uRadius: { value: radius },
      uInner: { value: ring.inner },
      uOuter: { value: ring.outer },
      uStrength: { value: 0.72 * ring.opacity },
      uSunDir: { value: sunLocal.clone() },
    }),
    [radius, ring, sunLocal],
  )

  const world = useMemo(() => new THREE.Vector3(), [])
  const quaternion = useMemo(() => new THREE.Quaternion(), [])

  useFrame(() => {
    const mesh = meshRef.current
    if (!mesh) return
    mesh.getWorldPosition(world)
    mesh.getWorldQuaternion(quaternion).invert()
    sunLocal.copy(world).negate().normalize().applyQuaternion(quaternion)
    uniforms.uSunDir.value.copy(sunLocal)
  })

  return (
    <mesh ref={meshRef} geometry={SPHERE_LOD[0]} scale={radius * 1.0025} renderOrder={2}>
      <shaderMaterial
        uniforms={uniforms}
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        transparent
        depthWrite={false}
        side={THREE.FrontSide}
      />
    </mesh>
  )
}
