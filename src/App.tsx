import { Suspense } from 'react'
import { Canvas } from '@react-three/fiber'
import { AdaptiveDpr, AdaptiveEvents, Preload } from '@react-three/drei'
import * as THREE from 'three'
import { SolarSystem } from './scenes/SolarSystem'
import { TexturePreloader } from './scenes/TexturePreloader'
import { Effects } from './scenes/Effects'
import { CameraRig } from './systems/CameraRig'
import { Hud } from './ui/Hud'
import { PlanetRail } from './ui/PlanetRail'
import { PlanetPanel } from './ui/PlanetPanel'
import { EarthPanel } from './ui/EarthPanel'
import { LoadingScreen } from './ui/LoadingScreen'

export default function App() {
  return (
    <div className="app-shell">
      <Canvas
        className="scene"
        dpr={[1, 1.75]}
        camera={{ position: [0, 155, 330], fov: 45, near: 0.1, far: 12000 }}
        gl={{
          antialias: false,
          alpha: false,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.1,
        }}
      >
        <color attach="background" args={['#02040a']} />
        <Suspense fallback={null}>
          <TexturePreloader />
          <SolarSystem />
          <CameraRig />
          <Effects />
        </Suspense>
        <AdaptiveDpr />
        <AdaptiveEvents />
        <Preload all />
      </Canvas>

      <LoadingScreen />
      <Hud />
      <PlanetRail />
      <PlanetPanel />
      <EarthPanel />
    </div>
  )
}
