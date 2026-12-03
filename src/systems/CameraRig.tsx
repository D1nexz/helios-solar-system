import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import gsap from 'gsap'
import * as THREE from 'three'
import { useSolarStore } from '../store/useSolarStore'
import { objectRegistry } from './registry'

const OVERVIEW_POSITION = new THREE.Vector3(0, 190, 385)
const OVERVIEW_TARGET = new THREE.Vector3(0, 0, 0)
const FLY_SPEED = 42
const FLY_BOOST = 230

type FollowState = {
  id: string
  kind: 'planet' | 'sun' | 'earth-point' | 'system'
  radius: number
  earthLocal?: THREE.Vector3
}

const worldPoint = new THREE.Vector3()
const deltaVec = new THREE.Vector3()
const lastTarget = new THREE.Vector3()
const quat = new THREE.Quaternion()
const forward = new THREE.Vector3()
const right = new THREE.Vector3()
const moveVec = new THREE.Vector3()
const flyEuler = new THREE.Euler(0, 0, 0, 'YXZ')

const keys = new Set<string>()

function isTyping(target: EventTarget | null) {
  const element = target as HTMLElement | null
  return !!element && (element.tagName === 'INPUT' || element.tagName === 'TEXTAREA' || element.isContentEditable)
}

function readFollowTarget(state: FollowState, out: THREE.Vector3): boolean {
  if (state.kind === 'system') {
    out.copy(OVERVIEW_TARGET)
    return true
  }
  if (state.kind === 'sun') {
    out.set(0, 0, 0)
    return true
  }
  if (state.kind === 'earth-point' && state.earthLocal) {
    const mesh = objectRegistry.get('earth-surface') as THREE.Mesh | undefined
    if (!mesh) return false
    out.copy(state.earthLocal).multiplyScalar(state.radius)
    mesh.localToWorld(out)
    return true
  }
  const object = objectRegistry.get(state.id)
  if (!object) return false
  object.getWorldPosition(out)
  return true
}

export function CameraRig() {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera
  const gl = useThree((s) => s.gl)
  const focus = useSolarStore((s) => s.focus)
  const freeFly = useSolarStore((s) => s.freeFly)
  const sensitivity = useSolarStore((s) => s.mouseSensitivity)

  const controls = useMemo(() => new OrbitControls(camera, gl.domElement), [camera, gl])
  const flying = useRef(false)
  const follow = useRef<FollowState | null>(null)
  const tween = useRef<gsap.core.Tween | null>(null)
  const wasFreeFly = useRef(false)
  const yaw = useRef(0)
  const pitch = useRef(0)
  const smoothYaw = useRef(0)
  const smoothPitch = useRef(0)
  const velocity = useRef(new THREE.Vector3())

  useEffect(() => {
    controls.enableDamping = true
    controls.dampingFactor = 0.05
    controls.rotateSpeed = 0.25
    controls.zoomSpeed = 0.7
    controls.enablePan = false
    controls.minDistance = 12
    controls.maxDistance = 720
    controls.minPolarAngle = 0.08
    controls.maxPolarAngle = Math.PI - 0.08
    controls.target.copy(OVERVIEW_TARGET)
    camera.position.copy(OVERVIEW_POSITION)
    controls.update()

    return () => {
      controls.dispose()
    }
  }, [controls, camera])

  useEffect(() => {
    // Slightly slower, glide-heavy orbit feel; the HUD slider scales it.
    controls.rotateSpeed = 0.42 * sensitivity
    controls.zoomSpeed = 0.55 + 0.22 * sensitivity
  }, [controls, sensitivity])

  useEffect(() => {
    if (!focus) return

    tween.current?.kill()
    flying.current = true
    controls.enabled = false

    const startPosition = camera.position.clone()
    const startTarget = wasFreeFly.current
      ? camera.position.clone().add(camera.getWorldDirection(new THREE.Vector3()).multiplyScalar(30))
      : controls.target.clone()
    controls.target.copy(startTarget)

    let endTarget = new THREE.Vector3()
    let endPosition = new THREE.Vector3()
    let duration = 2.2
    let state: FollowState

    if (focus.kind === 'system') {
      state = { id: 'system', kind: 'system', radius: 0 }
      endTarget = OVERVIEW_TARGET.clone()
      endPosition = OVERVIEW_POSITION.clone()
    } else if (focus.kind === 'earth-point' && focus.earth) {
      const mesh = objectRegistry.get('earth-surface') as THREE.Mesh | undefined
      const radius = focus.radius ?? 1.5
      const local = new THREE.Vector3(...focus.earth.local)
      state = { id: 'earth', kind: 'earth-point', radius, earthLocal: local }
      if (!mesh) {
        flying.current = false
        controls.enabled = true
        return
      }

      readFollowTarget(state, endTarget)
      const normal = local.clone().applyQuaternion(mesh.getWorldQuaternion(quat)).normalize()
      endPosition.copy(endTarget).addScaledVector(normal, radius * 2.2)
    } else {
      const radius = focus.radius ?? 1
      const position = new THREE.Vector3()
      if (focus.kind === 'sun') position.set(0, 0, 0)
      else {
        const object = objectRegistry.get(focus.id)
        if (!object) {
          flying.current = false
          controls.enabled = true
          return
        }
        object.getWorldPosition(position)
      }
      state = { id: focus.id, kind: focus.kind === 'sun' ? 'sun' : 'planet', radius }
      endTarget.copy(position)

      const direction = new THREE.Vector3()
      if (focus.kind === 'sun') {
        direction.copy(camera.position).sub(position)
      } else {
        // Approach from the sunlit hemisphere for a consistently front-lit view.
        direction.copy(position).negate().normalize()
        direction.applyAxisAngle(THREE.Object3D.DEFAULT_UP, 0.55)
        direction.y = Math.max(direction.y, 0.28)
      }
      if (direction.lengthSq() < 0.0001) direction.set(0.25, 0.35, 1)
      direction.normalize()

      const distance = focus.kind === 'sun' ? radius * 4.2 : Math.max(radius * 8.5, 3.2)
      endPosition.copy(position).addScaledVector(direction, distance)
    }

    follow.current = state
    if (readFollowTarget(state, lastTarget) === false) lastTarget.copy(endTarget)

    const applyLimits = () => {
      if (state.kind === 'system') {
        controls.minDistance = 12
        controls.maxDistance = 720
      } else if (state.kind === 'earth-point') {
        controls.minDistance = state.radius * 0.8
        controls.maxDistance = state.radius * 12
      } else {
        controls.minDistance = Math.max(state.radius * 1.8, 1.5)
        controls.maxDistance = Math.max(state.radius * 24, 40)
      }
    }
    applyLimits()

    const travel = startPosition.distanceTo(endPosition)
    if (travel < 1.2) {
      camera.position.copy(endPosition)
      controls.target.copy(endTarget)
      controls.enabled = true
      flying.current = false
      controls.update()
    } else {
      // Longer journeys get more time; all of them breathe in and out.
      duration = THREE.MathUtils.clamp(1.7 + travel / 150, 2.1, 3.9)
      if (focus.kind === 'earth-point') duration = Math.min(duration + 0.45, 4)

      const mid = startPosition.clone().add(endPosition).multiplyScalar(0.5)
      mid.y += Math.min(travel * 0.24, 90) + 3
      const curve = new THREE.QuadraticBezierCurve3(startPosition, mid, endPosition)
      const progress = { t: 0 }

      tween.current = gsap.to(progress, {
        t: 1,
        duration,
        ease: 'power4.inOut',
        onUpdate: () => {
          const t = progress.t
          camera.position.copy(curve.getPoint(t))
          controls.target.lerpVectors(startTarget, endTarget, t)
          camera.lookAt(controls.target)
        },
        onComplete: () => {
          flying.current = false
          controls.enabled = true
          // Ease onto the body's live position to hide orbital drift during the flight.
          if (follow.current && follow.current.kind !== 'system') {
            const live = new THREE.Vector3()
            if (readFollowTarget(follow.current, live)) {
              deltaVec.copy(live).sub(lastTarget)
              camera.position.add(deltaVec)
              controls.target.copy(live)
              lastTarget.copy(live)
            }
          }
          applyLimits()
          controls.update()
        },
      })
    }

    return () => {
      tween.current?.kill()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focus?.nonce])

  useEffect(() => {
    if (freeFly) {
      wasFreeFly.current = true
      tween.current?.kill()
      flying.current = false
      follow.current = null
      controls.enabled = false
      velocity.current.set(0, 0, 0)

      const euler = new THREE.Euler().setFromQuaternion(camera.quaternion, 'YXZ')
      yaw.current = euler.y
      pitch.current = THREE.MathUtils.clamp(euler.x, -1.45, 1.45)
      smoothYaw.current = yaw.current
      smoothPitch.current = pitch.current
      camera.rotation.order = 'YXZ'
      return
    }

    if (!wasFreeFly.current) return
    wasFreeFly.current = false
    if (flying.current) return

    controls.enabled = true
    camera.getWorldDirection(forward)
    controls.target.copy(camera.position).addScaledVector(forward, 30)
    controls.minDistance = 1.5
    controls.maxDistance = 4000
    controls.update()
  }, [freeFly, camera, controls])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (isTyping(event.target)) return
      if (event.code === 'KeyF') {
        event.preventDefault()
        useSolarStore.getState().toggleFreeFly()
      } else if (event.code === 'Escape' && useSolarStore.getState().freeFly) {
        useSolarStore.getState().setFreeFly(false)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  useEffect(() => {
    if (!freeFly) return
    const element = gl.domElement
    let dragging = false
    let pointerId = -1

    const onPointerDown = (event: PointerEvent) => {
      if (event.button !== 0 || event.pointerType === 'touch') return
      dragging = true
      pointerId = event.pointerId
      try {
        element.setPointerCapture(event.pointerId)
      } catch {
        /* capture is best-effort */
      }
    }
    const onPointerMove = (event: PointerEvent) => {
      if (!dragging) return
      const factor = 0.0026 * sensitivity
      yaw.current -= event.movementX * factor
      pitch.current = THREE.MathUtils.clamp(pitch.current - event.movementY * factor, -1.45, 1.45)
    }
    const onPointerUp = () => {
      dragging = false
      if (pointerId >= 0) {
        try {
          element.releasePointerCapture(pointerId)
        } catch {
          /* already released */
        }
      }
      pointerId = -1
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (isTyping(event.target)) return
      keys.add(event.code)
      if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyQ', 'KeyE', 'Space'].includes(event.code)) event.preventDefault()
    }
    const onKeyUp = (event: KeyboardEvent) => keys.delete(event.code)
    const clearKeys = () => keys.clear()

    element.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('pointermove', onPointerMove)
    window.addEventListener('pointerup', onPointerUp)
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    window.addEventListener('blur', clearKeys)

    return () => {
      element.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerup', onPointerUp)
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('blur', clearKeys)
      keys.clear()
    }
  }, [freeFly, gl, sensitivity])

  useFrame((_, delta) => {
    if (useSolarStore.getState().freeFly) {
      const dt = Math.min(delta, 0.05)
      camera.getWorldDirection(forward)
      right.set(1, 0, 0).applyQuaternion(camera.quaternion)
      moveVec.set(0, 0, 0)

      if (keys.has('KeyW')) moveVec.add(forward)
      if (keys.has('KeyS')) moveVec.sub(forward)
      if (keys.has('KeyD')) moveVec.add(right)
      if (keys.has('KeyA')) moveVec.sub(right)
      if (keys.has('KeyQ')) moveVec.y -= 1
      if (keys.has('KeyE') || keys.has('Space')) moveVec.y += 1

      const boosting = keys.has('ShiftLeft') || keys.has('ShiftRight')
      const speed = boosting ? FLY_BOOST : FLY_SPEED
      if (moveVec.lengthSq() > 0) moveVec.normalize().multiplyScalar(speed)

      // Exponential smoothing keeps starts and stops organic.
      velocity.current.lerp(moveVec, 1 - Math.exp(-dt * 7))
      camera.position.addScaledVector(velocity.current, dt)
      if (camera.position.length() > 3200) camera.position.setLength(3200)

      // Damped look keeps pointer movement from ever snapping.
      const lookEase = 1 - Math.exp(-dt * 18)
      smoothYaw.current += (yaw.current - smoothYaw.current) * lookEase
      smoothPitch.current += (pitch.current - smoothPitch.current) * lookEase
      flyEuler.set(smoothPitch.current, smoothYaw.current, 0, 'YXZ')
      camera.quaternion.setFromEuler(flyEuler)
      return
    }

    if (flying.current) return
    if (follow.current && follow.current.kind !== 'system') {
      if (readFollowTarget(follow.current, worldPoint)) {
        deltaVec.copy(worldPoint).sub(lastTarget)
        camera.position.add(deltaVec)
        controls.target.add(deltaVec)
        lastTarget.copy(worldPoint)
      }
    }
    controls.update()
  })

  return null
}
