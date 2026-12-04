/**
 * Resolves a public asset path against Vite's base URL, so the app works both
 * at the domain root and under a sub-path (e.g. GitHub Pages project sites).
 */
export function publicUrl(path: string): string {
  if (!path.startsWith('/')) return path
  const base = import.meta.env.BASE_URL || '/'
  return `${base}${path.slice(1)}`
}
