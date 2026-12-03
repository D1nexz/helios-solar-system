import { useMemo } from 'react'
import { Line } from '@react-three/drei'
import { orbitPoints, type OrbitParams } from '../utils/orbits'

interface OrbitLineProps {
  params: OrbitParams
  color: string
  visible: boolean
  highlighted?: boolean
}

export function OrbitLine({ params, color, visible, highlighted = false }: OrbitLineProps) {
  const points = useMemo(() => orbitPoints(params, 256), [params])

  return (
    <Line
      points={points}
      color={color}
      lineWidth={highlighted ? 1.4 : 0.8}
      transparent
      opacity={highlighted ? 0.55 : 0.22}
      visible={visible}
      depthWrite={false}
    />
  )
}
