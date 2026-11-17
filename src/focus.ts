// Puts focus at the top of the current screen. Used when a screen swaps its own
// content (like unlocking) without the URL changing, so Shell doesn't do it for us.
export function focusMain() {
  document.querySelector<HTMLElement>('main')?.focus({ preventScroll: true })
}