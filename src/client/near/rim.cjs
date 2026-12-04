/**
 * near/rim.cjs — the pointer's near-field edge light.
 *
 * A surface catches light before the pointer is over it: an edge within ~220px of the
 * cursor lights along whichever side the cursor is on, and nothing else about the surface
 * changes. This is the one thing the shell cannot say in CSS — a gradient cannot know where
 * the pointer is — and it is also the cheapest, because it never touches the surface itself.
 *
 * The light is one fixed overlay element, not a decoration on each card. Nothing in the
 * shell gains a pseudo-element, a stacking context, an inline style or a listener, so a
 * card that is lit keeps its own radius, shadow, overflow and popover ordering exactly as
 * the shell drew it. The overlay is filled with a radial gradient centred on the pointer
 * and masked down to its own 1px padding band, which leaves a hairline whose brightness is
 * a function of where the pointer is — a stroke that fades along its length, which neither
 * a shadow nor a border can draw.
 *
 * Idle costs nothing: the listeners are passive, no timer runs, and between pointer moves
 * nothing is read or written. Rectangles are cached and rescanned on a slow cadence, so a
 * frame is arithmetic over the cache rather than a batch of layout reads.
 */

/** How far from an edge the light starts, in px. */
const NEAR_RADIUS = 220

/**
 * How brightly an edge at a given distance is lit.
 *
 * Above 1 the light gathers towards the edge instead of washing evenly over the ring, which
 * is what makes the near side read as a reflection of the pointer rather than as lighting
 * switched on.
 */
const NEAR_FALLOFF = 1.45

/** Peak opacity of the hairline, at zero distance. */
const NEAR_PEAK = 0.6

/** Surfaces worth lighting, and no more: the cap keeps a long transcript off the scan. */
const MAX_TARGETS = 40

/** How stale a cached rectangle may be before a move rescans, in ms. */
const RESCAN_MS = 1500

/**
 * The shortest gap between two scans of an empty field, in ms.
 *
 * A menu opened while the pointer is already moving is not in the cache the first time the
 * pointer approaches it. Scanning again whenever nothing is near is what finds it, and the
 * floor keeps an approach from scanning on every frame.
 */
const RESCAN_FLOOR_MS = 250

/** A surface smaller than this is a control, not a surface: its edge is not worth a light. */
const MIN_WIDTH = 140
const MIN_HEIGHT = 40

/** The shell's surfaces, by the attributes and class suffixes it renders them with. */
const TARGET_SELECTOR = [
  '[data-composer-card]',
  '[role="menu"]',
  '[data-approval-key] > div[class*="_card"]',
  '[data-question-key] > section',
  '[data-plan-review-key] > section',
  '.dct-card',
].join(', ')

/**
 * Distance from a point to a rectangle, zero while inside it.
 * @param rect - left, top, right, bottom in viewport coordinates.
 * @param x - Pointer x.
 * @param y - Pointer y.
 * @returns Distance in px.
 */
function distanceToRect(rect, x, y) {
  const dx = Math.max(rect.left - x, 0, x - rect.right)
  const dy = Math.max(rect.top - y, 0, y - rect.bottom)
  return Math.sqrt(dx * dx + dy * dy)
}

/**
 * How brightly an edge at the given distance is lit.
 * @param distance - Distance in px from the surface.
 * @param radius - The near field's reach; defaults to NEAR_RADIUS.
 * @returns 0..1, falling to 0 at the edge of the field.
 */
function proximity(distance, radius = NEAR_RADIUS) {
  if (!Number.isFinite(distance) || !Number.isFinite(radius) || radius <= 0) return 0
  if (distance <= 0) return 1
  if (distance >= radius) return 0
  return Math.pow(1 - distance / radius, NEAR_FALLOFF)
}

/**
 * Whether a surface is one the light belongs on.
 *
 * The radius test is what keeps the light off a squared-off box: with no corner to turn, a
 * hairline around the whole box reads as a selection outline, which the shell already uses
 * for something else.
 * @param rect - The surface's box.
 * @param radius - Its top-left border radius, as computed.
 * @returns True when the surface is worth lighting.
 */
function acceptsSurface(rect, radius) {
  if (rect === null || rect === undefined) return false
  if (!(rect.width >= MIN_WIDTH && rect.height >= MIN_HEIGHT)) return false
  const parsed = Number.parseFloat(radius)
  return Number.isFinite(parsed) && parsed >= 4
}

/** The sheet that dresses the overlay. */
const NEAR_CSS = [
  '[data-dct-near] {',
  '  position: fixed;',
  '  z-index: 120;',
  '  display: none;',
  '  box-sizing: border-box;',
  '  padding: 1px;',
  '  border-radius: 12px;',
  '  pointer-events: none;',
  '  opacity: 0;',
  '  background-image: radial-gradient(',
  '    ' + NEAR_RADIUS + 'px circle at var(--dct-near-x, 50%) var(--dct-near-y, 50%),',
  '    var(--dct-prism-ring, var(--dsw-alias-brand-primary, #7460bf)),',
  '    transparent 72%',
  '  );',
  '  -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);',
  '  -webkit-mask-composite: xor;',
  '  mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);',
  '  mask-composite: exclude;',
  '}',
  '[data-dct-near][data-show] {',
  '  display: block;',
  '}',
  '@media (forced-colors: active) {',
  '  [data-dct-near] {',
  '    display: none;',
  '  }',
  '}',
].join('\n')

/**
 * Mount the near-field light.
 * @param deps - doc, win, the sheet rack, and enabled — the theme's opt-in.
 * @returns An object whose dispose() takes the light away again.
 */
function createNearRim({ doc = document, win = window, sheets, enabled = () => true } = {}) {
  // A test double, or a shell without the DOM APIs, gets no light and no error.
  if (typeof doc?.createElement !== 'function' || typeof doc?.addEventListener !== 'function') {
    return { dispose() {} }
  }
  if (typeof win?.requestAnimationFrame !== 'function' || typeof win?.addEventListener !== 'function') {
    return { dispose() {} }
  }
  if (typeof doc.body?.append !== 'function') {
    return { dispose() {} }
  }
  // The light follows the pointer, so it is motion; a reader who asked for less of it gets
  // none rather than a still frame of it.
  if (typeof win.matchMedia === 'function' && win.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return { dispose() {} }
  }

  const style = sheets.mount({ role: 'near', text: NEAR_CSS })
  const ring = doc.createElement('div')
  ring.setAttribute('data-dct-near', '')
  ring.setAttribute('aria-hidden', 'true')
  doc.body.append(ring)

  /** The cached surfaces, as el/rect pairs, and when they were measured. */
  let targets = []
  let scannedAt = 0
  /** The surface the ring is drawn on now, so its radius is only read when it changes. */
  let current = null
  /** The pointer, or null once it has left. */
  let pointer = null
  let frame = 0
  let live = true

  function scan() {
    const found = []
    for (const el of doc.querySelectorAll(TARGET_SELECTOR)) {
      if (found.length >= MAX_TARGETS) break
      const rect = el.getBoundingClientRect()
      if (!acceptsSurface(rect, win.getComputedStyle(el).borderTopLeftRadius)) continue
      found.push({ el, rect })
    }
    targets = found
    scannedAt = Date.now()
  }

  /** The closest cached surface to the pointer, or null when none is cached. */
  function nearestTo() {
    let nearest = null
    let nearestDistance = Infinity
    for (const candidate of targets) {
      const distance = distanceToRect(candidate.rect, pointer.x, pointer.y)
      if (distance < nearestDistance) {
        nearestDistance = distance
        nearest = candidate
      }
    }
    return nearest === null ? null : { candidate: nearest, distance: nearestDistance }
  }

  function hide() {
    current = null
    if (ring.getAttribute('data-show') !== null) ring.removeAttribute('data-show')
  }

  function show(candidate, distance) {
    const { el, rect } = candidate
    if (current !== el) {
      current = el
      // One style resolution per surface change, never per frame: the radius belongs to
      // the surface, not to the pointer's position.
      ring.style.borderRadius = win.getComputedStyle(el).borderTopLeftRadius || '12px'
    }
    ring.style.left = rect.left + 'px'
    ring.style.top = rect.top + 'px'
    ring.style.width = rect.width + 'px'
    ring.style.height = rect.height + 'px'
    ring.style.setProperty('--dct-near-x', (pointer.x - rect.left) + 'px')
    ring.style.setProperty('--dct-near-y', (pointer.y - rect.top) + 'px')
    ring.style.opacity = String(proximity(distance) * NEAR_PEAK)
    ring.setAttribute('data-show', '')
  }

  function draw() {
    frame = 0
    if (!live || pointer === null) return
    if (!enabled()) {
      hide()
      return
    }
    const now = Date.now()
    if (targets.length === 0 || now - scannedAt > RESCAN_MS) scan()
    let nearest = nearestTo()
    // Nothing near: the surface the pointer is heading for may have been drawn after the
    // last scan, so one more look is worth it before the light goes out.
    if ((nearest === null || nearest.distance >= NEAR_RADIUS) && now - scannedAt > RESCAN_FLOOR_MS) {
      scan()
      nearest = nearestTo()
    }
    if (nearest === null || nearest.distance >= NEAR_RADIUS) {
      hide()
      return
    }
    show(nearest.candidate, nearest.distance)
  }

  function schedule() {
    if (frame !== 0) return
    frame = win.requestAnimationFrame(draw)
  }

  function onMove(event) {
    pointer = { x: event.clientX, y: event.clientY }
    schedule()
  }

  function onLeave() {
    pointer = null
    hide()
  }

  /** A cached rectangle is only true for the scroll position it was measured at. */
  function onScroll() {
    scannedAt = 0
    hide()
    schedule()
  }

  doc.addEventListener('pointermove', onMove, { passive: true })
  doc.addEventListener('pointerleave', onLeave, { passive: true })
  doc.addEventListener('scroll', onScroll, { capture: true, passive: true })
  win.addEventListener('resize', onScroll)
  win.addEventListener('blur', onLeave)

  return {
    dispose() {
      live = false
      doc.removeEventListener('pointermove', onMove)
      doc.removeEventListener('pointerleave', onLeave)
      doc.removeEventListener('scroll', onScroll, { capture: true })
      win.removeEventListener('resize', onScroll)
      win.removeEventListener('blur', onLeave)
      if (frame !== 0 && typeof win.cancelAnimationFrame === 'function') win.cancelAnimationFrame(frame)
      ring.remove()
      style.remove()
    },
  }
}

module.exports = { NEAR_RADIUS, NEAR_PEAK, NEAR_CSS, acceptsSurface, createNearRim, distanceToRect, proximity }
