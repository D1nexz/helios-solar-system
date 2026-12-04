import { useLoader, useThree } from '@react-three/fiber'
import { Loader, TextureLoader, type Texture, type WebGLRenderer } from 'three'
import { KTX2Loader } from 'three/examples/jsm/loaders/KTX2Loader.js'
import { publicUrl } from './publicUrl'

/**
 * Textures are authored as JPG/PNG and shipped as KTX2 (Basis/ETC1S) for the GPU.
 * The loader transparently falls back to the original image if a KTX2 payload
 * or the transcoder is unavailable.
 */

const KTX2_DIR = publicUrl('/textures/ktx2/')
const loaders = new WeakMap<WebGLRenderer, KTX2Loader>()
const smartLoaders = new WeakMap<WebGLRenderer, SmartTextureLoader>()
const fallbacks = new WeakMap<WebGLRenderer, TextureLoader>()

/**
 * GitHub Pages' static CDN does not play well with the Basis worker; the KTX2
 * path stays enabled everywhere else (and locally) so the pipeline is fully
 * usable, while the public demo loads the original JPEGs in parallel.
 */
const KTX2_ENABLED =
  typeof window === 'undefined' || !window.location.hostname.endsWith('github.io')

function ktx2Url(url: string): string | null {
  const match = url.match(/\/([^/]+)\.(jpe?g|png)$/i)
  return match ? `${KTX2_DIR}${match[1]}.ktx2` : null
}

function getTranscoder(gl: WebGLRenderer): KTX2Loader {
  let loader = loaders.get(gl)
  if (!loader) {
    loader = new KTX2Loader().setTranscoderPath(publicUrl('/basis/')).detectSupport(gl)
    loaders.set(gl, loader)
  }
  return loader
}

class SmartTextureLoader extends Loader<Texture> {
  private gl: WebGLRenderer

  constructor(gl: WebGLRenderer) {
    super()
    this.gl = gl
  }

  override load(
    url: string,
    onLoad: (texture: Texture) => void,
    onProgress?: (event: ProgressEvent) => void,
    onError?: (error: unknown) => void,
  ): void {
    const compressed = KTX2_ENABLED ? ktx2Url(url) : null
    const textureLoader = fallbacks.get(this.gl) ?? new TextureLoader(this.manager)
    fallbacks.set(this.gl, textureLoader)
    textureLoader.setCrossOrigin(this.crossOrigin)

    if (!compressed) {
      textureLoader.load(publicUrl(url), onLoad, onProgress, onError)
      return
    }

    let settled = false
    let timer: ReturnType<typeof setTimeout> | null = null

    const finish = (texture: Texture) => {
      if (settled) return
      settled = true
      if (timer) clearTimeout(timer)
      onLoad(texture)
    }

    const fallback = () => {
      if (settled) return
      settled = true
      if (timer) clearTimeout(timer)
      textureLoader.load(publicUrl(url), onLoad, onProgress, onError)
    }

    // A worker failure can leave the promise pending forever — never block the scene on it.
    timer = setTimeout(fallback, 6000)

    try {
      const transcoder = getTranscoder(this.gl)
      transcoder.manager = this.manager
      transcoder.load(compressed, finish, onProgress, fallback)
    } catch {
      fallback()
    }
  }
}

export function getSmartTextureLoader(gl: WebGLRenderer): SmartTextureLoader {
  let loader = smartLoaders.get(gl)
  if (!loader) {
    loader = new SmartTextureLoader(gl)
    smartLoaders.set(gl, loader)
  }
  return loader
}

export function useSmartTexture(url: string): Texture
export function useSmartTexture(url: string[]): Texture[]
export function useSmartTexture(url: string | string[]): Texture | Texture[] {
  const gl = useThree((state) => state.gl)
  const loader = getSmartTextureLoader(gl)
  return useLoader(loader, url as string) as Texture | Texture[]
}
