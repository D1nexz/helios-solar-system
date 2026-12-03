import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import type { RingData } from '../data/planets'

const vertexShader = /* glsl */ `
  varying float vRadius;
  varying vec2 vUv;
  varying vec3 vLocalPos;
  void main() {
    vRadius = length(position.xy);
    vUv = uv;
    vLocalPos = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const fragmentShader = /* glsl */ `
  uniform float uInner;
  uniform float uOuter;
  uniform vec3 uColor;
  uniform float uOpacity;
  uniform float uPlanetRadius;
  uniform vec3 uSunDir;
  varying float vRadius;
  varying vec2 vUv;
  varying vec3 vLocalPos;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
  }
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),
               mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }

  void main() {
    float t = clamp((vRadius - uInner) / (uOuter - uInner), 0.0, 1.0);

    // Procedural ringlets: fine striations with two wider gaps.
    float fine = noise(vec2(t * 220.0, 3.7)) * 0.5 + noise(vec2(t * 90.0, 9.1)) * 0.5;
    float bands = 0.35 + 0.65 * fine;

    float cassini = smoothstep(0.60, 0.625, t) * (1.0 - smoothstep(0.655, 0.68, t));
    float innerGap = smoothstep(0.22, 0.235, t) * (1.0 - smoothstep(0.25, 0.265, t));
    float edgeFade = smoothstep(0.0, 0.05, t) * (1.0 - smoothstep(0.92, 1.0, t));

    float alpha = bands * edgeFade * (1.0 - cassini * 0.85) * (1.0 - innerGap * 0.5) * uOpacity;

    vec3 color = uColor * (0.7 + 0.3 * fine);
    color *= mix(0.72, 1.0, smoothstep(0.0, 0.35, t));

    // Planet shadow cast across the rings.
    vec3 s = normalize(uSunDir);
    float along = dot(vLocalPos, s);
    float shadow = 0.0;
    if (along < 0.0) {
      float perp = length(vLocalPos - s * along);
      shadow = 1.0 - smoothstep(uPlanetRadius * 0.92, uPlanetRadius * 1.06, perp);
    }
    color *= mix(1.0, 0.08, shadow);
    alpha *= mix(1.0, 0.92, shadow);

    gl_FragColor = vec4(color, alpha);
  }
`

export function Rings({ ring, planetRadius }: { ring: RingData; planetRadius: number }) {
  const meshRef = useRef<THREE.Mesh>(null)
  const sunLocal = useMemo(() => new THREE.Vector3(0.4, 0.2, 0.6).normalize(), [])
  const uniforms = useMemo(
    () => ({
      uInner: { value: ring.inner },
      uOuter: { value: ring.outer },
      uColor: { value: new THREE.Color(ring.color) },
      uOpacity: { value: ring.opacity },
      uPlanetRadius: { value: planetRadius },
      uSunDir: { value: sunLocal.clone() },
    }),
    [ring, planetRadius, sunLocal],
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
    <mesh ref={meshRef} rotation={[-Math.PI / 2, 0, 0]} renderOrder={1}>
      <ringGeometry args={[ring.inner, ring.outer, 192, 6]} />
      <shaderMaterial
        uniforms={uniforms}
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        transparent
        depthWrite={false}
        side={THREE.DoubleSide}
      />
    </mesh>
  )
}
