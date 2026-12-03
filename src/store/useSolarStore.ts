import { create } from 'zustand'

export type FocusKind = 'planet' | 'sun' | 'earth-point' | 'system'

export interface FocusTarget {
  id: string
  kind: FocusKind
  nonce: number
  radius?: number
  earth?: {
    lat: number
    lon: number
    local: [number, number, number]
  }
}

export interface EarthSelection {
  lat: number
  lon: number
  local: [number, number, number]
}

interface SolarState {
  focus: FocusTarget | null
  selectedId: string | null
  earthPoint: EarthSelection | null
  timeScale: number
  mouseSensitivity: number
  showOrbits: boolean
  showLabels: boolean
  freeFly: boolean
  hoveredId: string | null
  setFocus: (target: FocusTarget) => void
  select: (id: string | null) => void
  setEarthPoint: (point: EarthSelection | null) => void
  setTimeScale: (value: number) => void
  setMouseSensitivity: (value: number) => void
  toggleOrbits: () => void
  toggleLabels: () => void
  toggleFreeFly: () => void
  setFreeFly: (value: boolean) => void
  setHovered: (id: string | null) => void
  resetView: () => void
}

let nonce = 0

export const useSolarStore = create<SolarState>((set) => ({
  focus: null,
  selectedId: null,
  earthPoint: null,
  timeScale: 1,
  mouseSensitivity: 0.55,
  showOrbits: true,
  showLabels: true,
  freeFly: false,
  hoveredId: null,
  setFocus: (target) =>
    set({
      focus: { ...target, nonce: ++nonce },
      selectedId: target.id === 'system' ? null : target.id,
      freeFly: false,
    }),
  select: (id) => set({ selectedId: id }),
  setEarthPoint: (point) => set({ earthPoint: point }),
  setTimeScale: (value) => set({ timeScale: value }),
  setMouseSensitivity: (value) => set({ mouseSensitivity: Math.min(1.2, Math.max(0.15, value)) }),
  toggleOrbits: () => set((s) => ({ showOrbits: !s.showOrbits })),
  toggleLabels: () => set((s) => ({ showLabels: !s.showLabels })),
  toggleFreeFly: () =>
    set((s) => ({
      freeFly: !s.freeFly,
      focus: !s.freeFly ? null : s.focus,
    })),
  setFreeFly: (value) => set({ freeFly: value }),
  setHovered: (id) => set({ hoveredId: id }),
  resetView: () =>
    set({
      focus: { id: 'system', kind: 'system', nonce: ++nonce },
      selectedId: null,
      earthPoint: null,
      freeFly: false,
    }),
}))
