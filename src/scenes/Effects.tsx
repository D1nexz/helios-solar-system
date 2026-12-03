import { useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Bloom, DepthOfField, EffectComposer, N8AO, SMAA, Vignette } from '@react-three/postprocessing'
import type { DepthOfFieldEffect } from 'postprocessing'
import * as THREE from 'three'
import { useSolarStore } from '../store/useSolarStore'
import { objectRegistry } from '../systems/registry'

export function Effects() {
  const focus = useSolarStore((s) => s.focus)
  const camera = useThree((s) => s.camera)
  const dofRef = useRef<DepthOfFieldEffect>(null)
  const point = useMemo(() => new THREE.Vector3(), [])
  const opacity = useRef(0)
  const targetOpacity = focus && focus.kind !== 'system' ? 1 : 0

  useFrame((_, delta) => {
    const effect = dofRef.current
    if (!effect) return

    let found = false
    if (focus?.kind === 'sun') {
      point.set(0, 0, 0)
      found = true
    } else if (focus?.kind === 'earth-point' && focus.earth) {
      const mesh = objectRegistry.get('earth-surface') as THREE.Mesh | undefined
      if (mesh) {
        point.set(...focus.earth.local).multiplyScalar(focus.radius ?? 1)
        mesh.localToWorld(point)
        found = true
      }
    } else if (focus) {
      const object = objectRegistry.get(focus.id)
      if (object) {
        object.getWorldPosition(point)
        found = true
      }
    }

    if (found) {
      effect.cocMaterial.focusDistance = camera.position.distanceTo(point)
      effect.cocMaterial.focusRange = THREE.MathUtils.clamp((focus?.radius ?? 1) * 2.4, 0.8, 24)
    }

    // Smooth cinematic rack focus when entering/leaving a planet.
    const dt = Math.min(delta, 0.05)
    opacity.current += (targetOpacity - opacity.current) * (1 - Math.exp(-dt * 6))
    effect.blendMode.opacity.value = opacity.current
  })

  return (
    <EffectComposer multisampling={0} enableNormalPass={false}>
      <N8AO
        quality="performance"
        aoRadius={1.4}
        distanceFalloff={1}
        intensity={1.6}
        denoiseSamples={2}
        denoiseRadius={4}
        color="#000000"
      />
      <DepthOfField ref={dofRef} focusDistance={12} focusRange={4} bokehScale={2.4} resolutionScale={0.5} />
      <Bloom
        mipmapBlur
        intensity={0.85}
        luminanceThreshold={0.78}
        luminanceSmoothing={0.22}
        radius={0.78}
      />
      <SMAA />
      <Vignette offset={0.18} darkness={0.62} eskil={false} />
    </EffectComposer>
  )
}
