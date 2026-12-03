import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Billboard } from '@react-three/drei'
import * as THREE from 'three'
import { SUN } from '../data/planets'
import { useSolarStore } from '../store/useSolarStore'
import { useSmartTexture } from '../utils/textures'
import { useLodSphere } from '../utils/lod'

const vertexShader = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vPos;
  varying vec3 vNormalW;
  varying vec3 vViewDir;

  void main() {
    vUv = uv;
    vPos = position;
    vec4 world = modelMatrix * vec4(position, 1.0);
    vNormalW = normalize(mat3(modelMatrix) * normal);
    vViewDir = normalize(cameraPosition - world.xyz);
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`

const fragmentShader = /* glsl */ `
  uniform sampler2D uMap;
  uniform float uTime;
  varying vec2 vUv;
  varying vec3 vPos;
  varying vec3 vNormalW;
  varying vec3 vViewDir;

  float hash(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }

  float noise(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash(i + vec3(0,0,0)), hash(i + vec3(1,0,0)), f.x),
          mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
      mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
          mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
  }

  float fbm(vec3 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p *= 2.02;
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec3 p = normalize(vPos);
    float plasma = fbm(p * 4.0 + vec3(0.0, uTime * 0.06, uTime * 0.035));
    float fine = fbm(p * 14.0 - vec3(uTime * 0.05, 0.0, 0.0));
    vec2 uv = vUv + vec2(plasma * 0.012, fine * 0.006);
    vec3 tex = texture2D(uMap, uv).rgb;

    vec3 hot = vec3(1.0, 0.92, 0.72);
    vec3 warm = vec3(1.0, 0.52, 0.12);
    vec3 deep = vec3(0.62, 0.13, 0.02);

    vec3 color = mix(deep, warm, tex.r * 0.85 + plasma * 0.4);
    color = mix(color, hot, smoothstep(0.6, 0.98, tex.g * 0.72 + fine * 0.42));

    // Limb darkening + hot rim
    float ndv = clamp(dot(normalize(vNormalW), normalize(vViewDir)), 0.0, 1.0);
    color *= 0.52 + 0.48 * pow(ndv, 0.7);
    color += hot * pow(1.0 - ndv, 3.5) * 0.5;

    gl_FragColor = vec4(color * 1.12, 1.0);
  }
`

const coronaVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const coronaFragment = /* glsl */ `
  uniform float uTime;
  uniform float uIntensity;
  varying vec2 vUv;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
  }
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1,0)), f.x),
               mix(hash(i + vec2(0,1)), hash(i + vec2(1,1)), f.x), f.y);
  }
  float fbm(vec2 p) {
    float v = 0.0, a = 0.5;
    for (int i = 0; i < 3; i++) { v += a * noise(p); p *= 2.1; a *= 0.5; }
    return v;
  }

  void main() {
    vec2 p = vUv - 0.5;
    float d = length(p) * 2.0;
    if (d > 1.0) discard;

    float rays = fbm(vUv * 9.0 + vec2(uTime * 0.04, uTime * 0.02));
    float angle = atan(p.y, p.x);
    float streamers = 0.65 + 0.35 * sin(angle * 22.0 + uTime * 0.35) * fbm(vec2(angle * 3.0, uTime * 0.2));

    float glow = pow(max(0.0, 1.0 - d), 2.6);
    float core = smoothstep(0.42, 0.0, d);
    vec3 color = mix(vec3(1.0, 0.32, 0.04), vec3(1.0, 0.82, 0.45), core);
    float alpha = glow * (0.55 + 0.45 * rays) * streamers * uIntensity;
    alpha += core * 0.8 * uIntensity;
    gl_FragColor = vec4(color * (1.4 + core * 2.2), clamp(alpha, 0.0, 1.0));
  }
`

export function Sun() {
  const surfaceRef = useRef<THREE.Mesh>(null)
  const texture = useSmartTexture('/textures/4k_sun.jpg')
  const lodGeometry = useLodSphere(surfaceRef, SUN.radius, 18, 52)
  const setFocus = useSolarStore((s) => s.setFocus)
  const setHovered = useSolarStore((s) => s.setHovered)

  const surfaceUniforms = useMemo(
    () => ({
      uMap: { value: texture },
      uTime: { value: 0 },
    }),
    [texture],
  )

  const coronaUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uIntensity: { value: 0.42 },
    }),
    [],
  )

  const outerCoronaUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uIntensity: { value: 0.11 },
    }),
    [],
  )

  useFrame(({ clock }) => {
    surfaceUniforms.uTime.value = clock.elapsedTime
    coronaUniforms.uTime.value = clock.elapsedTime
    outerCoronaUniforms.uTime.value = clock.elapsedTime
  })

  const hover = (on: boolean) => {
    document.body.style.cursor = on ? 'pointer' : 'auto'
    setHovered(on ? 'sun' : null)
  }

  return (
    <group>
      <mesh
        ref={surfaceRef}
        geometry={lodGeometry}
        scale={SUN.radius}
        onPointerOver={(e) => {
          e.stopPropagation()
          hover(true)
        }}
        onPointerOut={() => hover(false)}
        onClick={(e) => {
          e.stopPropagation()
          if (e.delta > 6) return
          setFocus({ id: 'sun', kind: 'sun', nonce: 0, radius: SUN.radius })
        }}
      >
        <shaderMaterial
          uniforms={surfaceUniforms}
          vertexShader={vertexShader}
          fragmentShader={fragmentShader}
          toneMapped={false}
        />
      </mesh>

      <Billboard>
        <mesh scale={SUN.radius * 1.9}>
          <planeGeometry args={[2, 2]} />
          <shaderMaterial
            uniforms={coronaUniforms}
            vertexShader={coronaVertex}
            fragmentShader={coronaFragment}
            transparent
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            toneMapped={false}
          />
        </mesh>
        <mesh scale={SUN.radius * 2.7}>
          <planeGeometry args={[2, 2]} />
          <shaderMaterial
            uniforms={outerCoronaUniforms}
            vertexShader={coronaVertex}
            fragmentShader={coronaFragment}
            transparent
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            toneMapped={false}
          />
        </mesh>
      </Billboard>

      <pointLight color="#fff2dc" intensity={2.55} decay={0} distance={0} />
    </group>
  )
}
