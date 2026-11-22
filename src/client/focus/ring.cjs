/**
 * focus/ring.cjs — the composer's focus ring, drawn as one rounded stroke.
 *
 * A background gradient cannot draw a *partial* rounded border: the sweep starts
 * and closes at the same angle, so a wide, short card shows a bright wedge where
 * it starts and a notch where it closes. A stroke has neither problem — its dash
 * offset and length follow the real rounded path. Focus draws each half from
 * its top end; blur erases it from that same end down towards the bottom.
 *
 * The ring is a decoration of an element the shell owns, so it is injected as an
 * inert child and re-created whenever the shell re-renders the card: nothing here
 * reads or writes the composer's own state.
 */

const SVG_NS = 'http://www.w3.org/2000/svg'
const RING_ENABLED_KEY = 'dsh-custom-theme.ring-enabled'
let sessionRingEnabled

function readRingEnabled() {
  if (sessionRingEnabled !== undefined) return sessionRingEnabled
  try { return localStorage.getItem(RING_ENABLED_KEY) !== 'false' } catch { return true }
}

function writeRingEnabled(enabled) {
  try {
    localStorage.setItem(RING_ENABLED_KEY, String(enabled))
    sessionRingEnabled = undefined
  } catch {
    sessionRingEnabled = enabled
  }
}

const BLUR_DELAY_KEY = 'dsh-custom-theme.ring-blur-delay'
const BLUR_DELAY_MAX = 1000
const BLUR_DELAY_DEFAULT = 300
let sessionBlurDelay

function readBlurDelay() {
  if (sessionBlurDelay !== undefined) return sessionBlurDelay
  try {
    const saved = localStorage.getItem(BLUR_DELAY_KEY)
    if (saved?.trim()) return normalizeBlurDelay(Number(saved))
  } catch {}
  return BLUR_DELAY_DEFAULT
}

function normalizeBlurDelay(ms) {
  return Number.isFinite(ms) ? Math.max(0, Math.min(BLUR_DELAY_MAX, Math.round(ms))) : BLUR_DELAY_DEFAULT
}

function writeBlurDelay(ms) {
  const delay = normalizeBlurDelay(ms)
  try {
    localStorage.setItem(BLUR_DELAY_KEY, String(delay))
    sessionBlurDelay = undefined
  } catch {
    sessionBlurDelay = delay
  }
  return delay
}

/**
 * Stroke for one composer box.
 *
 * Two halves are returned, each starting at the middle of the top edge and
 * meeting at the middle of the bottom edge: one runs clockwise, the other
 * counter-clockwise. Drawn together they grow from the top centre outwards and
 * close at the bottom, which is what a border reads as doing on this card; one
 * half alone looked like it was crawling round the box.
 * @param width - Card width in px.
 * @param height - Card height in px.
 * @param inset - Stroke centre inset from the card's edge.
 * @param radius - The card's border radius.
 * @returns Both half paths, the half length each dash needs, and the drawn box.
 */
function ringGeometry(width, height, inset, radius) {
  const w = Math.max(0, width - inset * 2)
  const h = Math.max(0, height - inset * 2)
  const r = Math.max(0, Math.min(radius - inset, Math.min(w, h) / 2))
  const left = inset
  const top = inset
  const right = left + w
  const bottom = top + h
  const middle = left + w / 2
  const sweep = (clockwise, x, y) => `A ${r} ${r} 0 0 ${clockwise ? 1 : 0} ${x} ${y}`
  const half = (clockwise) => [
    `M ${middle} ${top}`,
    clockwise ? `H ${right - r}` : `H ${left + r}`,
    r > 0 ? sweep(clockwise, clockwise ? right : left, top + r) : '',
    `V ${bottom - r}`,
    r > 0 ? sweep(clockwise, clockwise ? right - r : left + r, bottom) : '',
    `H ${middle}`,
  ].filter((part) => part !== '').join(' ')
  // Each half is half the perimeter by construction: the two straight runs it
  // covers plus one vertical run plus one quarter-circle pair.
  const length = 2 * (w - 2 * r) + 2 * (h - 2 * r) + 2 * Math.PI * r
  return { clockwise: half(true), counterClockwise: half(false), length, half: length / 2, width: right, height: bottom }
}

/** The sheet that dresses every injected ring. */
const RING_CSS = `
[data-dct-focus-ring] {
  --dct-ring-blur-delay: 0s;
  position: absolute;
  top: 0;
  left: 0;
  pointer-events: none;
  overflow: visible;
  z-index: 2;
}
[data-dct-focus-ring] path {
  fill: none;
  stroke: var(--dct-prism-ring, var(--dsw-alias-brand-primary, #7460bf));
  stroke-width: 2px;
  stroke-linecap: round;
  --dct-ring-duration: 560ms;
  --dct-ring-easing: cubic-bezier(.4, 0, .2, 1);
  /* Leave a gap longer than the path so a second dash can never wrap in. */
  --dct-ring-gap: calc(var(--dct-ring-length) + 2px);
  stroke-dasharray: 0px var(--dct-ring-gap);
  stroke-dashoffset: 0px;
  visibility: hidden;
}
[data-composer-card][data-dct-ring] > [data-dct-focus-ring] path {
  transition: stroke-dasharray var(--dct-ring-duration) var(--dct-ring-easing),
              stroke-dashoffset var(--dct-ring-duration) var(--dct-ring-easing), visibility 0s;
}
[data-composer-card][data-dct-ring="on"] > [data-dct-focus-ring] path {
  stroke-dasharray: var(--dct-ring-length) var(--dct-ring-gap);
  visibility: visible;
}
[data-composer-card][data-dct-ring="off"] > [data-dct-focus-ring] path {
  stroke-dashoffset: calc(-1 * var(--dct-ring-length));
  /* Hide only after both the hold and the retraction have finished. */
  transition-delay: var(--dct-ring-blur-delay), var(--dct-ring-blur-delay),
                    calc(var(--dct-ring-blur-delay) + var(--dct-ring-duration));
}
@media (prefers-reduced-motion: reduce) {
  [data-composer-card][data-dct-ring] > [data-dct-focus-ring] path {
    --dct-ring-duration: 0s;
    --dct-ring-blur-delay: 0s;
  }
}
/* Forced colours own the stroke colour; the geometry still applies. */
@media (forced-colors: active) {
  [data-dct-focus-ring] path { stroke: Highlight; }
}
`

/**
 * Watch for composer cards and draw the ring on the focused one.
 *
 * @param options - `doc` and `win` are the host's, `sheets` is the half's sheet rack,
 *   and `enabled` reports whether the active theme asked for this decoration.
 * @returns `{ sync, dispose }`; `sync` applies changes to ring availability.
 */
function createFocusRing({ doc, win, enabled, sheets }) {
  if (!doc || typeof doc.createElementNS !== 'function' || typeof doc.querySelectorAll !== 'function') return null
  if (typeof win?.MutationObserver !== 'function') return null

  const style = sheets.mount({ role: 'focus-ring', text: RING_CSS })

  const available = () => readRingEnabled() && enabled()
  let live = true
  const rings = new WeakMap()

  const radiusOf = (card) => {
    const value = Number.parseFloat(win.getComputedStyle(card).borderTopLeftRadius)
    return Number.isFinite(value) ? value : 16
  }

  const ensure = (card) => {
    if (!live) return null
    let ring = rings.get(card)
    if (ring !== undefined && card.contains(ring)) return ring
    if (win.getComputedStyle(card).position === 'static') card.style.position = 'relative'
    ring = doc.createElementNS(SVG_NS, 'svg')
    ring.setAttribute('data-dct-focus-ring', '')
    ring.setAttribute('aria-hidden', 'true')
    ring.setAttribute('focusable', 'false')
    const paths = [doc.createElementNS(SVG_NS, 'path'), doc.createElementNS(SVG_NS, 'path')]
    ring.append(...paths)
    // Measured while detached: a stroke that gains its dash length only after it
    // is in the page would animate from zero on every mount.
    const size = () => {
      const box = card.getBoundingClientRect()
      const geometry = ringGeometry(box.width, box.height, 1.5, radiusOf(card))
      ring.setAttribute('width', String(geometry.width))
      ring.setAttribute('height', String(geometry.height))
      ring.setAttribute('viewBox', `0 0 ${geometry.width} ${geometry.height}`)
      paths[0].setAttribute('d', geometry.clockwise)
      paths[1].setAttribute('d', geometry.counterClockwise)
      // Each dash covers its own half, so both halves finish together.
      for (const path of paths) path.style.setProperty('--dct-ring-length', `${geometry.half}px`)
    }
    size()
    card.append(ring)
    if (typeof win.ResizeObserver === 'function') {
      const observer = new win.ResizeObserver(size)
      observer.observe(card)
      ring.__dctResize = observer
    }
    rings.set(card, ring)
    return ring
  }

  /** Cards carrying a ring, so clearing one never needs a document query. */
  const painted = new Set()

  const clear = (card) => {
    const ring = rings.get(card)
    ring?.__dctResize?.disconnect()
    ring?.remove()
    card.removeAttribute('data-dct-ring')
    rings.delete(card)
    painted.delete(card)
  }

  /**
   * Bring one card's ring in line with its focus state.
   *
   * The theme's wish is read per call rather than per card: it costs a style
   * resolution, and a session switch fires this for one card at a time.
   */
  const paint = (card) => {
    if (!live) return
    if (!available()) {
      clear(card)
      return
    }
    const ring = ensure(card)
    painted.add(card)
    if (card.getAttribute('data-dct-ring') === 'on') return
    const path = ring.firstElementChild
    if (win.getComputedStyle(path).visibility === 'hidden') {
      // Once invisible, reset the dash to the top before the next grow.
      card.removeAttribute('data-dct-ring')
      win.getComputedStyle(path).strokeDashoffset
    }
    card.setAttribute('data-dct-ring', 'on')
  }

  /**
   * Only the focused composer is painted, so focus events are the whole trigger.
   *
   * A tree-wide MutationObserver was tried here first: it ran a query and a style
   * resolution once per mutation batch, and switching sessions produces thousands
   * of batches, which is measurable jank for a decoration that is invisible while
   * the composer is not focused.
   */
  const onFocusIn = (event) => {
    const target = event.target
    const card = typeof target?.closest === 'function' ? target.closest('[data-composer-card]') : null
    if (card !== null) paint(card)
  }

  const onFocusOut = (event) => {
    const card = event.target?.closest?.('[data-composer-card][data-dct-ring="on"]')
    if (!card || event.relatedTarget?.closest?.('[data-composer-card]') === card) return
    rings.get(card)?.style.setProperty('--dct-ring-blur-delay', `${readBlurDelay()}ms`)
    card.setAttribute('data-dct-ring', 'off')
  }

  const sync = () => {
    const show = available()
    for (const card of painted) {
      if (!show || !card.isConnected) clear(card)
    }
    if (show) {
      const focused = doc.querySelector('[data-composer-card]:focus-within')
      if (focused !== null) paint(focused)
    }
  }

  doc.addEventListener('focusin', onFocusIn, true)
  doc.addEventListener('focusout', onFocusOut, true)
  sync()

  return {
    sync,
    dispose() {
      live = false
      doc.removeEventListener('focusin', onFocusIn, true)
      doc.removeEventListener('focusout', onFocusOut, true)
      for (const card of painted) clear(card)
      style.remove()
    },
  }
}

module.exports = { BLUR_DELAY_MAX, readBlurDelay, writeBlurDelay, readRingEnabled, writeRingEnabled, createFocusRing, ringGeometry, RING_CSS }
