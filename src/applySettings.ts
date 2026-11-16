import { SIZES } from './storage'
import type { Settings } from './storage'

// The two settings that change how the whole page looks. Used by the provider,
// and by the Welcome screen to preview choices before a profile exists.
export function applySettings(settings: Settings) {
  const root = document.documentElement
  root.style.setProperty('--font-size', `${SIZES[settings.sizeIndex]}rem`)
  root.dataset.theme = settings.theme
}