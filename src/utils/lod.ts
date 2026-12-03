import { useRef, type RefObject } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'

/**
 * Shared unit spheres at three tessellation levels. All bodies scale the same
 * geometry, so LOD costs no extra GPU memory and keeps UVs identical.
 */
export const SPHERE_LOD = [
  new THREE.SphereGeometry(1, 96, 96),
  new THREE.SphereGeometry(1, 48, 48),
  new THREE.SphereGeometry(1, 24, 24),
]

const worldPosition = new THREE.Vector3()

/**
 * Swaps a mesh geometry based on camera distance measured in body radii.
 * Works with a single mesh, so raycasting/refs stay stable.
 */
export function useLodSphere(
  meshRef: RefObject<THREE.Mesh | null>,
  radius: number,
  near = 14,
  far = 38,
) {
  const camera = useThree((state) => state.camera)
  const level = useRef(-1)

  useFrame(() => {
    const mesh = meshRef.current
    if (!mesh) return
    mesh.getWorldPosition(worldPosition)
    const relative = camera.position.distanceTo(worldPosition) / Math.max(radius, 0.01)
    const next = relative < near ? 0 : relative < far ? 1 : 2
    if (next !== level.current) {
      level.current = next
      mesh.geometry = SPHERE_LOD[next]
    }
  })

  return SPHERE_LOD[1]
}
