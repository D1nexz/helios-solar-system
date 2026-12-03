import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { sim } from '../systems/simClock'

const COUNT = 2400
const INNER = 71
const OUTER = 83

export function AsteroidBelt() {
  const meshRef = useRef<THREE.InstancedMesh>(null)
  const groupRef = useRef<THREE.Group>(null)
  const geometry = useMemo(() => new THREE.IcosahedronGeometry(0.032, 0), [])

  const transforms = useMemo(() => {
    const dummy = new THREE.Object3D()
    const color = new THREE.Color()
    const data: { matrix: THREE.Matrix4; color: THREE.Color }[] = []

    for (let i = 0; i < COUNT; i++) {
      const angle = Math.random() * Math.PI * 2
      const radius = INNER + Math.pow(Math.random(), 0.7) * (OUTER - INNER)
      const y = (Math.random() - 0.5) * 3.2 * (0.4 + Math.random() * 0.6)
      const scale = 0.3 + Math.pow(Math.random(), 2.4) * 1.9
      dummy.position.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius)
      dummy.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI)
      dummy.scale.setScalar(scale)
      dummy.updateMatrix()

      const shade = 0.18 + Math.random() * 0.34
      color.setRGB(shade * 1.05, shade * 0.95, shade * 0.82)
      data.push({ matrix: dummy.matrix.clone(), color: color.clone() })
    }
    return data
  }, [])

  useLayoutEffect(() => {
    const mesh = meshRef.current
    if (!mesh) return
    transforms.forEach((t, i) => {
      mesh.setMatrixAt(i, t.matrix)
      mesh.setColorAt(i, t.color)
    })
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  }, [transforms])

  useFrame(() => {
    if (groupRef.current) groupRef.current.rotation.y = sim.days * 0.0012
  })

  return (
    <group ref={groupRef}>
      <instancedMesh ref={meshRef} args={[geometry, undefined, COUNT]} frustumCulled={false}>
        <meshStandardMaterial roughness={1} metalness={0.08} color="#ffffff" />
      </instancedMesh>
    </group>
  )
}
