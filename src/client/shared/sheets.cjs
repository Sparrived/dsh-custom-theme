/**
 * shared/sheets.cjs — the plugin's own stylesheets, mounted in one order.
 *
 * The cascade between this plugin's sheets used to be the order of the calls that made
 * them: the theme's sheet, then the page's, then the running label's, then whatever an
 * appearance, branding or heatmap feature appended when it was built. That works only
 * while every feature is built in one pass at `apply`. A row switched on from the
 * plugins page is built *later*, so its sheet lands after every sheet that mounted
 * before it, and a rule that had to lose to another now wins — silently, because no
 * test can see a cascade the page never drew.
 *
 * This module is the fix, taken from `dsh-claude-style` (MIT, © Nwflower): its client
 * manifests give every sheet a `rank`, and the engine mounts them in rank order rather
 * than in call order. The ranks below encode the order this plugin already shipped in,
 * so nothing repaints differently today — the difference is that a late mount lands
 * where its rank says, whatever ran when.
 *
 * Only the plugin's own sheets go through the rack. The backgrounds' per-paint layer
 * sheet stays out of it: the paint pass writes and rewrites that one on every zone
 * change, so it has no single seat to keep.
 */

/** The mount order of the plugin's sheets, lowest first. */
const SHEET_RANK = Object.freeze({
  appearance: 10,
  theme: 20,
  page: 30,
  branding: 40,
  working: 50,
  'focus-ring': 60,
  near: 65,
  heatmap: 70,
  pet: 80,
})

/**
 * Build the rack one half mounts its sheets through.
 * @param document - The page's document.
 * @returns `{ mount, release }`.
 */
function createSheetRack(document) {
  /** Mounted sheets, in rank order, as `{ rank, element }`. */
  const mounted = []

  /** Drop the sheets a feature took back on its own; they are no longer rank positions. */
  function prune() {
    for (let at = mounted.length - 1; at >= 0; at--) {
      if (mounted[at].element.isConnected === false) mounted.splice(at, 1)
    }
  }

  /**
   * Mount one sheet, or point the one already standing under that role at new text.
   *
   * A role is mounted once: a second mount writes the element it already has, which is
   * what a feature whose choices changed needs, and keeps the rank of the first.
   *
   * The sheet is *appended*, never inserted: this half does not insert into the head
   * among nodes it does not own (see the guard in `test/client.test.mjs`). Rank order is
   * kept instead by putting the sheets ranked above this one back in behind it, so the
   * tail of the head reads as the rack's own order — which is the only order its rules
   * are written against.
   * @param options - `role` names the sheet, `rank` defaults to {@link SHEET_RANK},
   *   `text` is its stylesheet.
   * @returns The `<style>` element, so later writes can reach it.
   */
  function mount({ role, rank = SHEET_RANK[role] ?? 100, text = '' }) {
    const standing = mounted.find((entry) => entry.element.dataset.role === role)
    if (standing !== undefined) {
      standing.element.textContent = text
      return standing.element
    }
    const element = document.createElement('style')
    element.dataset.plugin = 'dsh-custom-theme'
    element.dataset.role = role
    element.textContent = text
    prune()
    const above = mounted.findIndex((entry) => entry.rank > rank)
    const seat = above === -1 ? mounted.length : above
    mounted.splice(seat, 0, { rank, element })
    document.head.append(element)
    for (let index = seat + 1; index < mounted.length; index++) document.head.append(mounted[index].element)
    return element
  }

  /** Take every mounted sheet away, highest rank first. */
  function release() {
    while (mounted.length > 0) mounted.pop().element.remove()
  }

  return { mount, release }
}

module.exports = { SHEET_RANK, createSheetRack }
