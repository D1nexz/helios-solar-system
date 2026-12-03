import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Billboard } from '@react-three/drei'
import * as THREE from 'three'
import { useSmartTexture } from '../utils/textures'

const starVertex = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;
  attribute float aSize;
  attribute vec3 aColor;
  varying vec3 vColor;

  void main() {
    vColor = aColor;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    float twinkle = 0.72 + 0.28 * sin(uTime * 1.7 + position.x * 0.05 + position.y * 0.03);
    gl_PointSize = aSize * twinkle * uPixelRatio * (900.0 / max(1.0, -mv.z));
    gl_Position = projectionMatrix * mv;
  }
`

const starFragment = /* glsl */ `
  varying vec3 vColor;
  void main() {
    float d = length(gl_PointCoord - vec2(0.5));
    float alpha = smoothstep(0.5, 0.05, d);
    if (alpha < 0.01) discard;
    gl_FragColor = vec4(vColor, alpha);
  }
`

const STAR_COUNT = 24000

function makeStarGeometry(): THREE.BufferGeometry {
  const positions = new Float32Array(STAR_COUNT * 3)
  const colors = new Float32Array(STAR_COUNT * 3)
  const sizes = new Float32Array(STAR_COUNT)
  const color = new THREE.Color()

  for (let i = 0; i < STAR_COUNT; i++) {
    const u = Math.random()
    const v = Math.random()
    const theta = 2 * Math.PI * u
    const phi = Math.acos(2 * v - 1)
    const r = 2200 + Math.random() * 1500
    positions[i * 3] = r * Math.sin(phi) * Math.cos(theta)
    positions[i * 3 + 1] = r * Math.cos(phi)
    positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta)

    const temperature = Math.random()
    if (temperature < 0.12) color.setHSL(0.06, 0.75, 0.72)
    else if (temperature < 0.28) color.setHSL(0.11, 0.55, 0.82)
    else if (temperature < 0.7) color.setHSL(0.58, 0.18, 0.92)
    else color.setHSL(0.6, 0.65, 0.85)

    colors[i * 3] = color.r
    colors[i * 3 + 1] = color.g
    colors[i * 3 + 2] = color.b
    sizes[i] = 0.6 + Math.pow(Math.random(), 3) * 3.4
  }

  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  geometry.setAttribute('aColor', new THREE.BufferAttribute(colors, 3))
  geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1))
  return geometry
}

function nebulaTexture(hex: string): THREE.Texture {
  const size = 256
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')!
  const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  const color = new THREE.Color(hex)
  const rgb = `${Math.round(color.r * 255)}, ${Math.round(color.g * 255)}, ${Math.round(color.b * 255)}`
  gradient.addColorStop(0, `rgba(${rgb}, 0.55)`)
  gradient.addColorStop(0.35, `rgba(${rgb}, 0.18)`)
  gradient.addColorStop(1, `rgba(${rgb}, 0)`)
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, size, size)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}

export function Starfield() {
  const groupRef = useRef<THREE.Group>(null)
  const milkyRef = useRef<THREE.Mesh>(null)
  const geometry = useMemo(makeStarGeometry, [])
  const milky = useSmartTexture('/textures/2k_stars_milky_way.jpg')

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
    }),
    [],
  )

  const nebulae = useMemo(
    () => [
      { texture: nebulaTexture('#5f4bff'), position: [-2100, 900, -2600] as const, scale: 2600, opacity: 0.2 },
      { texture: nebulaTexture('#00b3a4'), position: [2300, -700, -2400] as const, scale: 2200, opacity: 0.14 },
      { texture: nebulaTexture('#ff4f8b'), position: [1400, 1500, 2500] as const, scale: 2400, opacity: 0.12 },
    ],
    [],
  )

  useEffect(() => {
    milky.colorSpace = THREE.SRGBColorSpace
  }, [milky])

  useFrame(({ clock, camera }, delta) => {
    uniforms.uTime.value = clock.elapsedTime
    if (groupRef.current) {
      // Very subtle parallax so the sky feels volumetric, not like a flat backdrop.
      groupRef.current.rotation.y += delta * 0.002
      groupRef.current.position.set(camera.position.x * -0.012, camera.position.y * -0.006, camera.position.z * -0.012)
    }
    if (milkyRef.current) {
      milkyRef.current.rotation.y += delta * 0.0008
    }
  })

  return (
    <group>
      <mesh ref={milkyRef} scale={[-1, 1, 1]}>
        <sphereGeometry args={[4600, 48, 48]} />
        <meshBasicMaterial map={milky} side={THREE.BackSide} toneMapped={false} color="#8f92a8" depthWrite={false} />
      </mesh>

      <group ref={groupRef}>
        <points geometry={geometry} frustumCulled={false}>
          <shaderMaterial
            uniforms={uniforms}
            vertexShader={starVertex}
            fragmentShader={starFragment}
            transparent
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            toneMapped={false}
          />
        </points>

        {nebulae.map((n, i) => (
          <Billboard key={i} position={n.position as unknown as [number, number, number]}>
            <mesh scale={n.scale}>
              <planeGeometry args={[1, 1]} />
              <meshBasicMaterial
                map={n.texture}
                transparent
                opacity={n.opacity}
                blending={THREE.AdditiveBlending}
                depthWrite={false}
                toneMapped={false}
              />
            </mesh>
          </Billboard>
        ))}
      </group>
    </group>
  )
}
