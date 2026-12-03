import type { Object3D } from 'three'

/**
 * Planets register their orbiting group here so the camera system can read
 * live world positions without subscribing to per-frame React state.
 */
export const objectRegistry = new Map<string, Object3D>()
