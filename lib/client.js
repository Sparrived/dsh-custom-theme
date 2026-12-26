/**
 * dsh-custom-theme — browser half. GENERATED FILE, DO NOT EDIT.
 *
 * Built from the CommonJS modules under `src/client` by `npm run build:client`.
 * The repository holds both, and `npm test` fails when they drift apart: edit
 * the module that owns the code, then rebuild, rather than editing this file.
 *
 * The shell runs this script to register one lazy factory, and running it does
 * nothing else: every module body below runs at materialization, not at load.
 */

window.__ModuleLoader__.load({
  id: "dsh-custom-theme",
  factory(require) {
    /** Module bodies, keyed by id. A body runs once, at first require. */
    const bodies = Object.create(null)
    /** What each materialized module exported, keyed by id. */
    const loaded = Object.create(null)

    /**
     * Resolve a request against the module that made it.
     * @param from - Id of the requesting module.
     * @param request - A relative request.
     * @returns The resolved module id.
     */
    function resolve(from, request) {
      const segments = `${from.slice(0, from.lastIndexOf("/"))}/${request}`.split("/")
      const parts = []
      for (const segment of segments) {
        if (segment === "" || segment === ".") continue
        if (segment === "..") parts.pop()
        else parts.push(segment)
      }
      return `./${parts.join("/")}`
    }

    /**
     * Materialize one module: run its body once, then hand back its exports.
     * @param id - Resolved module id.
     * @param from - Id of the module that asked, for the failure message.
     * @returns The module's exports.
     */
    function load(id, from) {
      if (id in loaded) return loaded[id]
      const body = bodies[id]
      if (body === undefined) {
        throw new Error(`dsh-custom-theme: no client module ${id} (required from ${from})`)
      }
      const module = { exports: {} }
      loaded[id] = module.exports
      body(module, module.exports, (request) => {
        if (request.startsWith(".")) return load(resolve(id, request), id)
        return require(request)
      })
      loaded[id] = module.exports
      return module.exports
    }

    /** appearance/constants.cjs */
    bodies["./appearance/constants.cjs"   ] = function (module, exports, require) {
  /**
   * appearance/constants.cjs — the appearance choices: line spacing and the stored payload.
   */

  /** localStorage key holding the conversation-stream choices. */
  const APPEARANCE_KEY = 'dsh-custom-theme.appearance'
  /** Extra line spacing the user may add, in px, on top of the shell's line height. */
  const LINE_GAP_MIN = -4
  const LINE_GAP_MAX = 8
  const LINE_GAPS = Array.from({ length: LINE_GAP_MAX - LINE_GAP_MIN + 1 }, (_, index) => LINE_GAP_MIN + index)

  /** Read the saved line-spacing choice, clamped to what the runtime accepts. */
  function readSavedAppearance() {
    let raw = {}
    try {
      const parsed = JSON.parse(localStorage.getItem(APPEARANCE_KEY) ?? '{}')
      if (parsed !== null && typeof parsed === 'object') raw = parsed
    } catch {
      // A corrupt entry falls back to the shell's own rendering.
    }
    const validNumber = (val) => (typeof val === 'number' && Number.isFinite(val)) || (typeof val === 'string' && val.trim() !== '' && Number.isFinite(Number(val)))
    const gap = validNumber(raw.lineGap) ? Number(raw.lineGap) : NaN
    return {
      lineGap: Number.isFinite(gap) ? Math.min(LINE_GAP_MAX, Math.max(LINE_GAP_MIN, Math.round(gap))) : 0,
    }
  }

  module.exports = { APPEARANCE_KEY, LINE_GAP_MIN, LINE_GAP_MAX, LINE_GAPS, readSavedAppearance }
    }

    /** appearance/index.cjs */
    bodies["./appearance/index.cjs"       ] = function (module, exports, require) {
  /**
   * appearance/index.cjs — the line-gap sheet.
   */

  module.exports = function (deps) {
    const { sheets } = deps
    /**
     * Stylesheet carrying the conversation-stream choices.
     *
     * The shell derives every content line height from `--dsh-content-font-delta` on
     * `body`, so the extra spacing has to be declared on the same element: a value
     * inherited from `:root` loses to the shell's own `body` rule.
     */
    const appearanceStyle = sheets.mount({ role: 'appearance' })

  /**
   * Declare the line-spacing override, or withdraw it once it is back at the
   * shell's default.
   * @param settings - Choices from {@link readSavedAppearance}.
   */
  function applyAppearance(settings) {
    // The shell derives every content line height from this delta, so adding to
    // it keeps the whole stream in step instead of pinning one absolute height.
    // Raised specificity, not source order: the shell installs its own styles at
    // boot and may do so after this plugin runs, so an equal-specificity `body`
    // rule would lose to it depending on who ran last.
    appearanceStyle.textContent = settings.lineGap === 0
      ? ''
      : `html body {\n  --dsh-content-font-delta: calc(var(--dsh-content-font-size, 14px) - 14px + ${settings.lineGap}px);\n}`
  }

    return {
      applyAppearance,
      disposeStyle: () => appearanceStyle.remove(),
    }
  }
    }

    /** backgrounds/paint.cjs */
    bodies["./backgrounds/paint.cjs"      ] = function (module, exports, require) {
  /**
   * backgrounds/paint.cjs — painting the chosen pictures onto the zones, and keeping them painted.
   */

  /**
   * The grain laid over a painted picture.
   *
   * A blurred photograph composited over a flat fill is a long, soft gradient, and an
   * 8-bit gradient bands: the backdrop shows the steps as flat terraces, which reads as
   * a cheap print rather than as depth. One tile of fractal noise at a few percent, blended
   * `overlay`, breaks those steps up without lifting or tinting the picture, because
   * `overlay` leaves a mid-grey pixel alone and only pushes the slight deviations either
   * side of it. It also gives the backdrop the tooth that a flat fill has none of.
   *
   * How strong the grain is belongs to the theme, not to this file: the layer reads
   * `--dct-prism-grain` and is inert wherever a theme does not declare it, so a picture
   * painted under a theme that never asked for grain is exactly what it was before.
   */
  const GRAIN_TILE =
    "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='128' height='128'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='128' height='128' filter='url(%23n)'/%3E%3C/svg%3E"

  module.exports = function (deps) {
    const { ctx } = deps

    const { readSavedBackgrounds } = require('./store.cjs')
    const { ZONES, ZONE_CHROME } = require('./zones.cjs')
    const { parseColor, withAlpha } = require('../shared/color.cjs')
    const { BACKGROUND_URL } = require('../shared/endpoints.cjs')

      /** Inline properties this plugin set on shell elements, for exact removal. */
      let zoneProperties = []

      /**
       * The colour each painted surface's panel fill is based on, for the current pass.
       *
       * Two zones can resolve to the same surface — the composer seat and the tool
       * column both sit inside the conversation column — and the second paint would
       * otherwise read the translucent fill the first one wrote as its basis and
       * compound the transparency. Reset per pass, alongside the removed overrides.
       */
      let zoneBases = new Map()

      /** Attributes this plugin set on shell elements, for exact removal. */
      let zoneAttributes = []

      /** Timer for the bounded retry that waits for the shell's zones to mount. */
      let zoneTimer = null

      /**
       * The surfaces the last pass painted.
       *
       * Kept because a later DOM change has to be judged against what was actually painted:
       * the global entry supplies a picture to zones that have none of their own, so the set
       * of painted zones is not the set of configured ones.
       */
      let paintedSurfaces = []

      /** The fill opacity written on each painted surface this pass, keyed by its element. */
      let paintedFills = new Map()

      /** The zone that painted each surface this pass, keyed by its element. */
      let paintedOwners = new Map()

      /** The picture each painted surface shows this pass, keyed by its element. */
      let paintedPictures = new Map()

      /**
       * The zone element each painted surface was resolved from, keyed by the surface.
       *
       * The observer cannot judge a mutation by the surface alone. A zone's own element is
       * often painted before the surface that belongs on it exists, and the shell can then
       * mount that surface without taking anything away: the picture stays on the zone's
       * element, behind the element that arrived, and only the zone says which is which.
       */
      let paintedAnchors = new Map()

      /** Watches for the shell replacing a painted surface; see {@link watchPaintedZones}. */
      let zoneObserver = null

      /**
       * The picture-layer stylesheet.
       *
       * A `::before` layer cannot be styled inline, so its declarations live here. Each
       * rule names the surface through the generated `data-dct-layer` attribute the
       * paint pass sets, which keeps two zones that land on one surface from having to
       * share a selector. The sheet is rebuilt on every pass and emptied on every
       * clear, so a zone with no picture leaves nothing behind.
       */
      /** Removal of that sheet, handed to the composition root's teardown. */
      let cleanupLayerStyle = () => {}
      const layerStyle = document.createElement('style')
      layerStyle.dataset.plugin = 'dsh-custom-theme'
      layerStyle.dataset.role = 'background-layer'
      cleanupLayerStyle = () => { layerStyle.remove() }
      document.head.append(layerStyle)

      /** The layer rules of the current pass, in zone order. */
      let layerRules = []

      /**
       * Serial number behind each layer's own `data-dct-layer` attribute.
       *
       * The rule cannot be keyed on `data-dct-zone`: two zones can resolve to the same
       * surface element (the composer seat sits inside the conversation column), and an
       * element carries one value of each attribute, so the first zone's rule would
       * stop matching as soon as the second zone overwrote the tag. A per-pass serial
       * gives every painted layer a selector that is unique by construction.
       */
      let layerSerial = 0

      /** Drop every layer rule; called at the start of each pass. */
      function clearLayerRules() {
        layerRules = []
        layerSerial = 0
        layerStyle.textContent = ''
      }

      /**
       * Record one zone's picture layer.
       *
       * The declaration block is what makes the picture its own layer rather than the
       * surface's `background-image`: only a separate box can carry the picture's own
       * alpha and a blur without fading or smearing the shell's text, which shares the
       * surface element. `z-index: -1` puts it under the shell's content, and
       * `inset: 0` sizes it to the surface, so the stack is panel fill → picture →
       * content.
       *
       * A spread picture is anchored to the viewport instead of to its own box, and that is
       * what makes the whole-window entry look like one picture. The shell's columns are
       * opaque, so the frame alone cannot be painted behind them and the picture has to go
       * on every zone; sized against each zone it would be cropped once per zone — a band per
       * column and per bar, each showing its own slice, which reads as a stack of pieces
       * rather than a background. `fixed` moves the positioning area to the viewport, so
       * every zone shows its own window onto the same picture and the seams disappear. A zone
       * with a picture of its own keeps the default: there the picture belongs to that zone,
       * and covering the zone is exactly what was asked for.
       * @param theLayer - The selector's unique identifier.
       * @param config - `name`, `opacity`, `size`, `position` and `blur` for the zone.
       * The grain is written alongside it as the layer's `::after`, because the grain belongs
       * to the picture, not to the zone: a zone with no picture gets no grain, and one whose
       * picture is skipped as a duplicate of the enclosing zone's gets none either.
       * @param spread - True when the picture comes from the whole-window entry and is being
       * spread over a zone that has none of its own.
       */
      function addLayerRule(theLayer, config, spread) {
        layerRules.push(`[data-dct-layer="${theLayer}"]::before {
  content: "";
  position: absolute;
  inset: 0;
  z-index: -1;
  pointer-events: none;
  background-image: url("${BACKGROUND_URL(config.name)}");
  background-repeat: no-repeat;
  background-size: ${config.size};
  background-position: ${config.position};
  ${spread ? 'background-attachment: fixed;' : ''}
  ${config.blur > 0 ? `filter: blur(${config.blur}px);` : ''}
  opacity: ${Math.round(config.opacity * 1000) / 1000};
}`)
        // The grain rides its own layer, one step above the picture: the picture's blur is a
        // filter on its own box, so grain sharing that box would be blurred into a wash. Both
        // layers sit at `z-index: -1` inside the surface's isolation, so the paint order is the
        // document order — picture first, grain over it, the shell's content over both.
        layerRules.push(`[data-dct-layer="${theLayer}"]::after {
  content: "";
  position: absolute;
  inset: 0;
  z-index: -1;
  pointer-events: none;
  background-image: url("${GRAIN_TILE}");
  background-repeat: repeat;
  background-size: 128px 128px;
  opacity: var(--dct-prism-grain, 0);
  mix-blend-mode: overlay;
}`)
      }

      /**
       * Paint a flat zone's picture into the element's own background.
       *
       * A flat zone's element is one the shell renders its own popovers in — the conversation
       * header, whose job list escapes to the root stacking context to clear the transcript —
       * so it must not become a stacking context. The `::before` layer a normal zone gets
       * needs one; an element's own background does not, because a background is painted
       * under its content by definition. The picture therefore goes there, over the panel
       * fill and under the header's buttons, labels and popovers.
       *
       * The layer's two settings are spelled out differently. A background layer has no alpha
       * of its own, so the picture's strength becomes a wash of the fill's own colour laid
       * over it: the fill keeps `panelOpacity` of the basis, and washing the picture with the
       * rest of the basis leaves `opacity` of the picture showing over that colour. A blur
       * has no such form — a background layer carries no filter — so it is left to the zone's
       * other surfaces, and a picture chosen for this zone alone paints sharp.
       * @param surface - The painted element.
       * @param config - `name`, `opacity`, `size` and `position` for the zone.
       * @param color - The fill's basis, already parsed.
       * A flat zone carries no grain. Its picture has to ride the element's own background,
       * and a background layer cannot be scaled by a theme token — the grain's strength would
       * have to be baked in here, where the theme that wants it is not known.
       * @param spread - True when the picture is the whole-window one, spread over this zone.
       */
      function paintFlatPicture(surface, config, color, spread) {
        const strength = Math.round(config.opacity * 1000) / 1000
        const wash = withAlpha(color, 1 - strength)
        setZoneProperty(surface, 'background-image', `linear-gradient(${wash}, ${wash}), url("${BACKGROUND_URL(config.name)}")`)
        setZoneProperty(surface, 'background-repeat', 'no-repeat, no-repeat')
        // The wash covers the element; the picture is sized and placed as the user asked.
        setZoneProperty(surface, 'background-size', `100% 100%, ${config.size}`)
        setZoneProperty(surface, 'background-position', `0 0, ${config.position}`)
        // Only a spread picture is anchored to the viewport; a zone's own picture is its own.
        // The spread never reaches a flat zone today — the pass leaves it to the surface behind —
        // so this stays as what the layer would have done had it been the one carrying it.
        if (spread) setZoneProperty(surface, 'background-attachment', 'fixed, fixed')
      }

      /**
       * Take the shell's own rules and fades out of the way of a painted zone.
       *
       * The rules go into the same per-pass sheet as the pictures, so a zone that loses its
       * picture — or the next pass — puts the shell's chrome back with nothing left to undo.
       * @param zone - The zone being painted, from {@link ZONES}.
       */
      function addZoneChrome(zone) {
        const chrome = ZONE_CHROME[zone.id]
        if (chrome === undefined) return
        for (const entry of chrome) {
          const scope = entry.selector === '' ? zone.selector : `${zone.selector} ${entry.selector}`
          layerRules.push(`${scope} { ${entry.declarations} !important; }`)
        }
      }

      /** Publish the pass's layer rules as one sheet. */
      function flushLayerRules() {
        layerStyle.textContent = layerRules.join('\n')
      }

      /** Remove every inline property and attribute the previous application set. */
      function clearZoneProperties() {
        for (const { element, property } of zoneProperties) element.style.removeProperty(property)
        zoneProperties = []
        zoneBases = new Map()
        for (const { element, name } of zoneAttributes) element.removeAttribute(name)
        zoneAttributes = []
        paintedSurfaces = []
        paintedFills = new Map()
        paintedOwners = new Map()
        paintedPictures = new Map()
        paintedAnchors = new Map()
        clearLayerRules()
        if (zoneTimer !== null) {
          window.clearTimeout(zoneTimer)
          zoneTimer = null
        }
      }

      /** Set one inline property and remember it for {@link clearZoneProperties}. */
      function setZoneProperty(element, property, value) {
        element.style.setProperty(property, value, 'important')
        zoneProperties.push({ element, property })
      }

      /**
       * Find the element that actually paints a zone's visible surface.
       *
       * A zone is an outer layout box, and the shell paints the surface the user
       * sees from a descendant component root that covers that box completely. The
       * deepest such opaque descendant is the one to paint on; painting the outer
       * box would be hidden behind it.
       * @param anchor - The zone's outer element.
       * @returns The deepest opaque descendant covering `anchor`, else `anchor`.
       */
      function surfaceOf(anchor) {
        const anchorRect = anchor.getBoundingClientRect()
        const covers = (rect) => rect.width >= anchorRect.width - 1 && rect.height >= anchorRect.height - 1
          && rect.left <= anchorRect.left + 1 && rect.top <= anchorRect.top + 1
          && rect.right >= anchorRect.right - 1 && rect.bottom >= anchorRect.bottom - 1
        let best = { element: anchor, depth: -1 }
        let budget = 20000
        const walk = (element, depth) => {
          for (const child of element.children) {
            if (budget-- <= 0) return
            // The shell wraps its painted roots in zero-size or transparent boxes,
            // so the search descends through elements that do not cover the zone
            // themselves. Only a covering, opaque element can become the surface.
            if (covers(child.getBoundingClientRect())) {
              const color = parseColor(getComputedStyle(child).backgroundColor)
              if (color !== null && color.a > 0 && depth > best.depth) best = { element: child, depth }
            }
            walk(child, depth + 1)
          }
        }
        walk(anchor, 0)
        return best.element
      }

      /**
       * The colour a zone's panel fill is built from.
       *
       * Some anchors — the header, the composer seat, the dock column — have a
       * transparent background of their own and take their colour from an ancestor.
       * Building a fill from such a surface would leave the picture at full strength
       * whatever the fill is set to, so the nearest opaque ancestor supplies the
       * colour instead.
       * @param surface - The painted element.
       * @returns A colour string.
       */
      function tintBasis(surface) {
        const known = zoneBases.get(surface)
        if (known !== undefined) return known
        let fallback = null
        for (let node = surface; node !== null; node = node.parentElement) {
          const color = getComputedStyle(node).backgroundColor
          if (color === '' || color === 'transparent' || color === 'rgba(0, 0, 0, 0)') continue
          // A translucent colour is skipped rather than used: it is either the shell's
          // own panel fill or this plugin's own override from an earlier paint, and
          // neither is a stable basis for a fill. `rgb(...)` is opaque by definition.
          if (color.startsWith('rgb(') || color.endsWith(', 1)')) {
            zoneBases.set(surface, color)
            return color
          }
          if (fallback === null) fallback = color
        }
        const basis = fallback ?? 'rgb(0, 0, 0)'
        zoneBases.set(surface, basis)
        return basis
      }

      /**
       * The panel fill a nested zone needs to reach its configured opacity.
       *
       * Fills composite: an outer fill of `outer` under an inner one of `inner` leaves
       * `1 - (1 - outer)(1 - inner)` of whatever is behind them covered. Solving that for the
       * inner fill is what keeps a zone nested in another — the composer seat inside the
       * conversation column — at the opacity the user configured for it, instead of quietly
       * compounding the two into a near-black block.
       * @param target - The zone's configured fill opacity, 0–1.
       * @param outer - The opacity of the painted fill already covering it, 0–1.
       * @returns The opacity this surface's own fill should be written with.
       */
      function fillAlpha(target, outer) {
        if (outer <= 0) return target
        if (outer >= 1) return 0
        const alpha = 1 - (1 - target) / (1 - outer)
        return alpha < 0 ? 0 : alpha
      }

      /**
       * Paint one zone's picture.
       *
       * The surface element only keeps the two things the layer needs from it: the
       * panel fill, and a stacking context for the layer to sit in. The picture itself
       * goes on a `::before` layer, so the stack reads panel fill → picture → the
       * shell's own content.
       *
       * `isolation: isolate` is what makes that order hold. Without it the layer's
       * `z-index: -1` escapes to the nearest ancestor stacking context and can be
       * hidden behind a background that is painted there; with it, the layer is
       * confined to this surface, above its own background and below its content, and
       * no `z-index` is put on the surface itself, so the shell's own layering is left
       * alone. A `static` surface also needs `position: relative` for the layer to be
       * constrained by it.
       *
       * A `flat` zone — one whose element the shell renders its own popovers in — cannot
       * afford that context at all, so its picture is painted into the element's own
       * background instead; see {@link paintFlatPicture}.
       * @param anchor - The zone's outer element.
       * @param config - `name`, `opacity`, `panelOpacity`, `size`, `position` and
       * `blur` for the zone.
       * @param spread - True when the picture is the whole-window one, spread over this zone.
       */
      function paintZone(zone, anchor, config, spread) {
        const surface = surfaceOf(anchor)
        const basis = tintBasis(surface)
        const color = parseColor(basis)
        // A zone nested inside another painted zone — the composer seat sits inside the
        // conversation column — must not stack a second fill on the outer one: two 91%
        // fills composite to 99%, which reads as an opaque black block over the picture,
        // and it is the picture that a nested zone is changing the look of. So this zone
        // brings the fill the user configured for it, and nothing more.
        //
        // The `global` entry is the whole-window picture, painted on the frame and spread
        // over every zone precisely because the shell's columns are opaque: a layer on the
        // frame is behind those columns and invisible in all of them. It therefore never
        // counts as a fill already under a zone, or the spread would cancel itself out.
        const enclosing = paintedSurfaces.filter((element) => element !== surface
          && typeof element.contains === 'function' && element.contains(anchor)
          && paintedOwners.get(element) !== 'global')
        // The panel fill sits under the picture, so its own alpha is what decides how
        // much of the app backdrop shows through. Only an incomplete fill is written:
        // leaving the shell's own colour alone at 100% keeps whatever alpha it had.
        if (config.panelOpacity < 100) {
          const target = config.panelOpacity / 100
          const outer = enclosing.length === 0
            ? 0
            : Math.max(...enclosing.map((element) => paintedFills.get(element) ?? 0))
          const alpha = fillAlpha(target, outer)
          setZoneProperty(surface, 'background-color', withAlpha(color, alpha))
          paintedFills.set(surface, alpha)
        }
        // The layer escapes to the nearest ancestor stacking context unless this
        // surface becomes one, which would let an ancestor's background cover the
        // picture. `isolation` creates that context without adding a `z-index`, so the
        // shell's own layering is left exactly as it was.
        //
        // A flat zone is the exception, and needs no exception in the shell: its element is
        // one the shell renders popovers in, and a popover that escapes to the root stacking
        // context is trapped — and then painted over by the conversation — the moment this
        // element becomes a context of its own. Its picture goes on the background instead.
        if (zone.flat !== true) {
          setZoneProperty(surface, 'isolation', 'isolate')
          // An absolutely positioned layer is laid out against its nearest positioned
          // ancestor, so a static surface would let the picture escape the element it is
          // meant to fill. This only ever runs on a static surface: one that is already
          // positioned keeps the containing block its own descendants already use.
          if (getComputedStyle(surface).position === 'static') setZoneProperty(surface, 'position', 'relative')
        }
        // The colour the fill was built from, recorded so tooling and tests can read the
        // basis. `basis` was captured before the fill above overrode the element's own
        // computed colour, so what is recorded is the surface's real colour.
        surface.setAttribute('data-dct-tint', basis)
        zoneAttributes.push({ element: surface, name: 'data-dct-tint' })
        surface.setAttribute('data-dct-zone', config.zone)
        zoneAttributes.push({ element: surface, name: 'data-dct-zone' })
        // A nested zone only skips its own layer when the picture behind it is the very same
        // one — same image, same sizing, same strength, same anchoring — because then a
        // second copy would only read stronger than the user asked for. A nested zone with a
        // picture of its own keeps it: dropping it is how the whole-window entry once wiped
        // every zone's layer at once, since they are all nested in the frame.
        const picture = `${config.name}|${config.size}|${config.position}|${config.opacity}|${config.blur}|${spread ? 'fixed' : 'boxed'}`
        const covered = enclosing.some((element) => paintedPictures.get(element) === picture)
        if (!covered) {
          if (zone.flat === true) {
            paintFlatPicture(surface, config, color, spread)
          } else {
            const theLayer = String(++layerSerial)
            surface.setAttribute('data-dct-layer', theLayer)
            zoneAttributes.push({ element: surface, name: 'data-dct-layer' })
            addLayerRule(theLayer, config, spread)
          }
        }
        paintedPictures.set(surface, picture)
        addZoneChrome(zone)
        paintedOwners.set(surface, zone.id)
        paintedAnchors.set(surface, anchor)
        paintedSurfaces.push(surface)
      }

      /**
       * Whether a set of boxes together covers `anchor`.
       *
       * Sampled on a grid rather than compared edge by edge, because the shell's
       * boxes overlap arbitrarily.
       * @param anchor - The element to cover.
       * @param others - Candidate covering elements; `undefined` entries are skipped.
       * @returns True when every sampled point lies inside some box.
       */
      function fullyCovered(anchor, others) {
        const rect = anchor.getBoundingClientRect()
        const boxes = others.filter((element) => element !== undefined).map((element) => element.getBoundingClientRect())
        const steps = 8
        for (let column = 0; column <= steps; column++) {
          for (let row = 0; row <= steps; row++) {
            const x = rect.left + (rect.width * column) / steps
            const y = rect.top + (rect.height * row) / steps
            if (!boxes.some((box) => x >= box.left && x <= box.right && y >= box.top && y <= box.bottom)) return false
          }
        }
        return true
      }

      /**
       * Paint every configured zone.
       *
       * `global` paints the other zones as well, because the shell's columns cover
       * the frame completely and only their own surfaces are visible. A zone with
       * its own image is painted after the global one, so it wins.
       * @param settings - Per-zone settings from {@link readSavedBackgrounds}.
       * @returns Whether the shell's zone elements were found.
       */
      function applyBackgrounds(settings) {
        clearZoneProperties()
        const targets = new Map()
        for (const zone of ZONES) {
          const element = document.querySelector(zone.selector)
          if (element !== null) targets.set(zone.id, element)
        }
        const ordered = ZONES.filter((zone) => zone.id !== 'global')
        if (settings.global.name !== '') {
          const others = ordered.map((zone) => targets.get(zone.id))
          for (const zone of ZONES) {
            const anchor = targets.get(zone.id)
            if (anchor === undefined) continue
            // A zone with an image of its own is painted below, over the global one.
            if (zone.id !== 'global' && settings[zone.id].name !== '') continue
            // A flat zone takes the spread from the surface behind it. Its element is the
            // transparent header of the column below, so that column's own layer already shows
            // this picture at the strength and blur the user asked for, and the flat picture
            // could only add a second, sharp copy — the blur being exactly what a background
            // layer cannot carry.
            if (zone.flat === true) continue
            // The column fills are translucent, so painting a fully covered frame as
            // well would show the same picture twice and read stronger than configured.
            if (zone.id === 'global' && fullyCovered(anchor, others)) continue
            // The global entry supplies the picture, its alpha and its blur; how opaque
            // the panel fill stays is a property of the zone itself, so it is taken from
            // that zone's own entry even when the picture comes from the global one.
            paintZone(zone, anchor, { ...settings.global, panelOpacity: settings[zone.id].panelOpacity, zone: zone.id }, true)
          }
        }
        for (const zone of ordered) {
          const anchor = targets.get(zone.id)
          if (anchor === undefined || settings[zone.id].name === '') continue
          paintZone(zone, anchor, { ...settings[zone.id], zone: zone.id }, false)
        }
        // Only a zone the user actually configured can be reported missing; a warn
        // on every repaint would fire for everyone who never sets a background.
        for (const zone of ZONES) {
          if (settings[zone.id].name !== '' && !targets.has(zone.id)) {
            ctx.logger.warn('dsh-custom-theme: zone %s has an image but matched no element (%s)', zone.id, zone.selector)
          }
        }
        flushLayerRules()
        if (paintedSurfaces.length > 0) watchPaintedZones()
        else unwatchPaintedZones()
        return targets.size > 0
      }

      /**
       * Apply the backgrounds once the shell has rendered its zones.
       *
       * At boot the plugin can run before the shell mounts, so a bounded retry waits
       * for the zone elements instead of dropping the settings silently.
       * @param settings - Per-zone settings.
       * @param attempt - Retry counter; the wait gives up after roughly five seconds.
       */
      function applyBackgroundsWhenReady(settings, attempt = 0) {
        if (applyBackgrounds(settings)) return
        if (attempt >= 20) return
        zoneTimer = window.setTimeout(() => {
          zoneTimer = null
          applyBackgroundsWhenReady(settings, attempt + 1)
        }, 250)
      }

      /**
       * Watch for the shell replacing an element a picture was painted on.
       *
       * The shell rebuilds whole subtrees as the user moves around: opening a conversation
       * swaps the column, its header and the composer seat for new elements, and the markers
       * and inline properties the pass wrote go away with the old ones. Only the sidebar,
       * which is not rebuilt, keeps its picture — the conversation half goes bare until
       * something asks for a repaint.
       *
       * That repaint happens here, synchronously, and never on a timer: a MutationObserver
       * callback runs before the browser paints, so the replacement elements are painted in
       * the same frame the shell put them in and no bare column is ever shown. A debounce
       * used to sit here — 150 ms, to keep a running turn from repainting the app on every
       * mutation — and that delay was itself the flash: the new column existed, visibly
       * unpainted, until the timer fired. The check is now one identity test per painted
       * surface, which is cheap enough to run on every mutation.
       *
       * Only the child list is watched. The pass writes attributes and a stylesheet, never
       * nodes, so its own work cannot reach this and there is no repaint loop to guard
       * against; an attribute change could not detach a surface anyway.
       */
      function watchPaintedZones() {
        if (zoneObserver !== null || typeof window.MutationObserver === 'undefined') return
        zoneObserver = new window.MutationObserver((records) => {
          // No picture is on screen: there is nothing a mutation could have taken away, so
          // this returns before the per-record test below. A user with no wallpaper pays
          // nothing for a session switch, however many batches it produces.
          if (paintedSurfaces.length === 0) return
          // Nothing to do unless the shell actually took a painted element away, or put one
          // where a painted picture now sits behind it: a running turn adds nodes to the
          // transcript steadily, and the second test is what keeps that free.
          if (!paintedSurfaces.some((element) => !element.isConnected)
            && !mountedOverAPicture(records)) return
          // Read fresh rather than reused from the pass that painted last: a repaint is
          // triggered by the shell rebuilding, not by a settings change, so it belongs to no
          // one pass, and the store is where the current settings live between them.
          applyBackgroundsWhenReady(readSavedBackgrounds())
        })
        zoneObserver.observe(document.body, { childList: true, subtree: true })
      }

      /** Stop watching, because no picture is painted or the plugin is being torn down. */
      function unwatchPaintedZones() {
        if (zoneObserver !== null) {
          zoneObserver.disconnect()
          zoneObserver = null
        }
      }

      /**
       * Whether this mutation put an element where a painted picture now sits behind it.
       *
       * The shell mounts a zone's surface on its own schedule, and a pass can land in the gap.
       * The conversation column is the one that matters: the column is rendered a commit before
       * the panel that fills it, so a pass in between resolves the zone to the column itself and
       * paints the picture there. When the panel arrives it covers the picture, and it stays
       * covered — nothing the pass painted left the document, so the identity test in
       * {@link watchPaintedZones} cannot see it, and without this the zone is never looked at
       * again. That is the session switch that lost its background.
       *
       * An element the shell adds inside a zone, but outside the surface that zone's picture is
       * on, is exactly that shape: the element is new, it is in the zone, and the picture is not
       * on it. Nodes that arrive inside the painted surface are the shell's own content — a reply
       * streaming into a painted conversation is the common one — and they cannot change where
       * the picture is, so they stay off the repaint path.
       *
       * The whole-window entry is exempt: its anchor is the app frame, which holds every later
       * node in the window, so testing it would repaint the app on every reply.
       * @param records - The mutation records the observer was handed.
       * @returns True when a repaint is owed.
       */
      function mountedOverAPicture(records) {
        for (const record of records) {
          if (record === null || record === undefined) continue
          for (const node of record.addedNodes ?? []) {
            if (node === null || node === undefined || node.nodeType !== 1) continue
            for (const surface of paintedSurfaces) {
              if (paintedOwners.get(surface) === 'global') continue
              const anchor = paintedAnchors.get(surface)
              if (anchor === undefined || !anchor.contains(node)) continue
              // The picture is on the surface, so the shell's own content inside it is not
              // behind the picture and owes nothing. On a zone painted at its anchor the two
              // are the same element, and then any arrival inside the zone is above it.
              if (surface !== anchor && surface.contains(node)) continue
              return true
            }
          }
        }
        return false
      }

    return { applyBackgrounds, applyBackgroundsWhenReady, watchPaintedZones, unwatchPaintedZones, clearZoneProperties, setZoneProperty, mountedOverAPicture, disposeLayerStyle: () => cleanupLayerStyle() }
  }
    }

    /** backgrounds/store.cjs */
    bodies["./backgrounds/store.cjs"      ] = function (module, exports, require) {
  /**
   * backgrounds/store.cjs — the per-zone picture choice, as remembered between sessions.
   */
  const { BLUR_MAX, BLUR_MIN, OPACITY_MAX, OPACITY_MIN, POSITIONS, ZONES, defaultZoneConfig } = require('./zones.cjs')
  const { STORAGE_KEY_BACKGROUNDS } = require('../shared/keys.cjs')

  /** Read the per-zone background settings, dropping anything out of range. */
  function readSavedBackgrounds() {
    const settings = {}
    for (const zone of ZONES) settings[zone.id] = defaultZoneConfig(zone.id)
    try {
      const parsed = JSON.parse(window.localStorage.getItem(STORAGE_KEY_BACKGROUNDS) ?? 'null')
      if (parsed === null || typeof parsed !== 'object') return settings
      for (const zone of ZONES) {
        const stored = parsed[zone.id]
        if (stored === null || typeof stored !== 'object') continue
        const config = settings[zone.id]
        if (typeof stored.name === 'string') config.name = stored.name
        const opacity = Number(stored.opacity)
        if (Number.isFinite(opacity)) config.opacity = Math.min(OPACITY_MAX, Math.max(OPACITY_MIN, opacity))
        const panelOpacity = Number(stored.panelOpacity)
        if (Number.isFinite(panelOpacity)) {
          config.panelOpacity = Math.min(100, Math.max(0, panelOpacity))
        }
        const blur = Number(stored.blur)
        if (Number.isFinite(blur)) config.blur = Math.min(BLUR_MAX, Math.max(BLUR_MIN, Math.round(blur)))
        if (stored.size === 'cover' || stored.size === 'contain') config.size = stored.size
        if (POSITIONS.includes(stored.position)) config.position = stored.position
      }
    } catch {
      // A blocked or corrupt store means the defaults.
    }
    return settings
  }

  /** Persist the per-zone settings; an all-empty set removes the entry. */
  function writeSavedBackgrounds(settings) {
    try {
      if (ZONES.every((zone) => settings[zone.id].name === '')) {
        window.localStorage.removeItem(STORAGE_KEY_BACKGROUNDS)
      } else {
        window.localStorage.setItem(STORAGE_KEY_BACKGROUNDS, JSON.stringify(settings))
      }
    } catch {
      // A blocked storage backend is a supported state for this row.
    }
  }

  module.exports = { readSavedBackgrounds, writeSavedBackgrounds }
    }

    /** backgrounds/zones.cjs */
    bodies["./backgrounds/zones.cjs"      ] = function (module, exports, require) {
  /**
   * backgrounds/zones.cjs — the zone model: which surfaces a picture can be painted onto.
   */
  /**
   * Zones a background image can be painted on, and the shell element each one
   * targets.
   *
   * The shell's class names are CSS-module hashes (`BynINW_sidebarCol`), so these
   * match the author-chosen suffix instead of a build-specific hash. `global`
   * targets the app frame, which is the element that already paints the base
   * surface. Verified against the shell at the time of writing; a rename in a
   * later shell build leaves the zone inert rather than breaking the card.
   */
  const ZONES = [
    { id: 'global', labelKey: 'zoneGlobal', selector: '[class*="_frame"]' },
    // The window bar is the shell's conversation header — a real `<header>`, the one carrying
    // the session's title, its tabs and its header actions — and the shell renders the
    // popovers those actions open inside it: the background-jobs list carries `z-index: 100`,
    // and every element between it and the root is left unstacked, so it floats over the
    // conversation by escaping to the root stacking context. A surface that becomes a stacking
    // context traps it under the conversation's own positioned content, which is how the jobs
    // panel ends up behind the transcript.
    //
    // `flat` is how this zone keeps its picture without that context: the picture rides on the
    // element's own background instead of a `::before` layer, and a background is painted under
    // its element's content by definition, so nothing has to be isolated. Two things follow.
    // The whole-window picture is not spread onto this zone at all — the header is transparent,
    // so the conversation column behind it already shows that picture at the strength and blur
    // the user asked for, and a second copy here would be the one sharp picture in a blurred
    // window. And a picture chosen for the bar alone cannot carry the zone's blur, because a
    // background layer has no filter of its own.
    { id: 'windowbar', labelKey: 'zoneWindowbar', selector: 'header', flat: true },
    { id: 'sidebar', labelKey: 'zoneSidebar', selector: '[class*="_sidebarCol"]' },
    { id: 'conversation', labelKey: 'zoneConversation', selector: '[class*="_centerCol"]' },
    { id: 'composer', labelKey: 'zoneComposer', selector: '[data-composer-seat]' },
    { id: 'dock', labelKey: 'zoneDock', selector: '[data-rightbar-col]' },
  ]

  /** `background-position` keywords offered per zone. */
  const POSITIONS = ['center', 'top', 'bottom', 'left', 'right']

  /**
   * The shell's own chrome that a picture would otherwise be cut across by.
   *
   * Each zone lists the selectors inside it — or, with `''`, the zone's own element — whose
   * rule or fade has to step aside while that zone carries a picture. They are named as
   * tightly as the shell allows: `[class*="_header"]` on its own also matches the header of
   * every code card, terminal block and question panel inside a reply, so the conversation's
   * own header is named as the one that holds a title row.
   *
   * The declarations are written `!important` because the shell's rule has the same
   * specificity and may well come later in the document.
   */
  const ZONE_CHROME = {
    // The column's own 0.5px rule against the conversation, and the list's bottom fade.
    sidebar: [
      { selector: '', declarations: 'border-color: transparent' },
      { selector: '[class*="_treeBody"] > [class*="_fade"]', declarations: 'background-image: none' },
    ],
    // The column's own rule, the header's rule, and the composer seat's mask.
    //
    // The shell's sticky composer seat paints a dark linear gradient over the transcript so
    // scrolling messages do not show through the input box. Over a custom background picture,
    // that gradient reads as an opaque dark block. Clearing the gradient alone would let the
    // transcript slide underneath the floating composer card; instead, the seat is pinned to
    // the bottom of the conversation body, the scroll container is offset above it by
    // `--dsh-composer-height`, and the bottom-follow button and turn rail are aligned to match.
    conversation: [
      { selector: '', declarations: 'border-color: transparent' },
      { selector: '[class*="_header"]:has([class*="_titleRow"])', declarations: 'border-color: transparent' },
      { selector: ':is([class*="_body"], [class*="_embeddedBody"])', declarations: 'position: relative' },
      { selector: '[class*="_composerSeat"]', declarations: 'background: none; background-image: none' },
      { selector: ':is([data-phase=active], [data-content-phase=active]) [class*="_composerSeat"]', declarations: 'position: absolute; bottom: 0; left: 0; right: 0; background: none; background-image: none' },
      { selector: ':is([data-phase=active], [data-content-phase=active]) [class*="_composerSeat"]:has([data-trigger-menu])', declarations: 'z-index: 9' },
      { selector: ':is([data-phase=active], [data-content-phase=active]) [class*="_scrollBody"]', declarations: 'position: static; margin-bottom: var(--dsh-composer-height, 140px)' },
      { selector: '[data-conversation-scroll] [class*="_toBottomSlot"]', declarations: 'bottom: 16px' },
      { selector: '[data-conversation-scroll] [class*="_frame"]:has([class*="_scroller"])', declarations: '--turn-rail-band: var(--dsh-conversation-viewport-height, 100dvh)' },
    ],
    composer: [
      { selector: '', declarations: 'background: none; background-image: none' },
    ],
  }

  /** Locale key for one of {@link POSITIONS}. */
  const positionKey = (position) => `pos${position.charAt(0).toUpperCase()}${position.slice(1)}`

  /**
   * Picture-alpha bounds.
   *
   * Deeptop caps this well below 1 so a picture can never obscure the shell's own
   * surfaces; the same cap is kept here.
   */
  const OPACITY_MIN = 0.05
  const OPACITY_MAX = 0.45

  /**
   * Picture-blur bounds, in px.
   *
   * Deeptop's range: 0 (the default) leaves the picture sharp, 16 is its ceiling.
   */
  const BLUR_MIN = 0
  const BLUR_MAX = 16

  /**
   * How opaque each zone's own panel fill stays, as a percentage.
   *
   * Deeptop's per-zone defaults: only the whole-app frame is fully opaque, so the
   * app backdrop shows faintly through the panels. Bounded to 0–100.
   */
  const PANEL_OPACITY = {
    global: 100,
    windowbar: 94,
    sidebar: 92,
    conversation: 91,
    composer: 91,
    dock: 92,
  }

  /** Defaults for one zone, matching the Deeptop background model. */
  function defaultZoneConfig(zone) {
    return {
      name: '',
      opacity: 0.18,
      panelOpacity: PANEL_OPACITY[zone] ?? 100,
      blur: 0,
      size: 'cover',
      position: 'center',
    }
  }

  module.exports = { ZONES, POSITIONS, ZONE_CHROME, positionKey, OPACITY_MIN, OPACITY_MAX, BLUR_MIN, BLUR_MAX, PANEL_OPACITY, defaultZoneConfig }
    }

    /** branding/constants.cjs */
    bodies["./branding/constants.cjs"     ] = function (module, exports, require) {
  /**
   * branding/constants.cjs — the two customizable regions, the fields, and the sheet they emit.
   *
   * Everything here is pure: what a stored choice may contain, what the shipped
   * state is, and the stylesheet text one set of choices produces.
   */

  /**
   * Longest custom wording accepted, in characters.
   *
   * The two regions this feature touches are a wordmark and a headline; a value
   * longer than this is a paste accident, and the row would draw it as one clipped
   * line either way.
   */
  const TEXT_MAX = 200

  /** Longest image address accepted, in characters — a data URL included. */
  const URL_MAX = 2048

  /** Longest custom stylesheet accepted, per box, in characters. */
  const CSS_MAX = 20000

  /**
   * The shipped state: every field empty, which leaves each surface exactly as the
   * shell draws it. An empty field is also how a row asks for the shell's own
   * occupant back, so there is no separate "enabled" switch to keep in step.
   */
  const BRANDING_DEFAULTS = {
    brandName: '',
    brandMark: '',
    heroHeadline: '',
    heroBadge: '',
    heroMark: '',
    cssBrand: '',
    cssHero: '',
    cssGlobal: '',
  }

  /** The fields of a stored choice, each with the cap it is held to. */
  const BRANDING_FIELDS = {
    brandName: TEXT_MAX,
    brandMark: URL_MAX,
    heroHeadline: TEXT_MAX,
    heroBadge: TEXT_MAX,
    heroMark: URL_MAX,
    cssBrand: CSS_MAX,
    cssHero: CSS_MAX,
    cssGlobal: CSS_MAX,
  }

  /**
   * The regions a stylesheet can name, and the shell element each one resolves to.
   *
   * The shell's class names are CSS-module hashes (`_2H3hWW_brandIdentity`), so each
   * pattern matches the author-chosen suffix instead of a build-specific hash — the
   * same trade the background zones make. One rule holds the element the user
   * highlighted: the brand block beside the collapse control, and the hero headline row
   * with the preview badge inside it.
   *
   * The hero row is reached *from* its badge rather than by a class of its own. The
   * conversation bundle carries a second `_headline` — the context meter's popup — and
   * a rule that landed on that one instead would dress an element the user never meant.
   * The badge is rendered unconditionally inside the row, so walking up from it is both
   * simpler and narrower than matching a name two elements share.
   *
   * These are stamped as attributes rather than used as selectors: `data-dct-brand`
   * survives a shell rebuild that renames the hash, and a rule the user wrote against
   * it keeps working. A rename in a later shell build only leaves the hook unstamped.
   */
  const REGIONS = [
    { id: 'brand', attribute: 'data-dct-brand', selector: '[class*="_brandIdentity"]' },
    { id: 'heroBadge', attribute: 'data-dct-hero-badge', selector: '[class*="_previewBadge"]' },
    { id: 'hero', attribute: 'data-dct-hero', selector: '[class*="_previewBadge"]', ascendTo: '[class*="_headline"]' },
  ]

  /**
   * The element that reports which view the conversation is showing.
   *
   * The hero exists only while that element says so, and the attribute is what makes
   * the region pass affordable: while a session is streaming, a pass reads this one
   * attribute instead of asking the document for a headline that is not there.
   */
  const PHASE_SELECTOR = '[data-phase]'

  /** The phrase the phase element carries while the empty-session hero is up. */
  const HERO_PHASE = 'hero'

  /**
   * The rules the parts this plugin renders need of their own.
   *
   * The shell's seat supplies the type: the sidebar name sits inside the shell's own
   * `brandName` span and the hero mark inside its `headline` row, so only what those
   * rows do not already say is declared here — an image that keeps its ratio, and a
   * name long enough to need clipping.
   */
  const BRANDING_BASE_CSS = `.dct-brand-text {
  letter-spacing: 0.04em;
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.dct-brand-img,
.dct-hero-img {
  display: block;
  object-fit: contain;
}`

  /**
   * One stored value, as a string held to its cap.
   *
   * Whitespace is kept as written, because the card edits these strings one keystroke
   * at a time: a value trimmed on the way through would swallow the space between two
   * words as the user types it. A value that is nothing but whitespace is the empty
   * value, which is how the card asks for the shell's own surface back.
   * @param value - Whatever the store held for the field.
   * @param cap - Longest value accepted.
   * @returns The field's value, empty when the store held something else.
   */
  function brandingField(value, cap) {
    if (typeof value !== 'string' || value.trim() === '') return ''
    return value.length > cap ? value.slice(0, cap) : value
  }

  /**
   * The stored form of a candidate choice: every field a string, each held to its cap.
   * @param raw - The parsed entry, or anything else the store held.
   * @returns A complete choice set.
   */
  function normalizeBranding(raw) {
    const source = raw !== null && typeof raw === 'object' ? raw : {}
    const next = {}
    for (const field of Object.keys(BRANDING_FIELDS)) next[field] = brandingField(source[field], BRANDING_FIELDS[field])
    return next
  }

  /** Whether a choice set asks for anything at all. */
  function brandingIsDefault(settings) {
    return Object.keys(BRANDING_FIELDS).every((field) => settings[field] === '')
  }

  /**
   * One labelled block of the sheet, or nothing when its box is empty.
   * @param label - Where the block's rules land, for the reader of the sheet.
   * @param text - The rules the user wrote.
   * @returns The block, ready to concatenate.
   */
  function cssBlock(label, text) {
    return text === '' ? '' : `/* ${label} */\n${text}`
  }

  /**
   * The stylesheet one choice set produces.
   *
   * The three boxes are emitted verbatim and in a fixed order — the two regions, then
   * the page — so a rule may address a region directly, address the hook stamped on
   * it, or reach anything else in the shell. Nothing is scoped on the user's behalf:
   * a stylesheet that only wanted one region can name it, and one that wants to move
   * the composer can do that too.
   * @param settings - A choice set from {@link normalizeBranding}.
   * @returns The sheet's text.
   */
  function brandingCss(settings) {
    return [
      BRANDING_BASE_CSS,
      cssBlock('dsh-custom-theme / sidebar brand', settings.cssBrand),
      cssBlock('dsh-custom-theme / hero', settings.cssHero),
      cssBlock('dsh-custom-theme / page', settings.cssGlobal),
    ].filter((block) => block !== '').join('\n')
  }

  module.exports = {
    TEXT_MAX,
    URL_MAX,
    CSS_MAX,
    BRANDING_DEFAULTS,
    BRANDING_FIELDS,
    REGIONS,
    PHASE_SELECTOR,
    HERO_PHASE,
    BRANDING_BASE_CSS,
    brandingField,
    normalizeBranding,
    brandingIsDefault,
    brandingCss,
  }
    }

    /** branding/index.cjs */
    bodies["./branding/index.cjs"         ] = function (module, exports, require) {
  /**
   * branding/index.cjs — the branding feature: the sheet, the wording, the seats and the hooks.
   */
  /**
   * The four things a branding choice reaches, and why they are four:
   *
   * - the hero's wording cannot be replaced at a seat (the shell declares none for it),
   *   so it goes through the shell's lookup;
   * - the three marks and the wordmark do have seats, so they are filled there;
   * - a custom stylesheet is just text, so it becomes this feature's own `<style>`;
   * - the region hooks are attributes on elements the shell owns, so a pass stamps them.
   *
   * The feature owns all four and hands the entry one `applyBranding`, which is what the
   * settings row calls with the choice it just drew.
   */
  const createBrandSlots = require('./slots.cjs')
  const createHeroWording = require('./locale.cjs')
  const createRegionTags = require('./tags.cjs')
  const { brandingCss, normalizeBranding } = require('./constants.cjs')
  const { readSavedBranding, writeSavedBranding } = require('./store.cjs')

  /**
   * @param deps - `ctx` (the shell's context), `locale` (its dictionary service) and
   *   `sheets` (the mount rack the half's stylesheets stand in).
   * @returns `{ applyBranding, armWording, dispose }`.
   */
  module.exports = function (deps) {
    const { ctx, locale, sheets } = deps

    const sheet = sheets.mount({ role: 'branding' })

    /** The choices in force, read by every part of the feature through this closure. */
    let settings = readSavedBranding()

    const slots = createBrandSlots({ ctx })
    const wording = createHeroWording({
      locale,
      settings: () => settings,
      warn: (message) => ctx.logger.warn('%s', message),
    })
    const tags = createRegionTags()

    slots.bind()

    /** Draw the choices in force over the shell's own surfaces. */
    function sync() {
      sheet.textContent = brandingCss(settings)
      slots.sync(settings)
      wording.arm()
    }

    /**
     * Store one choice and put it to work.
     *
     * This is the whole surface the settings row needs: it hands over the choice it
     * just drew, and the sheet, the seats and the wording follow from it.
     * @param next - The complete choice set, as the row holds it.
     */
    function applyBranding(next) {
      settings = normalizeBranding(next)
      writeSavedBranding(settings)
      sync()
    }

    sync()
    tags.start()

    /** Undo everything this feature installed. */
    function dispose() {
      tags.stop()
      slots.dispose()
      wording.dispose()
      sheet.remove()
    }

    return {
      applyBranding,
      // The running-label effect re-installs its own lookup patch, which is the one event
      // that can drop the hero's wrapper; the entry asks for it again right afterwards.
      armWording: () => wording.arm(),
      dispose,
    }
  }
    }

    /** branding/locale.cjs */
    bodies["./branding/locale.cjs"        ] = function (module, exports, require) {
  /**
   * branding/locale.cjs — the hero's own two strings, reworded through the shell's lookup.
   */
  /**
   * The hero cannot be reworded at a seat of its own: the shell draws the headline
   * and its preview badge from the `conversation` dictionary inside its Hero shell,
   * and declares a slot for the mark beside them but none for the text. Every bound
   * `t` dispatches through `translate`, though, so replacing that one method reaches
   * the wording itself and leaves the row's layout, its type and its animated mark
   * exactly as shipped — the same route the running label takes.
   */
  const HERO_NS = 'conversation'

  /** The hero keys this feature rewords, and the choice each one reads. */
  const HERO_KEYS = {
    'hero.headline': 'heroHeadline',
    'hero.preview': 'heroBadge',
  }

  /**
   * Install the hero's wording, and keep it installed.
   *
   * Another feature patches the same lookup (the running-label effect), and either
   * may install over the other: when that one withdraws itself it restores the value
   * it captured, which can drop this wrapper out of the chain. So arming is a probe
   * rather than a state check — the shell's own lookup is asked what it would show,
   * and the wrapper is installed again whenever the answer is no longer the choice in
   * force. A wrapper that has been withdrawn but is still wrapped by something else
   * passes through, and drops itself the first time it is called and finds itself
   * outermost again.
   * @param deps - `locale` (the shell's service), `settings` (the live choices), and
   *   `warn` for a service that refuses the patch.
   * @returns `{ arm, dispose }`.
   */
  module.exports = function (deps) {
    const { locale, settings, warn } = deps

    /** The wrapper this feature holds, or null when it holds none. */
    let patched = null
    /** The lookup the wrapper was installed over; kept while the wrapper can still run. */
    let saved = null
    /** False once the wrapper is withdrawn, so it stops answering with a choice. */
    let enabled = false

    /**
     * The wording this feature wants for one lookup key.
     * @param ns - Dictionary namespace.
     * @param key - Dictionary key.
     * @returns The custom text, or null to leave the shipped wording alone.
     */
    function overrideFor(ns, key) {
      if (ns !== HERO_NS || !Object.prototype.hasOwnProperty.call(HERO_KEYS, key)) return null
      const text = settings()[HERO_KEYS[key]]
      return text === '' ? null : text
    }

    /**
     * The shell's own lookup, with the hero's wording swapped.
     * @param ns - Dictionary namespace.
     * @param key - Dictionary key.
     * @param params - Placeholder values, when the caller passes any.
     * @returns The shipped text everywhere but the two hero keys.
     */
    function wrapper(ns, key, params) {
      if (typeof saved !== 'function') return typeof key === 'string' ? key : ''
      if (!enabled) {
        // Withdrawn, but still wrapped by a patch installed later. It delegates, and takes
        // itself out of the chain as soon as it is the outermost lookup again.
        if (locale.translate === wrapper) locale.translate = saved
        return saved.call(this, ns, key, params)
      }
      const text = overrideFor(ns, key)
      return text === null ? saved.call(this, ns, key, params) : text
    }

    /**
     * Whether the shell's lookup already answers with the choice in force.
     * @returns Whether arming again would change nothing.
     */
    function live() {
      const choices = settings()
      const key = choices.heroHeadline !== '' ? 'hero.headline' : 'hero.preview'
      const wanted = choices[HERO_KEYS[key]]
      if (wanted === '') return true
      if (typeof locale?.bind !== 'function') return false
      try {
        return locale.bind(HERO_NS)(key) === wanted
      } catch {
        // A service that cannot answer the probe is one this feature cannot read; the
        // wrapper is installed anyway and the lookup decides.
        return false
      }
    }

    /** Forget the wrapper, without touching a lookup that something else now holds. */
    function release() {
      enabled = false
      patched = null
      saved = null
    }

    /** Put the wrapper into the lookup, over whatever is there now. */
    function install() {
      const original = locale?.translate
      if (typeof original !== 'function') {
        if (typeof warn === 'function') warn('dsh-custom-theme: the shell exposes no locale lookup; hero wording stays as shipped')
        return
      }
      saved = original
      enabled = true
      patched = wrapper
      try {
        // The service is a plain instance in the shipped shell, so the own property is the
        // whole patch. A service that refuses it — frozen, or holding the method on its
        // prototype — is the only case the second attempt exists for, and it is refused
        // outright when that prototype is `Object.prototype`: the honest reading there is
        // that this service cannot carry the patch, not that every object in the page can.
        locale.translate = wrapper
        if (locale.translate !== wrapper) {
          const prototype = Object.getPrototypeOf(locale)
          const patchable = prototype !== null && prototype !== Object.prototype
            && Object.prototype.hasOwnProperty.call(prototype, 'translate')
          if (!patchable) {
            release()
            if (typeof warn === 'function') warn('dsh-custom-theme: the shell refuses a locale lookup patch; hero wording stays as shipped')
            return
          }
          prototype.translate = wrapper
          if (locale.translate !== wrapper) release()
        }
      } catch {
        // A frozen or exotic service is a supported failure: the hero stays as shipped.
        release()
        if (typeof warn === 'function') warn('dsh-custom-theme: the shell refuses a locale lookup patch; hero wording stays as shipped')
      }
    }

    /**
     * Take the wrapper out of the lookup.
     *
     * When a patch installed later holds it, the wrapper is only disabled: restoring
     * the captured lookup there would cut that patch out of the chain instead. The
     * disabled wrapper delegates until it is outermost again, then removes itself.
     */
    function withdraw() {
      if (patched === null) return
      enabled = false
      if (locale.translate !== patched) return
      const restore = saved
      release()
      locale.translate = restore
    }

    /**
     * Point the lookup at the choices in force.
     *
     * Called on every settings change, and again after the running-label effect
     * re-installs its own patch, which is the one event that can drop this wrapper.
     */
    function arm() {
      const choices = settings()
      if (choices.heroHeadline === '' && choices.heroBadge === '') {
        withdraw()
        return
      }
      if (enabled && live()) return
      if (patched !== null) withdraw()
      install()
    }

    return { arm, dispose: withdraw }
  }
    }

    /** branding/row.cjs */
    bodies["./branding/row.cjs"           ] = function (module, exports, require) {
  /**
   * branding/row.cjs — the settings rows: what each region is replaced with, and its CSS.
   */
  const React = require('react')

  const { h } = require('../shared/element.cjs')
  const { icon: svgIcon } = require('../shared/icons.cjs')
  const { CSS_MAX, TEXT_MAX, URL_MAX } = require('./constants.cjs')

  /**
   * One labelled control of the card.
   * @param props - The wording, the value, and the change seat; `lines` above zero asks
   *   for a multi-line box, which is what the three stylesheets are edited in.
   * @returns The row.
   */
  function field(props) {
    const { id, title, hint, placeholder, value, maxLength, onChange, lines = 0 } = props
    const common = {
      className: lines > 0 ? `dct-area ${id}` : `dct-field ${id}`,
      value,
      maxLength,
      placeholder,
      'aria-label': title,
      spellCheck: false,
      onChange: (event) => onChange(event.target.value),
    }
    return h('div', { className: 'dct-row dct-sub' },
      h('div', { className: 'dct-text' },
        h('div', { className: 'dct-title' }, title),
        h('div', { className: 'dct-hint' }, hint)),
      h('div', { className: 'dct-control' },
        lines > 0
          ? h('textarea', { ...common, rows: lines })
          : h('input', { ...common, type: 'text' })))
  }

  /**
   * The branding card's body.
   *
   * Every control is a text box over one choice, and every choice applies as it is
   * typed: there is no save button, and clearing a box is how the shell's own wording,
   * mark or stylesheet comes back. The three stylesheet boxes are the escape hatch for
   * everything these rows do not name — hiding a region, moving it, animating it — and
   * they are injected as written, so the row's own hint only has to say what can be
   * named, not what may be written.
   * @param props - `t` (the page's translate seat), `value` (the choices in force) and
   *   `apply` (the seat the card calls with the whole choice set).
   * @returns The card body.
   */
  function BrandingRow({ t, value, apply }) {
    const set = (patch) => apply({ ...value, ...patch })
    return h('div', { className: 'dct-branding' },
      field({
        id: 'dct-brand-name',
        title: t('brandNameTitle'),
        hint: t('brandNameHint'),
        placeholder: t('brandNamePlaceholder'),
        value: value.brandName,
        maxLength: TEXT_MAX,
        onChange: (brandName) => set({ brandName }),
      }),
      field({
        id: 'dct-brand-mark',
        title: t('brandMarkTitle'),
        hint: t('brandMarkHint'),
        placeholder: t('brandMarkPlaceholder'),
        value: value.brandMark,
        maxLength: URL_MAX,
        onChange: (brandMark) => set({ brandMark }),
      }),
      field({
        id: 'dct-hero-headline',
        title: t('heroHeadlineTitle'),
        hint: t('heroHeadlineHint'),
        placeholder: t('heroHeadlinePlaceholder'),
        value: value.heroHeadline,
        maxLength: TEXT_MAX,
        onChange: (heroHeadline) => set({ heroHeadline }),
      }),
      field({
        id: 'dct-hero-badge',
        title: t('heroBadgeTitle'),
        hint: t('heroBadgeHint'),
        placeholder: t('heroBadgePlaceholder'),
        value: value.heroBadge,
        maxLength: TEXT_MAX,
        onChange: (heroBadge) => set({ heroBadge }),
      }),
      field({
        id: 'dct-hero-mark',
        title: t('heroMarkTitle'),
        hint: t('heroMarkHint'),
        placeholder: t('heroMarkPlaceholder'),
        value: value.heroMark,
        maxLength: URL_MAX,
        onChange: (heroMark) => set({ heroMark }),
      }),
      field({
        id: 'dct-css-brand',
        title: t('cssBrandTitle'),
        hint: t('cssBrandHint'),
        placeholder: t('cssPlaceholder'),
        value: value.cssBrand,
        maxLength: CSS_MAX,
        lines: 4,
        onChange: (cssBrand) => set({ cssBrand }),
      }),
      field({
        id: 'dct-css-hero',
        title: t('cssHeroTitle'),
        hint: t('cssHeroHint'),
        placeholder: t('cssPlaceholder'),
        value: value.cssHero,
        maxLength: CSS_MAX,
        lines: 4,
        onChange: (cssHero) => set({ cssHero }),
      }),
      field({
        id: 'dct-css-global',
        title: t('cssGlobalTitle'),
        hint: t('cssGlobalHint'),
        placeholder: t('cssPlaceholder'),
        value: value.cssGlobal,
        maxLength: CSS_MAX,
        lines: 6,
        onChange: (cssGlobal) => set({ cssGlobal }),
      }),
      h('div', { className: 'dct-detail-banner' },
        h('span', { className: 'dct-detail-icon', 'aria-hidden': true }, svgIcon('bulb')),
        h('span', null, t('brandHooksHint'))))
  }

  module.exports = { BrandingRow }
    }

    /** branding/slots.cjs */
    bodies["./branding/slots.cjs"         ] = function (module, exports, require) {
  /**
   * branding/slots.cjs — the seats the shell declares for its own marks, filled from the choices.
   */
  const React = require('react')

  const { h } = require('../shared/element.cjs')

  /**
   * The priority the overrides register at.
   *
   * A `single` seat renders its lowest-priority entry, and the shell's own brand
   * plugin occupies the sidebar's two at the default priority 0 — so an override has
   * to be negative to be seen, and one value is used everywhere so that two of this
   * feature's occupiers can never collide with each other.
   */
  const OVERRIDE_PRIORITY = -10

  /**
   * @param deps - `ctx`, for the slot registry and the logger.
   * @returns `{ bind, sync, dispose }`.
   */
  module.exports = function (deps) {
    const { ctx } = deps

    /** The choices in force; the views below re-render whenever this is replaced. */
    let current = null
    /** The views reading {@link current}. */
    const listeners = new Set()

    /** The store the shell's renderer subscribes to on behalf of the views. */
    const live = {
      subscribe(listener) {
        listeners.add(listener)
        return () => { listeners.delete(listener) }
      },
      get: () => current,
    }

    /** One choice, read the way a seat's occupant reads it. */
    function useChoices() {
      return React.useSyncExternalStore(live.subscribe, live.get, live.get)
    }

    /**
     * The image one of the marks is replaced with.
     * @param className - This plugin's own class for the image.
     * @param field - The choice holding the address.
     * @param attribute - The region hook the image carries.
     * @param fallbackSize - Pixels, for a seat that asked for none.
     * @returns The seat's component.
     */
    function markView(className, field, attribute, fallbackSize) {
      return function Mark({ size }) {
        const choices = useChoices()
        const address = choices?.[field] ?? ''
        if (address === '') return null
        const pixels = size ?? fallbackSize
        return h('img', {
          className,
          [attribute]: '',
          src: address,
          alt: '',
          width: pixels,
          height: pixels,
        })
      }
    }

    /** The sidebar's wordmark, as the wording the user configured. */
    function BrandName() {
      const choices = useChoices()
      const text = choices?.brandName ?? ''
      if (text === '') return null
      return h('span', { className: 'dct-brand-text', 'data-dct-brand-name': '' }, text)
    }

    /**
     * The seats this feature may occupy.
     *
     * Each is a `single` seat the shell declares for a mark of its own: the two in the
     * sidebar header, and the animated fish beside the hero headline. The address the
     * user configured is what fills it; an empty address leaves the shell's occupant.
     */
    const SEATS = [
      { name: 'sidebar.brand.mark', field: 'brandMark', component: markView('dct-brand-img', 'brandMark', 'data-dct-brand-mark', 24) },
      { name: 'sidebar.brand.name', field: 'brandName', component: BrandName },
      { name: 'conversation.hero.brand.mark', field: 'heroMark', component: markView('dct-hero-img', 'heroMark', 'data-dct-hero-mark', 34) },
    ]

    /** The seats the shell has declared; a seat not declared cannot be filled. */
    const declared = new Set()
    /** The live registration of each seat, by name. */
    const held = new Map()
    /** The shell's handles on the injections asked for, one per seat. */
    const stops = []

    /**
     * Give one seat back to the shell.
     * @param name - Seat name.
     */
    function release(name) {
      const dispose = held.get(name)
      if (dispose === undefined) return
      held.delete(name)
      try {
        dispose()
      } catch {
        // A seat torn down with its declaration needs no release.
      }
    }

    /**
     * Fill one seat with this feature's occupant.
     * @param seat - A seat from {@link SEATS}.
     */
    function register(seat) {
      if (held.has(seat.name)) return
      try {
        held.set(seat.name, ctx.slots.register({ name: seat.name, priority: OVERRIDE_PRIORITY }, seat.component))
      } catch (error) {
        // Another occupant at the same priority is the one way this throws, and a seat
        // someone else already shadows is a supported outcome: the shell's own mark stays.
        ctx.logger.warn('dsh-custom-theme: seat %s is taken at priority %d (%s)', seat.name, OVERRIDE_PRIORITY, error?.message ?? error)
      }
    }

    /** Ask the shell for every seat, and fill the ones already declared from the current choices. */
    function bind() {
      for (const seat of SEATS) {
        stops.push(ctx.slots.inject(seat.name, () => {
          declared.add(seat.name)
          if (current !== null && current[seat.field] !== '') register(seat)
          return () => {
            declared.delete(seat.name)
            release(seat.name)
          }
        }))
      }
    }

    /**
     * Point every seat at the choices in force.
     *
     * Occupiers are withdrawn before the new choices are published and filled after it,
     * in that order: an occupant left mounted while its field is empty renders nothing
     * at all, where the shell's own mark is what an empty field asks for. Once
     * published, an occupant that stays mounted re-renders in place, so typing an
     * address into the card does not reload the image on every keystroke.
     * @param next - A choice set from the store.
     */
    function sync(next) {
      for (const seat of SEATS) if (next[seat.field] === '') release(seat.name)
      current = next
      for (const listener of [...listeners]) listener()
      for (const seat of SEATS) if (next[seat.field] !== '' && declared.has(seat.name)) register(seat)
    }

    /** Take every occupant out, and stop listening for seats. */
    function dispose() {
      for (const stop of stops.splice(0, stops.length)) {
        try {
          stop()
        } catch {
          // The injection is already gone with the slot's declaration.
        }
      }
      for (const seat of SEATS) release(seat.name)
      declared.clear()
      listeners.clear()
      current = null
    }

    return { bind, sync, dispose }
  }
    }

    /** branding/store.cjs */
    bodies["./branding/store.cjs"         ] = function (module, exports, require) {
  /**
   * branding/store.cjs — the wording, marks and stylesheets, as remembered between sessions.
   */
  const { brandingIsDefault, normalizeBranding } = require('./constants.cjs')
  const { STORAGE_KEY_BRANDING } = require('../shared/keys.cjs')

  /** Read the stored choices; anything unreadable reads as the shipped state. */
  function readSavedBranding() {
    try {
      return normalizeBranding(JSON.parse(window.localStorage.getItem(STORAGE_KEY_BRANDING) ?? 'null'))
    } catch {
      // A blocked or corrupt store means the shell's own surfaces, as for every other row.
      return normalizeBranding(null)
    }
  }

  /** Persist the choices; a set that asks for nothing removes the entry instead. */
  function writeSavedBranding(settings) {
    const normalized = normalizeBranding(settings)
    try {
      if (brandingIsDefault(normalized)) window.localStorage.removeItem(STORAGE_KEY_BRANDING)
      else window.localStorage.setItem(STORAGE_KEY_BRANDING, JSON.stringify(normalized))
    } catch {
      // A blocked storage backend is a supported state for this row.
    }
  }

  module.exports = { readSavedBranding, writeSavedBranding }
    }

    /** branding/tags.cjs */
    bodies["./branding/tags.cjs"          ] = function (module, exports, require) {
  /**
   * branding/tags.cjs — the two regions, marked so a stylesheet can name them.
   */
  /**
   * The shell's class names are CSS-module hashes, so a stylesheet the user writes
   * against them goes stale the moment the shell is rebuilt. This pass stamps the
   * regions with `data-dct-*` attributes instead: stable names a rule can rely on,
   * and the hooks the settings card documents.
   *
   * The pass is built around one cheap read. The hero's two regions exist only while
   * the conversation is showing the empty-session hero, and that is decided by an
   * attribute on an element that outlives every session switch — so a pass during a
   * streaming reply reads that attribute and stops, instead of asking the document
   * for a headline that is not in it. Only an element that left the document, or a
   * phase that has just become the hero, costs a lookup.
   */
  const { HERO_PHASE, PHASE_SELECTOR, REGIONS } = require('./constants.cjs')

  /** The three regions, by name, in the order a pass resolves them. */
  const [BRAND, HERO_BADGE, HERO] = REGIONS

  /** How long to wait between attempts to find surfaces the shell has not mounted yet. */
  const RETRY_MS = 250
  /** How many attempts that wait allows before giving up, roughly five seconds. */
  const RETRY_LIMIT = 20

  /**
   * @returns `{ start, stop }`.
   */
  module.exports = function () {
    /** The element each region was last stamped on, by region id. */
    const stamped = new Map()
    /** The element reporting the conversation's phase, once found. */
    let phase = null
    /** The mutation observer, while the pass is watching. */
    let observer = null
    /** The pending retry timer, while the shell has yet to mount a region. */
    let retry = null
    /** Attempts made by {@link retry} so far. */
    let attempts = 0

    /**
     * Mark one region, if the shell has drawn it.
     *
     * A region may be reached through an element it always contains rather than by a
     * class of its own: the hero's row is found by walking up from its badge, because a
     * second element in the same bundle carries a `_headline` class too.
     * @param region - A region from {@link REGIONS}.
     * @returns Whether the region was found.
     */
    function stamp(region) {
      const anchor = document.querySelector(region.selector)
      const element = anchor === null || region.ascendTo === undefined
        ? anchor
        : anchor.closest(region.ascendTo)
      if (element === null) {
        stamped.delete(region.id)
        return false
      }
      element.setAttribute(region.attribute, '')
      stamped.set(region.id, element)
      return true
    }

    /**
     * Whether the empty-session hero is the view on screen.
     *
     * The phase element is not the hero itself: the shell keeps one element for the
     * whole conversation and switches the attribute on it, so this is a read rather
     * than a lookup on every pass.
     * @returns Whether the hero is up.
     */
    function heroShowing() {
      if (phase === null || !phase.isConnected) phase = document.querySelector(PHASE_SELECTOR)
      return phase !== null && phase.getAttribute('data-phase') === HERO_PHASE
    }

    /**
     * Mark every region that is on screen and not yet marked.
     *
     * Cheap by construction: each region is one identity test while the element it was
     * stamped on is still in the document, and the hero's two are not even asked for
     * unless the conversation says it is showing them.
     */
    function pass() {
      const brand = stamped.get('brand')
      if (brand === undefined || !brand.isConnected) stamp(BRAND)
      if (!heroShowing()) return
      const badge = stamped.get('heroBadge')
      if (badge === undefined || !badge.isConnected) stamp(HERO_BADGE)
      const hero = stamped.get('hero')
      if (hero === undefined || !hero.isConnected) stamp(HERO)
    }

    /** Whether both regions that always exist for a settled shell have been found. */
    function settled() {
      return stamped.has('brand') && phase !== null
    }

    /**
     * Keep looking for a shell that has not mounted its surfaces yet.
     *
     * The observer covers this in practice — a shell still drawing is a shell still
     * mutating — and this bounded retry covers the case it cannot: a page that settles
     * without another mutation after the one the plugin's own boot made.
     */
    function schedule() {
      if (retry !== null || attempts >= RETRY_LIMIT) return
      retry = window.setTimeout(() => {
        retry = null
        attempts += 1
        pass()
        if (!settled()) schedule()
      }, RETRY_MS)
    }

    /** Watch the shell's child lists, which is how a region leaves or arrives. */
    function watch() {
      if (observer !== null || typeof window.MutationObserver === 'undefined') return
      // A module can be loaded while the document has no body yet; the element is then the
      // only root there is, and the observer moves down to the body with the next load.
      const root = document.body ?? document.documentElement
      if (root === null || root === undefined) return
      // Child lists only: the pass writes attributes, never nodes, so its own work cannot
      // reach this callback and there is no pass loop to guard against.
      observer = new window.MutationObserver(() => { pass() })
      observer.observe(root, { childList: true, subtree: true })
    }

    /** Mark what is on screen, and keep marking it as the shell rebuilds. */
    function start() {
      pass()
      watch()
      if (!settled()) schedule()
    }

    /** Take the marks away, and stop watching. */
    function stop() {
      if (observer !== null) {
        observer.disconnect()
        observer = null
      }
      if (retry !== null) {
        window.clearTimeout(retry)
        retry = null
      }
      for (const region of REGIONS) {
        const element = stamped.get(region.id)
        if (element !== undefined) element.removeAttribute(region.attribute)
      }
      stamped.clear()
      phase = null
      attempts = 0
    }

    return { start, stop }
  }
    }

    /** effort/bridge.cjs */
    bodies["./effort/bridge.cjs"          ] = function (module, exports, require) {
  /**
   * effort/bridge.cjs — claiming the effort row, and giving every inline style back on release.
   */
  const { EFFORT_HOST_PART, ROW_PADDING_BLOCK } = require('./constants.cjs')
  const { findEffortRow, findEffortValueElement, findSeatEffort } = require('./dom-probe.cjs')

  /**
   * Watch the document and hang the slider's container in that row.
   *
   * @param options - `doc` and `win` are the host's; `anchor` returns this session's element
   *   in the composer; `active` says whether there is anything to draw; `onChange` receives
   *   the host record (or null) as the row is claimed and released; `seatLabels` returns
   *   every level name the collapsed seat might be showing.
   */
  function createEffortBridge(options) {
    const doc = options.doc
    const win = options.win
    const anchor = options.anchor
    const active = options.active
    const onChange = options.onChange
    const seatLabels = options.seatLabels
    if (!doc || typeof doc.createElement !== 'function') return null

    let current = null
    let seat = null
    let seatColor = ''
    let noticeEl = null
    let noticeFront = null
    let noticeBack = null
    // The value cell whose own text is currently invisible, so it can be given back.
    let hushedCell = null
    let observer = null
    let timer = null
    let disposed = false

    /** This session's composer: the shell's own marker, found upwards from the anchor. */
    function composerOf() {
      const node = anchor()
      if (!node) return null
      let el = node
      while (el && el.nodeType === 1) {
        if (typeof el.getAttribute === 'function' && el.getAttribute('data-composer-card') !== null) return el
        el = el.parentNode
      }
      return null
    }

    /**
     * The quota notice: the text this plugin draws over the row's value cell.
     *
     * An overlay, never a rewrite — the shell's own value text stays exactly as it rendered,
     * so nothing here can be mistaken for this plugin owning that text. The box is measured
     * from the value cell, and the cell's own text is hushed with a rule of ours while the
     * notice is up: that is what an overlay has to do to be readable, and it is the reason
     * nothing has to be painted behind it.
     */
    function dropNotice() {
      if (noticeEl !== null) {
        try {
          if (typeof noticeEl.remove === 'function') noticeEl.remove()
        } catch {
          // The shell may have emptied the row already.
        }
      }
      noticeEl = null
      noticeFront = null
      noticeBack = null
      hushCell(null, false)
    }

    /**
     * Make one value cell's own text invisible, or give it back.
     *
     * A class rather than an inline colour: the slider writes the cell's colour inline on
     * every pass, so only a rule of ours outranks it — and taking the class off hands the cell
     * back exactly as it was, whatever colour that happens to be.
     * @param element - The cell to hush, or `null` to give back the one that is hushed.
     * @param hushing - Whether its text should be invisible.
     */
    function hushCell(element, hushing) {
      const node = hushing ? element : (element ?? hushedCell)
      hushedCell = hushing ? node : null
      if (!node || typeof node !== 'object') return
      try {
        if (node.classList && typeof node.classList.toggle === 'function') {
          node.classList.toggle('ces-cell-hushed', hushing === true)
        }
      } catch {
        // A cell without a usable class list is simply left alone.
      }
    }

    /** Keep the notice exactly over the value cell, so the flip turns where the text is. */
    function placeNotice() {
      const row = current?.row
      const value = current?.value
      if (noticeEl === null || !row || !value) return
      try {
        if (typeof row.getBoundingClientRect !== 'function' || typeof value.getBoundingClientRect !== 'function') return
        const rowBox = row.getBoundingClientRect()
        const cellBox = value.getBoundingClientRect()
        noticeEl.style.top = `${Math.round(cellBox.top - rowBox.top)}px`
        noticeEl.style.height = `${Math.round(cellBox.height)}px`
        // Both edges, not just the right one: the box has to be the cell's own, because the
        // text inside it is aligned to that box's right edge — where the shell draws the value.
        noticeEl.style.left = `${Math.round(cellBox.left - rowBox.left)}px`
        noticeEl.style.width = `${Math.round(cellBox.width)}px`
      } catch {
        // A document without layout still gets the text, just not the exact box.
      }
    }

    /**
     * Put the notice back on the cell the row has now.
     *
     * The shell re-renders the value it shows whenever the level moves, and a row that is
     * re-rendered can hand back a different element for it: the cell that was hushed would
     * then be a cell nobody is looking at, and the new one would show its text through the
     * notice. Cheap enough to run on every pass the bridge already makes.
     */
    function refreshNotice() {
      if (noticeEl === null || current === null) return
      const value = findEffortValueElement(current.row)
      if (value !== null && value !== current.value) {
        hushCell(null, false)
        current = { ...current, value }
      }
      if (current.value !== null && current.value !== undefined) hushCell(current.value, true)
      placeNotice()
    }

    /**
     * Draw the notice, or clear it.
     *
     * `state` is `null` to clear, otherwise `{ front, back, color, flipped }`: the text shown
     * first, the text the flip lands on, and the colour both carry — the level's own.
     */
    function showNotice(state) {
      if (disposed || state === null || current === null) {
        dropNotice()
        return
      }
      if (noticeEl === null) {
        noticeEl = doc.createElement('div')
        noticeEl.className = 'ces-notice'
        noticeEl.setAttribute('data-ces-part', 'notice')
        // Decorative: the value cell right underneath already carries the level's name.
        noticeEl.setAttribute('aria-hidden', 'true')
        const inner = doc.createElement('span')
        inner.className = 'ces-notice__inner'
        noticeFront = doc.createElement('span')
        noticeFront.className = 'ces-notice__face'
        noticeBack = doc.createElement('span')
        noticeBack.className = 'ces-notice__face ces-notice__face--back'
        inner.appendChild(noticeFront)
        inner.appendChild(noticeBack)
        noticeEl.appendChild(inner)
        try {
          current.row.appendChild(noticeEl)
        } catch {
          dropNotice()
          return
        }
      }
      if (noticeFront.textContent !== state.front) noticeFront.textContent = state.front
      if (noticeBack.textContent !== state.back) noticeBack.textContent = state.back
      noticeEl.style.color = typeof state.color === 'string' ? state.color : ''
      noticeEl.setAttribute('data-flipped', state.flipped === true ? '1' : '0')
      // The shell's own text is hidden rather than covered, so nothing is painted behind the
      // notice and no two texts can ever read through each other mid-flip.
      hushCell(current.value, true)
      placeNotice()
    }

    // Block the shell's submenu without disabling the slider nested in its button.
    function blockSubmenu(event) {
      if (event.type === 'keydown' && !['Enter', ' ', 'ArrowRight'].includes(event.key)) return
      event.preventDefault()
      event.stopPropagation()
    }

    function detach() {
      if (current === null) return
      const { row, container, value, previous } = current
      row.removeEventListener('click', blockSubmenu)
      row.removeEventListener('keydown', blockSubmenu)
      dropNotice()
      try {
        // `.remove()` on the container this plugin appended itself: never a node React
        // rendered, and never a child-removal call into the shell's own tree — which is
        // exactly what broke 0.3.1's streaming fade.
        if (container && typeof container.remove === 'function') container.remove()
      } catch {
        // The shell may have unmounted the row already.
      }
      try {
        if (row?.style) {
          row.style.height = previous.height
          row.style.flexWrap = previous.flexWrap
          row.style.paddingTop = previous.paddingTop
          row.style.paddingBottom = previous.paddingBottom
          row.style.boxShadow = previous.boxShadow
          // Written so the quota notice has a box to sit in; the shell never set it.
          row.style.position = previous.position
        }
        // The value's colour is ours too, so it goes back with the rest.
        if (value?.style) value.style.color = previous.valueColor
      } catch {
        // A failed restore does not stop the shell's menu from working.
      }
      current = null
      onChange(null)
    }

    /** Put the collapsed seat's text back and forget it. */
    function releaseSeat() {
      if (seat === null) return
      try {
        if (seat.el?.style) seat.el.style.color = seat.previousColor
      } catch {
        // The element may already be gone.
      }
      seat = null
    }

    /**
     * Keep the collapsed seat's colour current.
     *
     * The element is re-found only when it is missing or was replaced by a re-render — the
     * text changing does not replace it — so a level change never flickers through a
     * restore-then-recolour.
     */
    function syncSeat() {
      const composer = composerOf()
      if (composer === null || active() !== true) {
        releaseSeat()
        return
      }
      if (seat !== null && seat.el && doc.documentElement?.contains(seat.el)) {
        // The shell clears inline styles on its own re-render; put ours back.
        if (seatColor && seat.el.style) seat.el.style.color = seatColor
        return
      }
      releaseSeat()
      const el = findSeatEffort(doc, composer, typeof seatLabels === 'function' ? seatLabels() : null)
      if (el === null || !el.style) return
      seat = { el, previousColor: el.style.color || '' }
      if (seatColor) el.style.color = seatColor
    }

    function scan() {
      if (disposed) return
      // The seat is independent of the row: one failing must not take the other down.
      try {
        syncSeat()
      } catch {
        // Nothing to report.
      }
      try {
        const composer = composerOf()
        if (composer === null || active() !== true) {
          detach()
          return
        }
        // Already hung and still in the document: nothing to do but keep the notice on the
        // cell the row has *now* — the shell re-renders that text while the notice is up.
        if (current !== null && current.row && doc.documentElement?.contains(current.row)) {
          refreshNotice()
          return
        }

        const row = findEffortRow(doc, composer)
        if (row === null) {
          detach()
          return
        }
        detach()
        // A row that already carries a copy of this slider keeps it. Two sliders stacked in
        // one row is worse than none, and the standalone reference plugin draws its own.
        if (typeof row.querySelector === 'function' && row.querySelector(`[data-ces-part="${EFFORT_HOST_PART}"]`) !== null) return

        const value = findEffortValueElement(row)
        const previous = {
          // Unset inline properties read as '' in a real document; keeping that (rather than
          // `undefined`) is what stops a restore from writing the literal string back.
          height: row.style.height || '',
          flexWrap: row.style.flexWrap || '',
          paddingTop: row.style.paddingTop || '',
          paddingBottom: row.style.paddingBottom || '',
          boxShadow: row.style.boxShadow || '',
          position: row.style.position || '',
          valueColor: value?.style ? value.style.color || '' : '',
        }
        // Taller, and wrapping: that is what lets the slider fall onto a second line and
        // take the row's full width. Relative, so the quota notice can be placed over the
        // value cell without moving anything else in the row.
        row.style.height = 'auto'
        row.style.flexWrap = 'wrap'
        row.style.position = 'relative'
        row.style.paddingTop = ROW_PADDING_BLOCK
        row.style.paddingBottom = ROW_PADDING_BLOCK

        const container = doc.createElement('div')
        container.className = 'ces-inline'
        container.setAttribute('data-ces-part', EFFORT_HOST_PART)
        row.appendChild(container)
        row.addEventListener('click', blockSubmenu)
        row.addEventListener('keydown', blockSubmenu)

        current = { row, container, value, previous }
        onChange(current)

        // The menu measures itself and then sits at a fixed position, so it has to measure
        // again now that the row is taller. A resize is the shell's own cue to do that.
        try {
          win.dispatchEvent(new win.Event('resize'))
        } catch {
          // A host without an Event constructor re-measures on its next state change.
        }
      } catch {
        try {
          detach()
        } catch {
          // Bottom of the barrel.
        }
      }
    }

    function start() {
      scan()
      const MutationObserverCtor = win?.MutationObserver ?? (typeof MutationObserver === 'function' ? MutationObserver : null)
      if (typeof MutationObserverCtor === 'function') {
        try {
          observer = new MutationObserverCtor(() => scan())
          observer.observe(doc.body || doc.documentElement, { childList: true, subtree: true })
          return
        } catch {
          observer = null
        }
      }
      // Without an observer, a slow poll does the same job for a page's worth of nothing.
      if (win && typeof win.setInterval === 'function') timer = win.setInterval(scan, 400)
    }

    return {
      scan,
      start,
      /** Draw or clear the quota notice over the row's value cell. */
      notice(state) {
        showNotice(state ?? null)
      },
      /** The colour the seat should carry; the bridge applies it whenever it grabs the span. */
      setSeatColor(color) {
        seatColor = typeof color === 'string' ? color : ''
        if (seat?.el?.style) {
          try {
            seat.el.style.color = seatColor
          } catch {
            // Nothing to report.
          }
        }
      },
      dispose() {
        disposed = true
        if (observer !== null) {
          try {
            observer.disconnect()
          } catch {
            // Nothing to report.
          }
          observer = null
        }
        if (timer !== null) {
          try {
            win.clearInterval(timer)
          } catch {
            // Nothing to report.
          }
          timer = null
        }
        releaseSeat()
        detach()
      },
      host() {
        return current
      },
    }
  }

  module.exports = { createEffortBridge }
    }

    /** effort/constants.cjs */
    bodies["./effort/constants.cjs"       ] = function (module, exports, require) {
  /**
   * effort/constants.cjs — the slider's geometry, colour, motion and slot.
   */
  /*
   * The reasoning-effort slider's geometry, colour and motion.
   *
   * These are declared **before** `PAGE_CSS` on purpose: the stylesheet interpolates
   * the three geometry constants, and a template literal that reads one before its
   * declaration bakes `undefinedpx` into the track's height — the track then collapses
   * to nothing on a real page while every assertion that reads the stylesheet still
   * passes. Keeping the constants above the sheet is what makes that impossible.
   *
   * The numbers themselves come from dsh-codex-effort-slider (MIT), whose slider this
   * control re-implements; the effects are meant to be indistinguishable from it, so
   * the constants are its constants and the class names below are its class names.
   */
  /** Track height in px. The knob is the same diameter as the track — a ball in a tube. */
  const TRACK_HEIGHT = 28
  const KNOB_SIZE = TRACK_HEIGHT
  /** Knob radius: the centre's travel is inset by this at both ends, so the circle is never clipped. */
  const KNOB_RADIUS = KNOB_SIZE / 2
  /** The extra block padding the effort row takes so the slider fits on its second line. */
  const ROW_PADDING_BLOCK = '10px'
  /**
   * How many painted drag frames pass between updates of the ambience behind the knob.
   *
   * The knob, the fill's edge and its colour are the pointer's own geometry. The rest of what the
   * position decides is a value rather than a motion: the energy that drives the track's glow and
   * the nebula's opacity, the field's density and speed, the stars' layer opacity. The stylesheet
   * already eases the glow and the opacities over 0.2s, so a step of ~18ms at 165Hz is inside the
   * easing — while re-rastering a blur radius, repainting the shell's own row and re-writing a
   * layer's opacity 165 times a second is work the frame the pointer needs is short of.
   */
  const AMBIENCE_FRAME_EVERY = 3
  /**
   * How finely the starfield's speed is stepped, as a number of steps from stopped to full speed.
   *
   * The field's speed is the animations' playback rate, and a rate is only worth writing when it
   * has moved far enough to be seen: at 24 steps the lit part of the track covers about twenty of
   * them, each a change of a few percent, which no eye reads as a step because the stars keep their
   * place across it. The slowest position (0.35×) lands on the fourth step, so the field never stops.
   */
  const STAR_RATE_STEPS = 24
  /** How long a commit may stay unacknowledged before the display rolls back, in ms. */
  const COMMIT_DEADLINE_MS = 10000
  /** Backoff for a directory that is not ready yet: about nine seconds in total. */
  const RETRY_DELAYS = [60, 240, 540, 960, 1500, 3000, 3000]
  /**
   * How long the quota notice stands before it flips to the level's own name, in ms.
   *
   * Long enough to be read at a glance, short enough that the value is back where the user
   * expects it before the eye returns to it.
   */
  const QUOTA_NOTICE_MS = 1000
  /**
   * The starfield's base crossing time in seconds, and each star's share of spread around it.
   *
   * The base is what the fastest position (`MAX_SPEED_FACTOR`) crosses in: the top level
   * takes 1.5s, the level that reads as 1× takes 3s, and the left end about 8.6s. ±8% keeps
   * "some stars a little quicker" without letting a fast star lap a slow one into a clump.
   */
  const STARFIELD_DURATION_MEAN = 1.5
  const STARFIELD_DURATION_SPREAD = 0.08
  /** The dimmest/smallest a star may be; 1 is the full 3px dot at full brightness. */
  const STARFIELD_MIN = 0.5
  /** The golden ratio, which spreads the stars' phases as a low-discrepancy sequence. */
  const GOLDEN_RATIO = 0.6180339887498949
  /** The fastest position factor, which the base crossing time is aligned to. */
  const MAX_SPEED_FACTOR = 2
  /** Reduced motion slows the stars by this factor rather than freezing them. */
  const REDUCED_MOTION_SLOWDOWN = 2.6
  /** Stars whose phases are neighbours must differ by this many height slots (1 slot = 4%). */
  const MIN_HEIGHT_SLOTS = 3
  /** Energy begins at the second stop and reaches full at the last one. */
  const ENERGY_START = 1 / 3
  const ENERGY_END = 2 / 3
  /** Blue → violet → deep violet. The first stop to the second stays blue. */
  const COLOR_BLUE = [77, 147, 248]
  const COLOR_VIOLET = [147, 51, 234]
  const COLOR_DEEP = [76, 29, 149]
  /**
   * The value text's own violet end.
   *
   * Text cannot follow the fill down into `COLOR_DEEP`, which is nearly invisible on a
   * dark surface, so it stops at this mid violet: about 4.2:1 on white and 4.0:1 on the
   * dark chrome, so both palettes stay readable.
   */
  const COLOR_TEXT_VIOLET = [139, 92, 246]
  /** DeepSeek ocean theme palette: base cyan-blue → luminous bioluminescent cyan → abyssal blue. */
  const COLOR_DEEPSEEK_BASE = [14, 165, 233]
  const COLOR_DEEPSEEK_CYAN = [56, 189, 248]
  const COLOR_DEEPSEEK_ABYSS = [3, 105, 161]
  const COLOR_DEEPSEEK_TEXT = [2, 132, 199]
  /** Google & Gemini quad-color theme palette: Google Blue #4285F4, Red #EA4335, Yellow #FBBC05, Green #34A853. */
  const COLOR_GOOGLE_BLUE = [66, 133, 244]
  const COLOR_GOOGLE_RED = [234, 67, 53]
  const COLOR_GOOGLE_YELLOW = [251, 188, 5]
  const COLOR_GOOGLE_GREEN = [52, 168, 83]
  const COLOR_GEMINI_BASE = COLOR_GOOGLE_BLUE
  const COLOR_GEMINI_YELLOW = COLOR_GOOGLE_YELLOW
  const COLOR_GEMINI_RED = COLOR_GOOGLE_RED
  const COLOR_GEMINI_TEXT = COLOR_GOOGLE_RED
  /*
   * The Claude theme is not a palette over the starfield: it is Claude thinking, drawn as a slider.
   *
   * The knob is the Claude spark, and the position is how far it has bloomed — a seed at Off, then
   * six rays, nine and all twelve, the way Claude Code's spinner opens ("· ✢ ✳ ✶ ✻ ✽"). The track is a
   * groove pressed into paper, the fill is clay, and the clay thinks out loud: Claude Code's
   * spinner words ride behind the knob. The top level is `ultrathink`, the CLI's magic word, and
   * it gets what the CLI gives it — the rainbow — on a fill that has darkened into a kiln.
   */
  /**
   * Claude clay palette. The fill runs from a pale wet clay at its start to the position's own
   * terracotta at the knob: the orange the Claude spark is drawn in (#D97757), its darker Crail
   * (#C15F3C), and an ember for the last stretch before the kiln takes over.
   *
   * The orange stands where the blue does, at the same contrast (3.1:1 on white). Crail is the value
   * text's end for the reason `COLOR_TEXT_VIOLET` exists: its luminance is that violet's to within
   * a thousandth, so it keeps the same 4.2:1 on white and 4.0:1 on the dark chrome.
   */
  const COLOR_CLAUDE_CLAY = [238, 184, 156]
  const COLOR_CLAUDE_BASE = [217, 119, 87]
  const COLOR_CLAUDE_CRAIL = [193, 95, 60]
  const COLOR_CLAUDE_EMBER = [160, 66, 36]
  const COLOR_CLAUDE_TEXT = COLOR_CLAUDE_CRAIL
  /**
   * `ultrathink`'s rainbow, as Claude Code paints the word: warm red round to orchid, soft enough
   * to sit on the kiln without shouting. The word flows through it, and the spark's rays take one
   * colour each.
   */
  const CLAUDE_RAINBOW = Object.freeze(['#eb5f57', '#f58b57', '#fac35f', '#91c882', '#82aadc', '#9b82c8', '#c882b4'])
  /**
   * The Claude spark the knob carries: twelve round-capped rays from one hub, each its own length
   * and a few degrees off the even spacing, which is what makes it read as drawn rather than as a
   * sun. Each ray is `[degrees clockwise from twelve o'clock, length]`, in the 24-unit box the
   * spark's `viewBox` is centred on.
   */
  const CLAUDE_SPARK_RAYS = Object.freeze([
    [0, 10.2], [32, 7.4], [58, 9.4], [91, 8.2], [121, 10], [148, 7.2],
    [182, 9.6], [211, 8], [239, 10.2], [270, 7.6], [301, 9.2], [329, 8.4],
  ])
  /**
   * The order the rays open in: the six long rays first, an asterisk (✶), then three of the short
   * ones between them, then the last three, which complete the spark.
   *
   * Six first, not four: a four-rayed knob reads as + or ×, and on a control those say "add" and
   * "close" — the spin passes through both.
   */
  const CLAUDE_SPARK_GROUPS = Object.freeze([
    Object.freeze([0, 2, 4, 6, 8, 10]),
    Object.freeze([1, 5, 9]),
    Object.freeze([3, 7, 11]),
  ])
  /**
   * The bloom at which each group starts to open, the lag between neighbouring rays of one group,
   * and the bloom one ray takes to open fully. Each group is complete by the stop that shows it:
   * the first by a third, the second by two thirds, the last by the end of the track.
   */
  const CLAUDE_GROUP_OPENS = Object.freeze([0.02, 0.36, 0.69])
  const CLAUDE_RAY_STAGGER = 0.02
  const CLAUDE_RAY_UNFURL = 0.2
  /**
   * A level that reasons at all keeps its first group open. A model whose levels start at "low"
   * puts that level at the left end of the track, and a seed there would say "off" about a level
   * that thinks.
   */
  const CLAUDE_BLOOM_FLOOR = 1 / 3
  /**
   * Claude Code's own spinner words, spelled as the CLI spells them, ellipsis and all. They stay in
   * English in both locales on purpose: they are the brand's voice, the way the ✻ is its mark.
   * A calm set for the lower half of the track, a deep set above it, and the magic word on top;
   * the set's name is also what the stylesheet keys it by.
   */
  const CLAUDE_VERBS = Object.freeze({
    calm: Object.freeze(['Musing…', 'Mulling…', 'Vibing…']),
    deep: Object.freeze(['Pondering…', 'Percolating…', 'Ruminating…']),
    ultra: Object.freeze(['ultrathink']),
  })
  /**
   * The room, in px, a set needs before it is shown at all: its widest word, measured in the
   * stack's italic, plus a hair. A word with less room than that would show only its tail — "ing…"
   * reads as a glitch, not as a word arriving — so the set waits for room instead. `ultrathink`
   * needs no entry: on the top level the clay spans the track.
   */
  const CLAUDE_VERB_ROOM = Object.freeze({ calm: 55, deep: 78 })
  /** Where on the track the calm words give way to the deep ones. */
  const CLAUDE_DEEP_FROM = 0.5
  /** The gap the words keep from the knob's edge, in px, so the last letter never runs under it. */
  const CLAUDE_VERB_GAP = 6
  /*
   * The MiniMax theme is a voiceprint: the track is the MiniMax mark's sound wave, laid out as bars.
   *
   * The mark is a single rounded line that rises and falls in tall loops and runs from magenta to
   * orange, so the bars run that gradient along the track. Their envelope is the name — a murmur at
   * the left end, full height at the right — which makes the knob a playhead: the further it is
   * pushed, the louder the voice it has already spoken. The knob carries five bars of its own, dots
   * on an off level and a full wave on the top one.
   *
   * What the top level adds is the rest of the palette. MiniMax is a multimodal company — speech,
   * music, video, image, text — and the Brand Book's cool pair is what the voice's halo blooms
   * into once it is loud: a warm core inside a violet-to-cyan aura, with pixels flying off it.
   */
  /** The mark's own gradient: magenta #E2167F → orange #FF623A. */
  const COLOR_MINIMAX_MAGENTA = [226, 22, 127]
  const COLOR_MINIMAX_ORANGE = [255, 98, 58]
  /** The Brand Book's cool pair, for the aura the loudest voice blooms: violet #7A27FF → cyan #38CDFF. */
  const COLOR_MINIMAX_VIOLET = [122, 39, 255]
  const COLOR_MINIMAX_CYAN = [56, 205, 255]
  /** The Brand Book's crimson #9A0010, which the foot of every spoken bar deepens towards. */
  const COLOR_MINIMAX_CRIMSON = [154, 0, 16]
  /**
   * The value text's own orange end.
   *
   * The mark's orange is 3.0:1 on white, which is fine for a bar and too little for text, so the
   * text stops at this deeper orange on the same line: 4.2:1 on white and 4.05:1 on the dark chrome.
   */
  const COLOR_MINIMAX_TEXT = [226, 64, 40]
  /** How many bars the voiceprint draws. The shell's track is about 225px wide, which spaces 36 bars at 6px. */
  const MINIMAX_BARS = 36
  /** The tallest bar, in px, and the shortest — a dot. The track is 28px tall, so the tallest keeps 5px clear. */
  const MINIMAX_BAR_MAX = 18
  const MINIMAX_BAR_MIN = 2
  /**
   * Where on the track the swell reaches full height, as a fraction of its length.
   *
   * Short of the end: at the top level the knob stands over the last 28px, and the loudest bars have
   * to be heard before it rather than under it.
   */
  const MINIMAX_PEAK_AT = 0.86
  /** The ripple's period in seconds, and the lag between neighbouring bars: one crest is about 29 bars long. */
  const MINIMAX_SPEAK_PERIOD = 1.6
  const MINIMAX_SPEAK_LAG = 0.055
  /** How far a bar dips at the bottom of the ripple, at full voice. */
  const MINIMAX_SPEAK_DIP = 0.34
  /** The aura's own ripple: slower than the voice's, so the two move against each other. */
  const MINIMAX_AURA_PERIOD = 2.4
  /** How many pixels fly off the voice. */
  const MINIMAX_SPARKS = 12
  /** The five bars the knob carries, as heights in px at full voice. */
  const MINIMAX_GLYPH = Object.freeze([7, 14, 10, 12, 5])
  /** The storage key and themes for slider visual styling: Codex starfield vs DeepSeek ocean whale vs Gemini four-color dot matrix vs Claude blooming spark vs MiniMax voiceprint. */
  const EFFORT_THEME_KEY = 'dsh-custom-theme.effort-theme'
  const EFFORT_THEME_DEFAULT = 'codex'
  const EFFORT_THEMES = Object.freeze(['codex', 'deepseek', 'gemini', 'claude', 'minimax'])

  /** Normalize an arbitrary theme string to a supported theme. */
  function normalizeEffortTheme(theme) {
    return EFFORT_THEMES.includes(theme) ? theme : EFFORT_THEME_DEFAULT
  }

  /** Read the stored slider theme, defaulting to 'codex'. */
  function readSavedEffortTheme() {
    try {
      if (typeof localStorage === 'undefined') return EFFORT_THEME_DEFAULT
      const value = localStorage.getItem(EFFORT_THEME_KEY)
      return normalizeEffortTheme(value)
    } catch {
      return EFFORT_THEME_DEFAULT
    }
  }

  /** Persist the slider theme and notify active sliders in real time. */
  function writeSavedEffortTheme(theme) {
    const normalized = normalizeEffortTheme(theme)
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(EFFORT_THEME_KEY, normalized)
      }
      if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
        window.dispatchEvent(new CustomEvent('dsh-effort-theme-change', { detail: normalized }))
      }
    } catch {
      // Storage sandboxed or unavailable
    }
  }
  /** The effort row's captions, as the shell spells them; the second one is the fallback. */
  const EFFORT_ROW_LABELS = ['推理等级', 'Effort']
  const EFFORT_SLOT = 'conversation.input.right'
  const EFFORT_ENTRY_ID = 'dsh-custom-theme-effort'
  const EFFORT_ENTRY_ORDER = 40
  /** The class the slider's own nodes carry, and the marker a foreign copy of it leaves. */
  const EFFORT_HOST_PART = 'host'

  module.exports = {
    TRACK_HEIGHT,
    KNOB_SIZE,
    KNOB_RADIUS,
    ROW_PADDING_BLOCK,
    AMBIENCE_FRAME_EVERY,
    STAR_RATE_STEPS,
    COMMIT_DEADLINE_MS,
    RETRY_DELAYS,
    QUOTA_NOTICE_MS,
    STARFIELD_DURATION_MEAN,
    STARFIELD_DURATION_SPREAD,
    STARFIELD_MIN,
    GOLDEN_RATIO,
    MAX_SPEED_FACTOR,
    REDUCED_MOTION_SLOWDOWN,
    MIN_HEIGHT_SLOTS,
    ENERGY_START,
    ENERGY_END,
    COLOR_BLUE,
    COLOR_VIOLET,
    COLOR_DEEP,
    COLOR_TEXT_VIOLET,
    COLOR_DEEPSEEK_BASE,
    COLOR_DEEPSEEK_CYAN,
    COLOR_DEEPSEEK_ABYSS,
    COLOR_DEEPSEEK_TEXT,
    COLOR_GOOGLE_BLUE,
    COLOR_GOOGLE_RED,
    COLOR_GOOGLE_YELLOW,
    COLOR_GOOGLE_GREEN,
    COLOR_GEMINI_BASE,
    COLOR_GEMINI_YELLOW,
    COLOR_GEMINI_RED,
    COLOR_GEMINI_TEXT,
    COLOR_CLAUDE_CLAY,
    COLOR_CLAUDE_BASE,
    COLOR_CLAUDE_CRAIL,
    COLOR_CLAUDE_EMBER,
    COLOR_CLAUDE_TEXT,
    CLAUDE_RAINBOW,
    CLAUDE_SPARK_RAYS,
    CLAUDE_SPARK_GROUPS,
    CLAUDE_GROUP_OPENS,
    CLAUDE_RAY_STAGGER,
    CLAUDE_RAY_UNFURL,
    CLAUDE_BLOOM_FLOOR,
    CLAUDE_VERBS,
    CLAUDE_VERB_ROOM,
    CLAUDE_DEEP_FROM,
    CLAUDE_VERB_GAP,
    COLOR_MINIMAX_MAGENTA,
    COLOR_MINIMAX_ORANGE,
    COLOR_MINIMAX_VIOLET,
    COLOR_MINIMAX_CYAN,
    COLOR_MINIMAX_CRIMSON,
    COLOR_MINIMAX_TEXT,
    MINIMAX_BARS,
    MINIMAX_BAR_MAX,
    MINIMAX_BAR_MIN,
    MINIMAX_PEAK_AT,
    MINIMAX_SPEAK_PERIOD,
    MINIMAX_SPEAK_LAG,
    MINIMAX_SPEAK_DIP,
    MINIMAX_AURA_PERIOD,
    MINIMAX_SPARKS,
    MINIMAX_GLYPH,
    EFFORT_THEME_KEY,
    EFFORT_THEME_DEFAULT,
    EFFORT_THEMES,
    normalizeEffortTheme,
    readSavedEffortTheme,
    writeSavedEffortTheme,
    EFFORT_ROW_LABELS,
    EFFORT_SLOT,
    EFFORT_ENTRY_ID,
    EFFORT_ENTRY_ORDER,
    EFFORT_HOST_PART,
  }
    }

    /** effort/directory-access.cjs */
    bodies["./effort/directory-access.cjs"] = function (module, exports, require) {
  /**
   * effort/directory-access.cjs — the session's model directory, read and written through the shell.
   */
  const { RETRY_DELAYS } = require('./constants.cjs')
  const { EMPTY_MODEL_SNAPSHOT } = require('./math.cjs')

  /**
   * One session's view of its model directory.
   *
   * `directoryFor(sessionId)` throws by design until a session's scope is bound, and the
   * directory itself can be rebuilt (a model generation change, a reconnect), so the
   * instance is resolved on every read rather than caught once and kept. A resolution that
   * fails backs off and retries; the subscription follows the instance.
   */
  function createEffortDirectoryAccess(ctx, sessionId, timers) {
    const listeners = new Set()
    let directory = null
    let unsubscribe = null
    let last = EMPTY_MODEL_SNAPSHOT
    let retryIndex = 0
    let retryTimer = null
    let closed = false
    let lastLoadAt = 0

    function notify() {
      for (const listener of [...listeners]) {
        try {
          listener()
        } catch {
          // One subscriber's failure is not the others' problem.
        }
      }
    }

    function scheduleRetry() {
      if (closed || retryTimer !== null || retryIndex >= RETRY_DELAYS.length) return
      const delay = RETRY_DELAYS[retryIndex]
      retryIndex += 1
      retryTimer = timers.set(() => {
        retryTimer = null
        // A retry that succeeds has to announce itself: the caller (React's store
        // subscription) is waiting for the store to exist.
        if (resolve() !== null) {
          notify()
          return
        }
        // Without this the self-healing chain dies at the first failed retry and the
        // control stays silently dead — the exact "one bad moment at startup becomes a
        // permanently broken control" failure this is here to prevent.
        scheduleRetry()
      }, delay)
    }

    /** Resolve the directory again; re-subscribe when the instance changed. */
    function resolve() {
      if (closed) return null
      let fresh = null
      try {
        fresh = ctx.modelDirectories.directoryFor(sessionId)
      } catch {
        fresh = null
      }
      if (!fresh?.store || typeof fresh.store.getSnapshot !== 'function') fresh = null
      if (fresh === directory) return directory
      if (unsubscribe !== null) {
        try {
          unsubscribe()
        } catch {
          // A failed unsubscribe does not stop the new subscription.
        }
        unsubscribe = null
      }
      directory = fresh
      if (directory !== null) {
        retryIndex = 0
        try {
          unsubscribe = typeof directory.store.subscribe === 'function' ? directory.store.subscribe(notify) : null
        } catch {
          unsubscribe = null
        }
        kickLoad()
      }
      return directory
    }

    /** Pull the directory once: without a load the store sits idle and serves no levels. */
    function kickLoad() {
      if (closed || directory === null || typeof directory.load !== 'function') return
      const now = Date.now()
      if (now - lastLoadAt < 400) return
      lastLoadAt = now
      const target = directory
      try {
        Promise.resolve(target.load()).catch(() => {
          // The reason is carried in the store's own error field.
        })
      } catch {
        // A synchronous throw is the store's to report as well.
      }
    }

    return {
      getSnapshot() {
        if (closed) return EMPTY_MODEL_SNAPSHOT
        if (directory === null) {
          resolve()
          if (directory === null) scheduleRetry()
        }
        if (directory !== null) {
          try {
            const value = directory.store.getSnapshot()
            if (value && typeof value === 'object') last = value
          } catch {
            // Keep the previous snapshot rather than breaking the render.
          }
        }
        return last
      },
      subscribe(listener) {
        if (closed) return () => {}
        listeners.add(listener)
        if (directory === null) {
          resolve()
          if (directory === null) scheduleRetry()
        }
        // StrictMode subscribes and unsubscribes twice; unsubscribing must not close the access.
        return () => {
          listeners.delete(listener)
        }
      },
      /** The directory to write through, resolved at the moment of the call. */
      directory() {
        const fresh = resolve()
        return fresh !== null ? fresh : directory
      },
      load: kickLoad,
      dispose() {
        closed = true
        listeners.clear()
        if (retryTimer !== null) {
          try {
            timers.clear(retryTimer)
          } catch {
            // Nothing to report.
          }
          retryTimer = null
        }
        if (unsubscribe !== null) {
          try {
            unsubscribe()
          } catch {
            // Nothing to report.
          }
          unsubscribe = null
        }
        directory = null
      },
    }
  }

  module.exports = { createEffortDirectoryAccess }
    }

    /** effort/dom-probe.cjs */
    bodies["./effort/dom-probe.cjs"       ] = function (module, exports, require) {
  /**
   * effort/dom-probe.cjs — finding the effort row, its value cell and its seat by semantics.
   */
  const { EFFORT_ROW_LABELS } = require('./constants.cjs')

  /** The slot the shell renders plugin-owned root-menu options in, after its own Model / Effort rows. */
  const MODEL_OPTIONS_SLOT = 'conversation.input.model.options'

  /* ── The menu row's DOM, read and dressed ─────────────────────────────────── */

  /** The first non-empty text a row carries. */
  function firstSpanText(row) {
    try {
      for (const span of row.querySelectorAll('span')) {
        if (typeof span.textContent === 'string' && span.textContent.length > 0) return span.textContent
      }
    } catch {
      // Falling through to the structural answer is the caller's business.
    }
    return ''
  }

  /**
   * The row's value text — the `cellValue` span holding "Max" / "High".
   *
   * The class is a hashed one, so a miss falls back to structure: the last span inside the
   * row that carries text (the value sits after the label and before the chevron). Only its
   * colour is ever written; the text itself belongs to the shell.
   */
  function findEffortValueElement(row) {
    if (!row || typeof row.querySelectorAll !== 'function') return null
    try {
      const byClass = row.querySelectorAll("span[class*='cellValue']")
      if (byClass.length > 0) return byClass[byClass.length - 1]
      let found = null
      for (const span of row.querySelectorAll('span')) {
        if (typeof span.textContent === 'string' && span.textContent.replace(/\s+/gu, '').length > 0) found = span
      }
      return found
    } catch {
      return null
    }
  }

  /**
   * The level's name on the collapsed seat (`DeepSeek-V41-Flash  High  ⌄`).
   *
   * That span's class is hashed and changes with the build, so it is found by *text*: what
   * the seat shows is a level's own name, which is the same datum this plugin reads from the
   * directory. All known names are matched, not just the current one — the shell has not
   * re-rendered the seat yet the instant a level changes, and matching only the new name
   * would let the colour slip for a frame. No known name means no match, and nothing else on
   * the seat is ever touched.
   */
  function findSeatEffort(doc, composer, expectedLabels) {
    if (!doc || !composer || typeof doc.querySelectorAll !== 'function') return null
    const list = typeof expectedLabels === 'string' ? [expectedLabels] : expectedLabels
    if (!Array.isArray(list)) return null
    const wanted = []
    for (const label of list) {
      const name = typeof label === 'string' ? label.replace(/\s+/gu, '') : ''
      if (name.length > 0 && !wanted.includes(name)) wanted.push(name)
    }
    if (wanted.length === 0) return null
    try {
      for (const seat of doc.querySelectorAll('button[aria-haspopup="menu"]')) {
        if (!composer.contains(seat)) continue
        for (const span of seat.querySelectorAll('span')) {
          const text = span.textContent
          if (typeof text === 'string' && wanted.includes(text.replace(/\s+/gu, ''))) return span
        }
      }
    } catch {
      return null
    }
    return null
  }

  /**
   * The open model menu's reasoning-effort row, in this session's own composer.
   *
   * The seat is the shell's own trigger (`aria-haspopup="menu"` and `aria-expanded="true"`),
   * the menu is what its `aria-controls` names, and the row is one of the two `menuitem`
   * buttons the shell itself draws. Rows a plugin adds through
   * `conversation.input.model.options` are `menuitem`s too and follow that pair inside the
   * slot's own element, so they are left out of the count; the sub-panes use
   * `menuitemradio`, so two shell rows *is* the root panel — and its second row is the
   * effort row whether or not the caption is recognised.
   */
  function findEffortRow(doc, composer) {
    if (!doc || !composer || typeof doc.querySelectorAll !== 'function') return null
    let seat = null
    for (const candidate of doc.querySelectorAll('button[aria-haspopup="menu"][aria-expanded="true"]')) {
      if (composer.contains(candidate)) {
        seat = candidate
        break
      }
    }
    if (seat === null) return null
    const menuId = typeof seat.getAttribute === 'function' ? seat.getAttribute('aria-controls') : null
    const menu = menuId && typeof doc.getElementById === 'function' ? doc.getElementById(menuId) : null
    if (!menu) return null
    const own = [...menu.querySelectorAll('button[role="menuitem"]')]
      .filter((item) => typeof item.closest !== 'function' || item.closest(`[data-slot="${MODEL_OPTIONS_SLOT}"]`) === null)
    if (own.length !== 2) return null
    for (const item of own) {
      if (EFFORT_ROW_LABELS.includes(firstSpanText(item))) return item
    }
    return own[1]
  }

  module.exports = { firstSpanText, findEffortValueElement, findSeatEffort, findEffortRow }
    }

    /** effort/entry.cjs */
    bodies["./effort/entry.cjs"           ] = function (module, exports, require) {
  /**
   * effort/entry.cjs — the slot entry the row registers, and the context a slot does not carry.
   */
  const { EffortSlider } = require('./slider.cjs')
  const { h } = require('../shared/element.cjs')

  /**
   * The slot entry: the control plus the context a slot does not carry.
   *
   * `ctx` has to be the scope that injected `modelDirectories` rather than the plugin's own
   * context — the control reads `ctx.modelDirectories.directoryFor` and nothing else, and the
   * plugin deliberately does not declare that service.
   */
  function effortSliderEntry(ctx) {
    return function EffortSliderEntry(props) {
      return h(EffortSlider, { ...props, __ctx: ctx })
    }
  }

  module.exports = { effortSliderEntry }
    }

    /** effort/math.cjs */
    bodies["./effort/math.cjs"            ] = function (module, exports, require) {
  /**
   * effort/math.cjs — the arithmetic behind the slider — pure, so the effect is testable.
   */
  const {
    COLOR_BLUE,
    COLOR_DEEP,
    COLOR_TEXT_VIOLET,
    COLOR_VIOLET,
    COLOR_DEEPSEEK_BASE,
    COLOR_DEEPSEEK_CYAN,
    COLOR_DEEPSEEK_ABYSS,
    COLOR_DEEPSEEK_TEXT,
    COLOR_GEMINI_BASE,
    COLOR_GEMINI_YELLOW,
    COLOR_GEMINI_RED,
    COLOR_GEMINI_TEXT,
    COLOR_CLAUDE_CLAY,
    COLOR_CLAUDE_BASE,
    COLOR_CLAUDE_CRAIL,
    COLOR_CLAUDE_EMBER,
    COLOR_CLAUDE_TEXT,
    CLAUDE_BLOOM_FLOOR,
    CLAUDE_DEEP_FROM,
    CLAUDE_GROUP_OPENS,
    CLAUDE_RAY_STAGGER,
    CLAUDE_RAY_UNFURL,
    CLAUDE_SPARK_GROUPS,
    CLAUDE_SPARK_RAYS,
    COLOR_MINIMAX_MAGENTA,
    COLOR_MINIMAX_ORANGE,
    COLOR_MINIMAX_VIOLET,
    COLOR_MINIMAX_CYAN,
    COLOR_MINIMAX_CRIMSON,
    COLOR_MINIMAX_TEXT,
    MINIMAX_BARS,
    MINIMAX_BAR_MAX,
    MINIMAX_BAR_MIN,
    MINIMAX_PEAK_AT,
    MINIMAX_SPEAK_PERIOD,
    MINIMAX_SPEAK_LAG,
    MINIMAX_SPEAK_DIP,
    MINIMAX_AURA_PERIOD,
    MINIMAX_SPARKS,
    ENERGY_END,
    ENERGY_START,
    GOLDEN_RATIO,
    KNOB_RADIUS,
    MAX_SPEED_FACTOR,
    MIN_HEIGHT_SLOTS,
    STAR_RATE_STEPS,
    STARFIELD_DURATION_MEAN,
    STARFIELD_DURATION_SPREAD,
    STARFIELD_MIN,
  } = require('./constants.cjs')
  const { mixColor, rgbOf } = require('../shared/color.cjs')

  const EMPTY_MODEL_SNAPSHOT = Object.freeze({
    current: null,
    groups: [],
    failures: [],
    status: 'idle',
    pending: null,
    error: null,
    retainedEffort: undefined,
  })

  /** The current model's entry in a directory snapshot, or null. */
  function modelOf(state) {
    const current = state?.current
    if (typeof current?.provider !== 'string' || typeof current?.model !== 'string') return null
    const groups = Array.isArray(state.groups) ? state.groups : []
    for (const group of groups) {
      if (group?.id !== current.provider) continue
      const models = Array.isArray(group.models) ? group.models : []
      for (const model of models) {
        if (model?.id === current.model) return model
      }
    }
    return null
  }

  /** The levels the current model actually serves, in the directory's own order. */
  function effortLevelsOf(state) {
    const model = modelOf(state)
    const efforts = Array.isArray(model?.reasoning?.efforts) ? model.reasoning.efforts : []
    const levels = []
    for (const effort of efforts) {
      if (typeof effort?.id !== 'string' || effort.id.length === 0) continue
      levels.push({
        id: effort.id,
        name: typeof effort.name === 'string' && effort.name.length > 0 ? effort.name : effort.id,
      })
    }
    return levels
  }

  /**
   * The level in force: the session's own choice, or the model's default when it has none —
   * the shell's `intended.reasoningEffort ?? reasoning.defaultEffort`, read the same way.
   */
  function effectiveEffortId(state) {
    const current = state?.current
    if (typeof current?.reasoningEffort === 'string' && current.reasoningEffort.length > 0) {
      return current.reasoningEffort
    }
    const fallback = modelOf(state)?.reasoning?.defaultEffort
    return typeof fallback === 'string' && fallback.length > 0 ? fallback : null
  }

  /** The index of a level id, or -1. */
  function indexOfLevel(levels, id) {
    if (typeof id !== 'string') return -1
    return levels.findIndex((level) => level.id === id)
  }

  /** Clamp to 0..1, NaN included. */
  function clamp01(value) {
    if (!(value > 0)) return 0
    return value > 1 ? 1 : value
  }

  /** A track position to the level it snaps to: the track is continuous, the levels are not. */
  function indexFromPct(pct, count) {
    if (count <= 1) return 0
    return Math.max(0, Math.min(count - 1, Math.round(clamp01(pct) * (count - 1))))
  }

  /** A level to its position on the track, so a tick and the knob share one geometry. */
  function pctFromIndex(index, count) {
    if (count <= 1) return 0
    return Math.max(0, Math.min(count - 1, index)) / (count - 1)
  }
  /**
   * The starfield, derived entirely from the index.
   *
   * 22 stars, no random numbers: the same render draws the same field, and every property
   * below can be asserted offline.
   *
   * Height and phase are dealt from **two unrelated** sequences on purpose. An earlier
   * version took both from `frac((i + 1) × φ)`, which sorted the stars into a diagonal —
   * "the further right, the higher" (a measured correlation of 0.999). Phase stays a
   * golden-ratio low-discrepancy sequence, so any prefix of it is still spread out, while
   * height is a deterministic *shuffle* of evenly spaced slots, and the salt is chosen so
   * that stars whose phases are neighbours — the ones that travel side by side — are at
   * least `MIN_HEIGHT_SLOTS` apart.
   */
  const EFFORT_STARS = (function buildEffortStars() {
    const count = 22
    const stars = []
    for (let i = 0; i < count; i += 1) stars.push({ y: 0, phase: ((i + 1) * GOLDEN_RATIO) % 1 })
    const byPhase = stars.map((_, i) => i).sort((a, b) => stars[a].phase - stars[b].phase)
    let slots = null
    for (let salt = 71; salt < 4000 && slots === null; salt += 1) {
      const candidate = stars.map((_, i) => i)
      candidate.sort((a, b) => {
        const ha = starHash01(a, salt)
        const hb = starHash01(b, salt)
        return ha === hb ? a - b : ha - hb
      })
      let ok = true
      for (let k = 1; k < count && ok; k += 1) {
        if (Math.abs(candidate[k] - candidate[k - 1]) < MIN_HEIGHT_SLOTS) ok = false
      }
      if (ok) slots = candidate
    }
    if (slots === null) {
      // A fallback that is still a permutation: a stride of 5 is coprime with 22.
      slots = stars.map((_, i) => (i * 5) % count)
    }
    for (let rank = 0; rank < count; rank += 1) stars[byPhase[rank]].y = 8 + (slots[rank] / (count - 1)) * 84
    return stars
  })()

  /** A deterministic pseudo-random number in [0, 1): no `Math.random`, so renders never jump. */
  function starHash01(index, salt) {
    const value = ((index + 1) * salt * 2654435761) % 4294967296
    return ((value >>> 8) % 1000) / 1000
  }

  /** Mix two `[r, g, b]` colours. */

  /** The position's own colour: blue until the second stop, then violet, then deep violet. */
  function fillColorFor(pct, theme = 'codex') {
    const t = clamp01(pct)
    if (theme === 'deepseek') {
      if (t <= ENERGY_START) return rgbOf(COLOR_DEEPSEEK_BASE)
      if (t <= ENERGY_END) return rgbOf(mixColor(COLOR_DEEPSEEK_BASE, COLOR_DEEPSEEK_CYAN, (t - ENERGY_START) / (ENERGY_END - ENERGY_START)))
      return rgbOf(mixColor(COLOR_DEEPSEEK_CYAN, COLOR_DEEPSEEK_ABYSS, (t - ENERGY_END) / (1 - ENERGY_END)))
    }
    if (theme === 'gemini') {
      if (t <= ENERGY_START) return rgbOf(COLOR_GEMINI_BASE)
      if (t <= ENERGY_END) return rgbOf(mixColor(COLOR_GEMINI_BASE, COLOR_GEMINI_YELLOW, (t - ENERGY_START) / (ENERGY_END - ENERGY_START)))
      return rgbOf(mixColor(COLOR_GEMINI_YELLOW, COLOR_GEMINI_RED, (t - ENERGY_END) / (1 - ENERGY_END)))
    }
    if (theme === 'claude') {
      if (t <= ENERGY_START) return rgbOf(COLOR_CLAUDE_BASE)
      if (t <= ENERGY_END) return rgbOf(mixColor(COLOR_CLAUDE_BASE, COLOR_CLAUDE_CRAIL, (t - ENERGY_START) / (ENERGY_END - ENERGY_START)))
      return rgbOf(mixColor(COLOR_CLAUDE_CRAIL, COLOR_CLAUDE_EMBER, (t - ENERGY_END) / (1 - ENERGY_END)))
    }
    if (t <= ENERGY_START) return rgbOf(COLOR_BLUE)
    if (t <= ENERGY_END) return rgbOf(mixColor(COLOR_BLUE, COLOR_VIOLET, (t - ENERGY_START) / (ENERGY_END - ENERGY_START)))
    return rgbOf(mixColor(COLOR_VIOLET, COLOR_DEEP, (t - ENERGY_END) / (1 - ENERGY_END)))
  }

  /** The fill's gradient: blue on the left (Claude: wet clay), the position's own colour at the knob. */
  function fillBackgroundFor(pct, theme = 'codex') {
    let start = rgbOf(COLOR_BLUE)
    if (theme === 'deepseek') start = rgbOf(COLOR_DEEPSEEK_BASE)
    else if (theme === 'gemini') start = rgbOf(COLOR_GEMINI_BASE)
    else if (theme === 'claude') start = rgbOf(COLOR_CLAUDE_CLAY)
    return `linear-gradient(90deg, ${start}, ${fillColorFor(pct, theme)})`
  }

  /**
   * Whether a level means "reasoning off".
   *
   * DeepSeek spells it id `off` and name `Off`, but the id belongs to the provider, so both
   * are checked, plus the spellings other providers use. An off level keeps the shell's own
   * grey: the caller writes an empty colour, which is what clears an inline colour.
   */
  function isOffLevel(level) {
    if (!level) return false
    return [level.id, level.name].some((candidate) => {
      if (typeof candidate !== 'string') return false
      const flat = candidate.replace(/\s+/gu, '').toLowerCase()
      return flat === 'off' || flat === 'none' || flat === '关闭' || flat === '无'
    })
  }

  /** The value text's colour for a position: blue → violet/cyan/gemini/crail, and nothing at all when off. */
  function valueColorFor(pct, level, theme = 'codex') {
    if (isOffLevel(level)) return ''
    if (theme === 'deepseek') {
      return rgbOf(mixColor(COLOR_DEEPSEEK_BASE, COLOR_DEEPSEEK_TEXT, energyFor(pct)))
    }
    if (theme === 'gemini') {
      return rgbOf(mixColor(COLOR_GEMINI_BASE, COLOR_GEMINI_TEXT, energyFor(pct)))
    }
    if (theme === 'claude') {
      return rgbOf(mixColor(COLOR_CLAUDE_BASE, COLOR_CLAUDE_TEXT, energyFor(pct)))
    }
    if (theme === 'minimax') {
      return rgbOf(mixColor(COLOR_MINIMAX_MAGENTA, COLOR_MINIMAX_TEXT, energyFor(pct)))
    }
    return rgbOf(mixColor(COLOR_BLUE, COLOR_TEXT_VIOLET, energyFor(pct)))
  }

  /** A number rounded to hundredths, for coordinates that are written into markup and CSS. */
  function hundredths(value) {
    return Math.round(value * 100) / 100
  }

  /**
   * The Claude spark's rays as the knob draws them: where each ends, and the bloom at which it
   * starts to open. Built once, from the index alone, like the starfield: the stylesheet does the
   * opening, so nothing here is recomputed while the knob moves.
   */
  const CLAUDE_SPARK = (function buildClaudeSpark() {
    return CLAUDE_SPARK_RAYS.map(([degrees, length], index) => {
      const group = CLAUDE_SPARK_GROUPS.findIndex((members) => members.includes(index))
      const radians = (degrees * Math.PI) / 180
      return {
        x: hundredths(Math.sin(radians) * length),
        y: hundredths(-Math.cos(radians) * length),
        opensAt: Math.round((CLAUDE_GROUP_OPENS[group] + CLAUDE_SPARK_GROUPS[group].indexOf(index) * CLAUDE_RAY_STAGGER) * 1000) / 1000,
      }
    })
  })()

  /**
   * How open one ray is at a bloom, 0..1 — the same arithmetic the stylesheet runs in `calc()` on
   * every ray, written out here so the schedule can be pinned without a browser.
   */
  function claudeRayOpenness(bloom, opensAt) {
    return clamp01((bloom - opensAt) / CLAUDE_RAY_UNFURL)
  }

  /**
   * How far the Claude spark has bloomed, 0..1: the position itself, shut on an off level, and
   * never below its first group on a level that reasons.
   */
  function claudeBloomFor(pct, level) {
    if (!level || isOffLevel(level)) return 0
    return Math.max(CLAUDE_BLOOM_FLOOR, clamp01(pct))
  }

  /**
   * Which glyph a stop is inked with, 0..3 — the seed, then the spark with one, two or all three
   * of its groups open: the spark as it will look once the knob stands there.
   */
  function claudeBloomStepFor(pct, level) {
    return Math.round(claudeBloomFor(pct, level) * 3)
  }

  /** Whether a level is `ultrathink`: the top of a ladder of more than one, and not an off level. */
  function claudeUltraFor(index, count, level) {
    return count > 1 && index === count - 1 && !isOffLevel(level)
  }

  /**
   * Which of Claude Code's word sets the clay says at a position: none when off, the magic word on
   * top, otherwise calm or deep by where the knob stands. The name keys `CLAUDE_VERBS`.
   */
  function claudeVerbSetFor(pct, level, ultra) {
    if (!level || isOffLevel(level)) return null
    if (ultra) return 'ultra'
    return clamp01(pct) < CLAUDE_DEEP_FROM ? 'calm' : 'deep'
  }

  /**
   * The Claude spark with its first `groups` groups open, as a CSS `polygon()` — for a stop too
   * small to draw rays at: a tip at the end of every open ray, scaled so the longest reaches the
   * box, and a notch at `inner` % halfway to the next open one. It is the knob's own spark at that
   * bloom, so a stop shows exactly what the knob will become there.
   */
  function claudeSparkPolygon(inner, groups) {
    const open = CLAUDE_SPARK_GROUPS.slice(0, groups).flat()
    const rays = CLAUDE_SPARK_RAYS.filter((_, index) => open.includes(index))
    const longest = Math.max(...rays.map(([, length]) => length))
    const at = (degrees, radius) => {
      const radians = (degrees * Math.PI) / 180
      return `${hundredths(50 + radius * Math.sin(radians))}% ${hundredths(50 - radius * Math.cos(radians))}%`
    }
    const corners = []
    rays.forEach(([degrees, length], index) => {
      const [next] = rays[(index + 1) % rays.length]
      const gap = (((next - degrees) % 360) + 360) % 360
      corners.push(at(degrees, (50 * length) / longest), at(degrees + gap / 2, inner))
    })
    return `polygon(${corners.join(', ')})`
  }

  /**
   * The voiceprint: every bar's height, colours and place in the ripple, derived from the index alone.
   *
   * The envelope is the brand's name — `swell` runs from a murmur at the left end to full height
   * just short of the right one (`MINIMAX_PEAK_AT`) — and `syllables` is what a voice does inside
   * it: bursts of a few bars with a breath between, rather than an even row of bars.
   */
  const MINIMAX_WAVE = (function buildMinimaxWave() {
    const syllables = [
      .30, .50, .80, .45, .22, .35, .70, 1, .85, .50, .25, .30,
      .65, .95, 1, .60, .30, .24, .55, .90, .70, .35, .50, .85,
      1, .90, .55, .28, .40, .75, 1, .80, .45, .30, .60, .40,
    ]
    const WHITE = [255, 255, 255]
    const bars = []
    for (let index = 0; index < MINIMAX_BARS; index += 1) {
      const at = index / (MINIMAX_BARS - 1)
      const swell = 0.16 + 0.84 * Math.min(1, at / MINIMAX_PEAK_AT) ** 1.35
      const height = MINIMAX_BAR_MIN + (MINIMAX_BAR_MAX - MINIMAX_BAR_MIN) * swell * syllables[index]
      // The ripple leaves the knob and travels left, so a bar's lag grows with its distance from the
      // right end. Folded into a negative delay, every bar is already moving when it is first drawn.
      const lag = ((MINIMAX_BARS - 1 - index) * MINIMAX_SPEAK_LAG) % MINIMAX_SPEAK_PERIOD
      const color = mixColor(COLOR_MINIMAX_MAGENTA, COLOR_MINIMAX_ORANGE, at)
      const cool = mixColor(COLOR_MINIMAX_VIOLET, COLOR_MINIMAX_CYAN, at)
      // The aura keeps the voice's wavelength but runs it on a slower clock, a third of a beat
      // behind, so the two layers move against each other instead of as one.
      const auraLag = ((MINIMAX_BARS - 1 - index) * (MINIMAX_AURA_PERIOD * MINIMAX_SPEAK_LAG / MINIMAX_SPEAK_PERIOD) + 0.4) % MINIMAX_AURA_PERIOD
      bars.push(Object.freeze({
        height: Math.round(height * 10) / 10,
        color: rgbOf(color),
        // A spoken bar is a small tube of light: a pale tip, the mark's colour at its heart, and a
        // foot that deepens towards the Brand Book's crimson.
        background: `linear-gradient(180deg, ${rgbOf(mixColor(color, WHITE, .5))}, ${rgbOf(color)} 52%, ${rgbOf(mixColor(color, COLOR_MINIMAX_CRIMSON, .4))})`,
        // The aura behind it runs the cool pair along the track — violet under the magenta, cyan
        // under the orange — which is the palette's other half, and only the loud voice shows it.
        aura: `linear-gradient(180deg, ${rgbOf(mixColor(cool, WHITE, .3))}, ${rgbOf(cool)})`,
        delay: Math.round((lag - MINIMAX_SPEAK_PERIOD) * 1000) / 1000,
        auraDelay: Math.round((auraLag - MINIMAX_AURA_PERIOD) * 1000) / 1000,
      }))
    }
    return Object.freeze(bars)
  })()

  /**
   * The pixels that fly off the voice: where each rises along the track, how long it takes, when it
   * starts and what it is tinted. Twelve of them, spread by a hash so no two neighbours line up.
   */
  const MINIMAX_SPARK_WAVE = (function buildMinimaxSparks() {
    const WHITE = [255, 255, 255]
    const sparks = []
    for (let index = 0; index < MINIMAX_SPARKS; index += 1) {
      const at = (index + 0.2 + 0.6 * starHash01(index, 37)) / MINIMAX_SPARKS
      const duration = 1.5 + 1.1 * starHash01(index, 41)
      sparks.push(Object.freeze({
        left: `${(at * 100).toFixed(1)}%`,
        duration: `${duration.toFixed(2)}s`,
        delay: `${(-starHash01(index, 43) * duration).toFixed(2)}s`,
        color: rgbOf(mixColor(mixColor(COLOR_MINIMAX_MAGENTA, COLOR_MINIMAX_ORANGE, at), WHITE, .4)),
      }))
    }
    return Object.freeze(sparks)
  })()

  /**
   * How loud the voice is at a position, 0..1: nothing on an off level, otherwise a murmur that
   * grows with the knob. It is what the knob's own bars stand at, and what the ripple dips by.
   */
  function minimaxVoiceFor(pct, level) {
    if (!level || isOffLevel(level)) return 0
    return 0.38 + 0.62 * clamp01(pct)
  }

  /** How far the aura has bloomed at a loudness, 0..1: a murmur has none, the loudest voice all of it. */
  function minimaxHaloFor(voice) {
    return clamp01((clamp01(voice) - 0.7) / 0.3)
  }

  /** How many of the pixels fly at a loudness: none on an off level, all of them at the top. */
  function minimaxSparkCountFor(voice) {
    return Math.round(clamp01(voice) * MINIMAX_SPARK_WAVE.length)
  }

  /**
   * The energy at a position, 0..1: the whole nebula-and-stars effect is driven by this one
   * number, and it is driven by *position*, not by the number of levels. Nothing lights up
   * before the second stop, so the left half stays a clean blue.
   */
  function energyFor(pct) {
    return clamp01((clamp01(pct) - ENERGY_START) / (1 - ENERGY_START))
  }

  /**
   * The starfield's speed factor at a position.
   *
   * The middle of the track reads as 1× — "the speed that felt right" — and the top level as
   * 2×; to the left the same slope continues, floored at 0.35× so the field never freezes.
   */
  function speedFor(pct) {
    return Math.min(2, Math.max(0.35, 3 * clamp01(pct) - 1))
  }

  /**
   * The starfield's playback rate at a position: its speed over the fastest speed, in
   * `STAR_RATE_STEPS` steps.
   *
   * Every star is written once, with the crossing time of the fastest position, and the position's
   * speed is the rate its animation plays at. That is the only way to change how fast a running
   * animation goes without moving it: a CSS animation whose `animation-duration` is rewritten keeps
   * its start time and re-reads its progress from the new length, so a star that has been crossing
   * for twelve seconds jumps a whole stretch of the track on a 1.5% change — the field shatters on
   * every frame of a drag. A rate change keeps the current time, so the stars only speed up.
   */
  function starRateFor(pct) {
    return Math.round((speedFor(pct) / MAX_SPEED_FACTOR) * STAR_RATE_STEPS) / STAR_RATE_STEPS
  }

  /** How many of the 22 stars a position shows: the field thickens as energy rises. */
  function particleCountFor(pct) {
    return Math.round(energyFor(pct) * EFFORT_STARS.length)
  }

  /** How bright and how large a star is, in [STARFIELD_MIN, 1]: brighter is also bigger. */
  function starBrightnessFor(index) {
    return STARFIELD_MIN + (1 - STARFIELD_MIN) * starHash01(index, 61)
  }

  /**
   * How long a star takes to cross the whole track at a given speed, in seconds.
   *
   * Speed follows the position — the top level crosses in 1.5s, the 1× level in 3s, the left
   * end in about 8.6s — with only ±8% between individual stars, so quicker stars never lap
   * slower ones into a queue. The component asks for the fastest speed only, once per star, and
   * plays the animation slower with `starRateFor`; the other speeds are what that comes to.
   */
  function starDurationFor(index, speedFactor) {
    const speed = Math.min(MAX_SPEED_FACTOR, Math.max(0.35, typeof speedFactor === 'number' ? speedFactor : MAX_SPEED_FACTOR))
    const spread = 1 - STARFIELD_DURATION_SPREAD + 2 * STARFIELD_DURATION_SPREAD * starHash01(index, 29)
    return (STARFIELD_DURATION_MEAN * MAX_SPEED_FACTOR) / speed * spread
  }

  /**
   * A star's phase, as a negative delay in seconds.
   *
   * The phase depends on the index only — never on how many stars are currently shown. Were
   * it `i / count`, the delay of stars that are already animating would change as the field
   * thickens, and the whole field would shuffle on every energy step.
   */
  function starDelayFor(index, duration) {
    const phase = EFFORT_STARS[index]?.phase ?? 0
    const jitter = starHash01(index, 53) * 0.03
    return -(((phase + jitter) % 1)) * duration
  }

  /** How many stars a position shows. */
  function starCountFor(pct) {
    return particleCountFor(pct)
  }

  /**
   * The starfield layer's own opacity.
   *
   * The nebula's opacity *is* the energy, which is only 0.5 at the high level; stars nested
   * inside it would be halved with it and read as missing, so they ride their own layer with
   * a floor instead. "Appearing gradually" is expressed by the star count.
   */
  function starLayerOpacityFor(pct) {
    return 0.6 + 0.4 * energyFor(pct)
  }

  /**
   * Where the knob's centre, the fill's end and every tick sit:
   * `radius + pct × (100% − diameter)`.
   *
   * Insetting by a radius at both ends is what keeps the circle whole: at either extreme its
   * centre is still inside the track's rounded cap, so the shell's `overflow: hidden` has
   * nothing to cut.
   */
  function knobOffsetOf(pct) {
    const t = Math.round(clamp01(pct) * 10000) / 10000
    return `calc(${KNOB_RADIUS}px + ${t} * (100% - ${KNOB_RADIUS * 2}px))`
  }

  module.exports = { EMPTY_MODEL_SNAPSHOT, modelOf, effortLevelsOf, effectiveEffortId, indexOfLevel, clamp01, indexFromPct, pctFromIndex, EFFORT_STARS, starHash01, fillColorFor, fillBackgroundFor, isOffLevel, valueColorFor, CLAUDE_SPARK, claudeRayOpenness, claudeBloomFor, claudeBloomStepFor, claudeUltraFor, claudeVerbSetFor, claudeSparkPolygon, MINIMAX_WAVE, MINIMAX_SPARK_WAVE, minimaxVoiceFor, minimaxHaloFor, minimaxSparkCountFor, energyFor, speedFor, starRateFor, particleCountFor, starBrightnessFor, starDurationFor, starDelayFor, starCountFor, starLayerOpacityFor, knobOffsetOf }
    }

    /** effort/messages.cjs */
    bodies["./effort/messages.cjs"        ] = function (module, exports, require) {
  /**
   * effort/messages.cjs — the control's strings, and the settings row that switches the feature.
   */
  /** A failure the slider can describe, preferring whatever the host said. */
  function effortErrorText(error, t) {
    if (error === null || error === undefined) return t('effortErrorGeneric')
    if (typeof error === 'string') return error
    if (typeof error.message === 'string' && error.message.length > 0) return error.message
    if (typeof error.code === 'string' && error.code.length > 0) return error.code
    return String(error)
  }

  /**
   * The sentence the reasoning-level row shows under its switch.
   *
   * A read that has not answered yet, a Host too old to know the route, and a profile the
   * feature cannot help are three different situations, and each gets its own answer: only the
   * last one is about the models themselves.
   * @param t - Locale lookup.
   * @param state - The Host's answer, or `null` before the first one.
   * @returns The hint text.
   */
  function effortMessage(t, state) {
    if (state === null) return t('effortsLoading')
    if (state.status === 404 || state.status === 405) return t('effortsStale')
    if (typeof state.failure === 'string' && state.failure !== '') {
      return t('effortsFailed') + (typeof state.status === 'number' ? ` (HTTP ${state.status})` : '')
    }
    if (state.file === null || state.file === undefined) return t('effortsNoProfile')
    if (state.enabled === false) {
      const waiting = Array.isArray(state.undeclared) ? state.undeclared.length : 0
      return waiting === 0 ? t('effortsOff') : `${t('effortsOff')} · ${t('effortsWaiting')} ${waiting}`
    }
    const managed = Array.isArray(state.managed) ? state.managed.length : 0
    if (managed === 0) return t('effortsNothing')
    const restart = state.restartRequired === true ? ` · ${t('effortsRestart')}` : ''
    return `${t('effortsManaged')} ${managed}${restart}`
  }

  /**
   * The settings row that carries the reasoning-level switch.
   *
   * Built by its own function rather than written into the page, because the page's component
   * cannot be rendered outside a browser: hooks are what make it one, and the offline suite has
   * none. This half — the tree, and what each state shows — is the half that can be asserted
   * without a renderer.
   * @param h - Element factory.
   * @param t - Locale lookup.
   * @param state - The Host's answer, or `null` before the first one.
   * @param onToggle - Called with the wanted state when the switch moves.
   * @returns The row element.
   */
  function effortLevelsRow(h, t, state, onToggle) {
    const on = state !== null && state.enabled === true
    return h('div', { className: 'dct-row dct-sub' },
      h('div', { className: 'dct-text' },
        h('div', { className: 'dct-title' }, t('effortsTitle')),
        h('div', { className: 'dct-hint' }, t('effortsHint')),
        state === null ? null : h('div', { className: 'dct-note' }, effortMessage(t, state))),
      h('div', { className: 'dct-control' },
        h('label', { className: 'dct-toggle' },
          h('input', {
            type: 'checkbox',
            className: 'dct-efforts',
            checked: on,
            // Nothing can be turned on before the state is known, and nothing can be turned off
            // where the Host found no file to edit: the switch has no work to ask for.
            disabled: state === null || state.busy === true || typeof state.file !== 'string',
            'aria-label': t('effortsTitle'),
            onChange: (event) => onToggle(event.target.checked),
          }),
          h('span', null, on ? t('effortsOnLabel') : t('effortsOffLabel')))))
  }

  module.exports = { effortErrorText, effortMessage, effortLevelsRow }
    }

    /** effort/slider.cjs */
    bodies["./effort/slider.cjs"          ] = function (module, exports, require) {
  /**
   * effort/slider.cjs — the control itself: the track, its layers, the drag and the keyboard path.
   */
  const { createEffortBridge } = require('./bridge.cjs')
  const { CLAUDE_VERBS, CLAUDE_VERB_GAP, COMMIT_DEADLINE_MS, AMBIENCE_FRAME_EVERY, EFFORT_THEME_KEY, EFFORT_THEMES, KNOB_RADIUS, MAX_SPEED_FACTOR, MINIMAX_GLYPH, MINIMAX_SPEAK_DIP, QUOTA_NOTICE_MS, REDUCED_MOTION_SLOWDOWN, readSavedEffortTheme } = require('./constants.cjs')
  const { createEffortDirectoryAccess } = require('./directory-access.cjs')
  const { CLAUDE_SPARK, EFFORT_STARS, EMPTY_MODEL_SNAPSHOT, MINIMAX_SPARK_WAVE, MINIMAX_WAVE, clamp01, claudeBloomFor, claudeBloomStepFor, claudeUltraFor, claudeVerbSetFor, effectiveEffortId, effortLevelsOf, energyFor, fillBackgroundFor, indexFromPct, indexOfLevel, isOffLevel, knobOffsetOf, minimaxHaloFor, minimaxSparkCountFor, minimaxVoiceFor, pctFromIndex, starBrightnessFor, starCountFor, starDelayFor, starDurationFor, starLayerOpacityFor, starRateFor, valueColorFor } = require('./math.cjs')
  const { effortErrorText } = require('./messages.cjs')
  const { h } = require('../shared/element.cjs')
  const { useSliderSpeed } = require('../speed/shared.cjs')
  const React = require('react')
  const ReactDOM = require('react-dom')

  // Playback only. Keep progress, the phase offsets between voice bars, and
  // paused animations intact. Never speed up gestures, text or one-shot flares.
  function setRate(animation, rate) {
    if (Math.abs(animation.playbackRate - rate) < 1e-9 && !animation.pending) return
    if (typeof animation.updatePlaybackRate === 'function') animation.updatePlaybackRate(rate)
    else animation.playbackRate = rate
  }

  const ambientLoops = new Set([
    'ces-sweep', 'ces-ocean-sweep', 'ces-whale-swim', 'ces-claude-turn', 'ces-claude-breathe',
    'ces-gemini-wave', 'ces-gemini-glint', 'ces-minimax-speak', 'ces-minimax-spark', 'ces-minimax-glyph-speak',
  ])

  /**
   * Play every running star animation at a rate, keeping each star where it is.
   *
   * `updatePlaybackRate` holds the animation's current time, so the field speeds up and slows down
   * without a single star moving to a place it was not going: this is how the position's speed
   * reaches the stars (see `starRateFor` for why a rewritten duration cannot). A star the position
   * does not show has no animation to find; one that is shown next is found by the call that follows
   * the render that showed it. Hosts without the Web Animations API leave the field at full speed.
   */
  function setStarRate(stars, rate) {
    const list = stars?.children
    if (!list) return
    for (const star of list) {
      if (typeof star.getAnimations !== 'function') continue
      for (const animation of star.getAnimations()) setRate(animation, rate)
    }
  }

  /* ── The control ──────────────────────────────────────────────────────────── */

  /**
   * The slider.
   *
   * One component holds the anchor, the bridge and the control itself, so the hooks belong
   * to a single instance that never re-orders them when the menu opens and closes. The
   * control is portalled into the container the bridge put in the shell's row; the component
   * itself renders the invisible anchor that keeps its place in the composer.
   */
  function EffortSlider(props) {
    const sessionId = typeof props.sessionId === 'string' && props.sessionId.length > 0 ? props.sessionId : null
    const locked = props.locked === true
    const ctx = props.__ctx
    const t = typeof props.t === 'function' ? props.t : (key) => key

    const [savedTheme, setSavedTheme] = React.useState(readSavedEffortTheme)
    const activeTheme = props.theme || savedTheme

    React.useEffect(() => {
      if (typeof window === 'undefined') return undefined
      const onThemeChange = (event) => {
        if (event?.detail && EFFORT_THEMES.includes(event.detail)) {
          setSavedTheme(event.detail)
        }
      }
      const onStorage = (event) => {
        if (event?.key === EFFORT_THEME_KEY) {
          setSavedTheme(readSavedEffortTheme())
        }
      }
      window.addEventListener('dsh-effort-theme-change', onThemeChange)
      window.addEventListener('storage', onStorage)
      return () => {
        window.removeEventListener('dsh-effort-theme-change', onThemeChange)
        window.removeEventListener('storage', onStorage)
      }
    }, [])

    const speed = useSliderSpeed(sessionId)
    const useMediaQuery = props.useMediaQuery ?? (query => typeof window !== 'undefined' && window.matchMedia?.(query)?.matches)
    const reducedMotion = !!useMediaQuery('(prefers-reduced-motion: reduce), (forced-colors: active)')
    const tempo = reducedMotion ? 1 : speed === 'ultrafast' ? 2 : speed === 'fast' ? 1.5 : 1

    const access = React.useMemo(
      () => (sessionId === null || !ctx
        ? null
        : createEffortDirectoryAccess(ctx, sessionId, {
          set: (fn, delay) => setTimeout(fn, delay),
          clear: (handle) => clearTimeout(handle),
        })),
      [ctx, sessionId],
    )

    React.useEffect(() => () => {
      if (access !== null) access.dispose()
    }, [access])

    const subscribe = React.useCallback(
      (listener) => (access === null ? () => {} : access.subscribe(listener)),
      [access],
    )
    const getSnapshot = React.useCallback(
      () => (access === null ? EMPTY_MODEL_SNAPSHOT : access.getSnapshot()),
      [access],
    )
    const state = React.useSyncExternalStore(subscribe, getSnapshot, getSnapshot)

    const levels = effortLevelsOf(state)
    const effectiveId = effectiveEffortId(state)
    const committedIndex = indexOfLevel(levels, effectiveId)
    const levelCount = levels.length

    const [draft, setDraft] = React.useState(null)
    const [optimistic, setOptimistic] = React.useState(null)
    const [errorText, setError] = React.useState(null)
    const [busy, setBusy] = React.useState(false)
    const [host, setHost] = React.useState(null)

    const anchorRef = React.useRef(null)
    const trackRef = React.useRef(null)
    const starsRef = React.useRef(null)
    const optimisticIdRef = React.useRef(null)
    /**
     * The drag's latest position lives in a ref as well as in state: React batches the
     * `setState`s of one tick, so a release that read the position from state could write
     * the level it was on one frame ago.
     */
    const draftRef = React.useRef(null)
    /**
     * The write-back to the host: the level asked for last and whether a write is in the air.
     *
     * A write is a remote call that lands in the session's history and is announced to everything
     * that watches the model selection, so it is made for a *choice* — a release, a key, a click —
     * and never for a position the pointer is merely passing through on its way to one.
     */
    const commitRef = React.useRef({ inFlight: false, queued: null })
    const draggingRef = React.useRef(false)
    /**
     * A drag paints on the display's own clock: one frame per frame, and never two in one.
     *
     * Pointer events arrive in bursts — a high-polling mouse, a tablet, a browser that hands over
     * a frame's worth at once — and painting each one would do the same work twice for one
     * picture. What a drag must never do is paint *slower* than the display: a knob that steps at
     * 60Hz on a 165Hz panel stops feeling like it is under the finger. So the newest position is
     * kept in a ref and painted by the next frame callback, which is at most a frame behind the
     * pointer and exactly one paint per frame.
     *
     * The paint is committed *inside* that callback (`flushSync`). A render left to React's own
     * scheduler lands in the task after the frame has already been drawn, so the knob would be a
     * frame late and the DOM it wrote would still be dirty when the next frame's pointer event
     * arrived — whose hit test then has to recalculate style and layout on the spot.
     */
    const pendingMoveRef = React.useRef(null)
    const moveFrameRef = React.useRef(null)
    const dragRectRef = React.useRef(null)
    /**
     * The ambience behind the knob, and how many frames have been painted since it last followed.
     *
     * `null` means "nothing to say": the render then reads the position in force, which is what the
     * control shows whenever the pointer is not on it. A drag fills it in every
     * `AMBIENCE_FRAME_EVERY`th frame, and on any frame that changes the level.
     */
    const [ambience, setAmbience] = React.useState(null)
    const ambienceRef = React.useRef({ pct: null, index: -1 })
    const paintedFramesRef = React.useRef(0)
    /** The last style this component wrote onto the shell's row and its value: seen, not rewritten. */
    const ringRef = React.useRef({ host: null, value: '' })
    const tintRef = React.useRef({ host: null, value: '' })
    const levelCountRef = React.useRef(0)
    const seatNamesRef = React.useRef([])
    const bridgeRef = React.useRef(null)
    levelCountRef.current = levelCount

    /* The bridge: find the shell's row and hang the container in it. */
    React.useEffect(() => {
      if (sessionId === null || !ctx) return undefined
      const bridge = createEffortBridge({
        doc: typeof document === 'undefined' ? null : document,
        win: typeof window === 'undefined' ? null : window,
        anchor: () => anchorRef.current,
        active: () => levelCountRef.current > 0,
        onChange: (next) => setHost(next),
        seatLabels: () => seatNamesRef.current,
      })
      if (bridge === null) return undefined
      bridgeRef.current = bridge
      bridge.start()
      return () => {
        bridgeRef.current = null
        bridge.dispose()
      }
    }, [ctx, sessionId])

    /**
     * The levels arrive *after* the menu does (the directory has to load first), and that
     * changes no DOM, so no mutation will be seen. Re-scanning when the count changes is
     * what keeps a late directory from leaving the slider off the row for good.
     */
    React.useEffect(() => {
      bridgeRef.current?.scan()
    }, [levelCount])

    const optimisticId = typeof optimistic?.id === 'string' ? optimistic.id : null
    const optimisticIndex = optimisticId === null ? -1 : indexOfLevel(levels, optimisticId)

    // The level in force — the optimistic one first — is what the collapsed seat shows.
    let effectiveIndex = committedIndex >= 0 ? committedIndex : 0
    if (optimisticIndex >= 0) effectiveIndex = optimisticIndex
    const effectivePct = pctFromIndex(effectiveIndex, levelCount)
    const effectiveLevel = levels[effectiveIndex] || null
    // A level change may not have reached the seat's text yet, so every name is offered.
    seatNamesRef.current = levels.map((level) => level.name).filter((name) => typeof name === 'string' && name.length > 0)

    // What the control shows: the draft while dragging, the level in force otherwise.
    const shownIndex = draft !== null ? draft.index : effectiveIndex
    const shownPct = draft !== null && typeof draft.pct === 'number' ? draft.pct : effectivePct
    const shownLevel = levels[shownIndex] || null

    // Three quantities, all driven by the position: the fill's colour, the energy, the speed.
    // Two readings of the same strip, at two different cadences.
    //
    // What the pointer is on is painted on every frame: the knob's position, the fill's edge, and
    // the fill's own colour, which is what makes the control read as being dragged rather than
    // followed. Everything that is a *value* rather than a motion — the energy that drives the glow
    // and the nebula, the field's density, speed and layer opacity — is read as ambience and follows
    // on `AMBIENCE_FRAME_EVERY` frames, because the stylesheet already eases those over 0.2s and the
    // raster work behind them (a blur radius, the shell row's own repaint) is what the frame the
    // pointer needs is short of.
    const ambiencePct = ambience !== null && typeof ambience.pct === 'number' ? ambience.pct : shownPct
    const energy = energyFor(ambiencePct)
    const energyOn = energy > 0
    const gemini = activeTheme === 'gemini'
    const geminiOn = gemini && shownLevel !== null && !isOffLevel(shownLevel)
    const geminiStrength = geminiOn ? Math.sqrt(energyFor(shownPct)) : 0
    const knobOffset = knobOffsetOf(shownPct)

    // The MiniMax theme reads the position as a loudness: how far the voice has been spoken, and how
    // hard the ripple and the knob's own bars move. The bars themselves are drawn from the index, so
    // a drag re-renders none of them — the position only moves the clip between the two layers.
    const minimax = activeTheme === 'minimax'
    const voice = minimax ? minimaxVoiceFor(shownPct, shownLevel) : 0
    const sparkCount = minimax ? minimaxSparkCountFor(voice) : 0

    // The Claude theme reads the position three more ways: how far its spark has bloomed, whether
    // the level is `ultrathink`, and which words the clay is saying. The last two are whole states
    // and follow the pointer on every frame, like the knob does — they are the knob, in this theme.
    // The bloom is a value, and it rides the ambience: each of the twelve rays opens on a 0.42s
    // transition that SVG cannot hand to the compositor, so a target re-written every frame restarts
    // a dozen of them — a style pass and an SVG layout each — every frame, for the same picture.
    const claude = activeTheme === 'claude'
    const ultra = claude && claudeUltraFor(shownIndex, levelCount, shownLevel)
    const verbSet = claude ? claudeVerbSetFor(shownPct, shownLevel, ultra) : null

    // The row takes a violet/cyan/blue/terracotta edge whose strength follows the energy.
    //
    // Both of these write a style the shell does not know about, straight onto its elements,
    // and both are driven by the pointer's position — so they run once per painted drag frame.
    // The strings are quantised on the way out, which means most frames arrive at the value the
    // last one already wrote: writing the same declaration again is a repaint the compositor
    // has to do for nothing, so the last one is remembered instead.
    React.useEffect(() => {
      if (!host?.row?.style) return
      let glowColor = '168,85,247'
      if (activeTheme === 'deepseek') glowColor = '56,189,248'
      else if (activeTheme === 'gemini') glowColor = '66,133,244'
      else if (activeTheme === 'claude') glowColor = '217,119,87'
      else if (activeTheme === 'minimax') glowColor = '226,22,127'
      const next = energyOn ? `inset 0 0 0 1px rgba(${glowColor},${(0.16 + 0.34 * energy).toFixed(2)})` : ''
      if (ringRef.current.host === host && ringRef.current.value === next) return
      ringRef.current = { host, value: next }
      host.row.style.boxShadow = next
    }, [host, energyOn, energy, activeTheme])

    // The row's value text follows as well — its colour only, never its text.
    React.useEffect(() => {
      if (!host?.value?.style) return
      const next = valueColorFor(shownPct, shownLevel, activeTheme)
      if (tintRef.current.host === host && tintRef.current.value === next) return
      tintRef.current = { host, value: next }
      host.value.style.color = next
    }, [host, shownPct, shownLevel, activeTheme])

    // The collapsed seat follows the level in force, not the draft. The bridge owns the
    // colour, so a re-render that replaces the span still gets it immediately.
    React.useEffect(() => {
      bridgeRef.current?.setSeatColor(valueColorFor(effectivePct, effectiveLevel, activeTheme))
    }, [levelCount, effectivePct, effectiveLevel, activeTheme])

    /*
     * The quota notice.
     *
     * The top level is the one position that costs noticeably more, so the row's value cell
     * says so — in the level's own colour — for a second, and then flips to the level's own
     * name. Only a level the user actually adjusted to raises it: a menu opened while the
     * level already sits at the top says nothing, because nothing was adjusted, and closing
     * the menu forgets that too.
     */
    const rowPresent = host?.row != null
    const atTop = rowPresent && levelCount > 0 && shownIndex === levelCount - 1
    const [notice, setNotice] = React.useState(null)
    const leftTopRef = React.useRef(false)
    React.useEffect(() => {
      if (!rowPresent || levelCount === 0) {
        leftTopRef.current = false
        setNotice(null)
        return undefined
      }
      if (!atTop) {
        leftTopRef.current = true
        setNotice(null)
        return undefined
      }
      if (!leftTopRef.current) return undefined
      setNotice({ flipped: false })
      const handle = setTimeout(() => setNotice({ flipped: true }), QUOTA_NOTICE_MS)
      return () => clearTimeout(handle)
    }, [atTop, levelCount, rowPresent])

    React.useEffect(() => {
      const top = levelCount > 0 ? levels[levelCount - 1] : null
      bridgeRef.current?.notice(notice === null || top === null || !rowPresent
        ? null
        : {
          front: t('effortQuotaNotice'),
          back: top.name,
          color: valueColorFor(1, top, activeTheme),
          flipped: notice.flipped === true,
        })
    }, [notice, rowPresent, levelCount, activeTheme])

    // The host caught up with the optimistic value: drop it and follow the directory again.
    React.useEffect(() => {
      if (optimisticId !== null && effectiveId === optimisticId) setOptimistic(null)
    }, [effectiveId, optimisticId])

    // A host that never answers rolls the display back and says so, rather than pretending.
    React.useEffect(() => {
      if (optimisticId === null) return undefined
      const handle = setTimeout(() => {
        if (optimisticIdRef.current === optimisticId) {
          optimisticIdRef.current = null
          setOptimistic(null)
          setError(t('effortErrorTimeout'))
        }
      }, COMMIT_DEADLINE_MS)
      return () => clearTimeout(handle)
    }, [optimisticId])

    // Unmounting drops the write that was queued and the frame a drag was waiting on, either of
    // which would otherwise land after the fact. A menu that closes in the middle of a drag has
    // chosen nothing.
    React.useEffect(() => () => {
      commitRef.current.queued = null
      dropPendingMove()
      draggingRef.current = false
    }, [])

    // The same goes for a track that goes while the control stays: the menu was closed under a held
    // pointer, and the release this drag is waiting for will never reach it. Nothing was chosen, so
    // nothing is written — and the draft goes with it, or the next time the menu opens the knob would
    // stand where the dead drag left it instead of on the level in force.
    const trackShown = host?.container != null && levelCount > 0
    React.useEffect(() => {
      if (trackShown) return
      draggingRef.current = false
      dropPendingMove()
      dragRectRef.current = null
      draftRef.current = null
      ambienceRef.current = { pct: null, index: -1 }
      paintedFramesRef.current = 0
      setDraft(null)
      setAmbience(null)
    }, [trackShown])

    function currentState() {
      return access === null ? EMPTY_MODEL_SNAPSHOT : access.getSnapshot()
    }

    function flush() {
      const pending = commitRef.current
      const levelId = pending.queued
      pending.queued = null
      if (levelId === null || levelId === undefined || access === null) return

      const snapshot = currentState()
      const current = snapshot?.current
      if (typeof current?.provider !== 'string' || typeof current?.model !== 'string') {
        setError(t('effortErrorNoCatalog'))
        return
      }
      // The host may have written this level already: the second gate of the de-duplication.
      if (effectiveEffortId(snapshot) === levelId) return

      const directory = access.directory()
      if (directory === null || typeof directory.select !== 'function') {
        setError(t('effortErrorNoDirectory'))
        return
      }

      pending.inFlight = true
      optimisticIdRef.current = levelId
      setOptimistic({ id: levelId })
      setError(null)
      setBusy(true)

      let result
      try {
        result = directory.select({ provider: current.provider, model: current.model, reasoningEffort: levelId })
      } catch (error) {
        result = Promise.reject(error)
      }

      Promise.resolve(result).then(
        (outcome) => {
          pending.inFlight = false
          if (outcome && outcome.ok === false) {
            optimisticIdRef.current = null
            setOptimistic(null)
            setError(effortErrorText(outcome.error, t))
          }
        },
        (error) => {
          pending.inFlight = false
          optimisticIdRef.current = null
          setOptimistic(null)
          setError(effortErrorText(error, t))
        },
      ).then(() => {
        setBusy(false)
        // Work that arrived while this was in flight goes out now.
        if (pending.queued !== null) flush()
      })
    }

    /**
     * Ask for a level: same-level de-duplication and in-flight merging.
     *
     * Only a choice asks — the release that ends a drag, a click, a key. A position the pointer
     * passes through on the way never does: every write is a remote call that is kept in the
     * session's history, counted in its analytics, and announced to everything that shows the
     * model selection, and the shell answers each one by re-measuring and re-placing its menu.
     * Made several times a second under a moving knob, that work lands between the frames the
     * knob is drawn on, and the drag stutters at every level it crosses.
     */
    function requestCommit(levelId) {
      if (levelId === null || levelId === undefined) return
      const pending = commitRef.current
      const snapshot = currentState()
      if (effectiveEffortId(snapshot) === levelId && pending.queued === null && !pending.inFlight) return
      pending.queued = levelId
      if (pending.inFlight) return
      flush()
    }

    /**
     * Where a pointer sits on the track, mapped through the same inset geometry the visuals use.
     *
     * During a drag the geometry is read once, on the way in: the popover does not move while a
     * finger is on it, and re-measuring per frame would force a layout per frame.
     */
    function pctAt(clientX) {
      const track = trackRef.current
      const rect = dragRectRef.current
        ?? (track && typeof track.getBoundingClientRect === 'function' ? track.getBoundingClientRect() : null)
      if (!rect) return null
      const usable = rect.width - KNOB_RADIUS * 2
      if (!(usable > 0)) return null
      return clamp01((clientX - rect.left - KNOB_RADIUS) / usable)
    }

    /** The control lives inside the shell's own button; its events must not reach that row. */
    function swallow(event) {
      if (event && typeof event.stopPropagation === 'function') event.stopPropagation()
    }

    /** Paint one drag position: the knob, the fill and the energy. Nothing is written to the host. */
    function paintMove(clientX) {
      const pct = pctAt(clientX)
      if (pct === null) return
      const index = indexFromPct(pct, levelCount)
      const next = { pct, index }
      draftRef.current = next
      setDraft(next)
      // The ambience behind the knob — the glow, the nebula, the starfield's speed and density —
      // follows on its own cadence rather than on the pointer's; see `AMBIENCE_FRAME_EVERY`. A level
      // change updates it at once, so the field never lags the level the knob is standing in.
      const last = ambienceRef.current
      const due = last.pct === null
        || last.index !== index
        || paintedFramesRef.current % AMBIENCE_FRAME_EVERY === 0
      paintedFramesRef.current += 1
      if (due) {
        ambienceRef.current = { pct, index }
        setAmbience({ pct })
      }
    }

    /**
     * The host's frame clock, or null where there is none.
     *
     * `requestAnimationFrame` is the display's own cadence — a callback per frame, no more and no
     * less — which is exactly the rate a knob under a finger wants to be painted at, on a 60Hz
     * screen as much as on a 165Hz one. A host without it (a test double, an old shell) paints
     * the move where it stands instead of deferring it.
     */
    function frameClock() {
      const host = typeof window === 'undefined' ? null : window
      if (host === null || typeof host.requestAnimationFrame !== 'function') return null
      return {
        request: (callback) => host.requestAnimationFrame(callback),
        cancel: typeof host.cancelAnimationFrame === 'function' ? (handle) => host.cancelAnimationFrame(handle) : null,
      }
    }

    /**
     * Take a drag position: keep the newest one, and let the next frame paint it.
     *
     * Nothing is dropped, so the knob is never painted where the pointer no longer is; nothing is
     * painted twice for one frame either, so a burst of events costs one frame of work.
     */
    function queueMove(clientX) {
      pendingMoveRef.current = clientX
      if (moveFrameRef.current !== null) return
      const frame = frameClock()
      if (frame === null) {
        flushMove()
        return
      }
      // The token is claimed before the host is asked, and the callback only clears the token it
      // owns: a clock that calls back synchronously (a test double) would otherwise leave a dead
      // token behind and stall every move after the first.
      const token = { handle: null }
      moveFrameRef.current = token
      token.handle = frame.request(() => {
        if (moveFrameRef.current !== token) return
        moveFrameRef.current = null
        flushMove(true)
      })
    }

    /**
     * Paint the position the last move asked for.
     *
     * From a frame callback (`inFrame`) the render is committed on the spot, so the frame being
     * built carries it; anywhere else — a release, a host without a frame clock — the paint joins
     * the update already under way.
     */
    function flushMove(inFrame) {
      const pending = pendingMoveRef.current
      if (pending === null) return
      pendingMoveRef.current = null
      if (inFrame === true && typeof ReactDOM.flushSync === 'function') ReactDOM.flushSync(() => paintMove(pending))
      else paintMove(pending)
    }

    /** Let go of the frame being waited on, keeping the position it was going to paint. */
    function cancelMoveFrame() {
      const token = moveFrameRef.current
      if (token === null) return
      moveFrameRef.current = null
      const frame = frameClock()
      if (frame !== null && frame.cancel !== null && token.handle !== null && token.handle !== undefined) {
        frame.cancel(token.handle)
      }
    }

    /** Forget a move that was queued and never painted: a new drag starts from its own point. */
    function dropPendingMove() {
      cancelMoveFrame()
      pendingMoveRef.current = null
    }

    /** The drag is over: its last position is the one that counts, and it is painted now. */
    function settleDrag() {
      cancelMoveFrame()
      flushMove()
      dragRectRef.current = null
    }

    function endDrag() {
      if (!draggingRef.current) return
      draggingRef.current = false
      settleDrag()
      const latest = draftRef.current
      if (latest !== null && levelCount > 0) requestCommit(levels[latest.index].id)
      draftRef.current = null
      setDraft(null)
      // The ambience goes back to reading the level in force, so the glow and the field settle on
      // the level the release chose rather than on the last frame the pointer painted.
      ambienceRef.current = { pct: null, index: -1 }
      paintedFramesRef.current = 0
      setAmbience(null)
    }

    function onTrackPointerDown(event) {
      if (locked || levelCount === 0) return
      swallow(event)
      draggingRef.current = true
      dropPendingMove()
      const track = trackRef.current
      if (track && typeof track.getBoundingClientRect === 'function') {
        try {
          dragRectRef.current = track.getBoundingClientRect()
        } catch {
          dragRectRef.current = null
        }
      }
      try {
        if (event.currentTarget?.setPointerCapture && event.pointerId !== undefined) {
          event.currentTarget.setPointerCapture(event.pointerId)
        }
      } catch {
        // Failing to capture does not stop the drag.
      }
      paintMove(event.clientX)
    }

    function onTrackPointerMove(event) {
      if (!draggingRef.current) return
      swallow(event)
      queueMove(event.clientX)
    }

    function onKeyDown(event) {
      if (locked || levelCount === 0) return
      const index = draftRef.current !== null ? draftRef.current.index : shownIndex
      let next = null
      if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') next = Math.max(0, index - 1)
      else if (event.key === 'ArrowRight' || event.key === 'ArrowUp') next = Math.min(levelCount - 1, index + 1)
      else if (event.key === 'Home') next = 0
      else if (event.key === 'End') next = levelCount - 1
      // Escape, Enter and Tab are the shell's own to handle.
      else return
      swallow(event)
      if (typeof event.preventDefault === 'function') event.preventDefault()
      setDraft(null)
      // A keyboard move lands on a level's own position: the ambience follows it exactly, so the
      // glow and the field never show the level the pointer left behind.
      ambienceRef.current = { pct: null, index: -1 }
      paintedFramesRef.current = 0
      setAmbience(null)
      requestCommit(levels[next].id)
    }

    let trackTitle = shownLevel === null ? t('effortLabel') : t('effortTitle', { name: shownLevel.name })
    if (reducedMotion && !gemini && !minimax) trackTitle += t('effortReducedMotion')

    const tickNodes = []
    for (let index = 0; index < levelCount; index += 1) {
      const tickPct = pctFromIndex(index, levelCount)
      tickNodes.push(h('span', {
        key: `tick-${levels[index].id}`,
        className: 'ces-tick',
        'data-ces-part': 'tick',
        'data-on': index <= shownIndex ? '1' : '0',
        // The Claude theme inks each stop with the spark as it will look there.
        'data-bloom': claude ? String(claudeBloomStepFor(tickPct, levels[index])) : undefined,
        style: { left: knobOffsetOf(tickPct) },
      }))
    }

    // The starfield. Every level that shows particles uses this one animation: a full-width
    // crossing, no disappearance, and brightness that is also size.
    //
    // All of them are built, always, and a star the position does not show is left in the tree with
    // `display: none` rather than taken out of it. The field thickens by one star at a time as the
    // knob travels, and adding and removing nodes for that would re-run the shell's own mutation
    // watcher — which re-hangs this whole control — several times inside a single drag. Twenty-two
    // hidden elements look exactly like none.
    //
    // Every star is written once, with the crossing time of the fastest position, and the position's
    // speed is the rate the animations play at (see `starRateFor`). Rewriting the duration instead
    // re-maps a running animation's progress by however long it has been running: a star that has
    // been crossing for twelve seconds jumps fourteen pixels on a 1.5% nudge, so a drag that
    // re-timed the field on every frame made it shatter — while costing twenty-two style mutations
    // and as many animation updates a frame to do it. A rate keeps every star where it is, costs
    // nothing between its steps, and rides the ambience's cadence like the rest of what the
    // position decides by value.
    const starCount = starCountFor(ambiencePct)
    const starLayerOpacity = starLayerOpacityFor(ambiencePct)
    const starRate = starRateFor(ambiencePct) * tempo
    const particleNodes = React.useMemo(() => {
      if (gemini || minimax) return null
      const nodes = []
      for (let index = 0; index < EFFORT_STARS.length; index += 1) {
        const brightness = starBrightnessFor(index)
        // Reduced motion is applied here, where the duration is computed: the duration is an
        // inline style, so a media query could not reach it.
        const duration = starDurationFor(index, MAX_SPEED_FACTOR) * (reducedMotion ? REDUCED_MOTION_SLOWDOWN : 1)
        nodes.push(h(
          'span',
          {
            key: `star-${index}`,
            className: 'ces-star',
            'data-ces-part': 'star',
            'data-shown': index < starCount ? '1' : '0',
            style: {
              top: `${EFFORT_STARS[index].y}%`,
              display: index < starCount ? undefined : 'none',
              // Duration and negative delay must be inline: as custom properties the delay is
              // not honoured in the real host, which left every star bunched at the start.
              animationDuration: `${duration.toFixed(3)}s`,
              animationDelay: `${starDelayFor(index, duration).toFixed(3)}s`,
            },
          },
          h('span', {
            className: 'ces-star__dot',
            'data-ces-part': 'particle',
            'data-brightness': brightness.toFixed(3),
            style: { '--ces-b': brightness.toFixed(3) },
          }),
        ))
      }
      return nodes
    }, [gemini, minimax, starCount, reducedMotion])

    // The rate reaches the stars once they are in the document, and again whenever a star that was
    // hidden is shown (its animation starts fresh, at full speed) or the theme, the lit state or
    // the row hands the field a new set of animations. A layout effect, so it runs inside the commit
    // that changed them and the frame is drawn at the right speed rather than a task later.
    React.useLayoutEffect(() => {
      setStarRate(starsRef.current, starRate)
    }, [starRate, starCount, host, levelCount, activeTheme, energyOn, ultra, reducedMotion])

    // Revisit only when the theme creates new loops or the preference changes,
    // not on each drag frame. The starfield has its own position-dependent rate.
    React.useLayoutEffect(() => {
      const loops = trackRef.current?.getAnimations?.({ subtree: true }) ?? []
      for (const animation of loops) {
        if (ambientLoops.has(animation.animationName)) setRate(animation, tempo)
      }
    }, [host, levelCount, activeTheme, tempo, reducedMotion, geminiOn, locked, voice > 0, sparkCount])

    const whaleNode = React.useMemo(() => {
      if (activeTheme !== 'deepseek') return null
      return h(
        'div',
        {
          className: 'ces-whale-track',
          'data-ces-part': 'whale-track',
          style: { width: knobOffset },
        },
        h(
          'div',
          {
            className: 'ces-whale',
            'data-ces-part': 'whale',
          },
          h(
            'svg',
            {
              className: 'ces-whale__svg',
              viewBox: '0 0 32 16',
              width: '28',
              height: '14',
              xmlns: 'http://www.w3.org/2000/svg',
            },
            h('path', {
              d: 'M 3,8 C 1.5,8.8 0.5,10.2 0.5,11.5 C 0.5,13.2 2,14 4.5,14 C 8.5,14 12,13.2 15,11.8 C 19,10 23,9.6 26,10.2 L 29,12.8 C 29.8,13.4 30.6,12.8 30.3,12 L 29,9.2 L 30.3,6.5 C 30.6,5.7 29.8,5.1 29,5.7 L 26,8.2 C 22.8,7.6 19,6 14.5,4.8 C 10,3.5 5.5,5.8 3,8 Z',
              fill: 'currentColor',
            }),
            h('path', {
              d: 'M 10.5,11.2 C 12,13 13.5,14.2 15.2,14.2 C 16,14.2 16.2,13.5 15.6,12.8 C 14.8,11.8 13.6,11.2 12.5,11 Z',
              fill: 'currentColor',
              opacity: '0.8',
            }),
            h('circle', {
              cx: '4.2',
              cy: '9.5',
              r: '0.7',
              fill: '#ffffff',
            }),
            h('circle', {
              cx: '8',
              cy: '3.6',
              r: '0.6',
              fill: '#ffffff',
              opacity: '0.8',
            }),
          ),
        ),
      )
    }, [activeTheme, knobOffset])

    // The Claude spark the knob carries. It is built once: every ray is drawn at full length and
    // told the bloom it opens at, and the stylesheet scales it by the root's `--ces-bloom`, so a
    // drag re-renders none of this — and a keyboard jump still unfurls, because a scale eases.
    const claudeSparkNode = React.useMemo(() => {
      if (activeTheme !== 'claude') return null
      return h(
        'div',
        { className: 'ces-claude-spark', 'data-ces-part': 'claude-spark', 'aria-hidden': 'true' },
        h(
          'div',
          { className: 'ces-claude-spark__whirl' },
          h(
            'div',
            { className: 'ces-claude-spark__breath' },
            h(
              'svg',
              { viewBox: '-12 -12 24 24', xmlns: 'http://www.w3.org/2000/svg', focusable: 'false' },
              h('circle', { className: 'ces-claude-seed', 'data-ces-part': 'claude-seed', r: '1.7' }),
              CLAUDE_SPARK.map((ray, index) => h('line', {
                key: `ray-${index}`,
                className: 'ces-claude-ray',
                'data-ces-part': 'claude-ray',
                x1: '0',
                y1: '0',
                x2: String(ray.x),
                y2: String(ray.y),
                style: { '--ces-ray-opens': String(ray.opensAt) },
              })),
            ),
          ),
        ),
      )
    }, [activeTheme])

    // The words the clay says, ending a gap short of the knob's edge. A word is keyed by itself, so
    // a drag that stays within one band keeps the same nodes, and their turn-taking runs on
    // undisturbed; crossing into the next band swaps the words, and the new ones come in fresh.
    const claudeVerbsNode = React.useMemo(() => {
      if (verbSet === null) return null
      return h(
        'div',
        {
          className: 'ces-claude-verbs',
          'data-ces-part': 'claude-verbs',
          'data-set': verbSet,
          'aria-hidden': 'true',
          style: { width: `calc(${knobOffset} - ${KNOB_RADIUS + CLAUDE_VERB_GAP}px)` },
        },
        CLAUDE_VERBS[verbSet].map((verb) => h('span', {
          key: verb,
          className: verbSet === 'ultra' ? 'ces-claude-verb ces-claude-verb--ultra' : 'ces-claude-verb',
          'data-ces-part': 'claude-verb',
        }, verb)),
      )
    }, [verbSet, knobOffset])

    // The voiceprint's three layers: the same bars, one ahead of the knob and quiet, one behind it
    // as the aura the loud voice blooms, one as the voice itself. All are built once; the root's
    // `--ces-minimax-edge` is what moves the clip between them, and each bar's delay is inline for
    // the reason the stars' are — a negative delay written through a custom property is not honoured
    // in the real host. Only the pixels come and go with the loudness.
    const minimaxWaveNode = React.useMemo(() => {
      if (!minimax) return null
      const bars = (part, styleOf) => MINIMAX_WAVE.map((bar, index) => h('span', {
        key: `${part}-${index}`,
        className: 'ces-minimax-bar',
        'data-ces-part': part,
        style: styleOf(bar),
      }))
      return h(
        React.Fragment,
        null,
        h('div', { className: 'ces-minimax-track', 'data-ces-part': 'minimax-track', 'aria-hidden': 'true' },
          bars('minimax-bar', (bar) => ({ height: `${bar.height}px` }))),
        h('div', { className: 'ces-minimax-aura', 'data-ces-part': 'minimax-aura', 'aria-hidden': 'true' },
          bars('minimax-aura-bar', (bar) => ({ height: `${Math.round((bar.height * 1.45 + 1) * 10) / 10}px`, background: bar.aura, animationDelay: `${bar.auraDelay}s` }))),
        h('div', { className: 'ces-minimax-voice', 'data-ces-part': 'minimax-voice', 'aria-hidden': 'true' },
          MINIMAX_SPARK_WAVE.map((spark, index) => h('span', {
            key: `spark-${index}`,
            className: 'ces-minimax-spark',
            'data-ces-part': 'minimax-spark',
            style: {
              left: spark.left,
              background: spark.color,
              animationDuration: spark.duration,
              animationDelay: spark.delay,
              display: index < sparkCount ? undefined : 'none',
            },
          })),
          bars('minimax-voice-bar', (bar) => ({ height: `${bar.height}px`, background: bar.background, animationDelay: `${bar.delay}s` }))),
      )
    }, [minimax, sparkCount])

    // The five bars the knob carries. Their heights and colours are the stylesheet's, so the knob
    // only ever hands it the loudness.
    const minimaxGlyphNode = React.useMemo(() => {
      if (!minimax) return null
      return h(
        'div',
        { className: 'ces-minimax-glyph', 'data-ces-part': 'minimax-glyph', 'aria-hidden': 'true' },
        MINIMAX_GLYPH.map((_, index) => h('span', {
          key: `glyph-${index}`,
          className: 'ces-minimax-glyph__bar',
          'data-ces-part': 'minimax-glyph-bar',
        })),
      )
    }, [minimax])

    let rootStyle = { '--ces-energy': String(energy) }
    if (claude) rootStyle = { '--ces-energy': String(energy), '--ces-bloom': claudeBloomFor(ambiencePct, shownLevel).toFixed(3) }
    if (minimax) {
      rootStyle = {
        '--ces-energy': String(energy),
        '--ces-minimax-edge': knobOffset,
        '--ces-minimax-voice': voice.toFixed(3),
        '--ces-minimax-dip': (1 - MINIMAX_SPEAK_DIP * voice).toFixed(3),
        '--ces-minimax-halo': minimaxHaloFor(voice).toFixed(3),
      }
    }

    let ui = null
    if (host?.container && levelCount > 0) {
      ui = ReactDOM.createPortal(
        h(
          'div',
          {
            className: 'ces-inline',
            'data-ces-part': 'root',
            'data-theme': activeTheme,
            'data-speed': speed,
            'data-energy': energyOn ? '1' : '0',
            'data-motion': reducedMotion ? 'reduced' : 'full',
            'data-busy': busy ? '1' : '0',
            'data-off': claude ? (isOffLevel(shownLevel) ? '1' : '0') : undefined,
            'data-ultra': claude ? (ultra ? '1' : '0') : undefined,
            'data-voice': minimax ? (voice > 0 ? '1' : '0') : undefined,
            'data-dragging': claude || minimax ? (draft !== null ? '1' : '0') : undefined,
            style: rootStyle,
          },
          h(
            'div',
            {
              ref: trackRef,
              className: 'ces-track',
              'data-ces-part': 'track',
              role: 'slider',
              tabIndex: locked ? -1 : 0,
              'aria-label': t('effortLabel'),
              'aria-valuemin': 0,
              'aria-valuemax': Math.max(0, levelCount - 1),
              'aria-valuenow': shownIndex,
              'aria-valuetext': shownLevel !== null ? shownLevel.name : '',
              'aria-disabled': locked ? 'true' : undefined,
              title: trackTitle,
              onPointerDown: onTrackPointerDown,
              onPointerMove: onTrackPointerMove,
              onPointerUp: endDrag,
              onPointerCancel: endDrag,
              // A release the page never sees (the window lost focus, the pointer was taken away)
              // ends in this event; with nothing written during the drag it is the only way the
              // choice would otherwise be lost.
              onLostPointerCapture: endDrag,
              onKeyDown,
              onClick: swallow,
            },
            gemini ? h('div', {
              className: 'ces-gemini-track',
              'data-ces-part': 'gemini-track',
              'data-flow': geminiOn && !locked ? '1' : '0',
              'aria-hidden': 'true',
              style: {
                '--ces-gemini-edge': knobOffset,
                '--ces-gemini-reach': `${(22 + 88 * geminiStrength).toFixed(1)}%`,
                '--ces-gemini-strength': geminiOn ? (.74 + .26 * geminiStrength).toFixed(3) : '0',
              },
            }, h('div', { className: 'ces-gemini-pixels' })) : minimax ? minimaxWaveNode : h('div', {
              className: 'ces-fill',
              'data-ces-part': 'fill',
              // The fill ends at the knob's centre, and runs from blue to the position's colour.
              style: { width: knobOffset, background: fillBackgroundFor(shownPct, activeTheme) },
            }),
            // The nebula and its sweep: the opacity *is* the energy, which is the fade-in.
            !gemini && !minimax && h(
              'div',
              { className: 'ces-energy', 'data-ces-part': 'energy', style: { width: knobOffset } },
              h('div', { className: 'ces-energy__sweep', 'data-ces-part': 'sweep' }),
            ),
            whaleNode,
            // The stars, on a layer of their own so the nebula's half-opacity cannot dim them.
            !gemini && !minimax && h(
              'div',
              {
                ref: starsRef,
                className: 'ces-stars',
                'data-ces-part': 'stars',
                'data-rate': starRate.toFixed(4),
                style: { width: knobOffset, opacity: starLayerOpacity.toFixed(3) },
              },
              particleNodes,
            ),
            claudeVerbsNode,
            tickNodes,
            h('div', { className: 'ces-knob', 'data-ces-part': 'knob', style: { left: knobOffset } }, claudeSparkNode, minimaxGlyphNode),
          ),
          errorText !== null
            ? h('div', { className: 'ces-error', 'data-ces-part': 'error', role: 'status' }, errorText)
            : null,
        ),
        host.container,
      )
    }

    // The anchor: invisible, occupying nothing, and the two things this control needs from
    // the composer — the session id the slot hands it, and a way back to its own composer.
    return h('span', {
      ref: anchorRef,
      hidden: true,
      'data-ces-part': 'anchor',
      'aria-hidden': 'true',
    }, ui)
  }

  module.exports = { EffortSlider }
    }

    /** effort/styles.cjs */
    bodies["./effort/styles.cjs"          ] = function (module, exports, require) {
  /**
   * effort/styles.cjs — the slider's stylesheet.
   */
  const { CLAUDE_RAINBOW, CLAUDE_RAY_UNFURL, CLAUDE_VERB_ROOM, KNOB_RADIUS, KNOB_SIZE, MINIMAX_AURA_PERIOD, MINIMAX_GLYPH, MINIMAX_SPEAK_PERIOD, TRACK_HEIGHT } = require('./constants.cjs')
  const { claudeSparkPolygon, starHash01 } = require('./math.cjs')

  // Build the grid and two sparse glint masks on the same pixel coordinates.
  const [GEMINI_PIXELS, GEMINI_GLINT_A, GEMINI_GLINT_B] = (() => {
    const paths = ['', '', '']
    const glints = ['', '']
    const asMask = (shapes) => {
      const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='288' height='24'>${shapes}</svg>`
      return `url("data:image/svg+xml,${encodeURIComponent(svg).replace(/'/g, '%27')}")`
    }
    for (let row = 0; row < 6; row += 1) {
      for (let col = 0; col < 72; col += 1) {
        const index = row * 72 + col
        const noise = starHash01(index, 49)
        if (noise < .24) continue
        const level = noise < .57 ? 0 : noise < .86 ? 1 : 2
        const pixel = `M${col * 4 + 1} ${row * 4 + 1}h3v3h-3z`
        paths[level] += pixel
        if (level === 2) glints[starHash01(index, 73) < .5 ? 0 : 1] += pixel
      }
    }
    const shapes = paths.map((d, i) => `<path opacity='${[.4, .75, 1][i]}' d='${d}'/>`).join('')
    return [asMask(shapes), ...glints.map((d) => asMask(`<path d='${d}'/>`))]
  })()

  /**
   * One tile of paper grain for the Claude theme: fractal noise with its colour taken out, so the
   * blend it is drawn with can only add tooth to the paper and the clay, never tint them.
   */
  const CLAUDE_GRAIN = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='96' height='96'%3E%3Cfilter id='g'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='96' height='96' filter='url(%23g)'/%3E%3C/svg%3E")`

  /*
   * The slider's stylesheet.
   *
   * Colour comes from the shell's own design tokens, so both palettes follow for free:
   * the track's bed is the border token, and the blue is the shell's business accent with
   * the reference's `#4d93f8` behind it.
   *
   * Four layers ride the same geometry (the fill's width, the knob's left and every tick
   * all resolve to the knob's centre, so a level's mark and its fill end together):
   *
   *   .ces-fill    the completed part, "blue on the left → the colour of where you are"
   *   .ces-energy  the purple nebula and its sweep, opacity = the position's energy
   *   .ces-stars   the starfield, a layer of its own so the nebula's half-opacity at the
   *                high level cannot dim it out of sight
   *   .ces-knob    the thumb, as wide as the track is tall
   *
   * Energy covers only the completed part, so the track to the right of the knob keeps its
   * plain bed. Every star is one full-width strip crossing right to left with only the two
   * ends — both outside the visible window — fading, which is why the particles read as
   * never disappearing.
   */

      const EFFORT_CSS = `
button[role="menuitem"]:has(> .ces-inline[data-ces-part="host"]) { cursor: default; }
/* Keep the shell's chevron column so the value aligns with the model name. */
button[role="menuitem"]:has(> .ces-inline[data-ces-part="host"]) > svg { visibility: hidden; }
.ces-inline { --ces-accent: var(--dsw-alias-state-business-primary, var(--dsw-static-blue-450, #4d93f8)); box-sizing: border-box; flex-basis: 100%; width: 100%; min-width: 0; }
.ces-track { position: relative; box-sizing: border-box; height: ${TRACK_HEIGHT}px; margin-top: 2px; border-radius: 999px; background: var(--dsw-alias-border-l1, rgba(15, 17, 21, .08)); cursor: pointer; touch-action: none; user-select: none; -webkit-user-select: none; }
.ces-track:focus-visible { outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--ces-accent)); outline-offset: 2px; }
.ces-fill { position: absolute; top: 0; bottom: 0; left: 0; border-radius: 999px; pointer-events: none; }
.ces-tick { position: absolute; top: 50%; width: 3px; height: 3px; margin: -1.5px 0 0 -1.5px; border-radius: 50%; background: color-mix(in srgb, var(--dsw-alias-label-primary, #0f1115) 26%, transparent); pointer-events: none; }
.ces-tick[data-on='1'] { background: rgba(255, 255, 255, .5); }
/* The knob is the track's height across, so it fills the tube's mouth and never shows a cut edge. */
.ces-knob { position: absolute; top: 50%; width: ${KNOB_SIZE}px; height: ${KNOB_SIZE}px; margin: ${-KNOB_RADIUS}px 0 0 ${-KNOB_RADIUS}px; border-radius: 50%; background: #fff; box-shadow: 0 1px 5px rgba(0, 0, 0, .34), 0 0 0 .5px rgba(0, 0, 0, .06); pointer-events: none; }
.ces-error { margin-top: 6px; font-size: 11px; line-height: 16px; color: var(--dsw-alias-state-error-primary, #e5484d); }
/* Reaching the top level replaces the row's value text with the quota notice for a second, then
   flips it to the level's own name. It is an overlay this plugin draws and never a rewrite: the
   phrase is laid over the value cell, the shell's own text is hushed rather than changed, and the
   moment the flip ends the two are indistinguishable, which is why the notice can simply be
   dropped again. Nothing is painted behind it — a copied backdrop is one more colour to get
   wrong — so the notice is text on whatever the row already has.

   Both faces end at the cell's right edge, which is where the shell draws the value: the cell is
   wider than the word it holds, so centring would strand a short name like "Max" in the middle of
   the row. The wider phrase simply spills to the left of the same edge. */
.ces-notice { position: absolute; display: flex; align-items: center; justify-content: flex-end; white-space: nowrap; pointer-events: none; perspective: 260px; }
.ces-notice__inner { position: absolute; inset: 0; transform-style: preserve-3d; transition: transform .42s cubic-bezier(.2, .7, .3, 1); }
.ces-notice[data-flipped='1'] .ces-notice__inner { transform: rotateX(180deg); }
/* Both faces fill the same box, so the flip turns one line over in place instead of swapping two. */
.ces-notice__face { position: absolute; inset: 0; display: flex; align-items: center; justify-content: flex-end; backface-visibility: hidden; -webkit-backface-visibility: hidden; }
.ces-notice__face--back { transform: rotateX(180deg); }
/* The shell's own value text while the notice covers it: invisible, still exactly as it was. */
.ces-cell-hushed { color: transparent !important; }
/* The lit state: one variable drives it. Only the track's glow and the energy layer's opacity
   interpolate it, so "powering up" is a composited colour transition rather than a per-frame
   script. With no energy the particles are paused instead of animating invisibly. */
.ces-inline[data-energy='1'] .ces-track { box-shadow: 0 0 calc(var(--ces-energy, 0) * 16px) rgba(168, 85, 247, .5); }
.ces-inline[data-energy='0'] .ces-star, .ces-inline[data-energy='0'] .ces-energy__sweep { animation-play-state: paused; }
.ces-energy { position: absolute; top: 0; bottom: 0; left: 0; border-radius: 999px; overflow: hidden; pointer-events: none; opacity: var(--ces-energy, 0); transition: opacity .2s ease; background: linear-gradient(90deg, #3b1178 0%, #6d28d9 30%, #9333ea 62%, #c084fc 100%); }
/* The stars ride their own layer, and their opacity has a floor: at the high level the nebula
   above is only half opaque, and nesting them inside it would halve every star again. Density
   is what expresses "more energy", not the layer's fade. */
.ces-stars { position: absolute; top: 0; bottom: 0; left: 0; border-radius: 999px; overflow: hidden; pointer-events: none; transition: opacity .2s ease; }
/* Durations and phases are written inline on the elements by the component and deliberately do
   not travel through custom properties: a var() in an animation's timing is not honoured for
   a negative delay in the real host, which left every star bunched at the start.
   --ces-b is not part of the timing, only of the dot's size and brightness. */
.ces-star { position: absolute; left: 0; right: 0; height: 3px; margin-top: -1.5px; pointer-events: none; animation-name: ces-star-sweep; animation-timing-function: linear; animation-iteration-count: infinite; }
.ces-star__dot { position: absolute; left: 100%; top: 0; width: 3px; height: 3px; margin-left: -1.5px; border-radius: 50%; background: #fff; box-shadow: 0 0 4px rgba(255, 255, 255, .85); opacity: var(--ces-b, 1); transform: scale(var(--ces-b, 1)); }
@keyframes ces-star-sweep { 0% { transform: translate3d(0, 0, 0); opacity: 0; } 6% { opacity: 1; } 94% { opacity: 1; } 100% { transform: translate3d(-100%, 0, 0); opacity: 0; } }
.ces-energy__sweep { position: absolute; inset: 0; background: linear-gradient(100deg, transparent 18%, rgba(255, 255, 255, .30) 50%, transparent 82%); transform: translateX(100%); animation: ces-sweep 2.4s linear infinite; }
@keyframes ces-sweep { 0% { transform: translateX(100%); } 100% { transform: translateX(-100%); } }
body[data-ds-dark-theme] .ces-star__dot { background: #f5f3ff; box-shadow: 0 0 5px rgba(216, 180, 254, .95); }
/* DeepSeek deep sea whale theme: ocean bioluminescence, drifting bubbles, and cruising whale */
.ces-inline[data-theme='deepseek'][data-energy='1'] .ces-track { box-shadow: 0 0 calc(var(--ces-energy, 0) * 16px) rgba(56, 189, 248, .6); }
.ces-inline[data-energy='0'] .ces-whale { animation-play-state: paused; }
.ces-inline[data-theme='deepseek'] .ces-energy { background: linear-gradient(90deg, #082f49 0%, #0369a1 30%, #0284c7 62%, #38bdf8 100%); }
.ces-inline[data-theme='deepseek'] .ces-energy__sweep { background: linear-gradient(100deg, transparent 15%, rgba(56, 189, 248, .25) 35%, rgba(255, 255, 255, .45) 50%, rgba(56, 189, 248, .25) 65%, transparent 85%); animation: ces-ocean-sweep 2.6s linear infinite; }
@keyframes ces-ocean-sweep { 0% { transform: translateX(100%); } 100% { transform: translateX(-100%); } }
.ces-inline[data-theme='deepseek'] .ces-star { animation-name: ces-bubble-sweep; }
.ces-inline[data-theme='deepseek'] .ces-star__dot { width: 4px; height: 4px; margin-left: -2px; border-radius: 50%; background: radial-gradient(circle at 30% 30%, #ffffff 10%, rgba(125, 211, 252, .9) 45%, rgba(14, 165, 233, .35) 85%, transparent 100%); border: 0.5px solid rgba(224, 242, 254, .85); box-shadow: 0 0 4px rgba(56, 189, 248, .75); }
body[data-ds-dark-theme] .ces-inline[data-theme='deepseek'] .ces-star__dot { background: radial-gradient(circle at 30% 30%, #ffffff 15%, #38bdf8 55%, rgba(2, 132, 199, .4) 90%); box-shadow: 0 0 5px rgba(56, 189, 248, .9); }
@keyframes ces-bubble-sweep { 0% { transform: translate3d(0, 0, 0); opacity: 0; } 6% { opacity: 1; } 30% { transform: translate3d(-30%, -1.5px, 0); } 65% { transform: translate3d(-65%, 1.2px, 0); } 94% { opacity: 1; } 100% { transform: translate3d(-100%, 0, 0); opacity: 0; } }
.ces-whale-track { position: absolute; top: 0; bottom: 0; left: 0; border-radius: 999px; overflow: hidden; pointer-events: none; }
/* A theme's own part is hidden under another theme by the root's [data-theme], never by a bare
   .ces-inline: the bridge's host in the shell's row is a .ces-inline too, with no theme on it,
   so a bare :not([data-theme=…]) matches through the host and hides the part under its own theme. */
.ces-inline[data-theme]:not([data-theme='deepseek']) .ces-whale-track { display: none; }
.ces-whale { position: absolute; top: 50%; left: 0; right: 0; height: 14px; margin-top: -7px; pointer-events: none; opacity: var(--ces-energy, 0); transition: opacity .2s ease; animation-name: ces-whale-swim; animation-duration: 5.5s; animation-timing-function: linear; animation-iteration-count: infinite; }
.ces-whale__svg { position: absolute; left: 100%; top: 0; color: #38bdf8; filter: drop-shadow(0 0 4px rgba(56, 189, 248, .85)); pointer-events: none; }
body[data-ds-dark-theme] .ces-whale__svg { color: #7dd3fc; filter: drop-shadow(0 0 5px rgba(125, 211, 252, .95)); }
@keyframes ces-whale-swim { 0% { transform: translate3d(0, 0, 0); opacity: 0; } 8% { opacity: 1; transform: translate3d(-8%, -1.8px, 0); } 25% { transform: translate3d(-25%, 1.5px, 0); } 50% { transform: translate3d(-50%, -1.8px, 0); } 75% { transform: translate3d(-75%, 1.5px, 0); } 92% { opacity: 1; transform: translate3d(-92%, -1px, 0); } 100% { transform: translate3d(calc(-100% - 32px), 0, 0); opacity: 0; } }
/* Gemini: a stationary gradient beneath a density envelope that opens leftward from the knob. */
.ces-inline[data-theme='gemini'] .ces-track {
  --ces-gemini-light: linear-gradient(90deg, #185bd8, #178351 32%, #a56b06 66%, #c12d45);
  background: linear-gradient(90deg, rgba(66, 133, 244, .36), rgba(52, 168, 83, .30) 32%, rgba(251, 188, 5, .34) 66%, rgba(234, 67, 53, .36)), var(--dsw-alias-border-l1, rgba(15, 17, 21, .08));
  box-shadow: inset 0 1px 2px rgba(15, 17, 21, .19), inset 0 0 0 1px var(--dsw-alias-border-l1, rgba(15, 17, 21, .08));
}
body[data-ds-dark-theme] .ces-inline[data-theme='gemini'] .ces-track { --ces-gemini-light: linear-gradient(90deg, #b0d7ff, #a5f5bd 32%, #ffeb9b 66%, #ffb1ab); }
.ces-gemini-track {
  --ces-gemini-limit: var(--ces-gemini-edge, 0px);
  position: absolute;
  inset: 0;
  pointer-events: none;
  clip-path: inset(0 calc(100% - var(--ces-gemini-limit)) 0 0 round ${TRACK_HEIGHT / 2}px 0 0 ${TRACK_HEIGHT / 2}px);
  mask-image: linear-gradient(90deg, transparent calc(var(--ces-gemini-limit) - var(--ces-gemini-reach, 0%)), #000 calc(var(--ces-gemini-limit) - 12px));
  opacity: var(--ces-gemini-strength, 0);
}
.ces-gemini-pixels {
  position: absolute;
  inset: 0;
  background: var(--ces-gemini-light);
  mask: ${GEMINI_PIXELS} left center / 288px 24px repeat-x;
}
/* Travelling crests and troughs only paint through the pixel mask; the track underneath never moves. */
@media (prefers-reduced-motion: no-preference) and (forced-colors: none) {
  .ces-inline[data-motion='full'] .ces-gemini-track[data-flow='1'] { --ces-gemini-limit: max(var(--ces-gemini-edge), 50px); }
  .ces-inline[data-motion='full'] .ces-gemini-track[data-flow='1'] .ces-gemini-pixels::after {
    content: '';
    position: absolute;
    inset: 0 auto 0 -16px;
    width: 300%;
    background: repeating-linear-gradient(90deg,
      rgba(19, 15, 78, .76) 0%, transparent 2.5%, rgba(136, 97, 255, .62) 4.8%,
      #fff 7.1%, #fff 8.4%, rgba(66, 219, 255, .92) 10.2%,
      rgba(66, 219, 255, .2) 13.2%, rgba(19, 15, 78, .76) calc(100% / 6));
    animation: ces-gemini-wave 1.8s linear infinite;
  }
  .ces-inline[data-motion='full'] .ces-gemini-track[data-flow='1']::before,
  .ces-inline[data-motion='full'] .ces-gemini-track[data-flow='1']::after {
    content: '';
    position: absolute;
    inset: 0;
    z-index: 1;
    background: #f8fcff;
    mask: ${GEMINI_GLINT_A} left center / 288px 24px repeat-x;
    animation: ces-gemini-glint 2.9s ease-in-out -1.1s infinite;
  }
  .ces-inline[data-motion='full'] .ces-gemini-track[data-flow='1']::after {
    mask-image: ${GEMINI_GLINT_B};
    animation-duration: 3.7s;
    animation-delay: -2.2s;
  }
}
@keyframes ces-gemini-glint {
  0%, 52%, 100% { opacity: 0; }
  15% { opacity: .86; }
}
@keyframes ces-gemini-wave {
  from { transform: translateX(0) skewX(-21deg); }
  to { transform: translateX(calc(-100% / 3)) skewX(-21deg); }
}
.ces-inline[data-theme]:not([data-theme='gemini']) .ces-gemini-track { display: none; }
.ces-inline[data-theme='gemini'] .ces-tick { top: auto; bottom: 2px; width: 4px; height: 1px; margin: 0 0 0 -2px; background: currentColor; opacity: .5; }
.ces-inline[data-theme='gemini'] .ces-knob { width: 22px; height: 26px; margin: -13px 0 0 -11px; border-radius: 7px; background: linear-gradient(#fff, #e4e8ef); box-shadow: 0 1px 3px rgba(0, 0, 0, .38), inset 0 0 0 1px rgba(255, 255, 255, .65); }
.ces-inline[data-theme='gemini'] .ces-knob::after { content: ''; position: absolute; inset: 7px 10px; border-radius: 2px; background: #9fa9b8; box-shadow: 1px 0 #fff; }
@media (forced-colors: active) {
  .ces-inline[data-theme='gemini'] .ces-knob { background: ButtonFace; outline: 1px solid ButtonText; }
  .ces-inline[data-theme='gemini'] .ces-knob::after { background: ButtonText; }
  .ces-inline[data-theme='gemini'] .ces-gemini-track { background: none; mask: none; opacity: 1; border-bottom: 2px solid Highlight; }
  .ces-inline[data-theme='gemini'] .ces-gemini-pixels { display: none; }
}
/* ── Claude: the spark that blooms ──────────────────────────────────────────────────────────
   Not a skin over the starfield: this theme draws Claude thinking. The track is a groove pressed
   into paper, and the fill is clay that thinks out loud — Claude Code's spinner words, lettered
   behind the knob. The knob is the Claude spark, bloomed as far as the position says, and every
   stop still ahead is inked with the glyph the spark will become there. At the top the clay
   fires into a kiln and the word is \`ultrathink\`, in the colours the CLI gives it.

   The palette lives in variables the dark palette re-points, and the glows compose through
   them, so no state has to restate the groove or the pebble it sits on. */
.ces-inline[data-theme='claude'] { --ces-claude-paper: #ece6dc; --ces-claude-groove: inset 0 1px 2px rgba(74, 46, 24, .18), inset 0 -1px 0 rgba(255, 255, 255, .6); --ces-claude-ink: rgba(110, 68, 44, .45); --ces-claude-pebble: radial-gradient(circle at 34% 28%, #fffefb 0%, #f7f2ea 58%, #e9e1d3 100%); --ces-claude-glow: 0 0 0 transparent; --ces-claude-halo: 0 0 0 transparent; }
body[data-ds-dark-theme] .ces-inline[data-theme='claude'] { --ces-claude-paper: #2b2825; --ces-claude-groove: inset 0 1px 2px rgba(0, 0, 0, .55), inset 0 -1px 0 rgba(255, 255, 255, .05); --ces-claude-ink: rgba(240, 222, 204, .36); --ces-claude-pebble: radial-gradient(circle at 34% 28%, #fdfaf4 0%, #f1ebe0 58%, #ddd4c5 100%); }
.ces-inline[data-theme='claude'][data-energy='1'] { --ces-claude-glow: 0 0 calc(var(--ces-energy, 0) * 12px) rgba(217, 119, 87, .32); --ces-claude-halo: 0 0 calc(var(--ces-energy, 0) * 12px) rgba(217, 119, 87, .5); }
.ces-inline[data-theme='claude'][data-ultra='1'] { --ces-claude-glow: 0 0 14px rgba(235, 95, 87, .22), 0 0 24px rgba(130, 170, 220, .2); --ces-claude-halo: 0 0 10px 1px rgba(250, 195, 95, .55), 0 0 18px 3px rgba(200, 130, 180, .32); }
.ces-inline[data-theme='claude'] .ces-track { background: var(--ces-claude-paper); box-shadow: var(--ces-claude-groove), var(--ces-claude-glow); }
/* Paper and clay share one grain, blended so it can only add tooth, never colour. */
.ces-inline[data-theme='claude'] .ces-track::before, .ces-inline[data-theme='claude'] .ces-fill::after { content: ''; position: absolute; inset: 0; border-radius: inherit; background: ${CLAUDE_GRAIN} 0 0 / 96px 96px; mix-blend-mode: soft-light; opacity: .55; pointer-events: none; }
/* The stops still ahead are inked with the spark they will show — the seed, then the spark with
   one, two or all three of its groups open — so the track reads as its own legend. Passed stops
   sink into the clay. */
.ces-inline[data-theme='claude'] .ces-tick { width: 8px; height: 8px; margin: -4px 0 0 -4px; border-radius: 0; background: var(--ces-claude-ink); transition: opacity .3s ease; }
.ces-inline[data-theme='claude'] .ces-tick[data-bloom='0'] { width: 3px; height: 3px; margin: -1.5px 0 0 -1.5px; border-radius: 50%; }
.ces-inline[data-theme='claude'] .ces-tick[data-bloom='1'] { clip-path: ${claudeSparkPolygon(15, 1)}; }
.ces-inline[data-theme='claude'] .ces-tick[data-bloom='2'] { width: 9px; height: 9px; margin: -4.5px 0 0 -4.5px; clip-path: ${claudeSparkPolygon(15, 2)}; }
.ces-inline[data-theme='claude'] .ces-tick[data-bloom='3'] { width: 10px; height: 10px; margin: -5px 0 0 -5px; clip-path: ${claudeSparkPolygon(15, 3)}; }
.ces-inline[data-theme='claude'] .ces-tick[data-on='1'] { opacity: 0; }
/* The kiln is the energy layer, re-purposed: nothing until \`ultrathink\`, when the clay fires —
   dark through, with the heat at the knob and a faint rainbow passing through it. */
.ces-inline[data-theme='claude'] .ces-energy { opacity: 0; transition: opacity .5s ease; background: radial-gradient(130% 170% at 100% 50%, rgba(255, 138, 70, .42) 0%, rgba(255, 138, 70, 0) 46%), linear-gradient(90deg, #22100a 0%, #34170d 55%, #4a1f10 100%); }
.ces-inline[data-theme='claude'][data-ultra='1'] .ces-energy { opacity: 1; }
.ces-inline[data-theme='claude'] .ces-energy__sweep { background: linear-gradient(100deg, transparent 25%, rgba(250, 195, 95, .16) 42%, rgba(130, 170, 220, .16) 58%, transparent 75%); animation: ces-sweep 3.6s ease-in-out infinite; }
/* Embers rise only in the kiln — drifting back from the knob and up out of the clay, flickering.
   Below \`ultrathink\` the field is not drawn at all, so it costs nothing. */
.ces-inline[data-theme='claude']:not([data-ultra='1']) .ces-stars { display: none; }
.ces-inline[data-theme='claude'] .ces-star { animation-name: ces-claude-ember; }
.ces-inline[data-theme='claude'] .ces-star__dot { top: .5px; width: 2px; height: 2px; margin-left: -1px; background: #ffd9b0; box-shadow: 0 0 4px 1px rgba(255, 138, 76, .55); }
@keyframes ces-claude-ember { 0% { transform: translate3d(0, 0, 0); opacity: 0; } 8% { opacity: 1; } 40% { opacity: .55; } 60% { opacity: 1; } 100% { transform: translate3d(-100%, -8px, 0); opacity: 0; } }
/* The words, lettered in ink on the clay and ending short of the knob, with Claude Code's glint
   passing through them. Three take turns. A set only shows once the clay has room for its widest
   word — the words box is its own container, so the room is measured where it is, not guessed —
   and the soft left edge keeps a word that has just made room from starting on a hard cut. The
   background shorthand resets the clip, so every rule that sets a background sets it again. */
.ces-claude-verbs { position: absolute; top: 0; bottom: 0; left: 0; overflow: hidden; pointer-events: none; container-type: inline-size; -webkit-mask-image: linear-gradient(90deg, transparent, #000 6px); mask-image: linear-gradient(90deg, transparent, #000 6px); }
@container (width < ${CLAUDE_VERB_ROOM.calm}px) { .ces-claude-verbs[data-set='calm'] .ces-claude-verb { visibility: hidden; } }
@container (width < ${CLAUDE_VERB_ROOM.deep}px) { .ces-claude-verbs[data-set='deep'] .ces-claude-verb { visibility: hidden; } }
.ces-claude-verb { position: absolute; right: 0; top: 50%; font: italic 500 12px/1 "Copernicus", "Tiempos Text", Georgia, "Iowan Old Style", "Palatino Linotype", "Book Antiqua", serif; letter-spacing: .01em; white-space: nowrap; color: transparent; background: linear-gradient(100deg, #4a2210 0%, #4a2210 44%, #fbe1cf 50%, #4a2210 56%, #4a2210 100%) 0 0 / 300% 100%; -webkit-background-clip: text; background-clip: text; opacity: 0; transform: translateY(-50%); animation: ces-claude-verb 8.4s ease-in-out infinite, ces-claude-glint 2.8s linear infinite; }
.ces-claude-verb:nth-child(2) { animation-delay: -5.6s; }
.ces-claude-verb:nth-child(3) { animation-delay: -2.8s; }
.ces-claude-verb--ultra { opacity: 1; font-weight: 600; letter-spacing: .03em; background: linear-gradient(90deg, ${CLAUDE_RAINBOW.join(', ')}, ${CLAUDE_RAINBOW[0]}) 0 0 / 200% 100%; -webkit-background-clip: text; background-clip: text; animation: ces-claude-rainbow 3.2s linear infinite; filter: drop-shadow(0 0 5px rgba(250, 195, 95, .3)); }
@keyframes ces-claude-verb { 0% { opacity: 0; transform: translateY(-10%); } 5% { opacity: 1; transform: translateY(-50%); } 28% { opacity: 1; transform: translateY(-50%); } 33.33%, 100% { opacity: 0; transform: translateY(-90%); } }
@keyframes ces-claude-glint { 0% { background-position: 100% 0; } 100% { background-position: 0% 0; } }
@keyframes ces-claude-rainbow { 0% { background-position: 0% 0; } 100% { background-position: 200% 0; } }
/* The knob is an ivory pebble carrying the spark, lifted a little while it is held. Reaching
   \`ultrathink\` fires one flare off it: the rule starts to match when the level does, which is
   what starts the animation, and it runs once. */
.ces-inline[data-theme='claude'] .ces-knob { background: var(--ces-claude-pebble); box-shadow: 0 1px 2px rgba(74, 42, 20, .28), 0 3px 9px rgba(74, 42, 20, .16), inset 0 0 0 .5px rgba(120, 80, 50, .22), var(--ces-claude-halo); transition: transform .18s ease; }
.ces-inline[data-theme='claude'][data-dragging='1'] .ces-knob { transform: scale(1.08); }
.ces-inline[data-theme='claude'] .ces-knob::after { content: ''; position: absolute; inset: 0; border-radius: 50%; pointer-events: none; opacity: 0; box-shadow: 0 0 0 2px rgba(250, 195, 95, .9), 0 0 12px 2px rgba(235, 95, 87, .55); }
.ces-inline[data-theme='claude'][data-ultra='1'] .ces-knob::after { animation: ces-claude-flare .9s cubic-bezier(.15, .7, .3, 1) 1; }
@keyframes ces-claude-flare { 0% { opacity: .95; transform: scale(1); } 100% { opacity: 0; transform: scale(1.7); } }
/* The spark turns slowly while there is any thinking, breathes, and whirls for \`ultrathink\`
   alone: three nested boxes, so starting or stopping one never makes the others jump. */
.ces-claude-spark { position: absolute; top: 50%; left: 50%; width: 20px; height: 20px; margin: -10px 0 0 -10px; pointer-events: none; animation: ces-claude-turn 18s linear infinite; }
.ces-claude-spark__whirl, .ces-claude-spark__breath { width: 100%; height: 100%; }
.ces-claude-spark__whirl { animation: ces-claude-turn 3s linear infinite paused; }
.ces-claude-spark__breath { animation: ces-claude-breathe 3.2s ease-in-out infinite; }
.ces-claude-spark svg { display: block; width: 100%; height: 100%; overflow: visible; }
.ces-inline[data-theme]:not([data-theme='claude']) .ces-claude-spark { display: none; }
.ces-inline[data-off='1'] .ces-claude-spark, .ces-inline[data-off='1'] .ces-claude-spark__breath { animation-play-state: paused; }
.ces-inline[data-ultra='1'] .ces-claude-spark__whirl { animation-play-state: running; }
/* A ray opens with the bloom alone — the arithmetic of claudeRayOpenness — and springs a little
   past its length on the way. Its stroke ignores the scale, so a closing ray stays a round
   petal all the way down into the seed. */
.ces-claude-seed { fill: #d97757; }
.ces-claude-ray { stroke: #d97757; stroke-width: 2.4px; stroke-linecap: round; vector-effect: non-scaling-stroke; transform-box: view-box; transform-origin: 0 0; transform: scale(clamp(0, calc((var(--ces-bloom, 0) - var(--ces-ray-opens, 0)) / ${CLAUDE_RAY_UNFURL}), 1)); transition: transform .42s cubic-bezier(.2, .9, .3, 1.25), stroke .45s ease; }
${CLAUDE_RAINBOW.map((color, k) => `.ces-inline[data-ultra='1'] .ces-claude-ray:nth-of-type(${CLAUDE_RAINBOW.length}n+${k + 1}) { stroke: ${color}; }`).join('\n')}
@keyframes ces-claude-turn { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
@keyframes ces-claude-breathe { 0%, 100% { transform: scale(.93); } 50% { transform: scale(1.05); } }
/* ── MiniMax: the voiceprint ─────────────────────────────────────────────────────────────
   The track is the MiniMax mark's sound wave, laid out as bars: a murmur at the left end, full
   height at the right, in the mark's own magenta → orange. The knob is the playhead. Two layers
   draw the same bars — the voice, clipped at the knob and rippling, and the rest of the wave
   ahead of it, left quiet — so the track always shows how loud it gets and how much has been
   spoken. The knob carries five bars of its own, dots on an off level and a full wave on top. */
.ces-inline[data-theme='minimax'] .ces-track {
  background: linear-gradient(90deg, rgba(226, 22, 127, .10), rgba(255, 98, 58, .13)), var(--dsw-alias-border-l1, rgba(15, 17, 21, .08));
  box-shadow: inset 0 1px 2px rgba(15, 17, 21, .14), inset 0 0 0 1px var(--dsw-alias-border-l1, rgba(15, 17, 21, .08));
}
body[data-ds-dark-theme] .ces-inline[data-theme='minimax'] .ces-track { background: linear-gradient(90deg, rgba(226, 22, 127, .17), rgba(255, 98, 58, .19)), var(--dsw-alias-border-l1, rgba(15, 17, 21, .08)); }
.ces-inline[data-theme='minimax'][data-energy='1'] .ces-track { box-shadow: inset 0 1px 2px rgba(15, 17, 21, .14), inset 0 0 0 1px var(--dsw-alias-border-l1, rgba(15, 17, 21, .08)), 0 0 calc(var(--ces-energy, 0) * 10px) rgba(226, 22, 127, .32); }
/* Three layers ride the same bar table: the rest of the wave ahead of the knob, the aura behind
   the spoken bars, and the voice itself. The two behind the knob are cut where it stands, which
   is 28px across and hides the cut wherever it is. */
.ces-minimax-track, .ces-minimax-aura, .ces-minimax-voice { position: absolute; inset: 0; display: flex; align-items: center; justify-content: space-between; pointer-events: none; }
.ces-minimax-track, .ces-minimax-voice { padding: 0 10px; }
/* The aura is the voice's halo: the same bars, wider and taller, blurred until they are light
   rather than a second wave. It also comes in along the track, so a murmur stays a murmur even
   when the loudest voice has its full halo. */
.ces-minimax-aura { padding: 0 9px; overflow: hidden; filter: blur(2.2px); opacity: calc(var(--ces-minimax-halo, 0) * .5); transition: opacity .25s ease; -webkit-mask-image: linear-gradient(90deg, transparent 0%, rgba(0, 0, 0, .3) 34%, #000 78%); mask-image: linear-gradient(90deg, transparent 0%, rgba(0, 0, 0, .3) 34%, #000 78%); }
body[data-ds-dark-theme] .ces-minimax-aura { opacity: calc(var(--ces-minimax-halo, 0) * .8); }
.ces-minimax-track { clip-path: inset(0 0 0 var(--ces-minimax-edge, 0px) round 0 ${TRACK_HEIGHT / 2}px ${TRACK_HEIGHT / 2}px 0); }
.ces-minimax-aura, .ces-minimax-voice { clip-path: inset(0 calc(100% - var(--ces-minimax-edge, 0px)) 0 0 round ${TRACK_HEIGHT / 2}px 0 0 ${TRACK_HEIGHT / 2}px); }
.ces-minimax-bar { flex: 0 1 3px; min-width: 0; border-radius: 99px; }
.ces-minimax-aura .ces-minimax-bar { flex-basis: 5px; }
.ces-minimax-track .ces-minimax-bar { background: color-mix(in srgb, var(--dsw-alias-label-primary, #0f1115) 18%, transparent); }
/* A theme's own part is hidden under another theme by the root's [data-theme], like the others. */
.ces-inline[data-theme]:not([data-theme='minimax']) .ces-minimax-track,
.ces-inline[data-theme]:not([data-theme='minimax']) .ces-minimax-aura,
.ces-inline[data-theme]:not([data-theme='minimax']) .ces-minimax-voice,
.ces-inline[data-theme]:not([data-theme='minimax']) .ces-minimax-glyph { display: none; }
.ces-inline[data-theme='minimax'] .ces-tick { top: auto; bottom: 2px; width: 4px; height: 1px; margin: 0 0 0 -2px; border-radius: 0; background: currentColor; opacity: .45; }
/* The playhead carries a light: the bed warms as the knob approaches, and the voice glows. */
.ces-minimax-voice { background: radial-gradient(76px 26px at var(--ces-minimax-edge, 0px) 50%, rgba(255, 104, 88, .2), transparent 100%); filter: drop-shadow(0 0 2px rgba(255, 60, 110, .5)); }
/* The pixels that fly off the voice: each rises from the midline and fades, on its own clock. */
.ces-minimax-spark { position: absolute; top: 50%; width: 2px; height: 2px; margin: -1px 0 0 -1px; border-radius: .5px; pointer-events: none; }
/* The ripple: every bar breathes about the track's midline, each a little behind the one to its
   right, so one crest runs from the knob back along the voice. Its depth is the loudness, which
   the root carries; each bar's delay is written on the bar itself. The aura keeps the wavelength
   on a slower clock, so it never quite moves with the voice it surrounds. */
@media (prefers-reduced-motion: no-preference) and (forced-colors: none) {
  .ces-inline[data-motion='full'][data-voice='1'] .ces-minimax-voice .ces-minimax-bar { animation: ces-minimax-speak ${MINIMAX_SPEAK_PERIOD}s cubic-bezier(.45, 0, .55, 1) infinite; }
  .ces-inline[data-motion='full'][data-voice='1'] .ces-minimax-aura .ces-minimax-bar { animation: ces-minimax-speak ${MINIMAX_AURA_PERIOD}s cubic-bezier(.45, 0, .55, 1) infinite; }
  .ces-inline[data-motion='full'][data-voice='1'] .ces-minimax-spark { animation: ces-minimax-spark 2s linear infinite; }
  .ces-inline[data-motion='full'][data-voice='1'] .ces-minimax-glyph__bar { animation: ces-minimax-glyph-speak .9s ease-in-out infinite; }
  .ces-minimax-glyph__bar:nth-child(2) { animation-delay: -.13s; }
  .ces-minimax-glyph__bar:nth-child(3) { animation-delay: -.26s; }
  .ces-minimax-glyph__bar:nth-child(4) { animation-delay: -.39s; }
  .ces-minimax-glyph__bar:nth-child(5) { animation-delay: -.52s; }
}
@keyframes ces-minimax-speak { 0%, 100% { transform: scaleY(1); } 50% { transform: scaleY(var(--ces-minimax-dip, 1)); } }
@keyframes ces-minimax-glyph-speak { 0%, 100% { transform: scaleY(1); } 50% { transform: scaleY(.55); } }
@keyframes ces-minimax-spark { 0% { transform: translate3d(0, 4px, 0); opacity: 0; } 22% { opacity: 1; } 70% { opacity: .85; } 100% { transform: translate3d(0, -11px, 0); opacity: 0; } }
/* The knob is a white ball ringed in the mark's gradient — the ring takes its colour from the
   loudness, so an off level is a plain ball — carrying the five bars, and lifted a little while
   it is held. The bars stand at the loudness: dots when nothing is thought, a full wave on top. */
.ces-inline[data-theme='minimax'] .ces-knob { box-sizing: border-box; border: 1.5px solid transparent; background: linear-gradient(#fff, #fff) padding-box, linear-gradient(135deg, rgba(226, 22, 127, var(--ces-minimax-voice, 0)), rgba(255, 98, 58, var(--ces-minimax-voice, 0))) border-box; box-shadow: 0 1px 5px rgba(15, 17, 21, .32), 0 0 0 .5px rgba(15, 17, 21, .06), 0 0 calc(var(--ces-minimax-voice, 0) * 6px) rgba(255, 98, 58, .3); transition: transform .18s ease; }
.ces-inline[data-theme='minimax'][data-dragging='1'] .ces-knob { transform: scale(1.08); }
.ces-minimax-glyph { position: absolute; top: 50%; left: 50%; width: 16px; height: 14px; margin: -7px 0 0 -8px; display: flex; align-items: center; justify-content: space-between; pointer-events: none; transform: scaleY(calc(.16 + .84 * var(--ces-minimax-voice, 0))); transition: transform .3s cubic-bezier(.23, 1, .32, 1); }
.ces-minimax-glyph__bar { width: 2px; border-radius: 1px; }
${MINIMAX_GLYPH.map((height, k) => `.ces-minimax-glyph__bar:nth-child(${k + 1}) { height: ${height}px; background: ${k === 0 ? '#e2167f' : k === MINIMAX_GLYPH.length - 1 ? '#ff623a' : `color-mix(in srgb, #e2167f ${100 - (100 * k) / (MINIMAX_GLYPH.length - 1)}%, #ff623a)`}; }`).join('\n')}
@media (forced-colors: active) {
  .ces-inline[data-theme='minimax'] .ces-knob { background: ButtonFace; outline: 1px solid ButtonText; }
  .ces-inline[data-theme='minimax'] .ces-minimax-glyph__bar { background: ButtonText; }
  .ces-minimax-track .ces-minimax-bar { background: GrayText; }
  .ces-minimax-voice .ces-minimax-bar { background: Highlight; }
  .ces-inline[data-theme='minimax'] .ces-minimax-aura { opacity: 0; }
  .ces-minimax-spark { display: none; }
}
/* A reader who asked for less motion keeps the energy and loses the travel: the sweep is
   dropped and the stars are slowed in the component, not frozen here. */
@media (prefers-reduced-motion: reduce) { .ces-energy { transition: none; animation: none; } .ces-energy__sweep { display: none; } .ces-notice__inner { transition-duration: 1ms; } .ces-whale { animation: none; } .ces-knob::before, .ces-knob::after { animation: none; } .ces-claude-spark, .ces-claude-spark__whirl, .ces-claude-spark__breath, .ces-claude-verb { animation: none; } .ces-claude-verb:first-child { opacity: 1; } }
.ces-inline[data-motion='reduced'] .ces-whale { animation: none; }
.ces-inline[data-motion='reduced'] .ces-knob::before, .ces-inline[data-motion='reduced'] .ces-knob::after { animation: none; }
/* The spark stops turning and the words stop taking turns: the first one stands, unglinted, and
   the rainbow holds still. The bloom itself is left alone — it only ever answers the hand. */
.ces-inline[data-motion='reduced'] .ces-claude-spark, .ces-inline[data-motion='reduced'] .ces-claude-spark__whirl, .ces-inline[data-motion='reduced'] .ces-claude-spark__breath, .ces-inline[data-motion='reduced'] .ces-claude-verb { animation: none; }
.ces-inline[data-motion='reduced'] .ces-claude-verb:first-child { opacity: 1; }
`

  module.exports = { EFFORT_CSS }
    }

    /** focus/ring.cjs */
    bodies["./focus/ring.cjs"             ] = function (module, exports, require) {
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
    }

    /** heatmap/index.cjs */
    bodies["./heatmap/index.cjs"          ] = function (module, exports, require) {
  /**
   * heatmap/index.cjs — the browser half of the independent heatmap row.
   *
   * The host row only says the feature is mounted. This module finds the shell's
   * session list and puts one card in the composer dock; the card only draws in
   * the hero phase, so the same dock seat is empty inside a session.
   */
  const { LOCALE_NS } = require('../i18n/dictionary.cjs')
  const { listSubplugins } = require('../shared/host-api.cjs')
  const { HEATMAP_CSS } = require('./styles.cjs')
  const { createHeatmapView } = require('./view.cjs')

  const DOCK_SLOT = 'conversation.input.dock'
  const HEATMAP_ENTRY_ID = 'dsh-custom-theme-heatmap'
  const HEATMAP_ENTRY_ORDER = 35
  const HEATMAP_ROW_ID = 'custom-theme-heatmap'

  /**
   * @param {object} deps - The composition root's context, teardown signal and sheet rack.
   * @returns {{dispose: () => void}} Removes the sheet and the slot registration.
   */
  function createHeatmap({ ctx, signal, sheets }) {
    const style = sheets.mount({ role: 'heatmap', text: HEATMAP_CSS })

    const fallbackT = typeof ctx.locale?.bind === 'function'
      ? ctx.locale.bind(LOCALE_NS)
      : (key) => key
    let disposed = false
    let registration = null

    /** Wait for both the row switch and the shell seats before touching the page. */
    async function start() {
      const active = await listSubplugins(signal)
      if (disposed) return
      // A null answer means the route could not be read (an old Host); the row
      // being loaded is the only evidence available then, so the card is shown.
      if (Array.isArray(active) && !active.includes(HEATMAP_ROW_ID)) return
      if (typeof ctx.inject !== 'function') return
      ctx.inject(['slots', 'sessions'], (scope) => {
        if (disposed) return
        if (scope?.sessions?.list === undefined || typeof scope.slots?.inject !== 'function') return
        document.head.append(style)
        registration = scope.slots.inject(DOCK_SLOT, () => scope.slots.register({
          name: DOCK_SLOT,
          id: HEATMAP_ENTRY_ID,
          order: HEATMAP_ENTRY_ORDER,
          locale: LOCALE_NS,
        }, createHeatmapView(scope, fallbackT)))
      })
    }

    start().catch((error) => {
      ctx.logger?.warn?.('dsh-custom-theme: heatmap could not start: %s', error?.message ?? error)
    })

    return {
      dispose() {
        disposed = true
        if (typeof registration === 'function') registration()
        registration = null
        style.remove()
      },
    }
  }

  module.exports = createHeatmap
    }

    /** heatmap/model.cjs */
    bodies["./heatmap/model.cjs"          ] = function (module, exports, require) {
  /**
   * heatmap/model.cjs — the start-page usage heatmap's arithmetic.
   *
   * The panel has one source: the shell's session list. Every listed row carries
   * its durable `tokenUsage` projection, the `sessionListMetadata` projection that
   * says when the user last prompted, and the model-selection projection. The list
   * is a snapshot, so the whole panel can be derived without a Host route or a
   * second scan of the session logs.
   *
   * A session can span days, but the list only knows the day of its last prompt.
   * Its whole token total is therefore bucketed onto that day: the panel says so
   * in its footnote rather than pretending to know the split.
   */

  /** Weeks a heat grid covers, running back from today. */
  const HEATMAP_WEEKS = 26
  /** Heat steps above zero; the empty cell is level 0. */
  const HEATMAP_STEPS = 4
  /** Ranges the stats cells can be narrowed to. */
  const HEATMAP_RANGES = ['all', '30d', '7d']
  /** Calendar days a range keeps; all time has no lower bound. */
  const HEATMAP_RANGE_DAYS = { all: 0, '30d': 30, '7d': 7 }

  /** Narrow one stored range id to a value the panel knows. */
  function normalizeRange(value) {
    return HEATMAP_RANGES.includes(value) ? value : 'all'
  }

  /** Local calendar day as `YYYY-MM-DD`, the unit the heat grid is keyed by. */
  function dayKey(date) {
    const pad = (value) => String(value).padStart(2, '0')
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
  }

  /** Midnight of the day `date` falls on, in the page's own time zone. */
  function startOfDay(date) {
    const copy = new Date(date)
    copy.setHours(0, 0, 0, 0)
    return copy
  }

  /** A finite non-negative number, or zero. */
  function numberOrZero(value) {
    const number = Number(value)
    return Number.isFinite(number) && number > 0 ? number : 0
  }

  /** A finite timestamp in milliseconds, or zero. */
  function timeOrZero(value) {
    const number = Number(value)
    return Number.isFinite(number) && number > 0 ? number : 0
  }

  /** The four buckets one token-usage projection carries, added up. */
  function tokenTotal(usage) {
    if (usage === null || typeof usage !== 'object') return 0
    return numberOrZero(usage.uncachedInputTokens)
      + numberOrZero(usage.outputTokens)
      + numberOrZero(usage.cacheReadTokens)
      + numberOrZero(usage.cacheWriteTokens)
  }

  /**
   * The main sessions in one list snapshot, with the fields the panel reads.
   *
   * Blank drafts and subagent rows are left out: neither is a conversation the
   * start page should count, and the list mirrors subagents back into `byId` for
   * the sidebar's own tree.
   */
  function listedSessions(snapshot) {
    if (snapshot === null || typeof snapshot !== 'object') return []
    const byId = snapshot.byId
    if (byId === null || typeof byId !== 'object') return []
    const ids = Array.isArray(snapshot.ids) ? snapshot.ids : Object.keys(byId)
    const rows = []
    for (const id of ids) {
      const row = byId[id]
      if (row === null || typeof row !== 'object') continue
      if (row.blank === true || row.origin === 'subagent') continue
      const values = row.projectionValues ?? row.projections?.values ?? {}
      const metadata = values.sessionListMetadata ?? {}
      const selection = values.modelSelection ?? {}
      const model = selection.lastUsed?.model ?? selection.next?.model ?? null
      const usage = values.tokenUsage
      const cacheRead = numberOrZero(usage?.cacheReadTokens)
      const input = numberOrZero(usage?.uncachedInputTokens) + cacheRead + numberOrZero(usage?.cacheWriteTokens)
      rows.push({
        id: String(row.id ?? id),
        tokens: tokenTotal(usage),
        input,
        cacheRead,
        lastAt: timeOrZero(metadata.lastPromptAt) || timeOrZero(row.updatedAt),
        model: typeof model === 'string' && model !== '' ? model : null,
      })
    }
    return rows
  }

  /** The rows whose last prompt falls inside one range window. */
  function rowsInRange(rows, range, now) {
    const days = HEATMAP_RANGE_DAYS[normalizeRange(range)]
    if (days === 0) return rows
    const start = startOfDay(now)
    start.setDate(start.getDate() - (days - 1))
    return rows.filter((row) => row.lastAt >= start.getTime())
  }

  /** The most frequent value of `pick`, with the smallest value breaking a tie. */
  function mostFrequent(rows, pick) {
    const counts = new Map()
    for (const row of rows) {
      const value = pick(row)
      if (value === null || value === undefined || value === '') continue
      counts.set(value, (counts.get(value) ?? 0) + 1)
    }
    let best = null
    let bestCount = 0
    for (const [value, count] of counts) {
      const tieBreak = best !== null && (typeof value === 'number' && typeof best === 'number'
        ? value < best
        : String(value) < String(best))
      if (count > bestCount || (count === bestCount && tieBreak)) {
        best = value
        bestCount = count
      }
    }
    return best
  }

  /**
   * One cell per day, weeks as columns, Sunday first, running back far enough to
   * hold at least `HEATMAP_WEEKS` full weeks. Days with no session are level 0.
   */
  function heatGrid(rows, now = new Date()) {
    const totals = new Map()
    for (const row of rows) {
      if (row.lastAt === 0) continue
      const key = dayKey(new Date(row.lastAt))
      totals.set(key, (totals.get(key) ?? 0) + row.tokens)
    }

    const today = startOfDay(now)
    const start = new Date(today)
    start.setDate(start.getDate() - (HEATMAP_WEEKS * 7 - 1))
    start.setDate(start.getDate() - start.getDay())

    const cells = []
    let peak = 0
    for (const cursor = new Date(start); cursor <= today; cursor.setDate(cursor.getDate() + 1)) {
      const key = dayKey(cursor)
      const tokens = totals.get(key) ?? 0
      if (tokens > peak) peak = tokens
      cells.push({ date: key, tokens, level: 0 })
    }
    for (const cell of cells) {
      if (cell.tokens === 0 || peak === 0) continue
      cell.level = Math.max(1, Math.min(HEATMAP_STEPS, Math.ceil(cell.tokens / peak * HEATMAP_STEPS)))
    }
    return { cells, peak, activeDays: cells.filter((cell) => cell.tokens > 0).length }
  }

  /**
   * Everything the panel draws for one list snapshot and range.
   *
   * `known` is false while the list is still pending; the panel then keeps its
   * geometry and shows placeholders instead of calling an unanswered figure zero.
   */
  function buildHeatmap(snapshot, range = 'all', now = new Date()) {
    const rows = listedSessions(snapshot)
    const selected = rowsInRange(rows, range, now)
    const activeDays = new Set(selected.filter((row) => row.lastAt > 0).map((row) => dayKey(new Date(row.lastAt))))
    const tokens = selected.reduce((sum, row) => sum + row.tokens, 0)
    const model = mostFrequent(selected, (row) => row.model)
    const input = selected.reduce((sum, row) => sum + row.input, 0)
    const cacheRead = selected.reduce((sum, row) => sum + row.cacheRead, 0)
    const peakHour = mostFrequent(
      selected.filter((row) => row.lastAt > 0),
      (row) => new Date(row.lastAt).getHours(),
    )
    return {
      known: snapshot !== null && snapshot !== undefined && snapshot.phase !== 'pending',
      sessions: selected.length,
      tokens,
      activeDays: activeDays.size,
      peakHour: peakHour === null ? null : Number(peakHour),
      model,
      cacheHitRate: input > 0 ? cacheRead / input : null,
      daily: activeDays.size === 0 ? 0 : Math.round(tokens / activeDays.size),
      grid: heatGrid(rows, now),
      total: rows.length,
    }
  }

  /** A count with thousands separators: 13,262. */
  function formatCount(value) {
    const number = Math.round(Number(value) || 0)
    return String(number).replace(/\B(?=(\d{3})+(?!\d))/g, ',')
  }

  /** A token figure in the compact K/M/B form the panel's cells use. */
  function compactTokens(value) {
    const number = Number(value) || 0
    const trim = (text) => text.replace(/\.0$/u, '')
    if (number >= 1e9) return `${trim((number / 1e9).toFixed(1))}B`
    if (number >= 1e6) return `${trim((number / 1e6).toFixed(1))}M`
    if (number >= 1e3) return `${trim((number / 1e3).toFixed(1))}K`
    return String(Math.round(number))
  }

  /** One hour in the panel's language: "5 AM" / "下午 3 点". */
  function formatHour(hour, locale) {
    if (hour === null || hour === undefined) return '—'
    const h12 = hour % 12 === 0 ? 12 : hour % 12
    if (String(locale).toLowerCase().startsWith('en')) return `${h12} ${hour < 12 ? 'AM' : 'PM'}`
    return `${hour < 12 ? '上午' : '下午'} ${h12} 点`
  }

  /** One `Intl.DateTimeFormat` per language, reused by every cell in the grid. */
  const DAY_FORMATTERS = new Map()
  /** Formatted day labels; the grid asks for the same 182 dates on every render. */
  const DAY_LABELS = new Map()

  function dayFormatter(locale) {
    const key = String(locale || 'zh')
    let formatter = DAY_FORMATTERS.get(key)
    if (formatter === undefined) {
      formatter = new Intl.DateTimeFormat(key, { month: 'short', day: 'numeric' })
      DAY_FORMATTERS.set(key, formatter)
    }
    return formatter
  }

  /** One day key in the page's language: "Aug 26" / "8月26日". */
  function formatDay(day, locale) {
    const text = String(day)
    const parts = text.split('-')
    if (parts.length !== 3) return text
    const key = `${String(locale || 'zh')}:${text}`
    const cached = DAY_LABELS.get(key)
    if (cached !== undefined) return cached
    const label = dayFormatter(locale)
      .format(new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2])))
    DAY_LABELS.set(key, label)
    return label
  }

  /** Month names above the calendar columns. */
  const MONTH_FORMATTERS = new Map()

  function formatMonth(day, locale) {
    const parts = String(day).split('-')
    if (parts.length !== 3) return String(day)
    const key = String(locale || 'zh')
    let formatter = MONTH_FORMATTERS.get(key)
    if (formatter === undefined) {
      formatter = new Intl.DateTimeFormat(key, { month: 'short' })
      MONTH_FORMATTERS.set(key, formatter)
    }
    return formatter.format(new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2])))
  }

  /** A ratio as a compact percentage; an unknown ratio stays a dash. */
  function formatPercent(value) {
    if (value === null || value === undefined || !Number.isFinite(Number(value))) return '—'
    return `${(Number(value) * 100).toFixed(1).replace(/\.0$/u, '')}%`
  }

  module.exports = {
    HEATMAP_RANGES,
    HEATMAP_WEEKS,
    buildHeatmap,
    compactTokens,
    dayKey,
    formatCount,
    formatDay,
    formatHour,
    formatMonth,
    formatPercent,
    heatGrid,
    normalizeRange,
    tokenTotal,
  }
    }

    /** heatmap/row.cjs */
    bodies["./heatmap/row.cjs"            ] = function (module, exports, require) {
  /**
   * heatmap/row.cjs — the two controls the settings page gives the panel.
   *
   * The row switch is still the feature's real on/off: this card changes what the
   * panel draws once the row is mounted, not whether the row itself is loaded.
   */
  const { h } = require('../shared/element.cjs')

  const RANGE_OPTIONS = [
    { id: 'all', labelKey: 'heatmapRangeAll' },
    { id: '30d', labelKey: 'heatmapRange30' },
    { id: '7d', labelKey: 'heatmapRange7' },
  ]

  function HeatmapRow(props) {
    const { t, value, apply } = props
    return h('div', { className: 'dct-heatmap-settings' },
      h('div', { className: 'dct-row dct-sub' },
        h('div', { className: 'dct-text' },
          h('div', { className: 'dct-title' }, t('heatmapEnable')),
          h('div', { className: 'dct-hint' }, t('heatmapEnableHint'))),
        h('div', { className: 'dct-control' },
          h('label', { className: 'dct-toggle' },
            h('input', {
              type: 'checkbox',
              checked: value.enabled,
              'aria-label': t('heatmapEnable'),
              onChange: (event) => apply({ enabled: event.target.checked }),
            }),
            h('span', null, value.enabled ? t('heatmapOn') : t('heatmapOff'))))),
      h('div', { className: 'dct-row dct-sub' },
        h('div', { className: 'dct-text' },
          h('div', { className: 'dct-title' }, t('heatmapRange')),
          h('div', { className: 'dct-hint' }, t('heatmapRangeHint'))),
        h('div', { className: 'dct-control' },
          h('select', {
            className: 'dct-select',
            value: value.range,
            'aria-label': t('heatmapRange'),
            onChange: (event) => apply({ range: event.target.value }),
          }, RANGE_OPTIONS.map((option) => h('option', { key: option.id, value: option.id }, t(option.labelKey)))))),
      h('div', { className: 'dct-note' }, t('heatmapDataNote')))
  }

  module.exports = { HeatmapRow }
    }

    /** heatmap/store.cjs */
    bodies["./heatmap/store.cjs"          ] = function (module, exports, require) {
  /**
   * heatmap/store.cjs — the two choices the heatmap panel keeps.
   *
   * The panel and its settings card are two seats in the same page, so they read
   * and write one module-local store instead of passing values through the shell.
   * A write notifies both seats; the panel re-renders without a reload.
   */
  const { normalizeRange } = require('./model.cjs')

  const HEATMAP_KEY = 'dsh-custom-theme.heatmap'

  let current = null

  /** Keep only the fields and values this version understands. */
  function normalizeHeatmap(value) {
    const source = value !== null && typeof value === 'object' ? value : {}
    return {
      enabled: source.enabled !== false,
      range: normalizeRange(source.range),
    }
  }

  /** Read the saved choices once, then serve the shared copy. */
  function readSavedHeatmap() {
    if (current !== null) return current
    let parsed = null
    try {
      parsed = JSON.parse(localStorage.getItem(HEATMAP_KEY) ?? 'null')
    } catch {
      parsed = null
    }
    current = normalizeHeatmap(parsed)
    return current
  }

  /** Persist one whole choice object and wake every seat. */
  function writeSavedHeatmap(next) {
    current = normalizeHeatmap(next)
    try {
      localStorage.setItem(HEATMAP_KEY, JSON.stringify(current))
    } catch {
      // A locked-down browser still gets the in-memory choice for this page.
    }
    for (const listener of listeners) listener()
    return current
  }

  const listeners = new Set()

  /** Observe changes made by either seat. */
  function subscribeHeatmap(listener) {
    listeners.add(listener)
    return () => listeners.delete(listener)
  }

  module.exports = {
    HEATMAP_KEY,
    normalizeHeatmap,
    readSavedHeatmap,
    subscribeHeatmap,
    writeSavedHeatmap,
  }
    }

    /** heatmap/styles.cjs */
    bodies["./heatmap/styles.cjs"         ] = function (module, exports, require) {
  /**
   * heatmap/styles.cjs — the panel's own sheet.
   *
   * The panel is a flex item in the shell's composer stack, above the composer
   * and below the greeting. It is hidden outside the hero phase by the phase
   * marker the shell puts on the hero body; the dock seat exists in a
   * conversation too, but the heatmap belongs to the start page.
   */
  const HEATMAP_CSS = String.raw`
.dct-heatmap-card {
  --dct-heat-ink: #4f7df3;
  box-sizing: border-box;
  display: none;
  order: 1;
  width: min(100%, 640px);
  margin: 0 auto 12px;
  padding: 13px 16px 11px;
  overflow: visible;
  color: var(--dsw-alias-label-primary, #1f2329);
  font-family: var(--dsw-font-family, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif);
  font-size: 12px;
  line-height: 1.4;
  background: color-mix(in srgb, var(--dsw-alias-label-primary, #1f2329) 2.5%, var(--dsw-alias-bg-layer-2, #fff));
  border: 1px solid var(--dsw-alias-border-l1, rgba(127, 127, 127, 0.16));
  border-radius: 14px;
  box-shadow: 0 3px 14px rgba(0, 0, 0, 0.035);
}
[data-content-phase="hero"] .dct-heatmap-card { display: block; }
[data-content-phase="hero"] [class*="heroWorkspaceRow"] { order: 2; }
[data-content-phase="hero"] [data-slot="conversation.composer.bar"] > * { order: 3; }
.dct-heatmap-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px 12px;
  margin-bottom: 12px;
}
.dct-heatmap-title {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.01em;
}
.dct-heatmap-ranges {
  display: inline-flex;
  flex: 0 0 auto;
  gap: 2px;
  margin-left: auto;
  padding: 2px;
  background: color-mix(in srgb, var(--dsw-alias-label-primary, #1f2329) 5%, transparent);
  border-radius: 7px;
}
.dct-heatmap-range {
  padding: 2px 7px;
  font: inherit;
  font-size: 10px;
  line-height: 1.45;
  color: var(--dsw-alias-label-secondary, #667085);
  background: transparent;
  border: 0;
  border-radius: 5px;
  cursor: pointer;
}
.dct-heatmap-range:hover { color: var(--dsw-alias-label-primary, #1f2329); }
.dct-heatmap-range[data-active] {
  color: var(--dsw-alias-label-primary, #1f2329);
  background: var(--dsw-alias-bg-layer-2, #fff);
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.08);
}
.dct-heatmap-range:focus-visible {
  outline: 2px solid var(--dsw-alias-brand-primary, #4f7df3);
  outline-offset: 1px;
}
.dct-heatmap-body { min-width: 0; }
.dct-heatmap-section { min-width: 0; }
.dct-heatmap-stats {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 6px;
  margin-bottom: 12px;
}
.dct-heatmap-stat {
  min-width: 0;
  padding: 7px 9px 6px;
  background: color-mix(in srgb, var(--dsw-alias-label-primary, #1f2329) 4.5%, transparent);
  border-radius: 8px;
}
.dct-heatmap-stat-label {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 10px;
  color: var(--dsw-alias-label-secondary, #667085);
}
.dct-heatmap-stat-value {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  margin-top: 2px;
  font-size: 15px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}
.dct-heatmap-stat-sub {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  margin-top: 1px;
  font-size: 9px;
  color: var(--dsw-alias-label-caption, var(--dsw-alias-label-secondary, #667085));
}
.dct-heatmap-calendar { min-width: 0; }
.dct-heatmap-months,
.dct-heatmap-map {
  display: grid;
  grid-template-columns: 24px minmax(0, 1fr);
  column-gap: 6px;
}
.dct-heatmap-months {
  margin-bottom: 4px;
  color: var(--dsw-alias-label-caption, var(--dsw-alias-label-secondary, #667085));
  font-size: 9px;
}
.dct-heatmap-month-track { display: grid; gap: 3px; min-width: 0; }
.dct-heatmap-month { white-space: nowrap; line-height: 1.2; }
.dct-heatmap-weekdays {
  display: grid;
  grid-template-rows: repeat(7, minmax(0, 1fr));
  gap: 3px;
  color: var(--dsw-alias-label-caption, var(--dsw-alias-label-secondary, #667085));
  font-size: 9px;
}
.dct-heatmap-weekdays > span { display: flex; align-items: center; line-height: 1; }
.dct-heatmap-grid {
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: minmax(0, 1fr);
  grid-template-rows: repeat(7, minmax(0, 1fr));
  gap: 3px;
  width: 100%;
}
.dct-heatmap-cell {
  position: relative;
  min-width: 0;
  aspect-ratio: 1;
  border-radius: 3px;
  background: color-mix(in srgb, var(--dsw-alias-label-primary, #1f2329) 7%, transparent);
  transition: background-color 0.12s ease;
}
.dct-heatmap-cell[data-level="1"],
.dct-heatmap-legend-cell[data-level="1"] { background: color-mix(in srgb, var(--dct-heat-ink) 24%, transparent); }
.dct-heatmap-cell[data-level="2"],
.dct-heatmap-legend-cell[data-level="2"] { background: color-mix(in srgb, var(--dct-heat-ink) 44%, transparent); }
.dct-heatmap-cell[data-level="3"],
.dct-heatmap-legend-cell[data-level="3"] { background: color-mix(in srgb, var(--dct-heat-ink) 66%, transparent); }
.dct-heatmap-cell[data-level="4"],
.dct-heatmap-legend-cell[data-level="4"] { background: color-mix(in srgb, var(--dct-heat-ink) 88%, transparent); }
.dct-heatmap-cell:hover {
  outline: 1.5px solid color-mix(in srgb, var(--dct-heat-ink) 70%, var(--dsw-alias-label-primary, #1f2329));
  outline-offset: 1px;
}
.dct-heatmap-cell::after {
  position: absolute;
  z-index: 4;
  bottom: calc(100% + 6px);
  left: 50%;
  display: none;
  padding: 3px 7px;
  content: attr(data-tip);
  transform: translateX(-50%);
  white-space: nowrap;
  font-size: 10px;
  font-weight: 500;
  line-height: 1.5;
  color: var(--dsw-alias-bg-layer-2, #fff);
  background: var(--dsw-alias-label-primary, #1f2329);
  border-radius: 5px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.16);
  pointer-events: none;
}
.dct-heatmap-cell:hover::after { display: block; }
.dct-heatmap-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-top: 8px;
  font-size: 10px;
  color: var(--dsw-alias-label-caption, var(--dsw-alias-label-secondary, #667085));
}
.dct-heatmap-foot > span:first-child { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.dct-heatmap-legend { display: inline-flex; align-items: center; flex: 0 0 auto; gap: 4px; }
.dct-heatmap-footnote { margin-right: 5px; }
.dct-heatmap-legend-cell {
  width: 9px;
  height: 9px;
  border-radius: 2px;
  background: color-mix(in srgb, var(--dsw-alias-label-primary, #1f2329) 7%, transparent);
}
.dct-heatmap-card[data-loading] .dct-heatmap-stat-value,
.dct-heatmap-card[data-loading] .dct-heatmap-stat-sub { color: var(--dsw-alias-label-caption, #98a2b3); }
.dct-heatmap-card[data-loading] .dct-heatmap-cell { animation: dct-heatmap-pulse 1.4s ease-in-out infinite; }
@keyframes dct-heatmap-pulse {
  0%, 100% { opacity: 0.45; }
  50% { opacity: 1; }
}
:root[data-theme="dark"] .dct-heatmap-card,
body[data-ds-dark-theme] .dct-heatmap-card { --dct-heat-ink: #7b9cff; }
@media (max-width: 560px) {
  .dct-heatmap-card { padding: 11px 11px 9px; border-radius: 11px; }
  .dct-heatmap-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .dct-heatmap-range { padding: 2px 6px; }
  .dct-heatmap-footnote { display: none; }
}
@media (prefers-reduced-motion: reduce) {
  .dct-heatmap-card[data-loading] .dct-heatmap-cell { animation: none; }
  .dct-heatmap-cell { transition: none; }
}
`

  module.exports = { HEATMAP_CSS }
    }

    /** heatmap/view.cjs */
    bodies["./heatmap/view.cjs"           ] = function (module, exports, require) {
  /**
   * heatmap/view.cjs — the card that sits between the greeting and the composer.
   *
   * It draws its frame from the list snapshot even before the projections land:
   * the stat cells and the heat grid keep their geometry, and only their values
   * change when the local list answers, so the hero never jumps under the caret.
   */
  const React = require('react')
  const { h } = require('../shared/element.cjs')
  const { HEATMAP_WEEKS, buildHeatmap, compactTokens, formatCount, formatDay, formatHour, formatMonth, formatPercent } = require('./model.cjs')
  const { readSavedHeatmap, subscribeHeatmap, writeSavedHeatmap } = require('./store.cjs')

  const RANGES = [
    { id: 'all', labelKey: 'heatmapRangeAll' },
    { id: '30d', labelKey: 'heatmapRange30' },
    { id: '7d', labelKey: 'heatmapRange7' },
  ]

  /** The shell switches `lang` on the document; the fallback follows it. */
  function pageLocale() {
    return String(document.documentElement.lang || '').toLowerCase().startsWith('en') ? 'en' : 'zh'
  }

  /** Settings written by either seat wake this component. */
  function useHeatmapSettings() {
    const [settings, setSettings] = React.useState(readSavedHeatmap)
    React.useEffect(() => subscribeHeatmap(() => setSettings(readSavedHeatmap())), [])
    return settings
  }

  /** The shell only draws the hero card while this marker is present. */
  function readHeroPhase() {
    return typeof document === 'object' && document !== null
      ? document.querySelector('[data-content-phase="hero"]') !== null
      : false
  }

  /**
   * Follow the shell's page phase without subscribing to its session store while
   * a conversation is open. The dock seat stays mounted there, so a hidden card
   * must not keep rebuilding 182 cells on every streamed token.
   */
  function useHeroPhase() {
    const [hero, setHero] = React.useState(readHeroPhase)
    React.useEffect(() => {
      let current = readHeroPhase()
      setHero(current)
      const observer = new MutationObserver(() => {
        const next = readHeroPhase()
        if (next === current) return
        current = next
        setHero(next)
      })
      observer.observe(document.documentElement, {
        attributes: true,
        subtree: true,
        attributeFilter: ['data-content-phase'],
      })
      return () => observer.disconnect()
    }, [])
    return hero
  }

  /**
   * One subscription to the shell's list store, throttled to a readable cadence:
   * the store publishes on animation frames while an answer streams, and the card
   * only needs a few updates per second. The timer is cleared on teardown so a
   * hidden or disposed card leaves no work behind.
   */
  const SNAPSHOT_THROTTLE_MS = 400

  function useListSnapshot(list) {
    const [snapshot, setSnapshot] = React.useState(() => (typeof list?.getSnapshot === 'function' ? list.getSnapshot() : null))
    React.useEffect(() => {
      if (list === null || typeof list?.subscribe !== 'function' || typeof list?.getSnapshot !== 'function') return undefined
      let timer = null
      let hasPending = false
      let first = true
      let stopped = false
      const publish = () => {
        timer = null
        if (stopped || !hasPending) return
        hasPending = false
        setSnapshot(list.getSnapshot())
      }
      const update = () => {
        hasPending = true
        if (first) {
          first = false
          publish()
          return
        }
        if (timer !== null) return
        timer = setTimeout(publish, SNAPSHOT_THROTTLE_MS)
      }
      update()
      const unsubscribe = list.subscribe(update)
      return () => {
        stopped = true
        if (timer !== null) clearTimeout(timer)
        if (typeof unsubscribe === 'function') unsubscribe()
      }
    }, [list])
    return snapshot
  }

  /** The slot entry factory: one closure over the scope that carries `sessions`. */
  function createHeatmapView(scope, fallbackT) {
    return function HeatmapView(props) {
      const t = typeof props.t === 'function' ? props.t : fallbackT
      const settings = useHeatmapSettings()
      const hero = useHeroPhase()
      const list = hero && settings.enabled ? scope.sessions.list : null
      const snapshot = useListSnapshot(list)
      const data = React.useMemo(() => buildHeatmap(snapshot, settings.range), [snapshot, settings.range])
      const locale = pageLocale()
      if (!settings.enabled || !hero) return null

      const known = data.known
      const value = (text) => (known ? text : '—')
      const stat = (key, label, text, title, sub) => h('div', { className: 'dct-heatmap-stat', 'data-stat': key },
        h('div', { className: 'dct-heatmap-stat-label' }, label),
        h('div', { className: 'dct-heatmap-stat-value', title: title ?? text }, text),
        sub === undefined ? null : h('div', { className: 'dct-heatmap-stat-sub' }, sub))

      const rangeButtons = RANGES.map((range) => h('button', {
        key: range.id,
        type: 'button',
        className: 'dct-heatmap-range',
        'data-active': settings.range === range.id ? '' : undefined,
        'aria-pressed': settings.range === range.id,
        onClick: () => writeSavedHeatmap({ ...settings, range: range.id }),
      }, t(range.labelKey)))

      const overviewSection = (() => {
        const weeks = Math.ceil(data.grid.cells.length / 7)
        let previousMonth = ''
        const months = Array.from({ length: weeks }, (_, week) => {
          const cell = data.grid.cells[week * 7]
          if (!cell) return null
          const month = formatMonth(cell.date, locale)
          const show = month !== previousMonth
          previousMonth = month
          return h('span', {
            key: cell.date, className: 'dct-heatmap-month', style: { gridColumnStart: week + 1 },
          }, show ? month : '')
        })
        const weekdays = [
          [2, 'heatmapWeekdayMon'],
          [4, 'heatmapWeekdayWed'],
          [6, 'heatmapWeekdayFri'],
        ].map(([row, key]) => h('span', { key, style: { gridRowStart: row } }, t(key)))
        return h('div', {
          className: 'dct-heatmap-section', 'data-section': 'overview',
        },
          h('div', { className: 'dct-heatmap-stats' },
            stat('sessions', t('heatmapSessions'), value(formatCount(data.sessions))),
            stat('tokens', t('heatmapTokens'), value(compactTokens(data.tokens)), `${formatCount(data.tokens)} tokens`,
              known ? t('heatmapDailyShort', { tokens: compactTokens(data.daily) }) : '—'),
            stat('days', t('heatmapActiveDays'), value(formatCount(data.activeDays))),
            stat('cache', t('heatmapCacheHit'), value(formatPercent(data.cacheHitRate))),
            stat('peak', t('heatmapPeakHour'), value(formatHour(data.peakHour, locale))),
            stat('model', t('heatmapTopModel'), value(data.model ?? '—'), data.model ?? undefined)),
          h('div', { className: 'dct-heatmap-calendar' },
            h('div', { className: 'dct-heatmap-months', 'aria-hidden': 'true' },
              h('span', null),
              h('div', {
                className: 'dct-heatmap-month-track',
                style: { gridTemplateColumns: `repeat(${weeks}, minmax(0, 1fr))` },
              }, months)),
            h('div', { className: 'dct-heatmap-map' },
              h('div', { className: 'dct-heatmap-weekdays', 'aria-hidden': 'true' }, weekdays),
              h('div', {
                className: 'dct-heatmap-grid', role: 'img',
                'aria-label': t('heatmapAria', { n: HEATMAP_WEEKS, days: data.grid.activeDays }),
              }, data.grid.cells.map((cell) => {
                const tip = t('heatmapTip', { date: formatDay(cell.date, locale), tokens: compactTokens(cell.tokens) })
                return h('span', {
                  key: cell.date, className: 'dct-heatmap-cell', 'data-level': cell.level,
                  'data-tip': tip, 'aria-hidden': 'true',
                })
              })))),
          h('div', { className: 'dct-heatmap-foot' },
            h('span', null, known
              ? (data.total === 0
                  ? t('heatmapEmpty')
                  : t('heatmapWeeks', { n: HEATMAP_WEEKS }) + ' · ' + t('heatmapActiveCaption', { n: data.grid.activeDays }))
              : t('heatmapLoading')),
            h('div', { className: 'dct-heatmap-legend' },
              h('span', { className: 'dct-heatmap-footnote' }, t('heatmapFootnote')),
              h('span', null, t('heatmapLess')),
              [0, 1, 2, 3, 4].map((level) => h('span', {
                key: level, className: 'dct-heatmap-legend-cell', 'data-level': level, 'aria-hidden': 'true',
              })),
              h('span', null, t('heatmapMore')))))
      })()

      return h('section', {
        className: 'dct-heatmap-card',
        'data-dct-heatmap': '',
        'data-loading': known ? undefined : '',
        'aria-busy': known ? 'false' : 'true',
      },
        h('div', { className: 'dct-heatmap-head' },
          h('span', { className: 'dct-heatmap-title' }, t('heatmapTitle')),
          h('div', { className: 'dct-heatmap-ranges', role: 'group', 'aria-label': t('heatmapRange') }, rangeButtons)),
        h('div', { className: 'dct-heatmap-body' }, overviewSection))
    }
  }

  module.exports = { createHeatmapView }
    }

    /** i18n/dictionary.cjs */
    bodies["./i18n/dictionary.cjs"        ] = function (module, exports, require) {
  /**
   * i18n/dictionary.cjs — the half's strings, under the namespace the shell's registry is given.
   *
   * Every word the settings page draws, in the shell's two locales. `LOCALE_NS` is
   * the namespace the shell registers them under; the page asks for the same keys.
   */
  const LOCALE_NS = 'dshCustomTheme'

  const DICTIONARY = {
  zh: {
    trayTitle: '桌面托盘（运行时补丁）',
    trayDescription: '左键主题会话面板，右键原生菜单，双击打开主窗口。',
    trayEnable: '启用增强托盘',
    trayChecking: '正在读取状态…',
    trayUnavailable: '仅在 DSH 桌面端可用；当前是 Web 页面，没有可修补的托盘。',
    trayConnected: '已生效。',
    trayWaiting: '已开启，等待注入桌面端主进程；若一直如此，请重启桌面端。',
    trayDisabled: '已关闭，使用官方托盘行为。',
    nav: '主题与背景',
    pageIntro: '每个功能一行子插件，开关都在「插件」页；这里只放它们的配置。',
    tabGroup: '功能分组',
    tabTheme: '主题与背景',
    tabAppearance: '排版',
    tabHeatmap: '热力图',
    tabReasoning: '创意组件',
    speedTitle: '推理速度',
    speedRequest: '请求速度偏好',
    speedRisk: '不改变推理等级。AMKR 账号策略可能覆盖请求，最终档位由上游决定。',
    speedStandard: '标准',
    speedStandardHint: '移除 service_tier，不主动请求高速服务。',
    speedFast: '快速',
    speedFastHint: '请求 Priority，可能消耗更多额度。',
    speedUltrafast: '极速（实验性）',
    speedUltrafastHint: '请求 Ultrafast，仅部分 Codex 服务支持，可能消耗更多额度。',
    speedNext: '点击切换至',
    speedSession: '仅当前会话，下次请求生效。',
    speedFailed: '无法确认速度偏好，点击重试。',
    speedBase: '白名单默认档位',
    speedScope: '适用范围（白名单）',
    speedOrder: '点击闪电循环切换：标准 → 快速 → 极速 → 标准。切回配置档位即取消会话覆盖。配置优先级：具体模型 > 供应商 > 白名单默认档位。',
    speedProvider: '选择供应商',
    speedModel: '选择模型或全部',
    speedAll: '全部兼容模型',
    speedInherit: '继承',
    speedAdd: '添加',
    speedRemove: '移除',
    speedDuplicate: '已添加',
    speedEmpty: '白名单为空，不改变任何请求。添加并保存后，匹配的模型菜单才会显示闪电。',
    speedNone: '未找到兼容模型，请先在 DSH 中配置模型。',
    speedMissing: '不在当前目录中',
    speedOffline: '部分模型目录无法读取，请检查推理速度插件后刷新。',
    speedIncompatible: '部分 DSH / pi-ai 接口不兼容，无法应用偏好时将原样发送请求。',
    speedRefresh: '刷新目录',
    speedSave: '保存',
    speedSaving: '保存中…',
    speedSaved: '已保存，下次请求生效。',
    speedDiscard: '放弃更改',
    speedReadOnly: '此配置为只读。',
    speedSaveFailed: '未保存。请检查连接；若配置已更新，请放弃更改后重新编辑。',
    tabEffects: '状态与品牌',
    tabTray: '桌面与更新',
    rowNotMounted: '这一行没有挂载：在「插件」页打开它的开关后，这里才能编辑。',
    cardTheme: '主题与色彩',
    cardThemeDesc: '全局配色方案与明暗显示模式',
    ringEnabled: '输入框聚焦描边',
    ringEnabledHint: '在支持的主题中显示动态描边。关闭后仍保留静态焦点提示。',
    ringBlurDelay: '描边收回延迟',
    ringBlurDelayHint: '输入框失焦后等待多久再收回描边。仅对 Prism 等带焦点描边的主题生效。',
    cardTypography: '正文行距',
    cardTypographyDesc: '微调会话流中正文的行间距（在官方字号的行高基础上叠加）',
    cardWorking: '运行状态文案与特效',
    cardWorkingDesc: '模型处于思考或工具调用时，状态提示栏的文案与特效',
    cardBackground: '背景图片与壁纸',
    cardBackgroundDesc: '为窗口各独立区域设置壁纸图片、透明度与虚化',
    cardHeatmap: '开始页面热力图',
    cardHeatmapDesc: '把最近 26 周的本地会话用量画成一张卡片，放在欢迎语与输入框之间',
    heatmapTitle: '使用概览',
    heatmapRange: '统计范围',
    heatmapRangeAll: '全部',
    heatmapRange30: '30 天',
    heatmapRange7: '7 天',
    heatmapSessions: '会话数',
    heatmapTokens: 'Token 总量',
    heatmapActiveDays: '活跃天数',
    heatmapPeakHour: '高峰时段',
    heatmapDaily: '日均 Token',
    heatmapDailyShort: '日均 {tokens}',
    heatmapCacheHit: '缓存命中率',
    heatmapTopModel: '最常用模型',
    heatmapLess: '少',
    heatmapMore: '多',
    heatmapWeekdayMon: '一',
    heatmapWeekdayWed: '三',
    heatmapWeekdayFri: '五',
    heatmapWeeks: '过去 {n} 周',
    heatmapActiveCaption: '{n} 个活跃日',
    heatmapTip: '{date} · {tokens} tokens',
    heatmapAria: '过去 {n} 周的会话用量热力图，共 {days} 个活跃日',
    heatmapEmpty: '还没有可统计的会话',
    heatmapLoading: '正在读取本地会话…',
    heatmapFootnote: '按最后活动日归档',
    heatmapEnable: '在开始页面显示使用热力图',
    heatmapEnableHint: '卡片会出现在欢迎语与输入框之间；关闭后不会占用空间。',
    heatmapRangeHint: '影响上方统计格；热力图始终展示最近 26 周。',
    heatmapDataNote: '数据来自本机会话列表；一个会话的 Token 会记在它最后一次提问的日期。',
    heatmapOn: '显示',
    heatmapOff: '隐藏',
    petLabel: '像素小伙伴',
    petEnable: '显示像素小伙伴',
    petEnableHint: '它待在输入框上方：空闲时呼吸眨眼，点进输入框就会精神起来。',
    petOn: '显示',
    petOff: '隐藏',
    petOffset: '水平位置',
    petOffsetHint: '它站在输入框上沿的哪一处，按输入框宽度的百分比计算；默认在右侧。',
    lineGapDesc: '在默认行高基础上的额外间距增量',
    gapTight: '-2px (紧凑)',
    gapNormal: '0px (默认)',
    gapRelaxed: '+2px (舒适)',
    gapLoose: '+4px (宽松)',
    gapLarge: '+6px (大)',
    workingTextsCount: '已设置 {n} 条轮播文案',
    workingTextsEmpty: '未设置（沿用官方「深度求索中」）',
    bgZoneCurrent: '当前配置区域',
    bgImageSelect: '壁纸图片',
    bgImageDesc: '从已上传图片中选择，或点击右侧上传新图片',
    lineGap: '行距',
    workTitle: '工作时文字',
    workHint: '一行一条，运行时轮播替换「深度求索中」；留空则完全沿用官方文案',
    workPlaceholder: '深度求索中',
    workSourceTitle: '文案来源',
    workSourceHint: '「模型自述」把推理里它正在做什么的那句话放进提示行，读不到时回到下面的轮播文案',
    workSourceReasoning: '模型自述',
    workSourcePhrases: '轮播文案',
    workInterval: '轮播间隔',
    workIntervalDesc: '多条提示词之间的切换等待时长',
    workColorsDesc: '自定义文字与流光颜色',
    workEffectTitle: '文字特效',
    workEffectHint: '只作用于运行中的提示，不改变消息正文；「跟随官方」保留 DSH 自己的扫光',
    workEffectOfficial: '跟随官方',
    workEffectShimmer: '流光',
    workEffectNone: '静态',
    workEffectHidden: '隐藏',
    workShimmerStyle: '流光样式',
    workShimmerMatte: '哑光',
    workShimmerRainbow: '七彩光',
    workColor: '文本颜色',
    workSweepColor: '扫光颜色',
    workPreviewCaption: '预览 · 与运行中的提示同一套样式',
    workPreviewHidden: '已隐藏：模型工作时不再显示提示文字',
    title: '自定义主题',
    scheme: '明暗模式',
    schemeHint: '主题自带深浅两套时，跟随这里切换',
    schemeLight: '浅色',
    schemeDark: '深色',
    schemeSystem: '跟随系统',
    hint: '从主题目录读取 CSS；也可直接向该目录放入新的 .css 文件',
    none: '跟随官方主题',
    accent: '主题色',
    accentHint: '覆盖主题的动作色；选「跟随主题」即用主题自带颜色',
    accentFollow: '跟随主题',
    accentCustom: '自定义主题色',
    accentViolet: '紫',
    accentBlue: '蓝',
    accentTeal: '青',
    accentAmber: '琥珀',
    accentRose: '玫红',
    accentGreen: '绿',
    refresh: '重新扫描',
    loading: '正在加载…',
    failed: '主题加载失败',
    bgTitle: '背景图片',
    bgHint: '选择图片文件，或直接向背景目录放入图片',
    bgConfigured: '部分区域已设置背景',
    bgZone: '区域',
    bgZonesHint: '点击区域标签或下方示意图，选中要修改的位置',
    bgSchematic: '布局示意图',
    bgUnset: '未设置',
    bgImport: '选择图片…',
    bgImporting: '上传中…',
    bgImportFailed: '图片未能上传',
    bgImportStale: '插件已更新，重启 DSH 后再试',
    bgImportTooLarge: '图片超过 16 MiB',
    bgImportUnsupported: '这个格式不能用作背景图',
    bgImage: '图片',
    bgNone: '无',
    bgOpacity: '图片透明度',
    bgBlur: '背景模糊',
    bgFit: '填充',
    bgCover: '覆盖',
    bgContain: '完整显示',
    bgPosition: '位置',
    bgClear: '清除',
    zoneGlobal: '整体',
    zoneWindowbar: '标题栏',
    zoneSidebar: '侧边栏',
    zoneConversation: '会话区',
    zoneComposer: '对话框',
    zoneDock: '工具面板',
    posCenter: '居中',
    posTop: '顶部',
    posBottom: '底部',
    posLeft: '左侧',
    posRight: '右侧',
    updateTitle: '插件更新',
    updateHint: '从 npm 检查这个插件的新版本；升级会自动装好，重启后生效',
    updateCurrent: '当前版本',
    updateCheck: '检查更新',
    updateChecking: '检查中…',
    updateLatest: '最新版本',
    updateUpgrade: '升级',
    updateUpgrading: '升级中…',
    updateRestart: '新版本已装好，重启 DeepSeek Harness 后生效',
    updateUpToDate: '已是最新版本',
    updateUnavailable: '插件管理器不可用，无法检查更新',
    updateFailed: '检查更新失败',
    updateBadge: '有更新',
    effortLabel: '推理等级',
    effortTitle: '推理等级：{name}',
    effortReducedMotion: '（系统「减少动态效果」已开启：粒子已放缓）',
    effortQuotaNotice: '将使用更多额度',
    effortErrorGeneric: '档位切换失败',
    effortErrorTimeout: '档位切换超时，宿主未回报结果（已回滚显示）',
    effortErrorNoCatalog: '模型目录尚未就绪，无法写入档位',
    effortErrorNoDirectory: '模型目录不可用，档位未写入',
    effortsTitle: '自动补全推理档位',
    effortsHint: '未声明档位的第三方模型自动获得 off / low / high / max',
    effortsLoading: '读取中…',
    effortsOn: '补全中',
    effortsOff: '已关闭',
    effortsOnLabel: '自动',
    effortsOffLabel: '关闭',
    effortsStale: '插件已更新，重启 DSH 后这一项才会生效',
    effortsFailed: '宿主未能读写配置，详见日志',
    effortsNoProfile: '未在 profile 中找到 cordis.patch.yml，无法补全',
    effortsNothing: '所有模型都已自己声明档位，无需补全',
    effortsManaged: '已补全模型数：',
    effortsWaiting: '待补全模型数：',
    effortsRestart: '重启 DSH 后生效',
    effortThemeTitle: '滑条特效风格',
    effortThemeHint: '选择推理滑条的视觉主题：Codex 星空星轨、DeepSeek 深海游鲸、Gemini 四色点阵、Claude 陶土星芒 或 MiniMax 渐变声波',
    effortThemeCodex: 'Codex 星空',
    effortThemeDeepSeek: 'DeepSeek 深海',
    effortThemeGemini: 'Gemini 四色点阵',
    effortThemeClaude: 'Claude 陶土星芒',
    effortThemeMiniMax: 'MiniMax 声波',
    cardBranding: '界面定制',
    cardBrandingDesc: '替换侧边栏品牌与欢迎标题的文字、图标，并为这两处写自己的样式',
    brandNameTitle: '侧边栏品牌文字',
    brandNameHint: '留空保留官方字标；这里只写字标文字，图标用下面的图片地址',
    brandNamePlaceholder: 'deepseek HARNESS',
    brandMarkTitle: '侧边栏品牌图标',
    brandMarkHint: '图片地址（http/https 或 data:）；留空保留官方鲸鱼图标',
    brandMarkPlaceholder: 'https://…/logo.svg',
    heroHeadlineTitle: '欢迎标题',
    heroHeadlineHint: '留空保留「探索未至之境」',
    heroHeadlinePlaceholder: '探索未至之境',
    heroBadgeTitle: '欢迎标题徽章',
    heroBadgeHint: '标题右侧的小标签；留空保留「预览版」',
    heroBadgePlaceholder: '预览版',
    heroMarkTitle: '欢迎页图标',
    heroMarkHint: '标题左侧的鲸鱼（鼠标悬停会游动）；填图片地址即更换，留空保留官方图标',
    heroMarkPlaceholder: 'https://…/fish.svg',
    cssBrandTitle: '侧边栏品牌 CSS',
    cssBrandHint: '为侧边栏品牌写的样式，原样注入；用 [data-dct-brand] 选中它',
    cssHeroTitle: '欢迎标题 CSS',
    cssHeroHint: '为欢迎标题写的样式，原样注入；用 [data-dct-hero] 选中它',
    cssGlobalTitle: '全局 CSS',
    cssGlobalHint: '整页范围的样式，原样注入；三处按「品牌 → 标题 → 全局」的顺序生效',
    cssPlaceholder: '[data-dct-hero] { /* … */ }',
    brandHooksHint: '稳定钩子：[data-dct-brand] 侧边栏品牌、[data-dct-hero] 欢迎标题、[data-dct-hero-badge] 徽章；本插件绘制的内容带 [data-dct-brand-mark]、[data-dct-brand-name]、[data-dct-hero-mark]。想隐藏某处，写 display: none 即可。',
  },
  en: {
    trayTitle: 'Desktop tray (runtime patch)',
    trayDescription: 'Left-click themed session panel, right-click native menu, double-click to open the app.',
    trayEnable: 'Enable enhanced tray',
    trayChecking: 'Reading status…',
    trayUnavailable: 'Desktop only; this is the Web page and has no native tray to patch.',
    trayConnected: 'Active.',
    trayWaiting: 'Enabled; waiting to patch the Desktop main process. If this persists, restart Desktop.',
    trayDisabled: 'Disabled; using the official tray behavior.',
    nav: 'Theme & background',
    pageIntro: 'One sub-plugin row per feature, switched on the Plugins page; their settings live here.',
    tabGroup: 'Feature groups',
    tabTheme: 'Theme & background',
    tabAppearance: 'Typography',
    tabHeatmap: 'Heatmap',
    tabReasoning: 'Creative components',
    speedTitle: 'Inference speed',
    speedRequest: 'Requested speed',
    speedRisk: 'Reasoning effort is unchanged. AMKR account policies may override this preference. The upstream service decides the final tier.',
    speedStandard: 'Standard',
    speedStandardHint: 'Remove service_tier. Do not request faster processing.',
    speedFast: 'Fast',
    speedFastHint: 'Request Priority. May use more quota.',
    speedUltrafast: 'Ultrafast (experimental)',
    speedUltrafastHint: 'Only some Codex services support Ultrafast. May use more quota.',
    speedNext: 'Click for',
    speedSession: 'This session only, starting with the next request.',
    speedFailed: 'Could not confirm the speed preference. Click to retry.',
    speedBase: 'Default for allowed routes',
    speedScope: 'Allowed routes',
    speedOrder: 'Click the bolt to cycle Standard → Fast → Ultrafast → Standard. Returning to the configured tier clears the session override. Models take precedence over providers, then the allowlist default.',
    speedProvider: 'Choose provider',
    speedModel: 'Choose a model or all',
    speedAll: 'All compatible models',
    speedInherit: 'Inherit',
    speedAdd: 'Add',
    speedRemove: 'Remove',
    speedDuplicate: 'Already added',
    speedEmpty: 'No requests are changed. Add and save a route to show the lightning button for matching models.',
    speedNone: 'No compatible models found. Configure models in DSH first.',
    speedMissing: 'Not in the current catalog',
    speedOffline: 'Some model catalogs are unavailable. Check the inference speed plugin and refresh.',
    speedIncompatible: 'Some DSH / pi-ai interfaces are incompatible. Affected requests pass through unchanged.',
    speedRefresh: 'Refresh models',
    speedSave: 'Save',
    speedSaving: 'Saving…',
    speedSaved: 'Saved. Applies to the next request.',
    speedDiscard: 'Discard changes',
    speedReadOnly: 'This configuration is read-only.',
    speedSaveFailed: 'Not saved. Check the connection. If settings changed elsewhere, discard these changes and edit again.',
    tabEffects: 'Status & branding',
    tabTray: 'Desktop & updates',
    rowNotMounted: 'This row is not mounted: turn its switch on in the Plugins page to edit it here.',
    cardTheme: 'Theme & Colors',
    cardThemeDesc: 'Overall color palette and dark/light appearance mode',
    ringEnabled: 'Animated composer focus ring',
    ringEnabledHint: 'Show the animated outline in supported themes. Turning it off keeps the static focus indicator.',
    ringBlurDelay: 'Focus ring retraction delay',
    ringBlurDelayHint: 'How long the composer outline stays after it loses focus. Applies to Prism and other themes with a focus ring.',
    cardTypography: 'Line Spacing',
    cardTypographyDesc: 'Fine-tune the line spacing of conversation content on top of the official font size',
    cardWorking: 'Working Status & Effects',
    cardWorkingDesc: 'Prompt wording and visual shimmer when the model is working',
    cardBackground: 'Background Wallpaper',
    cardBackgroundDesc: 'Custom background images, opacity, and blur per window zone',
    cardHeatmap: 'Start-page heatmap',
    cardHeatmapDesc: 'Draw the last 26 weeks of local session usage as a card between the greeting and the composer',
    heatmapTitle: 'Usage overview',
    heatmapRange: 'Range',
    heatmapRangeAll: 'All',
    heatmapRange30: '30d',
    heatmapRange7: '7d',
    heatmapSessions: 'Sessions',
    heatmapTokens: 'Total tokens',
    heatmapActiveDays: 'Active days',
    heatmapPeakHour: 'Peak hour',
    heatmapDaily: 'Daily tokens',
    heatmapDailyShort: '{tokens}/active day',
    heatmapCacheHit: 'Cache hit rate',
    heatmapTopModel: 'Top model',
    heatmapLess: 'Less',
    heatmapMore: 'More',
    heatmapWeekdayMon: 'Mon',
    heatmapWeekdayWed: 'Wed',
    heatmapWeekdayFri: 'Fri',
    heatmapWeeks: 'Last {n} weeks',
    heatmapActiveCaption: '{n} active days',
    heatmapTip: '{date} · {tokens} tokens',
    heatmapAria: 'Session usage heatmap for the last {n} weeks, {days} active days',
    heatmapEmpty: 'No sessions to count yet',
    heatmapLoading: 'Reading local sessions…',
    heatmapFootnote: 'By last activity day',
    heatmapEnable: 'Show the usage heatmap on the start page',
    heatmapEnableHint: 'The card sits between the greeting and the composer; turning it off leaves no gap.',
    heatmapRangeHint: 'Affects the stat cells above; the grid always shows the last 26 weeks.',
    heatmapDataNote: 'Data comes from the local session list; a session\'s tokens are counted on the day of its last prompt.',
    heatmapOn: 'Shown',
    heatmapOff: 'Hidden',
    petLabel: 'Pixel companion',
    petEnable: 'Show the pixel companion',
    petEnableHint: 'It sits above the composer: breathing and blinking at rest, perking up as soon as you click into the input.',
    petOn: 'Shown',
    petOff: 'Hidden',
    petOffset: 'Horizontal position',
    petOffsetHint: 'Where it stands along the input card\'s top edge, as a percentage of the card width. The default is the right-hand side.',
    lineGapDesc: 'Additional line spacing on top of default line height',
    gapTight: '-2px (Tight)',
    gapNormal: '0px (Default)',
    gapRelaxed: '+2px (Relaxed)',
    gapLoose: '+4px (Loose)',
    gapLarge: '+6px (Large)',
    workingTextsCount: '{n} phrases configured',
    workingTextsEmpty: 'Not set (using official "Deep diving...")',
    bgZoneCurrent: 'Selected zone',
    bgImageSelect: 'Wallpaper image',
    bgImageDesc: 'Select an image or upload a new one',
    lineGap: 'Line spacing',
    workTitle: 'Working text',
    workHint: 'One phrase per line, cycled over the official “Deep diving”. Leave it empty to keep the shipped wording.',
    workPlaceholder: 'Deep diving...',
    workSourceTitle: 'Label source',
    workSourceHint: 'Model narration puts the clause the model is reasoning in onto the label, and falls back to the rotation below when it says nothing of the kind',
    workSourceReasoning: 'Model narration',
    workSourcePhrases: 'Rotation',
    workInterval: 'Rotation',
    workIntervalDesc: 'Interval before rotating to the next status phrase',
    workColorsDesc: 'Custom text and shimmer sweep colors',
    workEffectTitle: 'Text effect',
    workEffectHint: 'Applies to the running indicator only, never to message text; “As shipped” keeps the shell’s own sweep',
    workEffectOfficial: 'As shipped',
    workEffectShimmer: 'Shimmer',
    workEffectNone: 'Static',
    workEffectHidden: 'Hidden',
    workShimmerStyle: 'Shimmer style',
    workShimmerMatte: 'Matte',
    workShimmerRainbow: 'Rainbow',
    workColor: 'Text colour',
    workSweepColor: 'Sweep colour',
    workPreviewCaption: 'Preview · the same styling the running label wears',
    workPreviewHidden: 'Hidden: no indicator text is shown while the model works',
    title: 'Custom theme',
    scheme: 'Light and dark',
    schemeHint: 'A theme carrying both sets follows this',
    schemeLight: 'Light',
    schemeDark: 'Dark',
    schemeSystem: 'Follow the system',
    hint: 'Reads CSS from the theme directory; drop in another .css file to add one',
    none: 'Follow the built-in theme',
    accent: 'Accent colour',
    accentHint: 'Overrides the theme action colour; pick Follow the theme to use its own',
    accentFollow: 'Follow the theme',
    accentCustom: 'Custom accent colour',
    accentViolet: 'Violet',
    accentBlue: 'Blue',
    accentTeal: 'Teal',
    accentAmber: 'Amber',
    accentRose: 'Rose',
    accentGreen: 'Green',
    refresh: 'Rescan',
    loading: 'Loading…',
    failed: 'Theme failed to load',
    bgTitle: 'Background image',
    bgHint: 'Pick a picture file, or drop one into the background directory',
    bgConfigured: 'Some zones have a background',
    bgZone: 'Zone',
    bgZonesHint: 'Pick a zone from the tabs, or click the layout below',
    bgSchematic: 'Layout schematic',
    bgUnset: 'Not set',
    bgImport: 'Choose a picture…',
    bgImporting: 'Uploading…',
    bgImportFailed: 'The picture could not be uploaded',
    bgImportStale: 'The plugin was updated — restart DSH and try again',
    bgImportTooLarge: 'That picture is over 16 MiB',
    bgImportUnsupported: 'That picture is not a format a background can be',
    bgImage: 'Image',
    bgNone: 'None',
    bgOpacity: 'Image opacity',
    bgBlur: 'Background blur',
    bgFit: 'Fit',
    bgCover: 'Cover',
    bgContain: 'Contain',
    bgPosition: 'Position',
    bgClear: 'Clear',
    zoneGlobal: 'Whole app',
    zoneWindowbar: 'Title bar',
    zoneSidebar: 'Sidebar',
    zoneConversation: 'Conversation',
    zoneComposer: 'Composer',
    zoneDock: 'Tool panel',
    posCenter: 'Center',
    posTop: 'Top',
    posBottom: 'Bottom',
    posLeft: 'Left',
    posRight: 'Right',
    updateTitle: 'Plugin update',
    updateHint: 'Checks npm for a newer release; upgrading installs it, and a restart makes it active',
    updateCurrent: 'Installed',
    updateCheck: 'Check for updates',
    updateChecking: 'Checking…',
    updateLatest: 'Latest',
    updateUpgrade: 'Upgrade',
    updateUpgrading: 'Upgrading…',
    updateRestart: 'Installed; restart DeepSeek Harness to activate it',
    updateUpToDate: 'Up to date',
    updateUnavailable: 'The plugin manager is unavailable, so updates cannot be checked',
    updateFailed: 'The update check failed',
    updateBadge: 'Update available',
    effortLabel: 'Reasoning effort',
    effortTitle: 'Reasoning effort: {name}',
    effortReducedMotion: ' (reduced motion is on: the particles are slowed)',
    effortQuotaNotice: 'More quota will be used',
    effortErrorGeneric: 'The level could not be changed',
    effortErrorTimeout: 'The level change timed out and the host never reported back (the display was rolled back)',
    effortErrorNoCatalog: 'The model directory is not ready, so no level was written',
    effortErrorNoDirectory: 'The model directory is unavailable, so no level was written',
    effortsTitle: 'Reasoning levels for every model',
    effortsHint: 'A third-party model that declares none gets off / low / high / max',
    effortsLoading: 'Reading…',
    effortsOn: 'Filling in',
    effortsOff: 'Off',
    effortsOnLabel: 'Automatic',
    effortsOffLabel: 'Off',
    effortsStale: 'The plugin was updated — restart DSH for this switch to work',
    effortsFailed: 'The host could not read or write the profile; see the log',
    effortsNoProfile: 'No cordis.patch.yml in this profile, so nothing can be filled in',
    effortsNothing: 'Every model declares its own levels',
    effortsManaged: 'Models given levels:',
    effortsWaiting: 'Models still without levels:',
    effortsRestart: 'restart DSH to activate it',
    effortThemeTitle: 'Slider Effect Theme',
    effortThemeHint: 'Choose the visual theme for the effort slider: Codex Astra nebula, DeepSeek deep sea whale, Gemini four-color dot matrix, Claude terracotta spark, or MiniMax voiceprint',
    effortThemeCodex: 'Codex Astra',
    effortThemeDeepSeek: 'DeepSeek Deep Sea',
    effortThemeGemini: 'Gemini Dot Matrix',
    effortThemeClaude: 'Claude Spark',
    effortThemeMiniMax: 'MiniMax Voiceprint',
    cardBranding: 'Custom branding',
    cardBrandingDesc: 'Replace the sidebar brand and the welcome headline — wording, artwork, and your own CSS for both',
    brandNameTitle: 'Sidebar brand text',
    brandNameHint: 'Empty keeps the official wordmark; text only — the mark is the image address below',
    brandNamePlaceholder: 'deepseek HARNESS',
    brandMarkTitle: 'Sidebar brand mark',
    brandMarkHint: 'Image address (http/https or data:); empty keeps the official whale',
    brandMarkPlaceholder: 'https://…/logo.svg',
    heroHeadlineTitle: 'Welcome headline',
    heroHeadlineHint: 'Empty keeps the official headline',
    heroHeadlinePlaceholder: 'Explore the unexplored',
    heroBadgeTitle: 'Welcome badge',
    heroBadgeHint: 'The small badge beside the headline; empty keeps the official one',
    heroBadgePlaceholder: 'Preview',
    heroMarkTitle: 'Welcome mark',
    heroMarkHint: 'The whale beside the headline, which swims on hover; an image address replaces it, empty keeps the official one',
    heroMarkPlaceholder: 'https://…/fish.svg',
    cssBrandTitle: 'Sidebar brand CSS',
    cssBrandHint: 'Styles written for the sidebar brand, injected as written; target it with [data-dct-brand]',
    cssHeroTitle: 'Welcome headline CSS',
    cssHeroHint: 'Styles written for the welcome headline, injected as written; target it with [data-dct-hero]',
    cssGlobalTitle: 'Page CSS',
    cssGlobalHint: 'Styles for the whole app, injected as written; the boxes apply brand, then headline, then page',
    cssPlaceholder: '[data-dct-hero] { /* … */ }',
    brandHooksHint: 'Stable hooks: [data-dct-brand] sidebar brand, [data-dct-hero] welcome headline, [data-dct-hero-badge] badge; what this plugin draws carries [data-dct-brand-mark], [data-dct-brand-name] and [data-dct-hero-mark]. To hide something, write display: none.',
  },
  }

  module.exports = { LOCALE_NS, DICTIONARY }
    }

    /** index.cjs */
    bodies["./index.cjs"                  ] = function (module, exports, require) {
  /**
   * index.cjs — the browser half's composition root.
   *
   * This is the only module that knows how the half is put together: it registers
   * the strings, owns the sheets the page keeps in `<head>`, builds each feature
   * once, hands every feature the neighbours it works with, registers the seats the
   * shell draws it in, and takes the whole thing down again when the plugin is
   * disposed. The features themselves live in the modules beside this one; what is
   * here is wiring.
   *
   * The shell runs `lib/client.js` to register one lazy factory, and calling that
   * factory materializes this module. A factory may only `require` what the page has
   * already seeded — React and React DOM — so every module here is linked into that
   * one bundle by `npm run build:client` instead of being fetched separately.
   *
   * The theme list, the stylesheet text and the update metadata come from the Host
   * half's `/dsh-custom-theme/` route, which the Desktop shell forwards to its
   * authenticated Web Host like any other local application request.
   */
  const { DICTIONARY, LOCALE_NS } = require('./i18n/dictionary.cjs')
  const { PAGE_CSS } = require('./settings/styles.cjs')
  const { mixColor } = require('./shared/color.cjs')
  const { EFFORT_LEVELS_URL } = require('./shared/endpoints.cjs')
  const { listBackgrounds, listSubplugins, listThemes, uploadBackground } = require('./shared/host-api.cjs')
  const {
    COLOR_BLUE,
    COLOR_DEEP,
    COLOR_TEXT_VIOLET,
    COLOR_VIOLET,
    COLOR_DEEPSEEK_BASE,
    COLOR_DEEPSEEK_CYAN,
    COLOR_DEEPSEEK_ABYSS,
    COLOR_DEEPSEEK_TEXT,
    COLOR_GOOGLE_BLUE,
    COLOR_GOOGLE_RED,
    COLOR_GOOGLE_YELLOW,
    COLOR_GOOGLE_GREEN,
    COLOR_GEMINI_BASE,
    COLOR_GEMINI_YELLOW,
    COLOR_GEMINI_RED,
    COLOR_GEMINI_TEXT,
    COLOR_CLAUDE_CLAY,
    COLOR_CLAUDE_BASE,
    COLOR_CLAUDE_CRAIL,
    COLOR_CLAUDE_EMBER,
    COLOR_CLAUDE_TEXT,
    CLAUDE_BLOOM_FLOOR,
    CLAUDE_RAINBOW,
    CLAUDE_RAY_UNFURL,
    CLAUDE_SPARK_GROUPS,
    CLAUDE_SPARK_RAYS,
    CLAUDE_VERBS,
    CLAUDE_VERB_ROOM,
    CLAUDE_VERB_GAP,
    COLOR_MINIMAX_MAGENTA,
    COLOR_MINIMAX_ORANGE,
    COLOR_MINIMAX_TEXT,
    COMMIT_DEADLINE_MS,
    EFFORT_ENTRY_ID,
    EFFORT_ENTRY_ORDER,
    EFFORT_SLOT,
    EFFORT_THEME_KEY,
    EFFORT_THEME_DEFAULT,
    EFFORT_THEMES,
    normalizeEffortTheme,
    readSavedEffortTheme,
    writeSavedEffortTheme,
    ENERGY_END,
    ENERGY_START,
    GOLDEN_RATIO,
    KNOB_RADIUS,
    KNOB_SIZE,
    MAX_SPEED_FACTOR,
    MIN_HEIGHT_SLOTS,
    QUOTA_NOTICE_MS,
    REDUCED_MOTION_SLOWDOWN,
    ROW_PADDING_BLOCK,
    STAR_RATE_STEPS,
    STARFIELD_DURATION_MEAN,
    STARFIELD_DURATION_SPREAD,
    STARFIELD_MIN,
    TRACK_HEIGHT,
  } = require('./effort/constants.cjs')
  const { EFFORT_CSS } = require('./effort/styles.cjs')
  const {
    CLAUDE_SPARK,
    EFFORT_STARS,
    EMPTY_MODEL_SNAPSHOT,
    MINIMAX_SPARK_WAVE,
    MINIMAX_WAVE,
    clamp01,
    claudeBloomFor,
    claudeBloomStepFor,
    claudeRayOpenness,
    claudeSparkPolygon,
    claudeUltraFor,
    claudeVerbSetFor,
    effectiveEffortId,
    effortLevelsOf,
    energyFor,
    fillBackgroundFor,
    fillColorFor,
    indexFromPct,
    indexOfLevel,
    isOffLevel,
    knobOffsetOf,
    minimaxHaloFor,
    minimaxSparkCountFor,
    minimaxVoiceFor,
    modelOf,
    particleCountFor,
    pctFromIndex,
    speedFor,
    starBrightnessFor,
    starCountFor,
    starDelayFor,
    starDurationFor,
    starHash01,
    starLayerOpacityFor,
    starRateFor,
    valueColorFor,
  } = require('./effort/math.cjs')
  const { createEffortDirectoryAccess } = require('./effort/directory-access.cjs')
  const { createEffortBridge } = require('./effort/bridge.cjs')
  const { findEffortRow, findEffortValueElement, findSeatEffort } = require('./effort/dom-probe.cjs')
  const { effortErrorText, effortLevelsRow, effortMessage } = require('./effort/messages.cjs')
  const { effortSliderEntry } = require('./effort/entry.cjs')
  const { readSavedBackgrounds } = require('./backgrounds/store.cjs')
  const { readSavedAppearance } = require('./appearance/constants.cjs')
  const { readAccent, readSaved, writeSaved } = require('./theme/selection.cjs')
  const { workingEffectCss } = require('./working/constants.cjs')
  const { createSheetRack } = require('./shared/sheets.cjs')
  const { PluginUpdateAction, PluginUpdateBadge, PluginUpdateSection, UpdateRow } = require('./update/rows.cjs')

  const createThemeOverrides = require('./theme/overrides.cjs')
  const createBackgrounds = require('./backgrounds/paint.cjs')
  const createAppearance = require('./appearance/index.cjs')
  const createBranding = require('./branding/index.cjs')
  const createBrandHeroWording = require('./branding/locale.cjs')
  const { BRANDING_DEFAULTS, REGIONS, brandingCss, normalizeBranding } = require('./branding/constants.cjs')
  const { readSavedBranding, writeSavedBranding } = require('./branding/store.cjs')
  const createWorking = require('./working/index.cjs')
  const createWorkingFeed = require('./working/feed.cjs')
  const createRunningLabel = require('./working/label.cjs')
  const createHeatmap = require('./heatmap/index.cjs')
  const { createFocusRing, ringGeometry } = require('./focus/ring.cjs')
  const { createNearRim } = require('./near/rim.cjs')
  const createPet = require('./pet/index.cjs')
  const createSettingsPage = require('./settings/page.cjs')
  const { namespace: speedNamespace } = require('./speed/shared.cjs')
  const { speedEntry } = require('./speed/menu.cjs')
  const { createTrayHooks, trayPresentation } = require('./tray/hooks.cjs')

  module.exports = {
    inject: ['slots', 'locale', 'theme'],

    /**
     * Build the browser half.
     *
     * Everything a feature needs from another one is handed over here, and nothing
     * reaches back into this scope for it: that is what keeps the features testable
     * on their own and this function short enough to read as a list of what the
     * plugin actually installs.
     * @param ctx - The plugin's own context.
     */
    apply(ctx) {
      ctx.effect(() => ctx.locale.register(LOCALE_NS, DICTIONARY))

      const controller = new AbortController()
      const signal = controller.signal
      // Every sheet this half mounts stands in one ranked order, so a row switched on
      // from the plugins page lands at the cascade position its rank names rather than
      // at the end of the head (see `shared/sheets.cjs`).
      const sheets = createSheetRack(document)
      const themeStyle = sheets.mount({ role: 'theme' })
      sheets.mount({ role: 'page', text: PAGE_CSS })
      // The running label's effect is written here rather than into the page sheet,
      // because it dresses an element the shell owns and has to be replaced whenever
      // the choice changes.
      const workingStyle = sheets.mount({ role: 'working' })

      /*
       * The features, built in the order their own setup assumes. Their sheets are ranked
       * by the rack, not by this order: appearance, branding and the rest take their seats
       * from `shared/sheets.cjs` whatever ran when, and the two sheets that are not ranked
       * — the backgrounds' per-paint layer and the shell's own — are written in place.
       */
      const theme = createThemeOverrides({ ctx, signal, style: themeStyle })
      const backgrounds = createBackgrounds({ ctx })
      const appearance = createAppearance({ sheets })
      const working = createWorking({ ctx, feed: createWorkingFeed({ ctx }) })
      const runningLabel = createRunningLabel({ ctx, currentPhrase: working.currentPhrase })
      // The two customization regions: the sidebar's brand and the welcome header. Like
      // the label above, this reaches the shell's own wording through the locale lookup —
      // the hero declares no seat for its headline — and like the appearance choices, it takes
      // effect whether or not the settings page is ever opened.
      const branding = createBranding({ ctx, locale: ctx.locale, sheets })
      // The start-page heatmap is its own row: it draws into the composer dock, but only
      // while the hero phase owns the page, and it keeps all of its data client-side.
      const heatmap = createHeatmap({ ctx, signal, sheets })
      // The composer's focus ring is drawn here rather than by a theme sheet: a
      // partial rounded border needs a stroke to grow without a seam. Only a theme
      // that declares `--dct-focus-grow` asks for it.
      // The pixel companion is one seat in the composer dock; it is switched from the
      // settings page and, like everything cosmetic here, costs nothing while idle.
      const pet = createPet({ ctx, signal, sheets })
      const focusRing = createFocusRing({
        doc: document,
        win: window,
        sheets,
        enabled: () => window.getComputedStyle(document.body).getPropertyValue('--dct-focus-grow').trim() !== '',
      })
      // The pointer's near-field edge light: one fixed overlay rather than a decoration on each
      // card, and only while a theme declares `--dct-near-field`.
      const nearRim = createNearRim({
        doc: document,
        win: window,
        sheets,
        enabled: () => window.getComputedStyle(document.body).getPropertyValue('--dct-near-field').trim() !== '',
      })

      // The runtime tray pulls through two globals; installing them costs nothing when
      // the Desktop was never patched, and they disappear with the plugin.
      const trayController = createTrayHooks()
      if (typeof ctx.inject === 'function') {
        ctx.inject(['sessions', 'uiSession', 'uiWorkspace', 'workspaces', 'connection'], (scope) => {
          // A scope without `effect` cannot hand out a lifetime, so there is nothing to bind.
          if (typeof scope?.effect !== 'function') return
          scope.effect(() => trayController.bind(scope, () => trayPresentation(ctx)))
        })
      }

      // The settings provider is already a client dependency. Older shells
      // without configForms must still be able to load the rest of the theme.
      const speedForm = ctx.get?.('configForms')?.get(speedNamespace)
      // Cycle in place: this is an independent button, not a drill-in pane.
      if (speedForm) {
        const name = 'conversation.input.model.options'
        ctx.slots.inject(name, () => ctx.slots.register({
          name, id: 'dsh-custom-theme-speed', order: 0, locale: LOCALE_NS,
        }, speedEntry(ctx, speedForm)))
      }
      const { ThemeRow } = createSettingsPage({
        speedForm,
        UpdateRow,
        trayController,
        applyAppearance: appearance.applyAppearance,
        applyBackgroundsWhenReady: backgrounds.applyBackgroundsWhenReady,
        applyBranding: branding.applyBranding,
        applyTheme: theme.applyTheme,
        ctx,
        effortLevelsRow,
        listBackgrounds,
        listSubplugins,
        listThemes,
        syncFocusRing: focusRing?.sync,
        setWorkingSettings: working.setWorkingSettings,
        signal,
        themeChangeListeners: theme.themeChangeListeners,
        uploadBackground,
      })

      // Boot: the saved theme, the pictures and the appearance choices all take effect
      // whether or not the settings page is ever opened.
      const saved = readSaved()
      if (saved !== '') {
        theme.applyTheme(saved).then((applied) => {
          if (!applied) {
            ctx.logger.warn('dsh-custom-theme: saved theme %s is missing', saved)
            writeSaved('')
          }
        }).catch((error) => {
          ctx.logger.warn('dsh-custom-theme: applying %s failed: %s', saved, error.message)
        })
      }
      // An accent standing on its own still has to reach the page at boot.
      if (saved === '') {
        const accent = readAccent()
        if (accent !== '') theme.applyTheme('', accent).catch(() => {})
      }
      backgrounds.applyBackgroundsWhenReady(readSavedBackgrounds())
      // The line-spacing choices need no shell element to exist.
      appearance.applyAppearance(readSavedAppearance())

      /** The detach function of the running label's rewrite, while one is installed. */
      let runningLabelPatch = null
      ctx.effect(() => () => {
        controller.abort()
        theme.releaseOverrides()
        backgrounds.unwatchPaintedZones()
        backgrounds.clearZoneProperties()
        if (runningLabelPatch !== null) {
          runningLabelPatch()
          runningLabelPatch = null
        }
        // After the label's own patch, never before it: this one restores the lookup it
        // captured only while it is still the outermost, and the label's withdrawal is
        // what hands it back that position.
        branding.dispose()
        heatmap.dispose()
        focusRing?.dispose()
        nearRim?.dispose()
        pet.dispose()
        sheets.release()
        backgrounds.disposeLayerStyle()
        appearance.disposeStyle()
      })

      ctx.slots.inject('settings.section', () => ctx.slots.register({
        name: 'settings.section',
        id: 'dsh-custom-theme',
        order: 30,
        // The shell re-reads the label on every projection, so binding here keeps
        // the nav row following a locale change without re-registering.
        label: () => ctx.locale.bind(LOCALE_NS)('nav'),
        locale: LOCALE_NS,
      }, ThemeRow))

      /*
       * The plugin manager's own page declares these list slots so a bundle can
       * speak about itself where users manage plugins, which is the one place a
       * newer release is worth mentioning. Both entries render null for any other
       * subject; the page's own version and switch stay untouched.
       */
      ctx.slots.inject('plugins.detail.actions', () => ctx.slots.register({
        name: 'plugins.detail.actions',
        id: 'dsh-custom-theme-update',
        order: 40,
        label: () => ctx.locale.bind(LOCALE_NS)('updateTitle'),
        locale: LOCALE_NS,
      }, PluginUpdateAction))

      ctx.slots.inject('plugins.detail.badge', () => ctx.slots.register({
        name: 'plugins.detail.badge',
        id: 'dsh-custom-theme-update',
        order: 40,
        label: () => ctx.locale.bind(LOCALE_NS)('updateTitle'),
        locale: LOCALE_NS,
      }, PluginUpdateBadge))

      ctx.slots.inject('plugins.detail.section', () => ctx.slots.register({
        name: 'plugins.detail.section',
        id: 'dsh-custom-theme-update',
        order: 40,
        label: () => ctx.locale.bind(LOCALE_NS)('updateTitle'),
        locale: LOCALE_NS,
      }, PluginUpdateSection))

      /*
       * The reasoning-effort slider.
       *
       * The entry registers into the composer's own right-hand slot, but draws nothing
       * there: what it is for is the footing. Every session gets an instance, and that
       * instance holds the session id and a hidden element inside *its own* composer — which
       * is how the DOM bridge tells one session's model menu from another's before it
       * dresses the effort row.
       *
       * The injection is nested rather than declared on the plugin itself: `modelDirectories`
       * is the shell's, but a shell that does not expose it must still get the themes, the
       * backgrounds and everything else here. Declaring it at the top would hold the whole
       * row pending, so only this one control goes quiet instead.
       *
       * The *scope* is what the control is handed, not the plugin's own `ctx`: in Cordis a
       * service is readable only from a context that injected it, and this plugin never
       * declares `modelDirectories` (that is the whole point of nesting). Reading it off the
       * outer `ctx` yields undefined, `directoryFor` never runs, the level list stays empty
       * and the slider silently never appears — while the anchor still renders, which is the
       * confusing half of the failure.
       */
      if (typeof ctx.inject === 'function') {
        ctx.inject(['slots', 'modelDirectories'], (scope) => {
          scope.slots.inject(EFFORT_SLOT, () => scope.slots.register({
            name: EFFORT_SLOT,
            id: EFFORT_ENTRY_ID,
            order: EFFORT_ENTRY_ORDER,
            label: () => ctx.locale.bind(LOCALE_NS)('effortLabel'),
            locale: LOCALE_NS,
            // The slot's own props usually carry the session; this is the second way in.
            inject: (sessionId) => ({ sessionId }),
          }, effortSliderEntry(scope)))
        })
      }

      /*
       * The running label is `chat.deepDiving` / `chat.deepDivingFor`, owned by the
       * shell's `chat` namespace and drawn inside its own Chat view: no slot carries
       * it, and `ctx.locale.register` throws for a namespace and locale that already
       * exist. The wording is therefore swapped one level down, on the lookup every
       * bound `t` dispatches through.
       *
       * The swap is opt-in: with no phrase configured and the reader's own list as the
       * only source, the shipped label is read exactly as it is — the model's clause is
       * reason enough to install it, and it is drawn the moment one is there. The effect
       * beside it is opt-in in the same way — with `official` chosen, no rule is written
       * and the shell keeps its own sweep.
       */
      function syncRunningLabel() {
        workingStyle.textContent = workingEffectCss(working.settings())
        if (runningLabelPatch !== null) {
          runningLabelPatch()
          runningLabelPatch = null
        }
        const { source, texts } = working.settings()
        if (texts.length === 0 && source !== 'reasoning') return
        runningLabelPatch = runningLabel.installRunningLabel(ctx.locale)
        if (runningLabelPatch === null) {
          ctx.logger.warn('dsh-custom-theme: this shell exposes no locale lookup the running label can be reworded through')
        }
      }
      working.setRunningLabelSync(syncRunningLabel)
      syncRunningLabel()
      // The label's patch is installed over whatever holds the lookup, and withdrawing it
      // restores what it captured — which can be the wrapper the hero's wording needs. The
      // hero asks for its own place back here, after that patch has settled.
      branding.armWording()
    },

    /**
     * The slider's own parts, exposed for the offline suite.
     *
     * The effect is an *invariant of numbers* — a fill colour at a position, how many stars
     * a position lights, how long one takes to cross — and a suite that could only look at a
     * rendered page could check none of it without a browser. Nothing here is a supported
     * entry point for other plugins: it is the same module, handed to `test/effort.test.mjs`.
     */
    __internals: {
      speedEntry,
      SpeedSettings: require('./speed/settings.cjs').SpeedSettings,
      createFocusRing,
      ringGeometry,
      EMPTY_MODEL_SNAPSHOT,
      EFFORT_CSS,
      EFFORT_SLOT,
      EFFORT_STARS,
      GOLDEN_RATIO,
      modelOf,
      effortLevelsOf,
      effectiveEffortId,
      indexOfLevel,
      clamp01,
      indexFromPct,
      pctFromIndex,
      fillColorFor,
      fillBackgroundFor,
      // Exposed because its clamp is written out rather than imported: `effort/math.cjs`
      // owns `clamp01` and mixes colours, so importing it back would be a cycle. The test
      // pins that the written-out clamp still behaves exactly like it.
      mixColor,
      valueColorFor,
      CLAUDE_SPARK,
      claudeRayOpenness,
      claudeBloomFor,
      claudeBloomStepFor,
      claudeUltraFor,
      claudeVerbSetFor,
      claudeSparkPolygon,
      isOffLevel,
      MINIMAX_WAVE,
      MINIMAX_SPARK_WAVE,
      minimaxVoiceFor,
      minimaxHaloFor,
      minimaxSparkCountFor,
      energyFor,
      speedFor,
      particleCountFor,
      starHash01,
      starBrightnessFor,
      starDurationFor,
      starDelayFor,
      starCountFor,
      starLayerOpacityFor,
      starRateFor,
      knobOffsetOf,
      createEffortDirectoryAccess,
      createEffortBridge,
      findEffortRow,
      findEffortValueElement,
      findSeatEffort,
      effortErrorText,
      effortSliderEntry,
      effortMessage,
      effortLevelsRow,
      EFFORT_LEVELS_URL,
      ROW_PADDING_BLOCK,
      STAR_RATE_STEPS,
      COMMIT_DEADLINE_MS,
      QUOTA_NOTICE_MS,
      TRACK_HEIGHT,
      KNOB_SIZE,
      KNOB_RADIUS,
      REDUCED_MOTION_SLOWDOWN,
      STARFIELD_DURATION_MEAN,
      STARFIELD_DURATION_SPREAD,
      STARFIELD_MIN,
      MAX_SPEED_FACTOR,
      MIN_HEIGHT_SLOTS,
      ENERGY_START,
      ENERGY_END,
      COLOR_BLUE,
      COLOR_VIOLET,
      COLOR_DEEP,
      COLOR_TEXT_VIOLET,
      COLOR_DEEPSEEK_BASE,
      COLOR_DEEPSEEK_CYAN,
      COLOR_DEEPSEEK_ABYSS,
      COLOR_DEEPSEEK_TEXT,
      COLOR_GOOGLE_BLUE,
      COLOR_GOOGLE_RED,
      COLOR_GOOGLE_YELLOW,
      COLOR_GOOGLE_GREEN,
      COLOR_GEMINI_BASE,
      COLOR_GEMINI_YELLOW,
      COLOR_GEMINI_RED,
      COLOR_GEMINI_TEXT,
      COLOR_CLAUDE_CLAY,
      COLOR_CLAUDE_BASE,
      COLOR_CLAUDE_CRAIL,
      COLOR_CLAUDE_EMBER,
      COLOR_CLAUDE_TEXT,
      COLOR_MINIMAX_MAGENTA,
      COLOR_MINIMAX_ORANGE,
      COLOR_MINIMAX_TEXT,
      CLAUDE_BLOOM_FLOOR,
      CLAUDE_RAINBOW,
      CLAUDE_RAY_UNFURL,
      CLAUDE_SPARK_GROUPS,
      CLAUDE_SPARK_RAYS,
      CLAUDE_VERBS,
      CLAUDE_VERB_ROOM,
      CLAUDE_VERB_GAP,
      EFFORT_THEME_KEY,
      EFFORT_THEME_DEFAULT,
      EFFORT_THEMES,
      normalizeEffortTheme,
      readSavedEffortTheme,
      writeSavedEffortTheme,
      BRANDING_DEFAULTS,
      brandingRegions: REGIONS,
      brandingCss,
      normalizeBranding,
      readSavedBranding,
      writeSavedBranding,
      createBrandHeroWording,
    },
  }
    }

    /** near/rim.cjs */
    bodies["./near/rim.cjs"               ] = function (module, exports, require) {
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
    }

    /** pet/art.cjs */
    bodies["./pet/art.cjs"                ] = function (module, exports, require) {
  /**
   * pet/art.cjs — the companion's pixels, as data.
   *
   * The art is a grid of single characters rather than SVG paths: one character per
   * pixel, one run per colour per row once merged, so the whole companion is a few
   * hundred bytes and the browser draws a handful of rects instead of a raster image.
   *
   * Drawn for this plugin; no asset was copied from anywhere.
   */

  /**
   * What each character paints.
   *
   * Every shade is derived from the theme's brand colour rather than borrowed from
   * its text or border tokens: those flip with the palette (a dark theme's "primary
   * text" is nearly white), so a fixed assignment made the cat read as a pale blob
   * under some themes. Mixing toward a near-black ink keeps the outline darker than
   * the body in both modes, whatever hue the theme picked.
   */
  const BRAND = 'var(--dsw-alias-brand-primary, #5744a7)'
  const PALETTE = {
    '#': `color-mix(in srgb, ${BRAND} 34%, #14121c)`,
    b: BRAND,
    l: `color-mix(in srgb, ${BRAND} 52%, #ffffff)`,
    p: 'color-mix(in srgb, #f08a8a 82%, white)',
    e: `color-mix(in srgb, ${BRAND} 12%, #14121c)`,
    w: '#ffffff',
  }

  /** A 16×16 cat: ears, head, two eyes and two blush patches. */
  const CAT = [
    '................',
    '...#........#...',
    '..#l#......#l#..',
    '..#ll#....#ll#..',
    '..#lll####lll#..',
    '.#bbbbbbbbbbbb#.',
    '.#bbbbbbbbbbbb#.',
    '.#bbeebbbbeebb#.',
    '.#bbeebbbbeebb#.',
    '.#bbppbbbbppbb#.',
    '.#bbbbbppbbbbb#.',
    '..#bbbb##bbbb#..',
    '..#bbbbbbbbbb#..',
    '..##bbbbbbbb##..',
    '...#ll####ll#...',
    '....#######.....',
  ]

  /** Where the eyes are, so a blink can close them without a second grid. */
  const EYES = [
    { x: 4, y: 7 }, { x: 5, y: 7 }, { x: 4, y: 8 }, { x: 5, y: 8 },
    { x: 10, y: 7 }, { x: 11, y: 7 }, { x: 10, y: 8 }, { x: 11, y: 8 },
  ]

  /**
   * Merge each row's same-coloured neighbours into one rect.
   *
   * @param rows - Grid of palette characters; '.' is empty.
   * @returns Rects in a 16×16 box, in row order.
   */
  function pixelRects(rows) {
    const rects = []
    rows.forEach((row, y) => {
      let x = 0
      while (x < row.length) {
        const key = row[x]
        if (key === '.' || PALETTE[key] === undefined) { x += 1; continue }
        let width = 1
        while (x + width < row.length && row[x + width] === key) width += 1
        rects.push({ x, y, width, height: 1, fill: PALETTE[key] })
        x += width
      }
    })
    return rects
  }

  /** The body as rects, with the eyes removed so they can blink on their own. */
  function bodyRects() {
    const rows = CAT.map((row) => row.replaceAll('e', 'b'))
    return pixelRects(rows)
  }

  /** One eye cell, collapsed to the body colour when closed. */
  function eyeRects(closed) {
    return EYES.map(({ x, y }) => ({
      x, y, width: 1, height: 1,
      fill: closed ? PALETTE.b : PALETTE.e,
    }))
  }

  module.exports = { CAT, EYES, PALETTE, pixelRects, bodyRects, eyeRects }
    }

    /** pet/constants.cjs */
    bodies["./pet/constants.cjs"          ] = function (module, exports, require) {
  /** Where the companion's choices are remembered. */
  const STORAGE_KEY_PET = 'dsh-custom-theme.pet'

  /** How long to wait before looking for the input card again. */
  const RETRY_MS = 250

  /** How often to check that the companion is still on the page, once it is. */
  const KEEPALIVE_MS = 500

  /** One art pixel's size on screen, in CSS pixels. */
  const PIXEL_SIZE = 3

  /**
   * Where the companion stands along the input card's top edge, as a percentage of
   * the card's width. 93% is the right-hand spot it has always used, kept as the
   * default so an existing setup looks unchanged.
   */
  const DEFAULT_OFFSET = 93
  const OFFSET_MIN = 2
  const OFFSET_MAX = 98

  /** How long the companion waits beside the heatmap before hopping down. */
  const HOP_DELAY_MS = 900
  /** How long that hop takes. */
  const HOP_MS = 640

  /**
   * Keep an anchor inside the card, whatever is stored or handed in.
   * @param value - Candidate percentage.
   * @returns A number in [OFFSET_MIN, OFFSET_MAX]; the default when unreadable.
   */
  function clampOffset(value) {
    const number = typeof value === 'number' ? value : Number.parseFloat(value)
    if (!Number.isFinite(number)) return DEFAULT_OFFSET
    return Math.min(OFFSET_MAX, Math.max(OFFSET_MIN, Math.round(number)))
  }

  /** The stored choices; a missing or unreadable entry means the defaults. */
  function readPetConfig() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY_PET)
      if (raw === null) return { enabled: true, offset: DEFAULT_OFFSET }
      const parsed = JSON.parse(raw)
      return {
        enabled: typeof parsed?.enabled === 'boolean' ? parsed.enabled : true,
        offset: clampOffset(parsed?.offset ?? DEFAULT_OFFSET),
      }
    } catch {
      return { enabled: true, offset: DEFAULT_OFFSET }
    }
  }

  /** Persist the choices; an unwritable store leaves the in-memory value only. */
  function writePetConfig(config) {
    try {
      window.localStorage.setItem(STORAGE_KEY_PET, JSON.stringify({
        enabled: config.enabled === true,
        offset: clampOffset(config.offset),
      }))
    } catch {
      // A blocked storage backend is a supported state.
    }
  }

  module.exports = {
    STORAGE_KEY_PET, RETRY_MS, KEEPALIVE_MS, PIXEL_SIZE,
    DEFAULT_OFFSET, OFFSET_MIN, OFFSET_MAX, HOP_DELAY_MS, HOP_MS,
    clampOffset, readPetConfig, writePetConfig,
  }
    }

    /** pet/index.cjs */
    bodies["./pet/index.cjs"              ] = function (module, exports, require) {
  /**
   * pet/index.cjs — the companion perched on the input card.
   *
   * Finding the card is most of the job: the shell draws it after this plugin boots
   * and replaces it on a session switch, so the search is a cheap liveness check
   * rather than an observer over the whole document.
   *
   * A new session opens on the hero page, where the heatmap sits above the composer.
   * When that card is on screen the companion starts on its right-hand edge and hops
   * down onto the input card once the page has settled — it then stays there, at the
   * fraction of the card's width the settings page remembers.
   */
  const { LOCALE_NS } = require('../i18n/dictionary.cjs')
  const { PET_CSS } = require('./styles.cjs')
  const { HOP_DELAY_MS, HOP_MS, KEEPALIVE_MS, RETRY_MS } = require('./constants.cjs')
  const { createPetCard } = require('./view.cjs')
  const store = require('./store.cjs')

  /** Where the heatmap card and the hero phase are marked, from the heatmap feature. */
  const HEATMAP_SELECTOR = '[data-dct-heatmap]'
  const HERO_SELECTOR = '[data-content-phase="hero"]'

  /**
   * @param deps - The composition root's context, teardown signal and sheet rack.
   * @returns `{ dispose }`.
   */
  function createPet({ ctx, sheets }) {
    // A host that cannot build SVG (a test double, or a shell without the DOM APIs)
    // gets no companion and no error: the rest of the plugin still boots.
    if (typeof document.createElementNS !== 'function' || typeof window.setTimeout !== 'function') {
      return { dispose() {} }
    }
    if (typeof window.matchMedia !== 'function') {
      // Without the media query there is no way to honour "reduce motion"; sit still.
    }

    const style = sheets.mount({ role: 'pet', text: PET_CSS })

    const t = typeof ctx.locale?.bind === 'function' ? ctx.locale.bind(LOCALE_NS) : (key) => key
    const card = createPetCard({ doc: document, label: t('petLabel') })
    let timer = null
    let beat = null
    let hop = null
    let disposed = false
    let begun = false

    /** Draw the configured anchor; the card reads it from its own custom property. */
    function applyConfig() {
      const config = store.read()
      card.setOffset(config.offset)
      return config
    }

    /** Put the perch on the input card, if the card is there and the row is on. */
    function attach(known) {
      if (disposed) return
      const config = applyConfig()
      if (!config.enabled) {
        card.element.remove()
        return
      }
      const host = known ?? document.querySelector('[data-composer-card]')
      if (host === null || host === undefined) {
        if (timer !== null) return
        timer = window.setTimeout(() => { timer = null; attach() }, RETRY_MS)
        return
      }
      if (host.contains(card.element)) { card.refresh(); return }
      card.element.removeAttribute('data-dct-pet-flight')
      card.element.style.removeProperty('left')
      card.element.style.removeProperty('top')
      card.element.style.removeProperty('transform')
      if (host.style && window.getComputedStyle(host).position === 'static') host.style.position = 'relative'
      host.append(card.element)
      card.refresh()
    }

    /** Whether this page is a new session with the heatmap card drawn on it. */
    function heroWithHeatmap() {
      if (document.querySelector(HERO_SELECTOR) === null) return null
      const heat = document.querySelector(HEATMAP_SELECTOR)
      if (heat === null) return null
      const rect = heat.getBoundingClientRect()
      return rect.width === 0 ? null : { heat, rect }
    }

    /**
     * Start beside the heatmap and hop down onto the input card.
     *
     * The perch is fixed to the page for the duration and only its transform moves,
     * so the hop composites without re-laying out the transcript under it.
     * @returns Whether a hop was started.
     */
    function startHop(host) {
      if (typeof window.matchMedia === 'function'
        && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false
      const hero = heroWithHeatmap()
      if (hero === null) return false
      const target = host.getBoundingClientRect()
      if (target.width === 0) return false
      const config = applyConfig()
      if (!config.enabled) return false

      const startX = hero.rect.right - 24
      const startY = hero.rect.top
      const endX = target.left + target.width * (config.offset / 100)
      const endY = target.top

      card.element.style.left = '0px'
      card.element.style.top = '0px'
      card.element.style.setProperty('--dct-pet-hop-ms', HOP_MS + 'ms')
      card.element.setAttribute('data-dct-pet-flight', '')
      card.element.style.transform = `translate(${startX}px, ${startY}px) translate(-50%, -100%)`
      document.body.append(card.element)

      const land = () => {
        if (disposed) return
        card.element.removeAttribute('data-dct-pet-flight')
        card.element.style.removeProperty('transform')
        attach()
      }

      hop = window.setTimeout(() => {
        hop = null
        if (disposed) return
        // The next frame is what makes the transition run: the browser has to see the
        // starting transform applied before the ending one is set.
        window.requestAnimationFrame(() => {
          card.element.style.transform = `translate(${endX}px, ${endY}px) translate(-50%, -100%)`
          hop = window.setTimeout(land, HOP_MS + 40)
        })
      }, HOP_DELAY_MS)
      return true
    }

    /** First placement: hop down from the heatmap when it is there, otherwise sit on the card. */
    function begin() {
      if (disposed || begun) return
      const host = document.querySelector('[data-composer-card]')
      if (host === null) {
        if (timer !== null) return
        timer = window.setTimeout(() => { timer = null; begin() }, RETRY_MS)
        return
      }
      begun = true
      if (!store.read().enabled) { card.element.remove(); return }
      if (!startHop(host)) attach(host)
    }

    /**
     * The shell replaces the whole input card when the user opens another session, and
     * the perch goes with it. A half-second liveness test puts it back: the test is a
     * single boolean while the companion is on screen, and only a replaced card costs a
     * lookup. A document observer would instead run on every mutation of every render.
     */
    function keepAlive() {
      if (disposed || card.element.isConnected) return
      if (timer !== null || hop !== null) return
      attach()
    }

    const onFocus = () => { if (!card.element.isConnected) keepAlive() }
    document.addEventListener('focusin', onFocus, true)
    const unsubscribe = store.subscribe(() => {
      applyConfig()
      if (!card.element.isConnected) return
      if (!store.read().enabled) card.element.remove()
    })

    beat = window.setInterval(keepAlive, KEEPALIVE_MS)
    begin()

    return {
      dispose() {
        disposed = true
        unsubscribe()
        document.removeEventListener('focusin', onFocus, true)
        if (timer !== null) window.clearTimeout(timer)
        if (hop !== null) window.clearTimeout(hop)
        if (beat !== null) window.clearInterval(beat)
        timer = null
        hop = null
        beat = null
        card.dispose()
        style.remove()
      },
    }
  }

  module.exports = createPet
    }

    /** pet/row.cjs */
    bodies["./pet/row.cjs"                ] = function (module, exports, require) {
  /**
   * pet/row.cjs — the companion's controls on the settings page.
   */
  const { h } = require('../shared/element.cjs')
  const React = require('react')
  const { OFFSET_MIN, OFFSET_MAX } = require('./constants.cjs')
  const store = require('./store.cjs')

  /**
   * @param props - `t` from the settings page.
   * @returns The two rows: whether the companion is drawn, and where it stands.
   */
  function PetRow(props) {
    const { t } = props
    const [config, setConfig] = React.useState(() => store.read())
    React.useEffect(() => store.subscribe(setConfig), [])
    return h('div', { className: 'dct-pet-settings' },
      h('div', { className: 'dct-row dct-sub' },
        h('div', { className: 'dct-text' },
          h('div', { className: 'dct-title' }, t('petEnable')),
          h('div', { className: 'dct-hint' }, t('petEnableHint'))),
        h('div', { className: 'dct-control' },
          h('label', { className: 'dct-toggle' },
            h('input', {
              type: 'checkbox',
              checked: config.enabled,
              'aria-label': t('petEnable'),
              onChange: (event) => store.write({ enabled: event.target.checked }),
            }),
            h('span', null, config.enabled ? t('petOn') : t('petOff'))))),
      h('div', { className: 'dct-row dct-sub' },
        h('div', { className: 'dct-text' },
          h('div', { className: 'dct-title' }, t('petOffset')),
          h('div', { className: 'dct-hint' }, t('petOffsetHint'))),
        h('div', { className: 'dct-control dct-pet-anchor' },
          h('input', {
            type: 'range',
            min: OFFSET_MIN,
            max: OFFSET_MAX,
            step: 1,
            value: config.offset,
            disabled: !config.enabled,
            'aria-label': t('petOffset'),
            onChange: (event) => store.write({ offset: Number(event.target.value) }),
          }),
          h('span', { className: 'dct-pet-anchor-value' }, config.offset + '%'))))
  }

  module.exports = { PetRow }
    }

    /** pet/store.cjs */
    bodies["./pet/store.cjs"              ] = function (module, exports, require) {
  /**
   * pet/store.cjs — the companion's choices, shared by the perch and the settings row.
   *
   * The settings page and the page's own seat are different trees; a module-level
   * listener set lets a change in one reach the other without a store service.
   */
  const { readPetConfig, writePetConfig } = require('./constants.cjs')

  let config = null
  const listeners = new Set()

  /** The choices in force, read from storage on first use. */
  function read() {
    if (config === null) config = readPetConfig()
    return config
  }

  /** Change one field, persist, and tell whoever is drawing the companion. */
  function write(patch) {
    config = { ...read(), ...patch }
    writePetConfig(config)
    for (const listener of listeners) listener(config)
  }

  /** @returns An unsubscribe function. */
  function subscribe(listener) {
    listeners.add(listener)
    return () => { listeners.delete(listener) }
  }

  module.exports = { read, write, subscribe }
    }

    /** pet/styles.cjs */
    bodies["./pet/styles.cjs"             ] = function (module, exports, require) {
  /**
   * pet/styles.cjs — the companion's sheet.
   *
   * Everything animates through CSS: the card has no timers of its own beyond the
   * liveness check, so a companion that is merely sitting there costs the page
   * nothing between paints.
   */
  const PET_CSS = `
/* Standing on the input card's top edge, at the configured fraction of its width:
 * the perch is centred on that point and sits entirely above the border. */
.dct-pet-perch {
  position: absolute;
  top: 0;
  left: calc(var(--dct-pet-x, 93) * 1%);
  transform: translate(-50%, -100%);
  pointer-events: none;
  z-index: 3;
  line-height: 0;
  transform-origin: 50% 100%;
}

/* While hopping down from the heatmap the perch is fixed to the page instead, and
 * only its transform moves — one composited property, no layout on the way. */
.dct-pet-perch[data-dct-pet-flight] {
  position: fixed;
  left: 0;
  top: 0;
  transform: translate3d(0, 0, 0);
  transition: transform var(--dct-pet-hop-ms, 640ms) cubic-bezier(.34, 1.24, .54, 1);
  will-change: transform;
}

.dct-pet { display: block; overflow: visible; animation: dct-pet-breathe 3.4s ease-in-out infinite; }

/* Closed eyes are the same cells in the body colour, faded in for one blink. */
.dct-pet-eyes-closed { opacity: 0; animation: dct-pet-blink 6.2s steps(1, end) infinite; }

/* Attentive: faster breathing and a small lift, as if it sat up. */
.dct-pet-perch[data-dct-pet="attentive"] .dct-pet {
  animation-duration: 1.6s;
  animation-name: dct-pet-alert;
}

@keyframes dct-pet-breathe {
  0%, 100% { transform: translateY(0) scaleY(1); }
  50% { transform: translateY(-1px) scaleY(1.03); }
}

@keyframes dct-pet-alert {
  0%, 100% { transform: translateY(0) scaleX(1); }
  50% { transform: translateY(-2px) scaleX(1.04); }
}

@keyframes dct-pet-blink {
  0%, 95.5%, 100% { opacity: 0; }
  96%, 99% { opacity: 1; }
}

/* The anchor control on the settings page. */
.dct-pet-settings { display: flex; flex-direction: column; gap: 10px; }
.dct-pet-anchor { display: flex; align-items: center; gap: 10px; }
.dct-pet-anchor input[type="range"] { width: 180px; accent-color: var(--dsw-alias-brand-primary, #5744a7); }
.dct-pet-anchor-value { min-width: 40px; font-size: 12px; color: var(--dsw-alias-label-secondary, inherit); }

@media (prefers-reduced-motion: reduce) {
  .dct-pet, .dct-pet-perch[data-dct-pet="attentive"] .dct-pet { animation: none; }
  .dct-pet-eyes-closed { animation: none; opacity: 0; }
  .dct-pet-perch[data-dct-pet-flight] { transition: none; }
}
`

  module.exports = { PET_CSS }
    }

    /** pet/view.cjs */
    bodies["./pet/view.cjs"               ] = function (module, exports, require) {
  /**
   * pet/view.cjs — the companion perched on the composer card.
   *
   * It is plain DOM rather than a slot component: the seat it belongs on is the input
   * card itself, and that card is rebuilt by the shell whenever it likes. A bounded
   * retry finds it at start-up and the focus events that change its pose re-attach the
   * perch if the card was replaced — no document observer, so a session switch costs
   * this feature nothing.
   */
  const { bodyRects, eyeRects } = require('./art.cjs')
  const { PIXEL_SIZE } = require('./constants.cjs')

  const SVG_NS = 'http://www.w3.org/2000/svg'
  const BODY = bodyRects()
  const EYES_OPEN = eyeRects(false)
  const EYES_SHUT = eyeRects(true)

  /**
   * Build one group of pixel rects.
   * @param doc - The host document.
   * @param rects - Rects from `art.cjs`.
   * @param className - Class for the group.
   * @returns The SVG group element.
   */
  function group(doc, rects, className) {
    const node = doc.createElementNS(SVG_NS, 'g')
    node.setAttribute('class', className)
    for (const rect of rects) {
      const pixel = doc.createElementNS(SVG_NS, 'rect')
      pixel.setAttribute('x', String(rect.x))
      pixel.setAttribute('y', String(rect.y))
      pixel.setAttribute('width', String(rect.width))
      pixel.setAttribute('height', String(rect.height))
      pixel.setAttribute('fill', rect.fill)
      node.append(pixel)
    }
    return node
  }

  /**
   * Build the perch and keep its pose in step with the composer's focus.
   *
   * @param options - `doc` is the host document; `label` names it for assistive tools.
   * @returns `{ element, dispose }`.
   */
  function createPetCard({ doc, label }) {
    const perch = doc.createElement('div')
    perch.className = 'dct-pet-perch'
    perch.dataset.dctPet = 'idle'

    const size = 16 * PIXEL_SIZE
    const svg = doc.createElementNS(SVG_NS, 'svg')
    svg.setAttribute('class', 'dct-pet')
    svg.setAttribute('width', String(size))
    svg.setAttribute('height', String(size))
    svg.setAttribute('viewBox', '0 0 16 16')
    svg.setAttribute('role', 'img')
    svg.setAttribute('aria-label', label)
    svg.setAttribute('shape-rendering', 'crispEdges')
    svg.append(
      group(doc, BODY, 'dct-pet-body'),
      group(doc, EYES_OPEN, 'dct-pet-eyes-open'),
      group(doc, EYES_SHUT, 'dct-pet-eyes-closed'),
    )
    perch.append(svg)

    const read = () => {
      const card = perch.parentElement
      perch.dataset.dctPet = card !== null && card.matches(':focus-within') ? 'attentive' : 'idle'
    }
    doc.addEventListener('focusin', read, true)
    doc.addEventListener('focusout', read, true)

    return {
      element: perch,
      refresh: read,
      /** Move the anchor along the card's top edge, as a percentage of its width. */
      setOffset(percent) {
        perch.style.setProperty('--dct-pet-x', String(percent))
      },
      dispose() {
        doc.removeEventListener('focusin', read, true)
        doc.removeEventListener('focusout', read, true)
        perch.remove()
      },
    }
  }

  module.exports = { createPetCard }
    }

    /** settings/page.cjs */
    bodies["./settings/page.cjs"          ] = function (module, exports, require) {
  /**
   * settings/page.cjs — the settings page: the pickers, the controls and the two switches.
   */
  const { h } = require('../shared/element.cjs')
  const { icon: svgIcon } = require('../shared/icons.cjs')
  const { SpeedSettings } = require('../speed/settings.cjs')
  const React = require('react')

  module.exports = function (deps) {
    const { UpdateRow, applyAppearance, applyBackgroundsWhenReady, applyBranding, applyTheme, ctx, effortLevelsRow, listBackgrounds, listThemes, setWorkingSettings, signal, themeChangeListeners, uploadBackground } = deps

    const { APPEARANCE_KEY, LINE_GAPS, readSavedAppearance } = require('../appearance/constants.cjs')
    const { readSavedBackgrounds, writeSavedBackgrounds } = require('../backgrounds/store.cjs')
    const { BLUR_MAX, BLUR_MIN, OPACITY_MAX, OPACITY_MIN, POSITIONS, ZONES, positionKey } = require('../backgrounds/zones.cjs')
    const { BrandingRow } = require('../branding/row.cjs')
    const { PetRow } = require('../pet/row.cjs')
    const { readSavedBranding } = require('../branding/store.cjs')
    const { readSavedEffortTheme, writeSavedEffortTheme } = require('../effort/constants.cjs')
    const { BLUR_DELAY_MAX, readBlurDelay, writeBlurDelay, readRingEnabled, writeRingEnabled } = require('../focus/ring.cjs')
    const { HeatmapRow } = require('../heatmap/row.cjs')
    const { readSavedHeatmap, writeSavedHeatmap } = require('../heatmap/store.cjs')
    const { EFFORT_LEVELS_URL } = require('../shared/endpoints.cjs')
    const { TrayRow } = require('../tray/settings.cjs')
    const { ACCENT_PRESETS, normaliseAccent } = require('../theme/accent.cjs')
    const { readAccent, readSaved, writeAccent, writeSaved } = require('../theme/selection.cjs')
    const { importFailureFor, importMessage } = require('../update/client.cjs')
    const { WORKING_EFFECTS, WORKING_EFFECT_LABELS, WORKING_INTERVALS, WORKING_SHIMMER_LABELS, WORKING_SHIMMER_STYLES, WORKING_SOURCE_LABELS, WORKING_SOURCES, readSavedWorking } = require('../working/constants.cjs')

    /**
     * Card container: groups related settings into a cohesive card section.
     */
    function Card({ id, icon, title, desc, children }) {
      return h('section', { className: 'dct-card', 'data-card': id },
        h('div', { className: 'dct-card-header' },
          h('div', { className: 'dct-card-title' },
            icon ? h('span', { className: 'dct-card-icon', 'aria-hidden': true }, icon) : null,
            title),
          desc ? h('div', { className: 'dct-card-desc' }, desc) : null),
        h('div', { className: 'dct-card-body' }, children))
    }

    /**
     * Capsule / Segmented control:
     * Provides sleek pill-shaped toggle buttons for options with fixed choices.
     *
     * `trailing` is a guest control that belongs in the same pill without belonging to the
     * choice — the accent's own colour picker: the options keep the radio group, and the
     * guest closes the strip instead of standing on a line of its own.
     */
    function Capsule({ value, options, onChange, disabled = false, size = 'normal', ariaLabel, trailing = null }) {
      const groupClass = `dct-capsule-group${size === 'small' ? ' dct-capsule-sm' : ''}`
      const radios = options.map((opt) => {
        const isSelected = String(opt.value) === String(value)
        return h('button', {
          key: String(opt.value),
          type: 'button',
          className: `dct-capsule-btn${isSelected ? ' selected' : ''}`,
          role: 'radio',
          'aria-checked': isSelected,
          disabled: disabled || opt.disabled,
          title: opt.title || opt.label,
          onClick: () => {
            if (!isSelected && !disabled && !opt.disabled) onChange(opt.value)
          },
        },
        opt.icon ? h('span', { className: 'dct-capsule-icon', 'aria-hidden': true }, opt.icon) : null,
        h('span', { className: 'dct-capsule-text' }, opt.label))
      })
      if (trailing === null) return h('div', { className: groupClass, role: 'radiogroup', 'aria-label': ariaLabel }, radios)
      return h('div', { className: groupClass },
        h('div', { className: 'dct-capsule-radios', role: 'radiogroup', 'aria-label': ariaLabel }, radios),
        trailing)
    }

  function ThemeRow(props) {
    const t = typeof props?.t === 'function' ? props.t : (ctx?.locale?.bind?.(deps.LOCALE_NS || 'dshCustomTheme') || ((k) => k))
    const [themes, setThemes] = React.useState([])
    const [selected, setSelected] = React.useState(readSaved)
    const [accent, setAccent] = React.useState(readAccent)
    const [status, setStatus] = React.useState('idle')
    const [images, setImages] = React.useState([])
    const [backgrounds, setBackgrounds] = React.useState(readSavedBackgrounds)
    const [zone, setZone] = React.useState('global')
    const [importing, setImporting] = React.useState(false)
    const [importFailure, setImportFailure] = React.useState(null)
    const [preference, setPreference] = React.useState(() => ctx.theme.getTheme().preference)
    const [appearance, setAppearance] = React.useState(readSavedAppearance)
    const [ringEnabled, setRingEnabled] = React.useState(readRingEnabled)
    const [blurDelay, setBlurDelay] = React.useState(readBlurDelay)
    const [working, setWorking] = React.useState(readSavedWorking)
    const [branding, setBranding] = React.useState(readSavedBranding)
    const [heatmap, setHeatmap] = React.useState(readSavedHeatmap)
    const [efforts, setEfforts] = React.useState(null)
    const [effortTheme, setEffortTheme] = React.useState(readSavedEffortTheme)
    /** Which phrase the page's own sample of the running label is showing. */
    const [previewIndex, setPreviewIndex] = React.useState(0)
    const [selectedTab, setSelectedTab] = React.useState('theme')
    const [mountedSubplugins, setMountedSubplugins] = React.useState(null)

    React.useEffect(() => {
      let live = true
      if (typeof deps.listSubplugins === 'function') {
        deps.listSubplugins(signal).then((list) => {
          if (live && Array.isArray(list)) setMountedSubplugins(new Set(list))
        }).catch(() => {})
      }
      return () => { live = false }
    }, [])

    const isUnavailable = (ns) => {
      if (mountedSubplugins !== null && mountedSubplugins.size > 0 && mountedSubplugins.has('custom-theme')) {
        return !mountedSubplugins.has(ns)
      }
      return false
    }

    function UnavailableCard({ id, icon, title, desc }) {
      return h('section', { className: 'dct-card dsh-extra-card', 'data-card': id, key: id },
        h('div', { className: 'dct-card-header dsh-extra-cardHead' },
          h('div', { className: 'dct-card-title dsh-extra-title' },
            icon ? h('span', { className: 'dct-card-icon dsh-extra-cardIcon', 'aria-hidden': true }, icon) : null,
            title),
          desc ? h('div', { className: 'dct-card-desc dsh-extra-summary' }, desc) : null),
        h('div', { className: 'dct-card-body' },
          h('div', { className: 'dct-unavailable dsh-extra-unavailable' },
            t('rowNotMounted'))))
    }

    const rescan = React.useCallback(async () => {
      setStatus('loading')
      try {
        const [ids, names] = await Promise.all([listThemes(signal), listBackgrounds(signal)])
        setThemes(ids)
        setImages(names)
        setSelected((current) => (current !== '' && !ids.includes(current) ? '' : current))
        setStatus('idle')
      } catch (error) {
        setStatus(error.name === 'AbortError' ? 'idle' : 'failed')
      }
    }, [])

    React.useEffect(() => { rescan() }, [rescan])

    // The official Appearance row can drop a single-palette theme; follow it so
    // the select never shows a theme the window is not painting.
    React.useEffect(() => {
      themeChangeListeners.add(setSelected)
      return () => { themeChangeListeners.delete(setSelected) }
    }, [])

    // The shell renders one settings section at a time, so the official
    // appearance row is off-screen whenever this page is open. This page carries
    // its own switch for the same preference: both write through `setTheme` and
    // this follows `theme/change`, so the two can never disagree.
    React.useEffect(() => ctx.on('theme/change', (snapshot) => {
      setPreference(snapshot.preference)
    }), [])

    const onSelect = React.useCallback(async (event) => {
      const id = event.target.value
      setStatus('loading')
      try {
        const applied = await applyTheme(id, accent)
        if (applied) {
          setSelected(id)
          writeSaved(id)
          // The wallpaper fill is built from the active palette.
          applyBackgroundsWhenReady(backgrounds)
        }
        setStatus(applied ? 'idle' : 'failed')
      } catch (error) {
        setStatus(error.name === 'AbortError' ? 'idle' : 'failed')
      }
    }, [accent, backgrounds])

    /** Patch one field of the selected zone. The store and the picture follow below. */
    const updateZone = React.useCallback((patch) => {
      setBackgrounds((current) => ({ ...current, [zone]: { ...current[zone], ...patch } }))
    }, [zone])

    /*
     * Persist the zone settings and repaint, from the state that was committed.
     */
    React.useEffect(() => {
      writeSavedBackgrounds(backgrounds)
      applyBackgroundsWhenReady(backgrounds)
    }, [backgrounds])

    /** The hidden picker the import button drives. */
    const fileInput = React.useRef(null)

    const onPickFile = React.useCallback(async (event) => {
      const file = event.target.files && event.target.files[0]
      event.target.value = ''
      if (!file) return
      const was = backgrounds[zone].name
      setImporting(true)
      setImportFailure(null)
      try {
        const stored = await uploadBackground(file)
        setImages(await listBackgrounds(signal))
        setBackgrounds((current) => (current[zone].name === was
          ? { ...current, [zone]: { ...current[zone], name: stored } }
          : current))
      } catch (error) {
        setImportFailure(importFailureFor(error))
      } finally {
        setImporting(false)
      }
    }, [backgrounds, zone])

    /** Persist one conversation-stream choice, then redeclare the overrides. */
    const updateAppearance = React.useCallback((patch) => {
      setAppearance((current) => {
        const next = { ...current, ...patch }
        localStorage.setItem(APPEARANCE_KEY, JSON.stringify(next))
        applyAppearance(next)
        return next
      })
    }, [])

    /** Persist one working-indicator choice; the live transcript row repaints itself. */
    const updateWorking = React.useCallback((patch) => {
      setWorking((current) => {
        setWorkingSettings({ ...current, ...patch })
        return readSavedWorking()
      })
    }, [])

    /** Persist the branding choices; the sheet, the seats and the wording follow. */
    const updateBranding = React.useCallback((next) => {
      applyBranding(next)
      setBranding(readSavedBranding())
    }, [])

    /** Persist the heatmap choices; the hero seat hears the store and repaints. */
    const updateHeatmap = React.useCallback((patch) => {
      setHeatmap((current) => writeSavedHeatmap({ ...current, ...patch }))
    }, [])

    /*
     * The reasoning-level switch.
     */
    React.useEffect(() => {
      let live = true
      fetch(EFFORT_LEVELS_URL, { cache: 'no-store' })
        .then((response) => (response.ok
          ? response.json()
          : { failure: `HTTP ${response.status}`, status: response.status }))
        .then((body) => { if (live) setEfforts(body) })
        .catch((error) => { if (live) setEfforts({ failure: error.message }) })
      return () => { live = false }
    }, [])

    const updateEfforts = React.useCallback(async (enabled) => {
      setEfforts((current) => ({ ...(current ?? {}), enabled, busy: true }))
      try {
        const response = await fetch(EFFORT_LEVELS_URL, {
          method: 'POST',
          cache: 'no-store',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ enabled }),
        })
        // A Host that does not know the route answers 404 or 405, which the hint names.
        setEfforts(response.ok
          ? await response.json()
          : { failure: `HTTP ${response.status}`, status: response.status, enabled })
      } catch (error) {
        setEfforts({ failure: error.message, enabled })
      }
    }, [])

    const updateEffortTheme = React.useCallback((next) => {
      setEffortTheme(next)
      writeSavedEffortTheme(next)
    }, [])

    const config = backgrounds[zone]
    const configured = ZONES.filter((item) => backgrounds[item.id].name !== '').length
    const busy = status === 'loading'
    const noImage = config.name === ''
    const active = ZONES.find((item) => item.id === zone)

    const previewTexts = working.texts.length > 0 ? working.texts : [t('workPlaceholder')]
    const previewKey = previewTexts.join('\n')
    const previewText = previewTexts[previewIndex % previewTexts.length]
    React.useEffect(() => { setPreviewIndex(0) }, [previewKey])
    React.useEffect(() => {
      if (previewTexts.length < 2) return undefined
      const timer = window.setTimeout(() => setPreviewIndex((index) => index + 1), working.interval)
      return () => window.clearTimeout(timer)
    }, [previewIndex, previewKey, previewTexts.length, working.interval])

    /** One colour choice with picker and hex readout. */
    const colorField = (className, label, value, onChange) => h('label', { className: `dct-color ${className}` },
      h('input', {
        type: 'color',
        className: 'dct-color-input',
        value,
        'aria-label': label,
        onChange: (event) => onChange(event.target.value),
      }),
      h('code', { className: 'dct-color-code' }, value))

    /** One clickable region of the layout schematic. */
    const region = (id, extra) => h('button', {
      type: 'button',
      className: `${extra}${zone === id ? ' selected' : ''}${backgrounds[id].name === '' ? '' : ' has-image'}`,
      'data-dct-pick': id,
      'aria-pressed': zone === id,
      disabled: busy,
      onClick: () => setZone(id),
    }, h('span', null, t(ZONES.find((item) => item.id === id).labelKey)))

    // Scheme capsule options
    const schemeOptions = [
      { value: 'light', label: t('schemeLight'), icon: svgIcon('sun') },
      { value: 'dark', label: t('schemeDark'), icon: svgIcon('moon') },
      { value: 'system', label: t('schemeSystem'), icon: svgIcon('monitor') },
    ]

    // Accent swatches: the theme's own action colour, or one laid over it.
    const accentOptions = [
      { value: '', label: t('accentFollow') },
      ...ACCENT_PRESETS.map((preset) => ({
        value: preset.color,
        label: t(`accent${preset.id.charAt(0).toUpperCase()}${preset.id.slice(1)}`),
        icon: h('span', { className: 'dct-accent-dot', style: { background: preset.color } }),
      })),
    ]

    // A colour the presets do not name is the user's own: its segment wears it, and only then
    // does the wheel stop standing for "any colour".
    const pickedAccent = normaliseAccent(accent)
    const customAccent = pickedAccent !== '' && !ACCENT_PRESETS.some((preset) => normaliseAccent(preset.color) === pickedAccent)

    const onAccent = React.useCallback((value) => {
      const next = normaliseAccent(value)
      setAccent(next)
      writeAccent(next)
      applyTheme(selected, next).catch(() => {})
    }, [selected])

    // Line gap capsule options with sensible presets
    const LINE_GAP_PRESETS = [-2, 0, 2, 4, 6]
    const gapName = (gap) => {
      switch (gap) {
        case -2: return t('gapTight')
        case 0: return t('gapNormal')
        case 2: return t('gapRelaxed')
        case 4: return t('gapLoose')
        case 6: return t('gapLarge')
        default: return `${gap > 0 ? '+' : ''}${gap}px`
      }
    }
    const lineGapOptions = LINE_GAP_PRESETS.map((gap) => ({
      value: gap,
      label: `${gap > 0 ? '+' : ''}${gap}px`,
      title: gapName(gap),
    }))
    if (!LINE_GAP_PRESETS.includes(appearance.lineGap)) {
      lineGapOptions.push({
        value: appearance.lineGap,
        label: `${appearance.lineGap > 0 ? '+' : ''}${appearance.lineGap}px`,
        title: gapName(appearance.lineGap),
      })
    }

    // Working text intervals
    const INTERVAL_PRESETS = [1200, 1800, 2400, 3000, 4000]
    const intervalOptions = INTERVAL_PRESETS.map((ms) => ({ value: ms, label: `${ms / 1000}s` }))
    if (!INTERVAL_PRESETS.includes(working.interval)) {
      intervalOptions.push({ value: working.interval, label: `${working.interval / 1000}s` })
    }

    // Working effect capsule options
    const effectOptions = WORKING_EFFECTS.map((effect) => ({
      value: effect,
      label: t(WORKING_EFFECT_LABELS[effect]),
    }))

    // Shimmer style capsule options
    const shimmerOptions = WORKING_SHIMMER_STYLES.map((style) => ({
      value: style,
      label: t(WORKING_SHIMMER_LABELS[style]),
    }))

    // Where the running label's wording comes from, in the control's own order
    const sourceOptions = WORKING_SOURCES.map((source) => ({
      value: source,
      label: t(WORKING_SOURCE_LABELS[source]),
    }))

    // Background fit capsule options
    const fitOptions = [
      { value: 'cover', label: t('bgCover') },
      { value: 'contain', label: t('bgContain') },
    ]

    /* ─── Card 1: Theme & Color Palette ─── */
    const themeCard = isUnavailable('custom-theme-themes')
      ? h(UnavailableCard, { id: 'theme', icon: svgIcon('palette'), title: t('cardTheme'), desc: t('cardThemeDesc') })
      : h(Card, { id: 'theme', icon: svgIcon('palette'), title: t('cardTheme'), desc: t('cardThemeDesc') },
          h('div', { className: 'dct-row' },
            h('div', { className: 'dct-text' },
              h('div', { className: 'dct-title' }, t('title')),
              h('div', { className: 'dct-hint' }, busy ? t('loading') : t('hint'))),
            h('div', { className: 'dct-control' },
              h('select', {
                className: 'dct-select dct-theme',
                value: selected,
                disabled: busy,
                'aria-label': t('title'),
                onChange: onSelect,
              },
              h('option', { value: '' }, t('none')),
              themes.map((id) => h('option', { key: id, value: id }, id))),
              h('button', {
                type: 'button',
                className: 'dct-button dct-rescan',
                disabled: busy,
                onClick: rescan,
              }, t('refresh')))),
          h('div', { className: 'dct-row' },
            h('div', { className: 'dct-text' },
              h('div', { className: 'dct-title' }, t('scheme')),
              h('div', { className: 'dct-hint' }, t('schemeHint'))),
            h('div', { className: 'dct-control' },
              h(Capsule, {
                value: preference,
                options: schemeOptions,
                ariaLabel: t('scheme'),
                onChange: (val) => { ctx.theme.setTheme(val) },
              }),
              // Accessible synchronized select for test driver compatibility
              h('select', {
                className: 'dct-select dct-scheme dct-sr-only',
                value: preference,
                'aria-label': t('scheme'),
                tabIndex: -1,
                onChange: (event) => { ctx.theme.setTheme(event.target.value) },
              },
              h('option', { value: 'light' }, t('schemeLight')),
              h('option', { value: 'dark' }, t('schemeDark')),
              h('option', { value: 'system' }, t('schemeSystem'))))),
          h('div', { className: 'dct-row' },
            h('div', { className: 'dct-text' },
              h('div', { className: 'dct-title' }, t('accent')),
              h('div', { className: 'dct-hint' }, t('accentHint'))),
            h('div', { className: 'dct-control dct-wrap dct-accent-control' },
              h(Capsule, {
                value: accent,
                options: accentOptions,
                size: 'small',
                ariaLabel: t('accent'),
                onChange: onAccent,
                trailing: h('label', {
                  className: 'dct-accent-slot',
                  title: t('accentCustom'),
                  style: customAccent ? { background: pickedAccent } : undefined,
                }, h('input', {
                  type: 'color',
                  className: 'dct-accent-input',
                  value: customAccent ? pickedAccent : '#5744a7',
                  'aria-label': t('accentCustom'),
                  onChange: (event) => onAccent(event.target.value),
                })),
              }))),
          h('div', { className: 'dct-row' },
            h('div', { className: 'dct-text' },
              h('label', { className: 'dct-title', htmlFor: 'dct-ring-enabled' }, t('ringEnabled')),
              h('div', { className: 'dct-hint', id: 'dct-ring-enabled-hint' }, t('ringEnabledHint'))),
            h('div', { className: 'dct-control dct-toggle' },
              h('input', {
                id: 'dct-ring-enabled',
                type: 'checkbox',
                checked: ringEnabled,
                'aria-describedby': 'dct-ring-enabled-hint',
                onChange: (event) => {
                  const enabled = event.target.checked
                  writeRingEnabled(enabled)
                  setRingEnabled(enabled)
                  deps.syncFocusRing?.()
                },
              }))),
          h('div', { className: 'dct-row' },
            h('div', { className: 'dct-text' },
              h('label', { className: 'dct-title', htmlFor: 'dct-ring-blur-delay' }, t('ringBlurDelay')),
              h('div', { className: 'dct-hint', id: 'dct-ring-blur-delay-hint' }, t('ringBlurDelayHint'))),
            h('div', { className: 'dct-control' },
              h('input', {
                id: 'dct-ring-blur-delay',
                type: 'range',
                min: 0,
                max: BLUR_DELAY_MAX / 1000,
                step: 0.1,
                value: blurDelay / 1000,
                disabled: !ringEnabled,
                'aria-describedby': 'dct-ring-blur-delay-hint',
                'aria-valuetext': (blurDelay / 1000).toFixed(1) + ' s',
                onChange: (event) => setBlurDelay(writeBlurDelay(event.target.valueAsNumber * 1000)),
              }),
              h('span', { className: 'dct-badge', 'aria-hidden': true }, (blurDelay / 1000).toFixed(1) + ' s'))))

    /* ─── Card 2: Line spacing ─── */
    const typographyCard = isUnavailable('custom-theme-appearance')
      ? h(UnavailableCard, { id: 'typography', icon: svgIcon('pen'), title: t('cardTypography'), desc: t('cardTypographyDesc') })
      : h(Card, { id: 'typography', icon: svgIcon('pen'), title: t('cardTypography'), desc: t('cardTypographyDesc') },
          h('div', { className: 'dct-row' },
            h('div', { className: 'dct-text' },
              h('div', { className: 'dct-title' },
                t('lineGap'),
                h('span', { className: 'dct-badge' }, gapName(appearance.lineGap))),
              h('div', { className: 'dct-hint' }, t('lineGapDesc'))),
            h('div', { className: 'dct-control' },
              h(Capsule, {
                value: appearance.lineGap,
                options: lineGapOptions,
                ariaLabel: t('lineGap'),
                onChange: (gap) => updateAppearance({ lineGap: gap }),
              }),
              h('select', {
                className: 'dct-select dct-linegap dct-sr-only',
                value: String(appearance.lineGap),
                'aria-label': t('lineGap'),
                tabIndex: -1,
                onChange: (event) => updateAppearance({ lineGap: Number(event.target.value) }),
              }, LINE_GAPS.map((gap) => h('option', { key: gap, value: String(gap) }, gap > 0 ? `+${gap}px` : `${gap}px`))))))

    /* ─── Card 3: Start-page usage heatmap ─── */
    const heatmapCard = isUnavailable('custom-theme-heatmap')
      ? h(UnavailableCard, { id: 'heatmap', icon: svgIcon('heatmap'), title: t('cardHeatmap'), desc: t('cardHeatmapDesc') })
      : h(Card, { id: 'heatmap', icon: svgIcon('heatmap'), title: t('cardHeatmap'), desc: t('cardHeatmapDesc') },
          h(HeatmapRow, { t, value: heatmap, apply: updateHeatmap }))

    /* ─── Card 4: Effort Levels Slider ─── */
    const effortCard = isUnavailable('custom-theme-effort')
      ? h(UnavailableCard, { id: 'effort', icon: svgIcon('planet'), title: t('effortThemeTitle') || '思考深度调节滑块', desc: t('effortThemeHint') || '在输入框底部提供直观调节模型思考努力度的星轨滑块与主题' })
      : h(Card, { id: 'effort', icon: svgIcon('planet'), title: t('effortThemeTitle'), desc: t('effortThemeHint') },
          typeof effortLevelsRow === 'function' ? effortLevelsRow(h, t, efforts, updateEfforts) : null,
          h('div', { className: 'dct-row dct-sub' },
            h('div', { className: 'dct-text' },
              h('div', { className: 'dct-title' }, t('effortThemeTitle')),
              h('div', { className: 'dct-hint' }, t('effortThemeHint'))),
            h('div', { className: 'dct-control dct-effort-themes' },
              h(Capsule, {
                value: effortTheme,
                options: [
                  { value: 'codex', label: t('effortThemeCodex'), icon: svgIcon('sparkle') },
                  { value: 'deepseek', label: t('effortThemeDeepSeek'), icon: svgIcon('whale') },
                  { value: 'gemini', label: t('effortThemeGemini'), icon: svgIcon('dotGrid') },
                  { value: 'claude', label: t('effortThemeClaude'), icon: svgIcon('asterisk') },
                  { value: 'minimax', label: t('effortThemeMiniMax'), icon: svgIcon('wave') },
                ],
                ariaLabel: t('effortThemeTitle'),
                onChange: (val) => updateEffortTheme(val),
              }))))

    /* ─── Card 5: Working Status & Effects ─── */
    const workingCard = isUnavailable('custom-theme-working')
      ? h(UnavailableCard, { id: 'working', icon: svgIcon('chat'), title: t('cardWorking'), desc: t('cardWorkingDesc') })
      : h(Card, { id: 'working', icon: svgIcon('chat'), title: t('cardWorking'), desc: t('cardWorkingDesc') },
          h('div', { className: 'dct-row dct-sub' },
            h('div', { className: 'dct-text' },
              h('div', { className: 'dct-title' },
                t('workTitle'),
                h('span', { className: 'dct-badge' },
                  working.texts.length > 0 ? t('workingTextsCount', { n: working.texts.length }) : t('workingTextsEmpty'))),
              h('div', { className: 'dct-hint' }, t('workHint'))),
            h('div', { className: 'dct-control' },
              h('textarea', {
                className: 'dct-area dct-working',
                value: working.texts.join('\n'),
                placeholder: t('workPlaceholder'),
                'aria-label': t('workTitle'),
                onChange: (event) => updateWorking({ texts: event.target.value.split('\n') }),
              }))),
          h('div', { className: 'dct-row' },
            h('div', { className: 'dct-text' },
              h('div', { className: 'dct-title' }, t('workSourceTitle')),
              h('div', { className: 'dct-hint' }, t('workSourceHint'))),
            h('div', { className: 'dct-control' },
              h(Capsule, {
                value: working.source,
                options: sourceOptions,
                ariaLabel: t('workSourceTitle'),
                onChange: (source) => updateWorking({ source }),
              }),
              h('select', {
                className: 'dct-select dct-source dct-sr-only',
                value: working.source,
                'aria-label': t('workSourceTitle'),
                tabIndex: -1,
                onChange: (event) => updateWorking({ source: event.target.value }),
              }, WORKING_SOURCES.map((source) => h('option', { key: source, value: source }, t(WORKING_SOURCE_LABELS[source])))))),
          h('div', { className: 'dct-row' },
            h('div', { className: 'dct-text' },
              h('div', { className: 'dct-title' }, t('workInterval')),
              h('div', { className: 'dct-hint' }, t('workIntervalDesc'))),
            h('div', { className: 'dct-control' },
              h(Capsule, {
                value: working.interval,
                options: intervalOptions,
                ariaLabel: t('workInterval'),
                onChange: (ms) => updateWorking({ interval: ms }),
              }),
              h('select', {
                className: 'dct-select dct-interval dct-sr-only',
                value: String(working.interval),
                'aria-label': t('workInterval'),
                tabIndex: -1,
                onChange: (event) => updateWorking({ interval: Number(event.target.value) }),
              }, WORKING_INTERVALS.map((ms) => h('option', { key: ms, value: String(ms) }, `${ms / 1000}s`))))),
          h('div', { className: 'dct-row' },
            h('div', { className: 'dct-text' },
              h('div', { className: 'dct-title' }, t('workEffectTitle')),
              h('div', { className: 'dct-hint' }, t('workEffectHint'))),
            h('div', { className: 'dct-control' },
              h(Capsule, {
                value: working.effect,
                options: effectOptions,
                ariaLabel: t('workEffectTitle'),
                onChange: (eff) => updateWorking({ effect: eff }),
              }),
              h('select', {
                className: 'dct-select dct-effect dct-sr-only',
                value: working.effect,
                'aria-label': t('workEffectTitle'),
                tabIndex: -1,
                onChange: (event) => updateWorking({ effect: event.target.value }),
              }, WORKING_EFFECTS.map((effect) => h('option', { key: effect, value: effect }, t(WORKING_EFFECT_LABELS[effect])))))),
          working.effect === 'shimmer' ? h('div', { className: 'dct-row' },
            h('div', { className: 'dct-text' },
              h('div', { className: 'dct-title' }, t('workShimmerStyle')),
              h('div', { className: 'dct-hint' }, t('workShimmerMatte') + ' / ' + t('workShimmerRainbow'))),
            h('div', { className: 'dct-control' },
              h(Capsule, {
                value: working.shimmer,
                options: shimmerOptions,
                ariaLabel: t('workShimmerStyle'),
                onChange: (shim) => updateWorking({ shimmer: shim }),
              }),
              h('select', {
                className: 'dct-select dct-shimmer dct-sr-only',
                value: working.shimmer,
                'aria-label': t('workShimmerStyle'),
                tabIndex: -1,
                onChange: (event) => updateWorking({ shimmer: event.target.value }),
              }, WORKING_SHIMMER_STYLES.map((style) => h('option', { key: style, value: style }, t(WORKING_SHIMMER_LABELS[style])))))) : null,
          working.effect !== 'official' ? h('div', { className: 'dct-row' },
            h('div', { className: 'dct-text' },
              h('div', { className: 'dct-title' }, t('workColorsDesc'))),
            h('div', { className: 'dct-control dct-wrap' },
              colorField('dct-work-color', t('workColor'), working.color, (color) => updateWorking({ color })),
              working.effect === 'shimmer' && working.shimmer === 'matte'
                ? colorField('dct-work-sweep-color', t('workSweepColor'), working.sweep, (sweep) => updateWorking({ sweep }))
                : null)) : null,
          h('div', { className: 'dct-work-preview' },
            working.effect === 'hidden'
              ? h('span', { className: 'dct-work-preview-note' }, t('workPreviewHidden'))
              : h('span', { className: 'dct-work-effect' },
                previewText,
                h('span', { className: 'dct-work-sweep', 'aria-hidden': true },
                  h('span', { className: 'dct-work-sweep-text' }, previewText))),
            h('small', null, t('workPreviewCaption'))))

    /* ─── Card 6: Branding & Custom CSS ─── */
    const brandingCard = isUnavailable('custom-theme-branding')
      ? h(UnavailableCard, { id: 'branding', icon: svgIcon('tag'), title: t('cardBranding'), desc: t('cardBrandingDesc') })
      : h(Card, { id: 'branding', icon: svgIcon('tag'), title: t('cardBranding'), desc: t('cardBrandingDesc') },
          h(BrandingRow, { t, value: branding, apply: updateBranding }))

    /* ─── Card 6b: the composer's pixel companion ─── */
    // Part of this plugin rather than a row of its own, so it is always available.
    const petCard = h(Card, { id: 'pet', icon: svgIcon('tag'), title: t('petEnable'), desc: t('petEnableHint') },
      h(PetRow, { t }))

    /* ─── Card 7: Background & Wallpapers ─── */
    const backgroundsCard = isUnavailable('custom-theme-backgrounds')
      ? h(UnavailableCard, { id: 'background', icon: svgIcon('image'), title: t('cardBackground'), desc: t('cardBackgroundDesc') })
      : h(Card, { id: 'background', icon: svgIcon('image'), title: t('cardBackground'), desc: t('cardBackgroundDesc') },
          h('div', { className: 'dct-row dct-sub' },
            h('div', { className: 'dct-text' },
              h('div', { className: 'dct-title' }, t('bgTitle')),
              h('div', { className: 'dct-hint' },
                importMessage(t, importFailure) ?? (configured > 0 ? t('bgConfigured') : t('bgHint')))),
            h('div', { className: 'dct-control dct-wrap' },
              h('input', {
                ref: fileInput,
                className: 'dct-file',
                type: 'file',
                accept: 'image/*',
                'aria-label': t('bgImport'),
                onChange: onPickFile,
              }),
              h('button', {
                type: 'button',
                className: 'dct-button dct-import',
                disabled: busy || importing,
                onClick: () => { if (fileInput.current) fileInput.current.click() },
              }, importing ? t('bgImporting') : t('bgImport')))),
          h('div', { className: 'dct-zones', role: 'group', 'aria-label': t('bgZonesHint') },
            ZONES.map((item) => h('button', {
              key: item.id,
              type: 'button',
              className: `dct-zone-tab${zone === item.id ? ' selected' : ''}${backgrounds[item.id].name === '' ? '' : ' has-image'}`,
              'data-dct-tab': item.id,
              'aria-pressed': zone === item.id,
              disabled: busy,
              onClick: () => setZone(item.id),
            },
            h('strong', null, t(item.labelKey)),
            h('small', null, backgrounds[item.id].name === '' ? t('bgUnset') : backgrounds[item.id].name)))),
          h('div', { className: 'dct-schematic', role: 'group', 'aria-label': t('bgSchematic') },
            region('global', 'dct-schematic-global'),
            region('windowbar', 'dct-schematic-windowbar'),
            region('sidebar', 'dct-schematic-sidebar'),
            h('div', { className: 'dct-schematic-main' },
              region('conversation', 'dct-schematic-conversation'),
              region('composer', 'dct-schematic-composer')),
            region('dock', 'dct-schematic-dock')),
          h('div', { className: 'dct-row dct-sub' },
            h('div', { className: 'dct-text' },
              h('div', { className: 'dct-title' }, `${t('bgZone')} · ${t(active.labelKey)}`),
              h('div', { className: 'dct-hint' }, noImage ? t('bgUnset') : config.name)),
            h('div', { className: 'dct-control dct-wrap' },
              h('select', {
                className: 'dct-select dct-image',
                value: config.name,
                disabled: busy,
                'aria-label': t('bgImage'),
                onChange: (event) => updateZone({ name: event.target.value }),
              },
              h('option', { value: '' }, t('bgNone')),
              images.map((name) => h('option', { key: name, value: name }, name))),
              h(Capsule, {
                value: config.size,
                options: fitOptions,
                disabled: busy || noImage,
                ariaLabel: t('bgFit'),
                size: 'small',
                onChange: (size) => updateZone({ size }),
              }),
              h('select', {
                className: 'dct-select dct-fit dct-sr-only',
                value: config.size,
                disabled: busy || noImage,
                'aria-label': t('bgFit'),
                tabIndex: -1,
                onChange: (event) => updateZone({ size: event.target.value }),
              },
              h('option', { value: 'cover' }, t('bgCover')),
              h('option', { value: 'contain' }, t('bgContain'))),
              h('select', {
                className: 'dct-select dct-position',
                value: config.position,
                disabled: busy || noImage,
                'aria-label': t('bgPosition'),
                onChange: (event) => updateZone({ position: event.target.value }),
              }, POSITIONS.map((pos) => h('option', { key: pos, value: pos }, t(positionKey(pos))))),
              h('input', {
                className: 'dct-number dct-opacity',
                type: 'number',
                min: OPACITY_MIN * 100,
                max: OPACITY_MAX * 100,
                step: 5,
                value: Math.round(config.opacity * 100),
                disabled: busy || noImage,
                title: t('bgOpacity'),
                'aria-label': t('bgOpacity'),
                onChange: (event) => {
                  const percent = Number(event.target.value)
                  if (Number.isFinite(percent)) {
                    updateZone({ opacity: Math.min(OPACITY_MAX * 100, Math.max(OPACITY_MIN * 100, percent)) / 100 })
                  }
                },
              }),
              h('input', {
                className: 'dct-number dct-blur',
                type: 'number',
                min: BLUR_MIN,
                max: BLUR_MAX,
                step: 1,
                value: config.blur,
                disabled: busy || noImage,
                title: t('bgBlur'),
                'aria-label': t('bgBlur'),
                onChange: (event) => {
                  const pixels = Number(event.target.value)
                  if (Number.isFinite(pixels)) {
                    updateZone({ blur: Math.min(BLUR_MAX, Math.max(BLUR_MIN, Math.round(pixels))) })
                  }
                },
              }),
              h('button', {
                type: 'button',
                className: 'dct-button dct-clear',
                disabled: noImage,
                onClick: () => updateZone({ name: '' }),
              }, t('bgClear')))))

    /* ─── Card 8: Desktop Tray ─── */
    const trayCard = isUnavailable('custom-theme-tray')
      ? h(UnavailableCard, { id: 'tray', icon: svgIcon('monitor'), title: t('trayTitle'), desc: t('trayDescription') })
      : h(TrayRow, { t, controller: deps.trayController })

    /* ─── Card 9: Plugin Update ─── */
    const updateCard = h(UpdateRow, { t })

    const speedCard = h(deps.speedForm ? Card : UnavailableCard, {
      id: 'speed', icon: svgIcon('bolt'), title: t('speedTitle'), desc: t('speedRisk'),
    }, deps.speedForm && h(SpeedSettings, { form: deps.speedForm, t }))

    const TABS = [
      { id: 'theme', label: t('tabTheme'), render: () => [themeCard, backgroundsCard].filter(Boolean) },
      { id: 'appearance', label: t('tabAppearance'), render: () => [typographyCard].filter(Boolean) },
      { id: 'heatmap', label: t('tabHeatmap'), render: () => [heatmapCard].filter(Boolean) },
      { id: 'reasoning', label: t('tabReasoning'), render: () => [effortCard, speedCard, petCard].filter(Boolean) },
      { id: 'effects', label: t('tabEffects'), render: () => [workingCard, brandingCard].filter(Boolean) },
      { id: 'tray', label: t('tabTray'), render: () => [trayCard, updateCard].filter(Boolean) },
    ]

    let SegmentedControl = null
    try {
      const primitives = require('@deepseek-ai/dsh-client-ui-primitives')
      if (primitives && typeof primitives.SegmentedControl === 'function') {
        SegmentedControl = primitives.SegmentedControl
      }
    } catch {}

    const activeTab = TABS.find((tab) => tab.id === selectedTab) || TABS[0]

    // Whichever strip draws the tabs decides what the ids are called: the shell's
    // `SegmentedControl` names its tab `<base>-<tab>` and points `aria-controls` at
    // `<base>-<tab>-panel`, while this card's own tablist spells the same pair under
    // `custom-theme-tab`. The panels answer to that same base, so `aria-controls` and
    // `aria-labelledby` resolve to real elements under either rendering instead of naming
    // ids that only one of them renders.
    const tabBase = typeof SegmentedControl === 'function' ? 'custom-theme-tabs' : 'custom-theme-tab'

    const tabBar = typeof SegmentedControl === 'function'
      ? h(SegmentedControl, {
          key: 'tabs',
          id: tabBase,
          value: activeTab.id,
          label: t('tabGroup'),
          options: TABS.map((tab) => ({ value: tab.id, label: tab.label })),
          onChange: (next) => setSelectedTab(next),
        })
      : h('div', {
          key: 'tabs',
          className: 'dct-tabs',
          role: 'tablist',
          'data-tabs': 'custom-theme-tabs',
          'aria-label': t('tabGroup'),
          onKeyDown: (event) => {
            if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
            const tabs = [...event.currentTarget.querySelectorAll('[role="tab"]')]
            const from = tabs.indexOf(event.target)
            if (from < 0) return
            const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0
            const to = event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1
              : step ? (from + step + tabs.length) % tabs.length : -1
            if (to < 0) return
            event.preventDefault()
            setSelectedTab(TABS[to].id)
            tabs[to].focus()
          },
        }, ...TABS.map((tab) => {
          const isSelected = tab.id === activeTab.id
          return h('button', {
            key: tab.id,
            type: 'button',
            role: 'tab',
            id: `${tabBase}-${tab.id}`,
            'aria-selected': isSelected,
            tabIndex: isSelected ? 0 : -1,
            'aria-controls': `${tabBase}-${tab.id}-panel`,
            className: `dct-tab-btn${isSelected ? ' selected' : ''}`,
            onClick: () => setSelectedTab(tab.id),
          }, tab.label)
        }))

    const tabPanels = TABS.map((tab) => h('div', {
      key: tab.id,
      className: 'dct-tab-panel dsh-extra-tabPanel',
      role: 'tabpanel',
      id: `${tabBase}-${tab.id}-panel`,
      'aria-labelledby': `${tabBase}-${tab.id}`,
      style: { display: activeTab.id === tab.id ? 'flex' : 'none' },
    }, ...tab.render()))

    return h('div', { className: 'dct-page dsh-extra-page' },
      h('h2', { className: 'dct-heading dsh-extra-heading' },
        h('span', { className: 'dsh-extra-headingIcon', 'aria-hidden': true }, svgIcon('palette')),
        h('span', null, t('nav'))),
      h('p', { className: 'dct-intro dsh-extra-intro' },
        t('pageIntro')),
      tabBar,
      ...tabPanels,
      status === 'failed' ? h('div', { className: 'dct-error', role: 'status' }, t('failed')) : null)
  }

    return { ThemeRow }
  }
    }

    /** settings/styles.cjs */
    bodies["./settings/styles.cjs"        ] = function (module, exports, require) {
  /**
   * settings/styles.cjs — the settings page's own stylesheet.
   */
  const { EFFORT_CSS } = require('../effort/styles.cjs')
  const { SPEED_CSS } = require('../speed/styles.cjs')

  const PAGE_CSS = `
/* Keep selection in conversation content and editable fields, not application chrome. */
html body { -webkit-user-select: none; user-select: none; }
html body :is(
  [data-chat-flow-kind="assistant-step"],
  [data-chat-flow-kind="user"],
  input,
  textarea,
  [contenteditable]:not([contenteditable="false"]),
  [role="textbox"]
) { -webkit-user-select: text; user-select: text; }

.dsh-extra-page, .dct-page { display: flex; flex-direction: column; gap: 14px; max-width: 780px; padding: 4px 0 28px; box-sizing: border-box; }
.dsh-extra-heading, .dct-heading { margin: 0 0 2px; font-size: 16px; font-weight: 600; color: var(--dsw-alias-label-primary, inherit); display: flex; align-items: center; gap: 8px; }
.dsh-extra-headingIcon { font-size: 18px; line-height: 1; display: inline-flex; align-items: center; }
.dsh-extra-headingIcon svg { display: block; }
.dsh-extra-intro, .dct-intro { margin: 0; font-size: 12px; line-height: 1.5; color: var(--dsw-alias-label-secondary, inherit); }

/* Tabs matching dsh-extra-prompt */
.dct-tabs, div[data-tabs="custom-theme-tabs"] {
  position: relative;
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: 1fr;
  width: 100%;
  box-sizing: border-box;
  padding: 4px;
  gap: 2px;
  border-radius: var(--dsw-radius-md, 8px);
  background: var(--dsw-alias-bg-layer-2, rgba(127, 127, 127, 0.1));
  border: 1px solid var(--dsw-alias-border-l1, rgba(127, 127, 127, 0.18));
  user-select: none;
}
.dct-tab-btn, div[data-tabs="custom-theme-tabs"] button[role="tab"] {
  box-sizing: border-box;
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 32px;
  padding: 0 4px;
  border: 1px solid transparent;
  background: transparent;
  font: inherit;
  font-size: 13px;
  font-weight: 500;
  line-height: 1;
  color: var(--dsw-alias-label-secondary, inherit);
  border-radius: var(--dsw-radius-sm, 6px);
  cursor: pointer;
  transition: all 0.15s ease;
  white-space: nowrap;
  text-align: center;
}
.dct-tab-btn:hover:not(:disabled), div[data-tabs="custom-theme-tabs"] button[role="tab"]:hover:not(:disabled) {
  color: var(--dsw-alias-label-primary, inherit);
  background: rgba(127, 127, 127, 0.08);
}
/* The selected weight must not reflow the label: bold CJK glyphs widen, and
 * every unselected sibling recentres its text when the row is a shared grid.
 * A text-shadow embolden paints the same look at a fixed advance width, and
 * the rule holds font-weight at 500 to undo the shell SegmentedControl's own
 * 600 jump when it renders the strip. */
.dct-tab-btn.selected, div[data-tabs="custom-theme-tabs"] button[role="tab"][aria-selected="true"] {
  background: var(--dsw-alias-bg-layer-3, rgba(255, 255, 255, 0.12));
  color: var(--dsw-alias-label-primary, inherit);
  font-weight: 500;
  text-shadow: 0 0 0.4px currentColor;
  border-color: var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.25));
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.12);
}
.dct-tab-btn:disabled, div[data-tabs="custom-theme-tabs"] button[role="tab"]:disabled { opacity: 0.45; cursor: default; }
/* Six tabs share one 564px strip inside the settings panel. The shell's
 * SegmentedControl sizes its cells by count, so the 13px labels no longer fit;
 * a 12px label with the same fixed cells keeps every tab readable and, because
 * the weight stays 500, keeps the selected tab from widening its cell. */
.dct-page [role="tablist"] button[role="tab"] { padding: 0 2px; font-size: 12px; }
/* On a narrow window six cells no longer fit one row, so let them wrap into
 * two rows and paint the selected cell here: the shell's moving indicator is
 * positioned for a single row and would sit behind the wrong tab after a wrap. */
@media (max-width: 700px) {
  .dct-page [role="tablist"] {
    grid-template-columns: repeat(4, minmax(0, 1fr));
    grid-auto-flow: row;
    height: auto;
    row-gap: 2px;
  }
  .dct-page [role="tablist"] > span[aria-hidden="true"] { display: none; }
  .dct-page [role="tablist"] button[role="tab"] { height: 28px; }
  .dct-page [role="tablist"] button[role="tab"][aria-selected="true"] {
    background: var(--dsw-alias-bg-layer-3, rgba(255, 255, 255, 0.12));
    color: var(--dsw-alias-label-primary, inherit);
    border-color: var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.25));
    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.12);
  }
}

.dsh-extra-tabPanel, .dct-tab-panel { display: flex; flex-direction: column; gap: 14px; }
.dsh-extra-unavailable, .dct-unavailable {
  border: 1px dashed var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.25));
  background: var(--dsw-alias-bg-layer-2, rgba(127, 127, 127, 0.04));
  border-radius: 8px;
  padding: 12px 14px;
  color: var(--dsw-alias-label-secondary, inherit);
  font-size: 12px;
  line-height: 1.5;
}

/* Modern Card Layout */
.dsh-extra-card, .dct-card {
  box-sizing: border-box;
  background: var(--dsw-alias-bg-layer-1, rgba(255, 255, 255, 0.04));
  border: 1px solid var(--dsw-alias-border-l1, rgba(127, 127, 127, 0.16));
  border-radius: 12px;
  padding: 14px 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.03);
  transition: border-color 0.18s ease;
  max-width: 100%;
}
.dsh-extra-card:hover, .dct-card:hover { border-color: var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.28)); }
.dsh-extra-cardHead, .dct-card-header { display: flex; flex-direction: column; gap: 2px; padding-bottom: 8px; border-bottom: 1px solid var(--dsw-alias-border-l1, rgba(127, 127, 127, 0.1)); }
.dsh-extra-title, .dct-card-title { font-size: 14px; font-weight: 600; color: var(--dsw-alias-label-primary, inherit); display: flex; align-items: center; gap: 6px; }
.dsh-extra-cardIcon, .dct-card-icon { font-size: 15px; line-height: 1; display: inline-flex; align-items: center; color: var(--dsw-alias-label-secondary, inherit); }
.dsh-extra-cardIcon svg, .dct-card-icon svg { display: block; }
.dsh-extra-summary, .dct-card-desc { font-size: 12px; color: var(--dsw-alias-label-secondary, inherit); line-height: 1.4; }
.dct-card-body { display: flex; flex-direction: column; gap: 12px; }

/* Rows and items */
.dct-row { display: flex; align-items: center; justify-content: space-between; gap: 12px 16px; padding: 4px 0; flex-wrap: wrap; box-sizing: border-box; }
.dct-row-divider { border-bottom: 1px solid var(--dsw-alias-border-l1, rgba(127, 127, 127, 0.08)); padding-bottom: 10px; }
.dct-text { flex: 1 1 180px; min-width: 140px; }
.dct-title { font-size: 13px; font-weight: 500; color: var(--dsw-alias-label-primary, inherit); display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.dct-hint { margin-top: 2px; font-size: 12px; color: var(--dsw-alias-label-secondary, inherit); line-height: 1.4; }
.dct-note { margin-top: 4px; font-size: 11px; color: var(--dsw-alias-label-caption, inherit); }
.dct-badge { display: inline-block; padding: 1px 6px; font-size: 11px; font-weight: 400; border-radius: 4px; background: var(--dsw-alias-bg-layer-2, rgba(127, 127, 127, 0.12)); color: var(--dsw-alias-label-secondary, inherit); }

.dct-control { display: flex; flex: 0 0 auto; align-items: center; gap: 8px; max-width: 100%; margin-left: auto; }
.dct-wrap { flex-wrap: wrap; justify-content: flex-end; gap: 8px; max-width: 65%; }
/* The accent strip needs the whole row: seven swatches plus the picker do not fit the 65% the
   other rows give their controls, so this row unwraps the strip under its text when space runs out. */
.dct-control.dct-accent-control { max-width: 100%; }

/* Capsule Segmented Control */
.dct-capsule-group {
  display: inline-flex;
  align-items: center;
  background: var(--dsw-alias-bg-layer-2, rgba(127, 127, 127, 0.1));
  border: 1px solid var(--dsw-alias-border-l1, rgba(127, 127, 127, 0.18));
  border-radius: 9999px;
  padding: 2px;
  gap: 2px;
  user-select: none;
  max-width: 100%;
  box-sizing: border-box;
}
.dct-capsule-group.dct-capsule-sm .dct-capsule-btn { padding: 3px 8px; font-size: 11px; }
/* Five themes with their names are wider than the space beside the row's text, so the strip
   already sits under it; in a panel narrower than the strip itself its options wrap onto a second
   line rather than run out of the card. A radius past half the height is still a pill on one line. */
.dct-effort-themes .dct-capsule-group { flex-wrap: wrap; justify-content: flex-end; border-radius: 18px; }
.dct-capsule-btn {
  border: none;
  background: transparent;
  padding: 4px 10px;
  font-size: 12px;
  font-weight: 500;
  color: var(--dsw-alias-label-secondary, inherit);
  border-radius: 9999px;
  cursor: pointer;
  transition: all 0.16s cubic-bezier(0.4, 0, 0.2, 1);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  white-space: nowrap;
  line-height: 1.3;
}
.dct-capsule-btn:hover:not(:disabled) {
  color: var(--dsw-alias-label-primary, inherit);
  background: rgba(127, 127, 127, 0.12);
}
.dct-capsule-btn.selected {
  background: var(--dsw-alias-bg-layer-1, #ffffff);
  color: var(--dsw-alias-label-primary, inherit);
  font-weight: 600;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.12), 0 0 0 1px var(--dsw-alias-border-l2, rgba(0, 0, 0, 0.08));
}
.dct-capsule-btn:disabled { opacity: 0.45; cursor: default; }
.dct-capsule-icon { font-size: 13px; line-height: 1; display: inline-flex; align-items: center; }
.dct-capsule-icon svg { display: block; }
.dct-capsule-group.dct-capsule-sm .dct-capsule-icon { font-size: 12px; }

/* Accent swatch and picker */
.dct-accent-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.22);
}
/* The picker closes the strip: a colour wheel that wears the picked colour, with the native
   input laid over it so one click opens the system dialog where the wheel stands. */
.dct-capsule-radios { display: flex; align-items: center; gap: 2px; }
.dct-accent-slot {
  position: relative;
  display: inline-flex;
  flex: 0 0 auto;
  width: 18px;
  height: 18px;
  margin: 0 1px;
  border-radius: 50%;
  background: conic-gradient(from 210deg, #d9436a, #d98c1f, #2f9e5c, #2f6fd0, #7b4ed4, #d9436a);
  box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.28);
  cursor: pointer;
}
.dct-accent-input {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  padding: 0;
  border: 0;
  border-radius: 50%;
  opacity: 0;
  cursor: pointer;
}
.dct-accent-slot:has(.dct-accent-input:focus-visible) { outline: 2px solid var(--dsw-alias-brand-primary, #4078c0); outline-offset: 2px; }

/* Informative Detail Banner */
.dct-detail-banner {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 8px 12px;
  font-size: 12px;
  line-height: 1.5;
  color: var(--dsw-alias-label-secondary, inherit);
  background: var(--dsw-alias-bg-layer-2, rgba(127, 127, 127, 0.08));
  border: 1px solid var(--dsw-alias-border-l1, rgba(127, 127, 127, 0.14));
  border-radius: 8px;
}
.dct-detail-icon { font-size: 14px; line-height: 1; flex-shrink: 0; display: inline-flex; align-items: center; }
.dct-detail-icon svg { display: block; }

/* Hidden accessible element (synchronizes native selects/inputs with capsules for test & a11y compatibility) */
.dct-sr-only {
  position: absolute !important;
  width: 1px !important;
  height: 1px !important;
  padding: 0 !important;
  margin: -1px !important;
  overflow: hidden !important;
  clip: rect(0, 0, 0, 0) !important;
  white-space: nowrap !important;
  border: 0 !important;
  pointer-events: none !important;
  opacity: 0 !important;
}

/* Base select and button */
.dct-select {
  max-width: 240px;
  padding: 5px 10px;
  font: inherit;
  font-size: 13px;
  color: var(--dsw-alias-label-primary, inherit);
  background: var(--dsw-alias-bg-layer-2, transparent);
  border: 1px solid var(--dsw-alias-border-l1, currentColor);
  border-radius: 7px;
  cursor: pointer;
  outline: none;
  transition: border-color 0.15s ease, box-shadow 0.15s ease;
}
.dct-select:hover { border-color: var(--dsw-alias-border-l2, currentColor); }
.dct-select:focus { border-color: var(--dsw-alias-brand-primary, #4078c0); box-shadow: 0 0 0 2px rgba(64, 120, 192, 0.15); }
.dct-button {
  padding: 5px 12px;
  font: inherit;
  font-size: 13px;
  font-weight: 500;
  color: var(--dsw-alias-label-primary, inherit);
  background: var(--dsw-alias-bg-layer-2, transparent);
  border: 1px solid var(--dsw-alias-border-l1, currentColor);
  border-radius: 7px;
  cursor: pointer;
  transition: all 0.15s ease;
  display: inline-flex;
  align-items: center;
  gap: 5px;
}
.dct-button:hover:not(:disabled) {
  background: var(--dsw-alias-border-l1, rgba(127, 127, 127, 0.15));
  border-color: var(--dsw-alias-border-l2, currentColor);
}
.dct-button:active:not(:disabled) { transform: scale(0.98); }
.dct-button:disabled, .dct-select:disabled { opacity: 0.5; cursor: default; }

.dct-error { margin-top: 6px; font-size: 12px; color: var(--dsw-alias-state-error-primary, #d33); }
.dct-number {
  width: 64px;
  padding: 4px 6px;
  font: inherit;
  font-size: 13px;
  text-align: center;
  color: var(--dsw-alias-label-primary, inherit);
  background: var(--dsw-alias-bg-layer-2, transparent);
  border: 1px solid var(--dsw-alias-border-l1, currentColor);
  border-radius: 7px;
}
.dct-sub { margin-top: 2px; align-items: flex-start; }
.dct-sub .dct-wrap .dct-select { max-width: 140px; }
.dct-area {
  width: 100%;
  max-width: 320px;
  min-height: 60px;
  padding: 6px 10px;
  font: inherit;
  font-size: 13px;
  line-height: 1.45;
  color: var(--dsw-alias-label-primary, inherit);
  background: var(--dsw-alias-bg-layer-2, transparent);
  border: 1px solid var(--dsw-alias-border-l1, currentColor);
  border-radius: 8px;
  resize: vertical;
  outline: none;
  transition: border-color 0.15s;
}
.dct-area:focus { border-color: var(--dsw-alias-brand-primary, #4078c0); box-shadow: 0 0 0 2px rgba(64, 120, 192, 0.15); }
.dct-area::placeholder { color: var(--dsw-alias-label-caption, currentColor); opacity: 0.85; }
/* Single-line fields take the same frame as the textareas, without their height. */
.dct-field {
  width: 100%;
  max-width: 320px;
  padding: 6px 10px;
  font: inherit;
  font-size: 13px;
  color: var(--dsw-alias-label-primary, inherit);
  background: var(--dsw-alias-bg-layer-2, transparent);
  border: 1px solid var(--dsw-alias-border-l1, currentColor);
  border-radius: 8px;
  outline: none;
  transition: border-color 0.15s;
}
.dct-field:focus { border-color: var(--dsw-alias-brand-primary, #4078c0); box-shadow: 0 0 0 2px rgba(64, 120, 192, 0.15); }
.dct-field::placeholder { color: var(--dsw-alias-label-caption, currentColor); opacity: 0.85; }
/* The three stylesheet boxes are code, and are read as such: alignment is kept, and a
   long rule wraps instead of scrolling sideways out of the box. */
.dct-branding .dct-area {
  font-family: ui-monospace, "Cascadia Mono", Consolas, monospace;
  font-size: 12px;
  line-height: 1.5;
  white-space: pre-wrap;
}
.dct-sub .dct-wrap .dct-input { width: 130px; }

/* Color pickers */
.dct-color { display: inline-flex; align-items: center; gap: 6px; }
.dct-color-input {
  width: 32px;
  height: 26px;
  padding: 1px;
  background: transparent;
  border: 1px solid var(--dsw-alias-border-l1, currentColor);
  border-radius: 6px;
  cursor: pointer;
}
.dct-color-code { font-size: 11px; color: var(--dsw-alias-label-secondary, inherit); font-family: monospace; }

/* Status Text Live Preview */
.dct-work-preview {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  min-height: 38px;
  margin: 4px 0 0;
  padding: 10px 14px;
  font-size: 14px;
  background: var(--dsw-alias-bg-layer-2, rgba(0, 0, 0, 0.05));
  border: 1px solid var(--dsw-alias-border-l1, rgba(127, 127, 127, 0.18));
  border-radius: 9px;
}
.dct-work-preview > small { margin-left: auto; font-size: 11px; color: var(--dsw-alias-label-secondary, inherit); }
.dct-work-preview-note { font-size: 12px; color: var(--dsw-alias-label-secondary, inherit); }

/* Animated sample band */
.dct-work-effect { position: relative; display: inline-block; white-space: pre; }
.dct-work-sweep {
  position: absolute;
  inset: 0;
  overflow: hidden;
  color: var(--dsw-alias-label-shimmer, currentColor);
  pointer-events: none;
  user-select: none;
  mask-image: linear-gradient(105deg, transparent 0%, black 40% 60%, transparent 100%);
  -webkit-mask-image: linear-gradient(105deg, transparent 0%, black 40% 60%, transparent 100%);
  transform: translateX(-100%);
  animation: dct-work-band 1.5s steps(48, end) infinite;
}
.dct-work-sweep-text {
  display: block;
  width: 100%;
  height: 100%;
  color: inherit;
  transform: translateX(100%);
  animation: dct-work-band-text 1.5s steps(48, end) infinite;
}
@keyframes dct-work-band { 0% { transform: translateX(-100%); } 66.6667%, 100% { transform: translateX(100%); } }
@keyframes dct-work-band-text { 0% { transform: translateX(100%); } 66.6667%, 100% { transform: translateX(-100%); } }
@media (prefers-reduced-motion: reduce) { .dct-work-sweep { display: none; } }

/* Modern toggle switch for feature checkboxes */
.dct-toggle {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  user-select: none;
  font-size: 13px;
  color: var(--dsw-alias-label-primary, inherit);
}
.dct-toggle input[type="checkbox"] {
  cursor: pointer;
  width: 16px;
  height: 16px;
  accent-color: var(--dsw-alias-brand-primary, #4078c0);
}

/* Update section */
.dct-update-badge { padding: 2px 8px; font-size: 12px; color: var(--dsw-alias-label-primary, inherit); background: var(--dsw-alias-bg-layer-2, transparent); border: 1px solid var(--dsw-alias-border-l1, currentColor); border-radius: 10px; }
.dct-update-section { margin-top: 6px; padding-top: 12px; border-top: 1px solid var(--dsw-alias-border-l1, currentColor); }
.dct-update-section .dct-text { margin-bottom: 8px; }
.dct-update-section .dct-control { justify-content: flex-start; }

/* Background Workbench */
.dct-file { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; border: 0; }
.dct-zones { display: grid; grid-template-columns: repeat(auto-fit, minmax(84px, 1fr)); gap: 6px; margin-top: 4px; }
.dct-zone-tab {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
  padding: 6px 10px;
  font: inherit;
  text-align: left;
  color: var(--dsw-alias-label-secondary, inherit);
  background: var(--dsw-alias-bg-layer-2, transparent);
  border: 1px solid var(--dsw-alias-border-l1, currentColor);
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.15s ease;
}
.dct-zone-tab:hover { border-color: var(--dsw-alias-border-l2, currentColor); }
.dct-zone-tab.selected { color: var(--dsw-alias-label-primary, inherit); border-color: var(--dsw-alias-brand-primary, var(--dsw-alias-label-primary, currentColor)); background: var(--dsw-alias-bg-layer-1, rgba(255,255,255,0.06)); font-weight: 500; }
.dct-zone-tab:disabled { opacity: 0.5; cursor: default; }
.dct-zone-tab strong { font-size: 13px; font-weight: 500; }
.dct-zone-tab small { max-width: 100%; overflow: hidden; font-size: 11px; color: var(--dsw-alias-label-caption, inherit); text-overflow: ellipsis; white-space: nowrap; }
.dct-zone-tab.has-image strong::after { content: "●"; margin-left: 5px; font-size: 8px; vertical-align: middle; color: var(--dsw-alias-brand-primary, #4078c0); }

/* Schematic preview */
.dct-schematic {
  position: relative;
  isolation: isolate;
  display: grid;
  grid-template-columns: 96px minmax(0, 1fr) 84px;
  grid-template-rows: 28px minmax(0, 1fr);
  grid-template-areas: "windowbar windowbar windowbar" "sidebar main dock";
  gap: 6px;
  min-height: 154px;
  margin-top: 6px;
  padding: 18px 12px 12px;
  border-radius: 9px;
  background: var(--dsw-alias-bg-layer-2, rgba(0, 0, 0, 0.04));
  border: 1px solid var(--dsw-alias-border-l1, rgba(127, 127, 127, 0.15));
}
.dct-schematic button {
  min-width: 0;
  display: grid;
  place-items: center;
  padding: 6px;
  font: inherit;
  font-size: 11px;
  color: var(--dsw-alias-label-secondary, inherit);
  background: var(--dsw-alias-bg-layer-1, transparent);
  border: 1px solid var(--dsw-alias-border-l1, currentColor);
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.12s ease;
}
.dct-schematic button:hover { border-color: var(--dsw-alias-border-l2, currentColor); }
.dct-schematic button.selected { color: var(--dsw-alias-label-primary, inherit); border-color: var(--dsw-alias-brand-primary, var(--dsw-alias-label-primary, currentColor)); font-weight: 600; }
.dct-schematic button:disabled { opacity: 0.5; cursor: default; }
.dct-schematic button.has-image::before { content: "●"; margin-right: 4px; font-size: 8px; color: var(--dsw-alias-brand-primary, #4078c0); }
.dct-schematic button.dct-schematic-global {
  position: absolute;
  inset: 0;
  z-index: 0;
  display: flex;
  align-items: flex-start;
  justify-content: flex-end;
  padding: 4px 10px;
  border: 1px dashed var(--dsw-alias-border-l1, currentColor);
  border-radius: 9px;
  background: transparent;
}
.dct-schematic button.dct-schematic-global.selected { color: var(--dsw-alias-label-primary, inherit); border-color: var(--dsw-alias-brand-primary, var(--dsw-alias-label-primary, currentColor)); }
.dct-schematic button.dct-schematic-global.has-image { border-style: solid; }
.dct-schematic button.dct-schematic-global.has-image::before { margin-top: 3px; }
.dct-schematic-windowbar { grid-area: windowbar; z-index: 1; position: relative; }
.dct-schematic-sidebar { grid-area: sidebar; z-index: 1; position: relative; }
.dct-schematic-dock { grid-area: dock; z-index: 1; position: relative; }
.dct-schematic-main { grid-area: main; z-index: 1; position: relative; display: grid; grid-template-rows: minmax(0, 1fr) 28px; gap: 6px; }

${SPEED_CSS}
${EFFORT_CSS}
`

  module.exports = { PAGE_CSS }
    }

    /** shared/color.cjs */
    bodies["./shared/color.cjs"           ] = function (module, exports, require) {
  /**
   * shared/color.cjs — the colour primitives the hot paths build on.
   *
   * Nothing here may import `effort/math.cjs`: the maths module mixes colours, so
   * reaching back for its `clamp01` would be a cycle. The clamp below is therefore
   * written out, and it is `clamp01` exactly — `!(t > 0) → 0`, else `t > 1 ? 1 : t` —
   * so a NaN or an absent `t` still lands on the ramp's first colour instead of
   * reaching CSS as `rgb(NaN,NaN,NaN)`.
   */
  function mixColor(from, to, t) {
    const k = t > 0 ? (t > 1 ? 1 : t) : 0
    return [
      Math.round(from[0] + (to[0] - from[0]) * k),
      Math.round(from[1] + (to[1] - from[1]) * k),
      Math.round(from[2] + (to[2] - from[2]) * k),
    ]
  }

  /** An `[r, g, b]` triple as CSS. */
  function rgbOf(color) {
    return `rgb(${color[0]},${color[1]},${color[2]})`
  }

  /**
   * Parse the `rgb()`/`rgba()` form `getComputedStyle` returns, including its
   * alpha, so a fully transparent surface can be told from a painted one.
   */
  function parseColor(value) {
    const match = /^rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)(?:[,\s/]+([\d.]+))?\s*\)$/u
      .exec(typeof value === 'string' ? value : '')
    if (match === null) return null
    return {
      r: Number(match[1]),
      g: Number(match[2]),
      b: Number(match[3]),
      a: match[4] === undefined ? 1 : Number(match[4]),
    }
  }

  /**
   * Re-emit a parsed colour at a new alpha; opaque black when unparseable.
   *
   * The alpha is rounded because it is usually computed as `1 - opacity`, and
   * that subtraction leaves values like `0.19999999999999996` in the DOM.
   */
  function withAlpha(color, alpha) {
    const rounded = Math.round(alpha * 1000) / 1000
    return color === null ? `rgba(0, 0, 0, ${rounded})` : `rgba(${color.r}, ${color.g}, ${color.b}, ${rounded})`
  }

  module.exports = { mixColor, rgbOf, parseColor, withAlpha }
    }

    /** shared/element.cjs */
    bodies["./shared/element.cjs"         ] = function (module, exports, require) {
  /**
   * shared/element.cjs — the element factory the whole half builds markup with.
   *
   * `h` is React's own element factory, and every component in this half builds its
   * markup with it. The shell seeds `react` into the module loader, so requiring it
   * here costs nothing and needs no install; keeping the pragma in one place is what
   * lets a feature module be a plain file rather than a slice of the entry.
   */
  const React = require('react')

  /** `React.createElement`, under the name the whole half reads it by. */
  const h = React.createElement

  module.exports = { h }
    }

    /** shared/endpoints.cjs */
    bodies["./shared/endpoints.cjs"       ] = function (module, exports, require) {
  /**
   * shared/endpoints.cjs — every URL the half fetches, mirroring the Host half's route.
   */
  const LIST_URL = '/dsh-custom-theme/themes'
  const CSS_URL = (id) => `/dsh-custom-theme/theme/${encodeURIComponent(id)}.css`
  const BACKGROUNDS_URL = '/dsh-custom-theme/backgrounds'
  const BACKGROUND_URL = (name) => `/dsh-custom-theme/background/${encodeURIComponent(name)}`
  const UPDATE_URL = '/dsh-custom-theme/update'
  const UPDATE_CHECK_URL = '/dsh-custom-theme/update/check'
  const UPDATE_APPLY_URL = '/dsh-custom-theme/update/apply'
  const EFFORT_LEVELS_URL = '/dsh-custom-theme/effort-levels'
  const SPEED_URL = '/api/dsh-custom-theme/service-tier'
  const TRAY_URL = '/dsh-custom-theme/desktop-tray'
  const SUBPLUGINS_URL = '/dsh-custom-theme/subplugins'

  module.exports = { LIST_URL, CSS_URL, BACKGROUNDS_URL, BACKGROUND_URL, UPDATE_URL, UPDATE_CHECK_URL, UPDATE_APPLY_URL, EFFORT_LEVELS_URL, SPEED_URL, TRAY_URL, SUBPLUGINS_URL }
    }

    /** shared/host-api.cjs */
    bodies["./shared/host-api.cjs"        ] = function (module, exports, require) {
  /**
   * shared/host-api.cjs — the three calls into the Host half's route.
   */
  const { BACKGROUNDS_URL, LIST_URL, SUBPLUGINS_URL } = require('./endpoints.cjs')

  /**
   * Fetch the theme ids the Host half found in the theme directory.
   * @param signal - Cancels the listing when the plugin is torn down.
   * @returns Theme ids.
   */
  async function listThemes(signal) {
    const response = await fetch(LIST_URL, { signal, cache: 'no-store' })
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    const payload = await response.json()
    return Array.isArray(payload?.themes)
      ? payload.themes.map((theme) => theme.id).filter((id) => typeof id === 'string')
      : []
  }
  /**
   * Names of the images the Host lists.
   * @param signal - Cancels the listing when the plugin is torn down.
   * @returns Image file names in the background directory.
   */
  async function listBackgrounds(signal) {
    const response = await fetch(BACKGROUNDS_URL, { signal, cache: 'no-store' })
    if (!response.ok) throw new Error(`backgrounds listing failed: ${response.status}`)
    const payload = await response.json()
    return Array.isArray(payload.backgrounds) ? payload.backgrounds.map((entry) => entry.name) : []
  }
  /**
   * Hand one picture the user picked to the Host, which stores it in the background
   * directory beside the images dropped in by hand.
   *
   * The bytes go up as the body and the reported name as a query parameter: the Host
   * decides the stored name from the bytes and its own directory, so a name it cannot
   * serve is folded rather than refused.
   * @param file - The file the picker produced.
   * @returns The name the Host stored it under.
   */
  async function uploadBackground(file) {
    const response = await fetch(`${BACKGROUNDS_URL}?name=${encodeURIComponent(file.name)}`, {
      method: 'POST',
      cache: 'no-store',
      body: file,
    })
    const payload = await response.json().catch(() => ({}))
    if (!response.ok) {
      // The status travels with the failure because it is usually the whole diagnosis:
      // a Host that does not know this route answers 405 to it.
      const failure = new Error(payload.error ?? `background upload failed: ${response.status}`)
      failure.status = response.status
      throw failure
    }
    return payload.name
  }

  /**
   * Fetch the active sub-plugin ids from the Host.
   * @param signal - Cancels the listing when the plugin is torn down.
   * @returns Array of active sub-plugin ids.
   */
  async function listSubplugins(signal) {
    try {
      const response = await fetch(SUBPLUGINS_URL, { signal, cache: 'no-store' })
      if (!response.ok) return null
      const payload = await response.json()
      return Array.isArray(payload?.subplugins) ? payload.subplugins : null
    } catch {
      return null
    }
  }

  module.exports = { listThemes, listBackgrounds, uploadBackground, listSubplugins }
    }

    /** shared/icons.cjs */
    bodies["./shared/icons.cjs"           ] = function (module, exports, require) {
  /**
   * shared/icons.cjs — the inline SVG icon set for the settings page.
   *
   * Every pictogram this half draws is a small inline SVG built with the shared
   * `h` factory, so it inherits `currentColor`, scales with font size, and stays
   * sharp in both light and dark themes — none of which an emoji glyph can
   * promise. Paths are 24×24, stroke-based where a fill would read as a blob.
   *
   * `icon(name)` returns a React element; pass it anywhere a text emoji used to
   * sit (`Card`, `Capsule`, detail banners).
   */
  const React = require('react')
  const { h } = require('./element.cjs')

  /**
   * Build one `<svg>` element from path/shape children.
   * @param attrs - Extra svg attributes (e.g. a different viewBox).
   * @param children - SVG child elements.
   */
  function svg(attrs, ...children) {
    return h('svg', {
      viewBox: '0 0 24 24',
      width: '1em',
      height: '1em',
      fill: 'none',
      stroke: 'currentColor',
      strokeWidth: 1.8,
      strokeLinecap: 'round',
      strokeLinejoin: 'round',
      'aria-hidden': true,
      focusable: false,
      ...attrs,
    }, ...children)
  }

  /** Shorthand for one `<path>` element. */
  const path = (d, extra = {}) => h('path', { d, ...extra })

  /** Shorthand for one `<circle>` element. */
  const circle = (cx, cy, r, extra = {}) => h('circle', { cx, cy, r, ...extra })

  /** Shorthand for one `<rect>` element. */
  const rect = (x, y, width, height, extra = {}) => h('rect', { x, y, width, height, ...extra })

  /** Sun: colour scheme — light. */
  function sun() {
    const rays = []
    for (let index = 0; index < 8; index += 1) {
      const angle = (index * Math.PI) / 4
      const x1 = 12 + 5.2 * Math.cos(angle)
      const y1 = 12 + 5.2 * Math.sin(angle)
      const x2 = 12 + 8.4 * Math.cos(angle)
      const y2 = 12 + 8.4 * Math.sin(angle)
      rays.push(h('line', { key: index, x1: x1.toFixed(2), y1: y1.toFixed(2), x2: x2.toFixed(2), y2: y2.toFixed(2) }))
    }
    return svg({}, circle(12, 12, 3.4), ...rays)
  }

  /** Moon: colour scheme — dark. */
  function moon() {
    return svg({}, path('M20 13.2A8.1 8.1 0 0 1 10.8 4 6.6 6.6 0 1 0 20 13.2Z'))
  }

  /** Monitor: colour scheme — follow system, and the desktop tray. */
  function monitor() {
    return svg({},
      rect(3, 4.5, 18, 12.5, { rx: 1.6 }),
      h('line', { x1: 9, y1: 20.5, x2: 15, y2: 20.5 }),
      h('line', { x1: 12, y1: 17, x2: 12, y2: 20.5 }))
  }

  /** Palette: theme card and page heading. */
  function palette() {
    return svg({},
      path('M12 21a9 9 0 1 1 9-9c0 2-1.5 3-3 3h-2.2a2.3 2.3 0 0 0-1.8 3.7c.7.9.2 2.3-1 2.3Z'),
      circle(7.6, 10.2, 1.05, { fill: 'currentColor', stroke: 'none' }),
      circle(11, 7.4, 1.05, { fill: 'currentColor', stroke: 'none' }),
      circle(15.2, 8.6, 1.05, { fill: 'currentColor', stroke: 'none' }))
  }

  /** Pen nib: typography card. */
  function pen() {
    return svg({},
      path('M12 3.5 15.8 9 14.4 15.5 12 20.5 9.6 15.5 8.2 9Z'),
      circle(12, 11.6, 1.3),
      h('line', { x1: 12, y1: 12.9, x2: 12, y2: 17.5 }))
  }

  /** A grid of cells: start-page usage heatmap card. */
  function heatmap() {
    const cells = []
    for (let row = 0; row < 3; row += 1) {
      for (let column = 0; column < 3; column += 1) {
        cells.push(rect(5 + column * 5, 5 + row * 5, 4, 4, {
          key: `${row}-${column}`,
          rx: 1,
          fill: (row + column) % 3 === 0 ? 'currentColor' : 'none',
          strokeWidth: 1.2,
        }))
      }
    }
    return svg({}, ...cells)
  }

  /** Ringed planet: effort slider card. */
  function planet() {
    return svg({},
      circle(12, 12, 4.6),
      path('M3.6 15.9c-1.1-.6-1.2-1.6-.2-2.3 2.4-1.7 6.3-2.9 10-3.2 3.9-.3 7 .4 7.4 1.4.3.8-.6 1.6-2.3 2.3', { transform: 'rotate(-18 12 12)' }))
  }

  /** Speech bubble: working status card. */
  function chat() {
    return svg({},
      path('M20 11.6c0 4.1-3.6 7.4-8 7.4-1 0-2-.2-2.9-.5L4 20l1.3-3.6A7 7 0 0 1 4 11.6C4 7.5 7.6 4.2 12 4.2s8 3.3 8 7.4Z'),
      circle(8.8, 11.6, 0.9, { fill: 'currentColor', stroke: 'none' }),
      circle(12, 11.6, 0.9, { fill: 'currentColor', stroke: 'none' }),
      circle(15.2, 11.6, 0.9, { fill: 'currentColor', stroke: 'none' }))
  }

  /** Price tag: branding card. */
  function tag() {
    return svg({},
      path('M20.6 13.4 13.4 20.6a1.8 1.8 0 0 1-2.5 0L3.5 13.2V3.5h9.7l7.4 7.4a1.8 1.8 0 0 1 0 2.5Z'),
      circle(7.6, 7.6, 1.2))
  }

  /** Framed picture: background card. */
  function image() {
    return svg({},
      rect(3.5, 4.5, 17, 15, { rx: 1.6 }),
      circle(8.6, 9.4, 1.4),
      path('M4.5 17.5 9.5 12.5l3 3 3.5-3.5 3.5 3.5'))
  }

  /** Lightbulb: detail-banner hint icon. */
  function bulb() {
    return svg({},
      path('M9.2 17.5h5.6'),
      path('M10 20.5h4'),
      path('M12 3.5a5.4 5.4 0 0 0-3.2 9.8c.7.6 1.2 1.4 1.2 2.2h4c0-.8.5-1.6 1.2-2.2A5.4 5.4 0 0 0 12 3.5Z'))
  }

  /** Four-point sparkle: Codex effort theme. */
  function sparkle() {
    return svg({},
      path('M12 4c.7 3.8 2.4 5.5 6.2 6.2-3.8.7-5.5 2.4-6.2 6.2-.7-3.8-2.4-5.5-6.2-6.2C9.6 9.5 11.3 7.8 12 4Z'),
      path('M18.6 15.6c.3 1.6 1 2.3 2.6 2.6-1.6.3-2.3 1-2.6 2.6-.3-1.6-1-2.3-2.6-2.6 1.6-.3 2.3-1 2.6-2.6Z', { strokeWidth: 1.4 }))
  }

  /** Whale: DeepSeek effort theme. */
  function whale() {
    return svg({},
      path('M3.5 13.2c0-3.6 3.4-6.4 7.6-6.4 3.6 0 6.6 2.1 7.4 5l2-1.7c-.5 1.8-.5 3.6 0 5.4l-2-1.7c-.8 2.9-3.8 5-7.4 5-4.2 0-7.6-2.8-7.6-6.4Z'),
      circle(8.4, 11.6, 0.9, { fill: 'currentColor', stroke: 'none' }),
      path('M6.8 6.4C6.8 5 7.8 4 9.2 4c-.4 1-.4 2 0 2.9', { strokeWidth: 1.4 }))
  }

  /** Four pixels in a grid: Gemini effort theme. */
  function dotGrid() {
    const pixel = { rx: .7, fill: 'currentColor', stroke: 'none' }
    return svg({}, rect(5, 5, 5, 5, pixel), rect(14, 5, 5, 5, pixel),
      rect(5, 14, 5, 5, pixel), rect(14, 14, 5, 5, pixel))
  }

  /** Six-petal asterisk: Claude effort theme. */
  function asterisk() {
    const petals = []
    for (let index = 0; index < 6; index += 1) {
      petals.push(h('ellipse', {
        key: index,
        cx: 12,
        cy: 12,
        rx: 2.1,
        ry: 6.4,
        transform: `rotate(${index * 30} 12 12)`,
      }))
    }
    return svg({}, ...petals)
  }

  /** Five bars of a sound wave: MiniMax effort theme. */
  function wave() {
    const heights = [5, 11, 7.5, 9.5, 4.5]
    return svg({ strokeWidth: 2 }, ...heights.map((height, index) => h('line', {
      key: index,
      x1: 5 + index * 3.5,
      y1: 12 - height / 2,
      x2: 5 + index * 3.5,
      y2: 12 + height / 2,
    })))
  }

  const ICONS = {
    bolt: () => svg({}, path('M14.4 2.25 4.5 13.5h6.6l-1.5 8.25 9.9-11.25h-6.6z')),
    doubleBolt: () => svg({ strokeWidth: 1.2 }, path('M10.5 2 1 13h5l-2 9 9-12H8zM21.5 2 12 13h5l-2 9 9-12h-5z')),
    sun,
    moon,
    monitor,
    palette,
    pen,
    heatmap,
    planet,
    chat,
    tag,
    image,
    bulb,
    sparkle,
    whale,
    dotGrid,
    asterisk,
    wave,
  }

  /**
   * Build the SVG element for one named icon.
   * @param name - One of the keys in `ICONS`.
   * @returns A React element, or `null` for an unknown name.
   */
  function icon(name) {
    const factory = ICONS[name]
    return typeof factory === 'function' ? factory() : null
  }

  module.exports = { ICONS, icon }
    }

    /** shared/keys.cjs */
    bodies["./shared/keys.cjs"            ] = function (module, exports, require) {
  /**
   * shared/keys.cjs — the localStorage keys this half owns.
   */
  const STORAGE_KEY = 'dsh-custom-theme.selected'
  const STORAGE_KEY_BACKGROUNDS = 'dsh-custom-theme.backgrounds'
  const STORAGE_KEY_BRANDING = 'dsh-custom-theme.branding'
  const STORAGE_KEY_ACCENT = 'dsh-custom-theme.accent'

  module.exports = { STORAGE_KEY, STORAGE_KEY_BACKGROUNDS, STORAGE_KEY_BRANDING, STORAGE_KEY_ACCENT }
    }

    /** shared/sheets.cjs */
    bodies["./shared/sheets.cjs"          ] = function (module, exports, require) {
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
    }

    /** speed/menu.cjs */
    bodies["./speed/menu.cjs"             ] = function (module, exports, require) {
  const React = require('react')
  const { h } = require('../shared/element.cjs')
  const { icon } = require('../shared/icons.cjs')
  const { tiers, normalizeTier, tierKey, useForm, useMenuSpeed, post } = require('./shared.cjs')

  const nextTier = tier => tiers[(tiers.indexOf(tier) + 1) % tiers.length]

  function speedEntry(ctx, form) {
    return props => {
      if (!props.sessionId || !props.useProjection || !props.useSession) return null
      return h(SessionSpeed, { ...props, ctx, form })
    }
  }

  function SessionSpeed(props) {
    const open = props.useSession(s => s.openState === 'open')
    const child = props.useSession(s => s.subagent?.address.mode)
    const route = props.useProjection('modelSelection')?.next
    const snapshot = useForm(props.form)
    const routes = snapshot.value?.routes
    // Only ordinary sessions can use the host's default model when next is unset.
    if (!open || snapshot.status !== 'ready' || !routes?.length ||
      (child && (child !== 'continuable' || !route)) ||
      (route && !routes.some(r => r.provider === route.provider && (!r.model || r.model === route.model)))) {
      return null
    }
    const address = { sessionId: props.sessionId, provider: route?.provider, model: route?.model }
    return h(SpeedButton, { ...props, key: JSON.stringify(address), address, revision: snapshot.revision })
  }

  function SpeedButton({ ctx, address, t, revision, locked, reportFailure, send = post }) {
    const [state, setState] = React.useState(null)
    const pending = React.useRef(null)
    const follow = state?.override === 'inherit'
    const current = state?.available ? normalizeTier(follow ? state.configured : state.override) : null
    useMenuSpeed(address.sessionId, current)

    // Coalesce rapid taps while a write is in flight. Never let a late reply
    // paint a different route or race a newer write on the Host.
    async function request(target) {
      const job = { target }
      pending.current = job
      let configured = state?.configured
      try {
        do {
          const next = job.target
          // Returning to the configured tier resumes inheritance without a fourth stop.
          const tier = next && next === configured ? 'inherit' : next
          const value = await send({ op: 'session', ...address, tier })
          if (pending.current !== job) return
          if (typeof value?.available !== 'boolean' ||
            (value.available && (!tiers.includes(normalizeTier(value.configured)) ||
              (value.override !== 'inherit' && !tiers.includes(normalizeTier(value.override))))) ||
            (tier && (!value.available || value.override !== tier))) throw new Error('Invalid speed response')
          setState(value)
          configured = value.configured
          if (next === job.target) break
        } while (true)
      } catch {
        if (pending.current !== job) return
        if (target) reportFailure(t('speedFailed'))
        else setState({ failed: true })
      } finally {
        if (pending.current === job) pending.current = null
      }
    }
    React.useEffect(() => {
      const refresh = () => { setState(null); request() }
      refresh()
      const off = ctx.on('connection/reset', refresh)
      return () => { pending.current = null; off() }
    }, [revision])

    if (state?.failed) {
      return h('button', { type: 'button', role: 'menuitem', className: 'dct-speed-item dct-error',
        disabled: locked, onClick: () => { setState(null); request() } }, t('speedFailed'))
    }
    if (!current) {
      // Reserve the label gap only while checking an explicitly allowed route.
      return !state && address.provider ? h('span', { hidden: true, className: 'dct-speed-pending' }) : null
    }

    function cycle() {
      if (locked) return
      const job = pending.current
      if (job?.target) job.target = nextTier(job.target)
      else if (!job) request(nextTier(current))
    }
    const next = tierKey(nextTier(current))
    const label = `${t('speedRequest')} · ${t(tierKey(current))} · ${t('speedNext')} ${t(next)}`
    return h('button', { type: 'button', role: 'menuitem', className: 'dct-speed-item dct-speed-trigger',
      'data-tier': current, 'aria-label': label, disabled: locked, onClick: cycle,
      title: [label, t(next + 'Hint'), t('speedSession')].join('\n') },
    h('span', { className: 'dct-speed-bolt' }, icon(current === 'ultrafast' ? 'doubleBolt' : 'bolt')),
    h('span', { className: 'dct-speed-caption' }, t('speedTitle'), ' · ', t(tierKey(current))))
  }

  module.exports = { speedEntry }
    }

    /** speed/settings.cjs */
    bodies["./speed/settings.cjs"         ] = function (module, exports, require) {
  const React = require('react')
  const { h } = require('../shared/element.cjs')
  const { tiers, normalizeTier, tierKey, useForm, post } = require('./shared.cjs')

  const option = (value, label) => h('option', { key: value, value }, label)
  const label = item => item.name && item.name !== item.id ? `${item.name} (${item.id})` : item.id
  const hint = text => h('div', { className: 'dct-hint' }, text)

  function SpeedSettings({ form, t, send = post }) {
    const snapshot = useForm(form)
    const [catalog, setCatalog] = React.useState(null)
    const [reload, setReload] = React.useState(0)
    const [provider, setProvider] = React.useState('')
    const [model, setModel] = React.useState(null)
    const [draft, setDraft] = React.useState(null)
    const [status, setStatus] = React.useState('')
    React.useEffect(() => {
      setStatus(current => current === 'speedSaved' ? '' : current)
    }, [snapshot.revision])
    React.useEffect(() => {
      if (snapshot.status !== 'ready') return
      let live = true
      setCatalog(null)
      send({ op: 'catalog' }).then(value => { if (live) setCatalog(value) },
        () => { if (live) setCatalog({ error: true, providers: [] }) })
      return () => { live = false }
    }, [snapshot.status, reload])
    if (snapshot.status !== 'ready') return hint(t(snapshot.status === 'loading' ? 'loading' : 'rowNotMounted'))

    const values = draft ?? snapshot.value ?? {}
    const base = normalizeTier(values.defaultTier ?? 'standard')
    const routes = (values.routes ?? []).map(rule => rule.tier === 'default' ? { ...rule, tier: 'standard' } : rule)
    const busy = status === 'speedSaving'
    const disabled = !snapshot.writable || busy
    const providers = catalog?.providers ?? []
    const selected = providers.find(p => p.id === provider)
    const duplicate = routes.some(r => r.provider === provider && (r.model || '') === model)
    function change(defaultTier, routes) {
      setDraft({ defaultTier, routes, revision: draft?.revision ?? snapshot.revision })
      setStatus('')
    }
    async function save() {
      setStatus('speedSaving')
      try {
        const ops = ['defaultTier', 'routes'].map(key => ({ op: 'set', path: [key], value: draft[key] }))
        const ok = await form.mutate(ops, draft.revision)
        if (ok) setDraft(null)
        setStatus(ok ? 'speedSaved' : 'speedSaveFailed')
      } catch { setStatus('speedSaveFailed') }
    }
    const select = (label, value, choices, update, locked) => h('select', {
      className: 'dct-select', 'aria-label': label, value, disabled: disabled || !!locked,
      onChange: e => update(e.target.value),
    }, ...choices)
    const button = (key, onClick, disabled, label) => h('button', {
      type: 'button', className: 'dct-button', 'aria-label': label, disabled, onClick,
    }, t(key))
    const choices = tiers.map(id => option(id, t(tierKey(id))))
    const ruleRow = (rule, i) => {
      const name = rule.provider + ' / ' + (rule.model || t('speedAll'))
      const group = rule.model && routes.find(r => r.provider === rule.provider && !r.model)
      const inherited = tiers.includes(group?.tier) ? group.tier : base
      const present = providers.some(p => p.id === rule.provider && (!rule.model || p.models.some(m => m.id === rule.model)))
      return h('div', { className: 'dct-row', key: JSON.stringify([rule.provider, rule.model]) },
        h('div', { className: 'dct-text' }, name, catalog && !catalog.error && !present && hint(t('speedMissing'))),
        select(name, rule.tier || 'inherit', [option('inherit', t('speedInherit') + ' · ' + t(tierKey(inherited))), ...choices],
          tier => change(base, routes.map((r, j) => i === j ? { ...r, tier } : r))),
        button('speedRemove', () => change(base, routes.filter((_, j) => j !== i)), disabled, t('speedRemove') + ' ' + name))
    }
    return h('div', { className: 'dct-speed-settings' },
      h('div', { className: 'dct-row' }, h('strong', null, t('speedBase')),
        select(t('speedBase'), base, choices, tier => change(tier, routes))),
      h('div', { className: 'dct-hint' }, ...tiers.map(id => h('div', { key: id },
        h('strong', null, t(tierKey(id))), ' · ', t(tierKey(id) + 'Hint')))),
      h('div', { className: 'dct-row' }, h('strong', null, t('speedScope')),
        button('speedRefresh', () => { setProvider(''); setModel(null); setReload(reload + 1) }, !catalog || busy)),
      hint(t('speedOrder')),
      h('div', { role: 'status' },
        catalog?.incompatible && h('div', { className: 'dct-error' }, t('speedIncompatible')),
        !catalog ? hint(t('loading')) : catalog.error ? hint(t('speedOffline')) : !providers.length && hint(t('speedNone'))),
      ...(routes.length ? routes.map(ruleRow) : [hint(t('speedEmpty'))]),
      providers.length > 0 && h('div', { className: 'dct-row dct-speed-add' },
        select(t('speedProvider'), selected?.id ?? '', [option('', t('speedProvider')), ...providers.map(p => option(p.id, label(p)))],
          id => { setProvider(id); setModel(null) }),
        // No selection, provider-wide access and a specific model are distinct.
        select(t('speedModel'), model === null ? '' : JSON.stringify(model),
          [option('', t('speedModel')), option('""', t('speedAll')), ...(selected?.models ?? []).map(m => option(JSON.stringify(m.id), label(m)))],
          id => setModel(id ? JSON.parse(id) : null), !selected),
        button(duplicate ? 'speedDuplicate' : 'speedAdd', () => {
          change(base, routes.concat({ provider, model, tier: 'inherit' }))
          setModel(null)
        }, disabled || duplicate || !selected || model === null || (!!model && !selected.models.some(m => m.id === model)))),
      h('div', { className: 'dct-row' },
        button(busy ? 'speedSaving' : 'speedSave', save, disabled || !draft),
        draft && button('speedDiscard', () => { setDraft(null); setStatus('') }, busy),
        h('span', { role: 'status', className: status === 'speedSaveFailed' ? 'dct-error' : 'dct-hint' },
          !snapshot.writable ? t('speedReadOnly') : status && !busy ? t(status) : '')))
  }

  module.exports = { SpeedSettings }
    }

    /** speed/shared.cjs */
    bodies["./speed/shared.cjs"           ] = function (module, exports, require) {
  const React = require('react')
  const { SPEED_URL } = require('../shared/endpoints.cjs')

  const namespace = 'extra-service-tier'
  const tiers = ['standard', 'fast', 'ultrafast']
  const normalizeTier = id => id === 'default' ? 'standard' : id
  const tierKey = id => 'speed' + id[0].toUpperCase() + id.slice(1)

  // The slider and the button are separate slot trees. Share only the confirmed
  // visual state of an open menu; the Host alone owns session preferences.
  const visible = new Map()
  const listeners = new Set()
  function subscribe(listener) {
    listeners.add(listener)
    return () => listeners.delete(listener)
  }

  function useSliderSpeed(sessionId) {
    return React.useSyncExternalStore(subscribe, () => visible.get(sessionId)?.tier ?? 'standard')
  }

  function useMenuSpeed(sessionId, tier) {
    React.useLayoutEffect(() => {
      if (!tier || tier === 'standard') return
      const menu = { tier }
      visible.set(sessionId, menu)
      for (const notify of listeners) notify()
      return () => {
        // A replacement menu can already own the same session in another view.
        if (visible.get(sessionId) !== menu) return
        visible.delete(sessionId)
        for (const notify of listeners) notify()
      }
    }, [sessionId, tier])
  }

  function useForm(form) {
    const subscribe = React.useCallback(listener => form.subscribe(listener), [form])
    return React.useSyncExternalStore(subscribe, () => form.getSnapshot())
  }

  async function post(data) {
    const response = await fetch(SPEED_URL, {
      method: 'POST', credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data),
    })
    if (!response.ok) throw new Error('Inference speed unavailable')
    return response.json()
  }

  module.exports = { namespace, tiers, normalizeTier, tierKey, useForm, useMenuSpeed, useSliderSpeed, post }
    }

    /** speed/styles.cjs */
    bodies["./speed/styles.cjs"           ] = function (module, exports, require) {
  const { ROW_PADDING_BLOCK, MINIMAX_AURA_PERIOD, MINIMAX_SPEAK_PERIOD } = require('../effort/constants.cjs')

  // The model menu's two buttons precede the display:contents options slot.
  // Leave the normal menu row alone if the slider or that layout is absent.
  const slider = '.ces-inline[data-ces-part=host]'
  const menu = `[data-model-menu]:has(> button + button > span:first-child ~ ${slider}):has(.dct-speed-trigger, .dct-speed-pending)`
  const row = `${menu} > button:has(> ${slider})`

  const SPEED_CSS = `
.dct-speed-settings { display: grid; gap: 8px; min-width: 0; grid-template-columns: minmax(0, 1fr); }
.dct-speed-settings .dct-row { gap: 8px; }
.dct-speed-settings .dct-text { overflow-wrap: anywhere; min-width: 0; flex: 1 1 155px; }
.dct-speed-settings .dct-select { min-width: 0; max-width: 100%; }
.dct-speed-add .dct-select { flex: 1 1 140px; }
.dct-speed-item {
  display: flex; width: 100%; align-items: center; gap: 6px; text-align: start;
  padding: 7px 8px; border: 0; background: none; border-radius: 8px; cursor: pointer;
  font: inherit; font-size: 13px; line-height: 1.35; color: var(--dsw-alias-label-primary, inherit);
  box-sizing: border-box; white-space: normal;
}
@media (hover: hover) and (pointer: fine) {
  .dct-speed-item:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover, color-mix(in srgb, currentColor 8%, transparent)); }
}
.dct-speed-item:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary, currentColor); outline-offset: -2px; }
.dct-speed-item:disabled { opacity: .6; cursor: default; }
.dct-speed-item.dct-error { color: var(--dsw-alias-state-error-primary, inherit); }
.dct-speed-trigger[data-tier=fast], .ces-inline[data-speed=fast] {
  --dct-charge: var(--dsw-alias-brand-primary, currentColor); --dct-beat: ${MINIMAX_AURA_PERIOD}s;
}
.dct-speed-trigger[data-tier=ultrafast], .ces-inline[data-speed=ultrafast] {
  --dct-charge: var(--dsw-alias-state-warn-primary, currentColor); --dct-beat: ${MINIMAX_SPEAK_PERIOD}s;
}
.dct-speed-bolt { position: relative; display: inline-flex; font-size: 16px; color: var(--dct-charge, var(--dsw-alias-label-secondary, inherit)); }
.dct-speed-trigger:is([data-tier=fast], [data-tier=ultrafast]) svg { fill: currentColor; }
/* The halo and the knob share a pulse. Neither changes the actual hit box. */
@media (forced-colors: none) {
  .dct-speed-trigger:not(:disabled):is([data-tier=fast], [data-tier=ultrafast]) .dct-speed-bolt::before,
  .ces-inline:is([data-speed=fast], [data-speed=ultrafast]) .ces-knob::before {
    content: ''; position: absolute; pointer-events: none; border-radius: inherit; inset: -2px;
    color: var(--dct-charge); box-shadow: 0 0 6px currentColor, inset 0 0 0 1px currentColor; opacity: .45;
  }
  .dct-speed-trigger:is([data-tier=fast], [data-tier=ultrafast]) .dct-speed-bolt::before {
    inset: -4px; border-radius: 50%; box-shadow: none; background: radial-gradient(currentColor, transparent 70%);
  }
  .dct-speed-trigger[data-tier=ultrafast] .dct-speed-bolt::before { box-shadow: inset 0 0 0 1px currentColor; }
}
@media (prefers-reduced-motion: no-preference) and (forced-colors: none) {
  .dct-speed-bolt { transition: transform .12s cubic-bezier(.23, 1, .32, 1); }
  .dct-speed-trigger:active:not(:disabled):not(:focus-visible) .dct-speed-bolt { transform: scale(.9); }
  .dct-speed-bolt::before, .ces-inline[data-motion=full][data-speed] .ces-knob::before {
    animation: dct-charge var(--dct-beat) ease-in-out infinite;
  }
}
@keyframes dct-charge {
  0%, 100% { opacity: .28; transform: scale(.97); }
  50% { opacity: .68; transform: scale(1.05); }
}
/* Both buttons occupy the same grid cell but remain separate focus targets.
   The model and the following options flow above and below that cell. */
${menu} {
  display: grid; grid-template-columns: minmax(0, 1fr); grid-template-areas: 'model' 'effort';
  --dct-speed-size: 24px; --dct-effort-line: 20px;
}
${row}, ${menu} .dct-speed-trigger { grid-area: effort; }
${row} > span:first-child {
  margin-inline-start: var(--dct-speed-size); line-height: var(--dct-effort-line);
}
${menu} .dct-speed-trigger {
  place-self: start; z-index: 1; padding: 0; justify-content: center;
  width: var(--dct-speed-size); height: var(--dct-speed-size); margin-inline-start: 4px;
  margin-block-start: calc(${ROW_PADDING_BLOCK} + (var(--dct-effort-line) - var(--dct-speed-size)) / 2);
}
${menu} .dct-speed-caption { display: none; }
`

  module.exports = { SPEED_CSS }
    }

    /** theme/accent.cjs */
    bodies["./theme/accent.cjs"           ] = function (module, exports, require) {
  /**
   * theme/accent.cjs — one accent colour laid over whatever theme is active.
   *
   * A theme states the colour its own actions use. This turns one chosen colour
   * into the light and dark pair the theme runtime needs, nudging each until it
   * still reads on that palette's canvas: a picker offers a colour, not a
   * contrast guarantee, and a pale pick would otherwise vanish on a light canvas.
   */

  /** Swatches offered beside "follow the theme", in picker order. */
  const ACCENT_PRESETS = [
    { id: 'violet', color: '#5744a7' },
    { id: 'blue', color: '#2f6fd0' },
    { id: 'teal', color: '#12897b' },
    { id: 'amber', color: '#b4661a' },
    { id: 'rose', color: '#b1345e' },
    { id: 'green', color: '#2f7d3f' },
  ]

  const HEX = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/iu

  /** Canvas each scheme resolves against, as the darkest and lightest we ship. */
  const CANVAS = { light: '#ffffff', dark: '#101217' }

  /** Contrast an accent has to reach on its own scheme's canvas. */
  const CONTRAST = { light: 4.6, dark: 4.9 }

  /** The colour a stored value names as `#rrggbb`, or `''` when it names none. */
  function normaliseAccent(value) {
    if (typeof value !== 'string') return ''
    const match = HEX.exec(value.trim())
    if (match === null) return ''
    const digits = match[1].length === 3 ? [...match[1]].map((digit) => digit + digit).join('') : match[1]
    return `#${digits.toLowerCase()}`
  }

  /** RGB channels of a normalised colour. */
  function channels(hex) {
    return [1, 3, 5].map((at) => Number.parseInt(hex.slice(at, at + 2), 16) / 255)
  }

  /** Rec. 709 relative luminance of a normalised colour. */
  function luminance(hex) {
    const [r, g, b] = channels(hex).map((value) => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4))
    return 0.2126 * r + 0.7152 * g + 0.0722 * b
  }

  /** Contrast ratio between two luminances. */
  function contrastOf(one, other) {
    return (Math.max(one, other) + 0.05) / (Math.min(one, other) + 0.05)
  }

  /** HSL of a normalised colour, hue in degrees and the rest on 0–1. */
  function toHsl(hex) {
    const [r, g, b] = channels(hex)
    const max = Math.max(r, g, b)
    const min = Math.min(r, g, b)
    const lightness = (max + min) / 2
    if (max === min) return [0, 0, lightness]
    const delta = max - min
    const saturation = lightness > 0.5 ? delta / (2 - max - min) : delta / (max + min)
    const hue = max === r
      ? ((g - b) / delta + (g < b ? 6 : 0)) / 6
      : max === g ? ((b - r) / delta + 2) / 6 : ((r - g) / delta + 4) / 6
    return [hue, saturation, lightness]
  }

  /** Normalised colour of an HSL triple. */
  function fromHsl([hue, saturation, lightness]) {
    const channel = (offset) => {
      const k = (offset + hue * 12) % 12
      const a = saturation * Math.min(lightness, 1 - lightness)
      return Math.round(255 * (lightness - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))))
    }
    return `#${[0, 8, 4].map((offset) => channel(offset).toString(16).padStart(2, '0')).join('')}`
  }

  /** The same colour with its lightness moved, its hue and saturation kept. */
  function shift(hex, delta) {
    const [hue, saturation, lightness] = toHsl(hex)
    return fromHsl([hue, saturation, Math.max(0, Math.min(1, lightness + delta))])
  }

  /**
   * A colour of `hex`'s hue that reaches the scheme's contrast on its canvas.
   * @param hex - Normalised colour.
   * @param scheme - `'light'` or `'dark'`.
   * @returns Normalised colour.
   */
  function fit(hex, scheme) {
    const canvas = luminance(CANVAS[scheme])
    let color = hex
    for (let step = 0; step < 40 && contrastOf(luminance(color), canvas) < CONTRAST[scheme]; step += 1) {
      color = shift(color, scheme === 'light' ? -0.02 : 0.02)
    }
    return color
  }

  /** Ink that reads on top of a filled action of this colour. */
  function inkFor(hex) {
    return luminance(hex) > 0.21 ? '#141118' : '#ffffff'
  }

  /**
   * The token pairs one accent colour contributes.
   *
   * A pair, because the runtime takes light and dark for every token; the shapes
   * the theme states are the ones overridden, so nothing else in the palette moves.
   * @param value - Stored accent value; anything unreadable contributes nothing.
   * @returns Token name to `{ light, dark }`.
   */
  function accentTokens(value) {
    const color = normaliseAccent(value)
    if (color === '') return {}
    const light = fit(color, 'light')
    const dark = fit(color, 'dark')
    const pair = (lightValue, darkValue = lightValue) => ({ light: lightValue, dark: darkValue })
    return {
      '--dsw-alias-brand-primary': pair(light, dark),
      '--dsw-alias-brand-primary-new-colorprimary-new-color': pair(light, dark),
      '--dsw-alias-button-primary-fill': pair(light, dark),
      '--dsw-alias-button-info-fill': pair(light, dark),
      '--dsw-alias-button-info-hover': pair(shift(light, -0.05), shift(dark, 0.05)),
      '--dsw-alias-state-business-primary': pair(light, dark),
      '--dsw-alias-state-business-tertiary': pair(`${light}22`, `${dark}33`),
      '--dsw-alias-button-primary-hover': pair(shift(light, -0.05), shift(dark, 0.05)),
      '--dsw-alias-brand-text': pair(inkFor(light), inkFor(dark)),
      '--dsw-alias-link': pair(light, dark),
      '--dsw-alias-button-ghost-active-border': pair(light, dark),
      '--dsw-alias-interactive-bg-hover-accent': pair(`${light}1f`, `${dark}29`),
      '--dct-prism-ring': pair(light, dark),
    }
  }

  module.exports = { ACCENT_PRESETS, normaliseAccent, accentTokens, contrastOf, luminance }
    }

    /** theme/overrides.cjs */
    bodies["./theme/overrides.cjs"        ] = function (module, exports, require) {
  /**
   * theme/overrides.cjs — a theme stylesheet applied as an override layer.
   */

  module.exports = function (deps) {
    const { ctx, signal, style } = deps

    const { CSS_URL } = require('../shared/endpoints.cjs')
    const { readAccent, writeSaved } = require('./selection.cjs')
    const { accentTokens } = require('./accent.cjs')

  /**
   * Selectors that scope a rule to the dark palette.
   *
   * `data-ds-dark-theme` is what this shell sets on `body`; `data-theme="dark"`
   * is the convention Deeptop's own theme files use, so a file written for it
   * classifies correctly here even though the attribute name differs.
   */
  const DARK_SCOPE = /data-ds-dark-theme|data-theme\s*=\s*["']?dark|prefers-color-scheme\s*:\s*dark/iu

  /** One custom-property declaration, quoted values kept intact. */
  const TOKEN_DECLARATION = /(--[A-Za-z0-9_-]+)\s*:\s*((?:[^;{}"']|"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')+)/gu

  /**
   * Call `visit` with the body of every rule in a stylesheet and whether that
   * rule sits under a dark scope.
   *
   * Recurses through at-rules, so a dark set written as
   * `@media (prefers-color-scheme: dark) { :root { … } }` is classified the same
   * as one written behind `body[data-ds-dark-theme]`.
   * @param source - Stylesheet text, comments already removed.
   * @param dark - Whether an enclosing rule already scoped this region dark.
   * @param visit - Receives each rule body, its dark scope, and its selector.
   */
  /**
   * Whether a selector declares the PALETTE — the variables a theme hands to the
   * shell's theme runtime.
   *
   * Only a root compound selector does: `:root`, `html`, `body`, with any
   * attributes, classes or pseudo-classes after it. A descendant rule such as
   * `body [data-composer-card]::after` is component styling, and a custom
   * property it declares is a value that component animates itself.
   */
  function isPaletteScope(selector) {
    return selector
      .split(',')
      .some((part) => /^(?::root|html|body)(?:\[[^\]]*\]|[.:#][\w-]+)*\s*$/iu.test(part.trim()))
  }

  function eachRuleBody(source, dark, visit) {
    let cursor = 0
    for (;;) {
      const open = source.indexOf('{', cursor)
      if (open === -1) return
      const header = source.slice(cursor, open).trim()
      let depth = 1
      let position = open + 1
      while (position < source.length && depth > 0) {
        if (source[position] === '{') depth += 1
        else if (source[position] === '}') depth -= 1
        position += 1
      }
      const body = source.slice(open + 1, position - 1)
      const scoped = dark || DARK_SCOPE.test(header)
      if (header.startsWith('@')) eachRuleBody(body, scoped, visit)
      else visit(body, scoped, header)
      cursor = position
    }
  }

  /**
   * Collect the custom-property declarations of a stylesheet, split by palette.
   *
   * Theme authors write `:root { --dsw-alias-bg-base: … }` because that is the
   * CSS convention, but the declarations are re-applied through the official
   * theme runtime (see `applyTheme`), so this reads them out of any selector
   * block. A theme may carry one palette or a light/dark pair, the pair written
   * the way the shell writes its own — see {@link DARK_SCOPE}.
   * @param css - Stylesheet text.
   * @returns `light` and `dark` token names to values, later declarations winning.
   */
  function parseTokenDeclarations(css) {
    const source = css.replace(/\/\*[\s\S]*?\*\//gu, '')
    const light = new Map()
    const dark = new Map()
    eachRuleBody(source, false, (body, isDark, selector) => {
      if (!isPaletteScope(selector)) return
      for (const match of body.matchAll(TOKEN_DECLARATION)) {
        // A trailing `!important` would be part of the value once the runtime
        // re-emits it as an inline custom property.
        const value = match[2].trim().replace(/\s*!important\s*$/iu, '').trim()
        if (value !== '') (isDark ? dark : light).set(match[1], value)
      }
    })
    return { light, dark }
  }

  /** Override-layer source id; also names the layer's origin for inspection. */
  const THEME_ID_PREFIX = 'dsh-custom-theme'

  /**
   * Rec. 709 luma of a colour, in whatever syntax its author wrote it.
   *
   * The stylesheet states the colour however it likes, so this hands the value
   * to the browser instead of recognising syntaxes. A probe inside `body`
   * resolves it — including a `var()` naming a token the shell declares, which
   * a detached element could not see — and a canvas pixel then converts the
   * result to sRGB: `getComputedStyle().color` alone is not enough, because it
   * reports `oklch()` and friends back in the colour space they were written in.
   * @param value - A colour as written in the theme.
   * @returns Luma on 0–1, or `null` when the browser accepts no such colour.
   */
  function resolveLuma(value) {
    if (typeof value !== 'string' || value.trim() === '') return null
    const probe = document.createElement('span')
    probe.style.color = value
    if (probe.style.color === '') return null
    probe.style.position = 'absolute'
    probe.style.visibility = 'hidden'
    document.body.append(probe)
    const computed = getComputedStyle(probe).color
    probe.remove()
    if (computed === '' || !CSS.supports('color', computed)) return null
    const canvas = document.createElement('canvas')
    canvas.width = 1
    canvas.height = 1
    const context = canvas.getContext('2d')
    if (context === null) return null
    context.fillStyle = computed
    context.fillRect(0, 0, 1, 1)
    const [r, g, b] = context.getImageData(0, 0, 1, 1).data
    return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255
  }

  /**
   * Which base palette a theme builds on, or `null` when it does not say.
   *
   * The shell switches its entire base palette from `body[data-ds-dark-theme]`,
   * so a theme that overrides alias tokens alone inherits the base of whichever
   * scheme the user last picked, and every token it does not override keeps that
   * scheme's colour — a light theme over a dark base leaves dark surfaces behind.
   * `setTheme` is what switches that attribute, so asking for the scheme is what
   * lets a partial palette come out coherent instead of half-applied.
   *
   * Only a theme with no dark set of its own needs this; one carrying a pair
   * leaves the preference alone. An explicit `/* dsh:color-scheme light *\/`
   * directive wins; otherwise the luma of `--dsw-alias-bg-base` decides. A colour
   * this cannot read yields `null`, and the caller then leaves the preference
   * where the user put it rather than guessing a scheme for it.
   * @param css - Stylesheet text.
   * @param tokens - The theme's light-palette token declarations.
   * @returns `'light'`, `'dark'`, or `null`.
   */
  function themeColorScheme(css, tokens) {
    const declared = /\/\*\s*dsh:color-scheme\s+(light|dark)\s*\*\//u.exec(css)
    if (declared !== null) return declared[1]
    const luma = resolveLuma(tokens.get('--dsw-alias-bg-base'))
    if (luma === null) return null
    return luma > 0.5 ? 'light' : 'dark'
  }

  /**
   * Split declarations in a CSS rule body while respecting quotes and parentheses.
   * @param body - Rule body text without enclosing braces.
   * @returns Array of declaration strings.
   */
  function parseDeclarations(body) {
    const decls = []
    let start = 0
    let inSingle = false
    let inDouble = false
    let parenDepth = 0

    for (let i = 0; i < body.length; i += 1) {
      const ch = body[i]
      if (ch === '\\' && (inSingle || inDouble)) {
        i += 1
        continue
      }
      if (ch === "'" && !inDouble) {
        inSingle = !inSingle
      } else if (ch === '"' && !inSingle) {
        inDouble = !inDouble
      } else if (!inSingle && !inDouble) {
        if (ch === '(') parenDepth += 1
        else if (ch === ')') parenDepth = Math.max(0, parenDepth - 1)
        else if (ch === ';' && parenDepth === 0) {
          const item = body.slice(start, i).trim()
          if (item !== '') decls.push(item)
          start = i + 1
        }
      }
    }
    const tail = body.slice(start).trim()
    if (tail !== '') decls.push(tail)
    return decls
  }

  /**
   * Adapt dark theme selectors to match DSH's body attribute.
   * @param selector - Raw CSS selector.
   * @returns Adapted selector targeting DSH's dark-theme attribute.
   */
  function adaptDarkSelector(selector) {
    return selector
      .replace(/:root\[data-theme=["']?dark["']?\]/gu, 'body[data-ds-dark-theme]')
      .replace(/html\[data-theme=["']?dark["']?\]/gu, 'body[data-ds-dark-theme]')
      .replace(/\[data-theme=["']?dark["']?\]/gu, '[data-ds-dark-theme]')
  }

  /**
   * Extract only non-token rules from a theme stylesheet.
   *
   * Custom properties (`--*`) are registered with the official theme runtime and
   * applied as inline properties on `document.body.style`. Leaving them in an
   * injected stylesheet would let root declarations shadow active dark/light mode
   * overrides. Only actual CSS rules (e.g. font-family, keyframes, layout adjustments)
   * reach the theme stylesheet.
   * @param css - Stylesheet text.
   * @returns Stylesheet containing only non-token rules.
   */
  function extractNonTokenRules(css) {
    const source = css.replace(/\/\*[\s\S]*?\*\//gu, '')

    function processBlock(input) {
      let result = ''
      let cursor = 0
      while (cursor < input.length) {
        const open = input.indexOf('{', cursor)
        if (open === -1) break
        const header = input.slice(cursor, open).trim()
        let depth = 1
        let pos = open + 1
        while (pos < input.length && depth > 0) {
          if (input[pos] === '{') depth += 1
          else if (input[pos] === '}') depth -= 1
          pos += 1
        }
        const body = input.slice(open + 1, pos - 1)
        cursor = pos

        if (!header) continue

        if (header.startsWith('@')) {
          const lower = header.toLowerCase()
          // @property registers a numeric progress value so a theme can transition it.
          if (lower.startsWith('@keyframes') || lower.startsWith('@font-face') || lower.startsWith('@counter-style') || lower.startsWith('@property')) {
            result += `${header} {\n${body.trim()}\n}\n`
          } else {
            const inner = processBlock(body)
            if (inner.trim() !== '') {
              result += `${header} {\n${inner.trim()}\n}\n`
            }
          }
        } else {
          const decls = parseDeclarations(body)
          const nonTokens = []
          for (const decl of decls) {
            const colon = decl.indexOf(':')
            if (colon === -1) continue
            const prop = decl.slice(0, colon).trim()
            const val = decl.slice(colon + 1).trim()
            // Palette variables ride the theme runtime; a component-scoped one is
            // a value that component animates, so it belongs in this sheet.
            if (!prop.startsWith('--') || !isPaletteScope(header)) {
              nonTokens.push(`  ${prop}: ${val};`)
            }
          }
          if (nonTokens.length > 0) {
            result += `${adaptDarkSelector(header)} {\n${nonTokens.join('\n')}\n}\n`
          }
        }
      }
      return result
    }

    return processBlock(source).trim()
  }

  /**
   * Disposer of the override layer currently stacked on the official runtime.
   *
   * A layer rather than a registered theme: a layer applies on top of whichever
   * theme is active and survives a preference change, so a settings transport
   * that lands after boot cannot silently undo it.
   */
  let releaseOverrides = () => {}

  /**
   * Serial number of the newest apply request.
   *
   * The layer is identified by one source, so a boot-time apply that is still
   * fetching must lose to a selection made while it was in flight.
   */
  let applySeq = 0

  /** Scheme a single-palette theme forced, or `null` when the theme adapts. */
  let appliedScheme = null

  /** Notified when the applied theme is dropped outside this card's own select. */
  const themeChangeListeners = new Set()

  /**
   * Drop a single-palette theme once the base palette moves to the other scheme.
   *
   * A pair theme adapts, so the appearance preference keeps deciding and this
   * leaves it alone. A single-palette theme cannot adapt: its layer carries one
   * set of values for both modes, so switching scheme keeps every token it
   * declares while the base palette flips, leaving a window split across the two.
   * Unloading it returns the whole window to the built-in palette instead.
   */
  function syncSelection() {
    if (appliedScheme === null) return
    if (ctx.theme.getTheme().active.colorScheme === appliedScheme) return
    // Deferred: releasing the layer publishes, and a nested publish lets the
    // remaining listeners of the outer emit apply its now-stale snapshot, which
    // still carries the theme's values. Let the current emit finish first.
    const scheme = appliedScheme
    queueMicrotask(() => {
      if (appliedScheme !== scheme) return
      releaseOverrides()
      appliedScheme = null
      writeSaved('')
      for (const listener of themeChangeListeners) listener('')
      // A chosen accent outlives the theme it was picked over.
      const accent = accentTokens(readAccent())
      if (Object.keys(accent).length > 0) releaseOverrides = ctx.theme.overrideTokens(THEME_ID_PREFIX, accent)
    })
  }
  ctx.on('theme/change', syncSelection)

  /**
   * Apply one theme, or clear back to the built-in palette.
   *
   * The tokens go to the official theme runtime as an override layer rather
   * than into a stylesheet, so the presenter applies them exactly as it applies
   * its own. `setTheme` still selects the base palette the theme asks for: the
   * override layer covers only the tokens the theme declares, and every token it
   * leaves alone would otherwise keep the colour of whichever scheme the user
   * last picked. Only the theme's non-token rules reach a stylesheet.
   * @param id - Theme id, or an empty string to clear.
   * @returns Whether the theme was applied.
   */
  async function applyTheme(id, accent = readAccent()) {
    const seq = ++applySeq
    const accentLayer = accentTokens(accent)
    if (id === '') {
      releaseOverrides()
      appliedScheme = null
      style.textContent = ''
      // An accent with no theme is the whole layer.
      if (Object.keys(accentLayer).length > 0) releaseOverrides = ctx.theme.overrideTokens(THEME_ID_PREFIX, accentLayer)
      return true
    }
    const response = await fetch(CSS_URL(id), { signal, cache: 'no-store' })
    if (!response.ok) return false
    const css = await response.text()
    if (seq !== applySeq) return false
    const { light, dark } = parseTokenDeclarations(css)
    // A token declared in one palette only still has to reach both, or it would
    // be undefined in the other — the API takes a pair for every token.
    const modes = {}
    for (const name of new Set([...light.keys(), ...dark.keys()])) {
      modes[name] = {
        light: light.get(name) ?? dark.get(name),
        dark: dark.get(name) ?? light.get(name),
      }
    }
    // Syntax-highlighting tokens default to the theme's label and code-block
    // tokens so untokenized runs and diffs inherit the active mode's colors.
    if (!modes['--shiki-foreground'] && modes['--dsw-alias-label-primary']) {
      modes['--shiki-foreground'] = {
        light: modes['--dsw-alias-label-primary'].light,
        dark: modes['--dsw-alias-label-primary'].dark,
      }
    }
    if (!modes['--shiki-background']) {
      const bg = modes['--dsw-alias-markdown-code-block'] ?? modes['--dsw-alias-bg-base']
      if (bg) {
        modes['--shiki-background'] = {
          light: bg.light,
          dark: bg.dark,
        }
      }
    }
    // The accent outranks the theme's own action colours, never its canvas.
    Object.assign(modes, accentLayer)
    // Keep the current layer and its rules while the replacement is loading.
    appliedScheme = null
    releaseOverrides()
    releaseOverrides = ctx.theme.overrideTokens(THEME_ID_PREFIX, modes)
    // A theme with a dark set of its own adapts, and the appearance preference
    // keeps deciding which set applies. A theme stating one palette states one
    // look, so the base palette has to follow it: every token it leaves alone
    // would otherwise keep the other scheme's colour. Assigned after `setTheme`,
    // whose `theme/change` must not see this as a pending drop. A theme whose
    // base colour cannot be read gets no scheme of its own, so the user's
    // preference stands rather than being moved on a guess.
    if (dark.size === 0 && light.size > 0) {
      const scheme = themeColorScheme(css, light)
      if (scheme !== null) {
        ctx.theme.setTheme(scheme)
        appliedScheme = scheme
      }
    }
    style.textContent = extractNonTokenRules(css)
    return true
  }

    // Read through the binding rather than handing out its value: the disposer is installed by the
    // first apply, long after this object is built, so a snapshot here would be the no-op it replaced.
    return { applyTheme, syncSelection, themeChangeListeners, releaseOverrides: () => releaseOverrides() }
  }
    }

    /** theme/selection.cjs */
    bodies["./theme/selection.cjs"        ] = function (module, exports, require) {
  /**
   * theme/selection.cjs — the selected theme id and its accent, as remembered
   * between sessions.
   */
  const { STORAGE_KEY, STORAGE_KEY_ACCENT } = require('../shared/keys.cjs')

  /** Read the persisted selection; an unreadable store means no selection. */
  function readSaved() {
    try {
      const value = window.localStorage.getItem(STORAGE_KEY)
      return typeof value === 'string' ? value : ''
    } catch {
      return ''
    }
  }

  /** Persist the selection; an unwritable store leaves the in-memory choice only. */
  function writeSaved(id) {
    try {
      if (id === '') window.localStorage.removeItem(STORAGE_KEY)
      else window.localStorage.setItem(STORAGE_KEY, id)
    } catch {
      // A blocked storage backend is a supported state for this row.
    }
  }

  /** Read the accent colour laid over the theme; empty means the theme's own. */
  function readAccent() {
    try {
      const value = window.localStorage.getItem(STORAGE_KEY_ACCENT)
      return typeof value === 'string' ? value : ''
    } catch {
      return ''
    }
  }

  /** Persist the accent; an unwritable store leaves the in-memory choice only. */
  function writeAccent(value) {
    try {
      if (value === '') window.localStorage.removeItem(STORAGE_KEY_ACCENT)
      else window.localStorage.setItem(STORAGE_KEY_ACCENT, value)
    } catch {
      // A blocked storage backend is a supported state for this row.
    }
  }

  module.exports = { readSaved, writeSaved, readAccent, writeAccent }
    }

    /** tray/hooks.cjs */
    bodies["./tray/hooks.cjs"             ] = function (module, exports, require) {
  /**
   * The renderer half of the runtime tray.
   *
   * The main process *pulls* instead of receiving pushed state: it calls the two globals
   * installed here, and each call reads the official stores at that moment. That removes
   * the whole push pipeline the previous design needed — no lease, no queue, no
   * heartbeat, and nothing that can go stale while the window is hidden.
   *
   * The switch itself lives in the Host half, because the Host is what patches the tray
   * at startup; this module only reads and writes it over the route.
   */
  const { buildTraySnapshot, trayWords } = require('./model.cjs')
  const { TRAY_URL } = require('../shared/endpoints.cjs')

  const EMPTY = { enabled: false, desktop: false, active: false, trays: 0, error: '', loading: true, failed: false }

  /**
   * Build the renderer side of the tray feature.
   * @param options - `fetchImpl` for the settings calls, replaced by the tests.
   * @returns The controller the settings row and the plugin wiring use.
   */
  function createTrayHooks({ fetchImpl } = {}) {
    let state = { ...EMPTY }
    const listeners = new Set()
    const publish = (patch) => {
      const next = { ...state, ...patch }
      if (Object.keys(next).every((key) => next[key] === state[key])) return
      state = next
      for (const listener of listeners) listener()
    }
    const request = async (method, body) => {
      const send = fetchImpl ?? globalThis.fetch
      if (typeof send !== 'function') throw new Error('this shell has no fetch')
      const response = await send(TRAY_URL, {
        method,
        cache: 'no-store',
        headers: body === undefined ? undefined : { 'content-type': 'application/json' },
        body: body === undefined ? undefined : JSON.stringify(body),
      })
      if (!response.ok) throw new Error(`HTTP ${response.status}`)
      return response.json()
    }
    const adopt = (payload) => publish({
      enabled: payload?.enabled === true,
      desktop: payload?.desktop === true,
      active: payload?.active === true,
      trays: Number(payload?.trays) || 0,
      error: typeof payload?.error === 'string' ? payload.error : '',
      loading: false,
      failed: false,
    })

    let installed = false
    return {
      getSnapshot: () => state,
      subscribe(listener) {
        listeners.add(listener)
        return () => listeners.delete(listener)
      },
      /** Read the switch and the patch state from the Host half. */
      async refresh() {
        try {
          adopt(await request('GET'))
        } catch (error) {
          publish({ loading: false, failed: true, error: error.message })
        }
      },
      /** Store the choice, then patch or unpatch the running Desktop. */
      async setEnabled(value) {
        publish({ loading: true, error: '' })
        try {
          adopt(await request('POST', { enabled: value === true }))
        } catch (error) {
          publish({ loading: false, failed: true, error: error.message })
        }
      },
      /**
       * Install the two globals the main process calls, and take them away on dispose.
       * @param scope - The injected client scope holding the official session stores.
       * @param presentation - Reads the current colours, language and wording.
       */
      bind(scope, presentation) {
        if (installed) return () => {}
        // The same module runs in shells that have no document at all (tests, the CLI
        // Host). Installing the hooks there is meaningless, and failing would take the
        // whole plugin down with it.
        const target = typeof window === 'object' && window !== null ? window : undefined
        if (target === undefined || scope === null || typeof scope !== 'object') return () => {}
        installed = true
        const ready = () => scope.connection.state.getSnapshot() === 'connected'
          && scope.sessions.list.getSnapshot().phase === 'ready'
          && scope.workspaces.list.getSnapshot().phase === 'ready'
        const snapshot = () => {
          try {
            if (!ready()) return null
            return JSON.stringify(buildTraySnapshot(
              scope.sessions.list.getSnapshot(),
              scope.uiSession.sessionStatus.getSnapshot(),
              scope.workspaces.list.getSnapshot(),
              presentation(),
            ))
          } catch {
            return null
          }
        }
        const act = (action) => {
          try {
            if (action?.type === 'newChat') {
              scope.uiWorkspace.startSession()
              return true
            }
            if (action?.type !== 'session' || typeof action.sessionId !== 'string') return false
            const fresh = buildTraySnapshot(
              scope.sessions.list.getSnapshot(),
              scope.uiSession.sessionStatus.getSnapshot(),
              scope.workspaces.list.getSnapshot(),
            )
            // The tray may show a session that has since gone; only a listed one is opened.
            if (![...fresh.unread, ...fresh.recent, ...fresh.more].some((row) => row.sessionId === action.sessionId)) return false
            scope.uiWorkspace.openSession(action.sessionId)
            return true
          } catch {
            return false
          }
        }
        try {
          target.__dctTraySnapshot = snapshot
          target.__dctTrayAction = act
        } catch {
          installed = false
          return () => {}
        }
        return () => {
          installed = false
          if (target.__dctTraySnapshot === snapshot) delete target.__dctTraySnapshot
          if (target.__dctTrayAction === act) delete target.__dctTrayAction
        }
      },
    }
  }

  /** Only presentation tokens cross processes; arbitrary CSS, paths and HTML never do. */
  function trayPresentation(ctx) {
    const style = getComputedStyle(document.documentElement)
    const colors = {}
    for (const [key, token] of [['background', 'bg-base'], ['foreground', 'label-primary'], ['muted', 'label-secondary'], ['accent', 'brand-primary'], ['border', 'border-base']]) colors[key] = style.getPropertyValue(`--dsw-alias-${token}`).trim()
    const locale = document.documentElement.lang.startsWith('en') ? 'en' : 'zh'
    return { colors, dark: ctx.theme.getTheme().active.colorScheme === 'dark', locale, words: trayWords(locale) }
  }

  module.exports = { createTrayHooks, trayPresentation }
    }

    /** tray/model.cjs */
    bodies["./tray/model.cjs"             ] = function (module, exports, require) {
  /** Tray grouping ported from Deeptop (MIT, Copyright 2026 Sparrived). */
  const compact = (value, cap) => typeof value === 'string' ? [...value.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim()].slice(0, cap).join('') : ''

  function buildTraySnapshot(list, statuses, workspaces, presentation = {}) {
    const archived = new Set(workspaces.archivedSessionIds || [])
    const titles = new Map()
    for (const workspace of workspaces.items || []) for (const id of workspace.sessionIds || []) {
      if (!titles.has(id)) titles.set(id, compact(workspace.title, 80))
    }
    const rows = [...new Set(list.ids || [])].map((id) => list.byId?.[id])
      .filter((row) => typeof row?.id === 'string' && row.id.length <= 256 && row.id && !/[\u0000-\u0020\u007f]/u.test(row.id) && !archived.has(row.id) && !row.blank && row.origin !== 'subagent')
      .sort((a, b) => (Number(b.updatedAt) || 0) - (Number(a.updatedAt) || 0) || a.id.localeCompare(b.id))
    const unreadIds = new Set(rows.filter((row) => {
      const status = statuses.get(row.id)
      return !(row.retainedBy?.mainView > 0) && (status?.pendingInteraction != null || status?.completionUnread === true)
    }).map((row) => row.id))
    const item = (row) => ({
      sessionId: row.id,
      title: compact(row.title, 160) || (presentation.locale === 'en' ? 'Untitled session' : '未命名会话'),
      context: titles.get(row.id) || compact(row.cwd?.replace(/[\\/]+$/u, '').split(/[\\/]/u).at(-1), 80),
      status: unreadIds.has(row.id) ? 'unread' : (statuses.get(row.id)?.running ?? row.running) ? 'running' : 'idle',
    })
    const unread = rows.filter((row) => unreadIds.has(row.id)).slice(0, 3).map(item)
    const recent = rows.filter((row) => !unreadIds.has(row.id)).slice(0, 4).map(item)
    const visible = new Set([...unread, ...recent].map((row) => row.sessionId))
    const more = rows.filter((row) => !visible.has(row.id)).slice(0, 12).map(item)
    return { ...presentation, unread, recent, more }
  }

  /** The wording the popup and the native menu use, in the shell's language. */
  function trayWords(locale) {
    return locale === 'en'
      ? { unread: 'Unread', recent: 'Recent', more: 'More', newChat: 'New chat', showMain: 'Open DeepSeek Harness', quit: 'Quit', back: 'Back', empty: 'No sessions', running: 'Running' }
      : { unread: '未读', recent: '最近', more: '更多', newChat: '新建会话', showMain: '打开 DeepSeek Harness', quit: '退出', back: '返回', empty: '没有会话', running: '运行中' }
  }

  module.exports = { buildTraySnapshot, trayWords }
    }

    /** tray/settings.cjs */
    bodies["./tray/settings.cjs"          ] = function (module, exports, require) {
  const React = require('react')
  const { h } = require('../shared/element.cjs')

  /** The switch is a Host setting because the Host is what patches the tray at startup. */
  function TrayRow({ t, controller }) {
    const state = React.useSyncExternalStore(controller.subscribe, controller.getSnapshot, controller.getSnapshot)
    React.useEffect(() => { controller.refresh() }, [controller])
    const status = !state.desktop
      ? 'trayUnavailable'
      : state.active
        ? 'trayConnected'
        : state.enabled
          ? 'trayWaiting'
          : 'trayDisabled'
    return h('section', { className: 'dct-card', 'data-card': 'desktop-tray' },
      h('div', { className: 'dct-card-header' },
        h('div', { className: 'dct-card-title' }, t('trayTitle')),
        h('div', { className: 'dct-card-desc' }, t('trayDescription'))),
      h('div', { className: 'dct-card-body' },
        h('label', { className: 'dct-field' },
          h('input', {
            type: 'checkbox',
            checked: state.enabled,
            disabled: state.loading || !state.desktop,
            onChange: (event) => controller.setEnabled(event.target.checked),
          }),
          ' ', t('trayEnable')),
        h('p', { role: 'status' }, state.loading ? t('trayChecking') : t(status)),
        state.error ? h('p', { className: 'dct-error', role: 'alert' }, state.error) : null))
  }

  module.exports = { TrayRow }
    }

    /** update/client.cjs */
    bodies["./update/client.cjs"          ] = function (module, exports, require) {
  /**
   * update/client.cjs — the update snapshot: one shared check, its cache and the two actions.
   */
  const { UPDATE_APPLY_URL, UPDATE_CHECK_URL, UPDATE_URL } = require('../shared/endpoints.cjs')
  const React = require('react')

  /**
   * Which sentence an upload failure deserves.
   *
   * A 404 or a 405 is not about the picture at all: it means the Host serving this page
   * has no such route, which is what a plugin updated in place looks like until DSH
   * restarts. The bundle is read from disk on each request, so a refresh picks up a new
   * panel, while the Host half — imported once at boot — stays as it was. Blaming the
   * picture there sends the user off to try other files for no reason.
   * @param error - Whatever the upload threw.
   * @returns The locale key to show, and the status to show beside the generic one.
   */
  function importFailureFor(error) {
    const status = error && typeof error === 'object' ? error.status : undefined
    if (status === 404 || status === 405) return { key: 'bgImportStale' }
    if (status === 413) return { key: 'bgImportTooLarge' }
    if (status === 415) return { key: 'bgImportUnsupported' }
    return { key: 'bgImportFailed', status }
  }

  /**
   * The sentence an upload failure shows, or `null` while nothing has failed.
   *
   * The status is appended only to the generic sentence: where the picture's own
   * reason is not known, the status is the only clue there is.
   * @param t - Locale lookup.
   * @param failure - What `importFailureFor` returned, or `null`.
   * @returns The text to show, or `null` to fall back to the row's usual hint.
   */
  function importMessage(t, failure) {
    if (failure === null) return null
    const suffix = failure.status === undefined ? '' : ` (HTTP ${failure.status})`
    return t(failure.key) + suffix
  }

  /*
   * Update state, shared by the two places that show it: this card's own row and
   * the entry contributed to the plugin manager's page. The Host caches its check,
   * so both surfaces read one request instead of racing two.
   */
  /** This package's name, which the detail-page subject is matched against. */
  const PLUGIN_PACKAGE = 'dsh-custom-theme'

  /** Latest snapshot: `phase` is `idle`, `loading`, `applying` or `failed`. */
  let updateSnapshot = { phase: 'idle', state: null, reason: '', result: null }
  const updateListeners = new Set()

  /** Publish a snapshot to every mounted surface. */
  function publishUpdate(next) {
    updateSnapshot = next
    for (const listener of updateListeners) listener(next)
  }

  /** The current snapshot without subscribing, for a mount that just needs it. */
  function readUpdate() {
    return updateSnapshot
  }

  /** The in-flight load, so two surfaces mounting together ask the Host once. */
  let updateLoad = null

  /**
   * Load the Host's update state.
   * @param options - `force` asks the Host to query the registries again rather
   *   than answer from its cache.
   */
  function loadUpdate({ force = false } = {}) {
    if (updateLoad !== null) return updateLoad
    const promise = (async () => {
      publishUpdate({ ...updateSnapshot, phase: 'loading', reason: '' })
      try {
        const response = force
          ? await fetch(UPDATE_CHECK_URL, { method: 'POST', cache: 'no-store' })
          : await fetch(UPDATE_URL, { cache: 'no-store' })
        if (!response.ok) throw new Error(`HTTP ${response.status}`)
        publishUpdate({ phase: 'idle', state: await response.json(), reason: '', result: null })
      } catch (error) {
        publishUpdate({ ...updateSnapshot, phase: 'failed', reason: error.message })
      }
    })()
    updateLoad = promise
    const clear = () => { if (updateLoad === promise) updateLoad = null }
    promise.then(clear, clear)
    return promise
  }

  /** Install the release the last check resolved, then re-read what the Host reports. */
  async function applyUpdateNow() {
    publishUpdate({ ...updateSnapshot, phase: 'applying', reason: '' })
    try {
      const response = await fetch(UPDATE_APPLY_URL, { method: 'POST', cache: 'no-store' })
      if (!response.ok) throw new Error(`HTTP ${response.status}`)
      const result = await response.json()
      if (result.status !== 'ok') {
        publishUpdate({ ...updateSnapshot, phase: 'failed', reason: result.reason ?? '' })
        return
      }
      // The Host now reports a pending restart in place of the same upgrade.
      await loadUpdate()
      publishUpdate({ ...readUpdate(), result })
    } catch (error) {
      publishUpdate({ ...updateSnapshot, phase: 'failed', reason: error.message })
    }
  }

  /** Subscribe to the shared snapshot, loading it once per page. */
  function useUpdate() {
    const [snapshot, setSnapshot] = React.useState(readUpdate)
    React.useEffect(() => {
      updateListeners.add(setSnapshot)
      setSnapshot(readUpdate())
      // A failed load leaves no state behind, so reopening a surface retries it.
      if (readUpdate().state === null) loadUpdate()
      return () => { updateListeners.delete(setSnapshot) }
    }, [])
    return snapshot
  }

  module.exports = { importFailureFor, importMessage, PLUGIN_PACKAGE, publishUpdate, readUpdate, loadUpdate, applyUpdateNow, useUpdate }
    }

    /** update/rows.cjs */
    bodies["./update/rows.cjs"            ] = function (module, exports, require) {
  /**
   * update/rows.cjs — the update rows on the plugin manager's page, and the hint under them.
   */
  const { PLUGIN_PACKAGE, applyUpdateNow, loadUpdate, useUpdate } = require('./client.cjs')
  const { h } = require('../shared/element.cjs')

  /**
   * The line of state text under the update controls.
   * @param snapshot - The shared snapshot.
   * @param t - Translate function for this plugin's namespace.
   * @returns One sentence describing what the Host reported.
   */
  function updateText(snapshot, t) {
    const state = snapshot.state
    // A failure outranks the state text: the state still describes the release it
    // found, so repeating that here would hide why the upgrade did not happen.
    if (snapshot.phase === 'failed') return `${t('updateFailed')}: ${snapshot.reason}`
    if (state === null) return t('updateChecking')
    // A finished upgrade outranks everything else the state could say: the files
    // are in place, and only a restart is left.
    if (state.pendingRestart !== undefined && state.pendingRestart !== null) {
      return `${t('updateRestart')} (${state.pendingRestart})`
    }
    if (state.status === 'unavailable') return t('updateUnavailable')
    if (state.status !== 'ok') return `${t('updateFailed')}: ${state.reason ?? ''}`
    if (state.updateAvailable === true) return `${t('updateLatest')} ${state.latest}`
    return `${t('updateUpToDate')} (${state.current})`
  }

  function canUpgrade(snapshot) {
    const state = snapshot.state
    return state !== null
      && state.status === 'ok'
      && state.updateAvailable === true
      && (state.pendingRestart === undefined || state.pendingRestart === null)
  }

  /**
   * The update controls, rendered as a row on this card and as a section on the
   * plugin manager's page for this bundle.
   * @param props - `t`; `as`, the element and class the controls sit in; and
   *   `primary`, which drops the upgrade button where the page's own actions area
   *   already carries it, so the same button is never drawn twice on one page.
   */
  function UpdateRow({ t, as = 'row', primary = true }) {
    const snapshot = useUpdate()
    const busy = snapshot.phase === 'loading' || snapshot.phase === 'applying'
    const controls = [
      primary && canUpgrade(snapshot) ? h('button', {
        key: 'upgrade',
        type: 'button',
        className: 'dct-button dct-upgrade',
        disabled: busy,
        onClick: () => { applyUpdateNow() },
      }, snapshot.phase === 'applying' ? t('updateUpgrading') : `${t('updateUpgrade')} ${snapshot.state.latest}`) : null,
      h('button', {
        key: 'check',
        type: 'button',
        className: 'dct-button dct-check-update',
        disabled: busy,
        onClick: () => { loadUpdate({ force: true }) },
      }, snapshot.phase === 'loading' ? t('updateChecking') : t('updateCheck')),
    ]
    const body = [
      h('div', { key: 'text', className: 'dct-text' },
        h('div', { className: 'dct-title' }, t('updateTitle')),
        h('div', { className: 'dct-hint' }, updateText(snapshot, t))),
      h('div', { key: 'control', className: 'dct-control' }, controls),
    ]
    return as === 'section'
      ? h('section', { className: 'dct-update-section' }, body)
      : h('div', { className: 'dct-row dct-update-row' }, body)
  }

  /** Whether a detail-page subject is this plugin's own bundle. */
  function isOwnBundle(subject) {
    return subject !== null && subject !== undefined
      && subject.kind === 'bundle'
      && subject.pkg !== undefined
      && subject.pkg.name === PLUGIN_PACKAGE
  }

  /**
   * The badge beside the plugin's title, drawn only when a newer release exists.
   * Every other subject renders nothing, which is what the slot expects.
   */
  function PluginUpdateBadge({ subject, t }) {
    const snapshot = useUpdate()
    if (!isOwnBundle(subject)) return null
    if (!canUpgrade(snapshot)) return null
    return h('span', { className: 'dct-update-badge' }, `${t('updateBadge')} ${snapshot.state.latest}`)
  }

  /**
   * The upgrade button in the plugin page's own actions area, beside its enable
   * switch and uninstall. Drawn only for this bundle and only when a newer release
   * exists, so every other plugin's page is left exactly as the shell built it.
   */
  function PluginUpdateAction({ subject, t }) {
    const snapshot = useUpdate()
    if (!isOwnBundle(subject)) return null
    if (!canUpgrade(snapshot)) return null
    const busy = snapshot.phase === 'loading' || snapshot.phase === 'applying'
    return h('button', {
      type: 'button',
      className: 'dct-button dct-upgrade',
      disabled: busy,
      onClick: () => { applyUpdateNow() },
    }, snapshot.phase === 'applying' ? t('updateUpgrading') : `${t('updateUpgrade')} ${snapshot.state.latest}`)
  }

  /** The update section under the plugin page's own content. */
  function PluginUpdateSection({ subject, t }) {
    if (!isOwnBundle(subject)) return null
    return h(UpdateRow, { t, as: 'section', primary: false })
  }

  module.exports = { updateText, canUpgrade, UpdateRow, isOwnBundle, PluginUpdateBadge, PluginUpdateAction, PluginUpdateSection }
    }

    /** working/constants.cjs */
    bodies["./working/constants.cjs"      ] = function (module, exports, require) {
  /**
   * working/constants.cjs — the working-text model: effects, intervals, shimmer styles and colours.
   */
  const WORKING_KEY = 'dsh-custom-theme.working'
  /** Caps the official indicator accepts: at most 12 phrases of 120 characters. */
  const WORKING_MAX_TEXTS = 12
  const WORKING_MAX_LENGTH = 120
  /** Rotation intervals offered, in ms. */
  const WORKING_INTERVALS = [1200, 1800, 2400, 3000, 4000, 6000, 8000, 10000]
  const WORKING_INTERVAL_DEFAULT = 2400
  /**
   * The text effects, ported from Deeptop's running indicator.
   *
   * `official` is this plugin's own addition and its default: nothing is injected, so
   * the shell keeps drawing and animating its label exactly as it ships. The rest are
   * Deeptop's, in its order, minus the two — 呼吸 and 发光 — that its look could not be
   * given without filling the glyphs.
   */
  const WORKING_EFFECTS = ['official', 'shimmer', 'none', 'hidden']
  /** The locale key naming each effect, in the order the select offers them. */
  const WORKING_EFFECT_LABELS = {
    official: 'workEffectOfficial',
    shimmer: 'workEffectShimmer',
    none: 'workEffectNone',
    hidden: 'workEffectHidden',
  }
  /**
   * The two ways the shimmer's band is coloured.
   *
   * `matte` is the official look: one flat tint sweeping the label. `rainbow` keeps
   * Deeptop's spectrum, but inside that band rather than over the whole label.
   */
  const WORKING_SHIMMER_STYLES = ['matte', 'rainbow']
  /** The locale key naming each shimmer style. */
  const WORKING_SHIMMER_LABELS = { matte: 'workShimmerMatte', rainbow: 'workShimmerRainbow' }
  const WORKING_EFFECT_DEFAULT = 'official'
  const WORKING_SHIMMER_DEFAULT = 'matte'
  /**
   * Where the label's wording comes from.
   *
   * `reasoning` draws the model's own clause out of the reasoning it is streaming
   * (`working/feed.cjs`) and falls back to the rotation below whenever the model says
   * nothing of the kind — every turn whose reasoning is written in Chinese, for one,
   * since only an English progressive clause is read. `phrases` keeps the rotation
   * alone, for a reader who would rather read their own words than the model's.
   */
  const WORKING_SOURCES = ['reasoning', 'phrases']
  const WORKING_SOURCE_DEFAULT = 'reasoning'
  /** The locale key naming each source, in the order the control offers them. */
  const WORKING_SOURCE_LABELS = { reasoning: 'workSourceReasoning', phrases: 'workSourcePhrases' }
  /** Deeptop's own default colours, which its effect rules are written around. */
  const WORKING_COLOR_DEFAULT = '#4176e6'
  const WORKING_SWEEP_DEFAULT = '#5ee0ff'
  /** The only colour shape accepted, because it is the only one a picker reports. */
  const WORKING_HEX = /^#[0-9a-f]{6}$/i

  /** Normalize a phrase list to the shape the official indicator accepts. */
  function normalizeWorkingTexts(value) {
    return (Array.isArray(value) ? value : [])
      .filter((item) => typeof item === 'string')
      .map((item) => item.trim().slice(0, WORKING_MAX_LENGTH))
      .filter(Boolean)
      .slice(0, WORKING_MAX_TEXTS)
  }

  /** Read one stored colour, or the fallback when it is missing or is not a colour. */
  function readWorkingColor(value, fallback) {
    return typeof value === 'string' && WORKING_HEX.test(value) ? value.toLowerCase() : fallback
  }

  /** Read the saved working-indicator choices. */
  function readSavedWorking() {
    let raw = {}
    try {
      const parsed = JSON.parse(localStorage.getItem(WORKING_KEY) ?? '{}')
      if (parsed !== null && typeof parsed === 'object') raw = parsed
    } catch {
      // A corrupt entry falls back to the official label.
    }
    const interval = Number(raw.interval)
    return {
      texts: normalizeWorkingTexts(raw.texts),
      source: WORKING_SOURCES.includes(raw.source) ? raw.source : WORKING_SOURCE_DEFAULT,
      interval: WORKING_INTERVALS.includes(interval) ? interval : WORKING_INTERVAL_DEFAULT,
      // An unknown effect or shimmer is dropped rather than passed on: both end up in
      // a stylesheet, and only the listed ones have rules that reach it.
      effect: WORKING_EFFECTS.includes(raw.effect) ? raw.effect : WORKING_EFFECT_DEFAULT,
      shimmer: WORKING_SHIMMER_STYLES.includes(raw.shimmer) ? raw.shimmer : WORKING_SHIMMER_DEFAULT,
      color: readWorkingColor(raw.color, WORKING_COLOR_DEFAULT),
      sweep: readWorkingColor(raw.sweep, WORKING_SWEEP_DEFAULT),
    }
  }
  /**
   * Keys whose text is the running indicator's own wording.
   *
   * `chat.deepDivingFor` is what a live turn draws — 「深度求索中，用时 13秒 ···」 —
   * and `chat.deepDiving` is its parameter-free sibling: the wording the row shows
   * before its clock has a start time, and the one the visually hidden status span
   * reads out. Both live in the shell's `chat` namespace.
   */
  const RUNNING_LABEL_KEY = /\.deepDiving(?:For)?$/

  /**
   * How long a gap between label reads means the turn ended, in ms.
   *
   * The shell re-reads the label on its own one-second clock while a turn runs, so
   * a wider gap can only mean the label stopped being drawn.
   */
  const PHRASE_STREAK_GAP = 2500

  /**
   * The running bar, and this page's own sample of it.
   *
   * Both carry the two declarations an effect is made of: the label's own colour, and
   * the colour of the band that sweeps it. The sample reads the same token the shell's
   * band does, so one rule dresses both.
   */
  const WORKING_BAR = '[data-chat-running], .dct-work-preview'
  /**
   * The band the shell sweeps the label with.
   *
   * The shipped build draws it as a decorative copy of the text — an `aria-hidden` span
   * inside the label, masked to a soft travelling band and driven by two animations —
   * and an older one marks the label `data-text-shimmer` instead. The sample carries its
   * own copy of that structure. This is what `none` switches off, because a still label
   * with a band still gliding over it is not still.
   */
  const WORKING_BAND = '[data-chat-running] [data-shimmer] > span[aria-hidden="true"], '
    + '[data-chat-running] [data-text-shimmer] > span[aria-hidden="true"], '
    + '.dct-work-effect .dct-work-sweep'
  /**
   * The text inside that band.
   *
   * A spectrum cannot be expressed as one colour, so the rainbow style fills the band's
   * own copy of the glyphs with it rather than tinting them through the token. It is
   * still only visible through the band's mask, which is what keeps the look matte: the
   * label underneath keeps its solid colour.
   */
  const WORKING_BAND_TEXT = '[data-chat-running] [data-shimmer] > span[aria-hidden="true"] [data-shimmer-text], '
    + '[data-chat-running] [data-text-shimmer] > span[aria-hidden="true"] [data-shimmer-text], '
    + '.dct-work-effect .dct-work-sweep-text'
  /** Deeptop's spectrum, which its 七彩光 sweep travels. */
  const WORKING_SPECTRUM = 'linear-gradient(100deg, #ff5a5a 0%, #ffb03a 7%, #ffe95a 14%, #4ade80 21%, #38bdf8 28%, #818cf8 35%, #e879f9 42%, #ff5a5a 50%, #ffb03a 57%, #ffe95a 64%, #4ade80 71%, #38bdf8 78%, #818cf8 85%, #e879f9 92%, #ff5a5a 100%)'

  /**
   * The stylesheet that gives the running label its chosen effect.
   *
   * The shimmer here is the official mechanic rather than Deeptop's: the glyphs keep one
   * solid colour and a soft masked band glides over them, which is what reads as matte.
   * Deeptop filled the glyphs themselves with a travelling gradient, and that is what
   * made its look glossier than the shell's own — so the band is the only thing that
   * takes a colour, through the very token the shell paints its own sweep with. Every
   * rule is `!important`, because the shell's own label rules are already in the
   * document and this sheet is injected after them rather than instead of them.
   * @param working - Normalized working-indicator choices.
   * @returns The stylesheet text, empty while the shipped look is the choice.
   */
  function workingEffectCss(working) {
    if (working.effect === 'official') return ''
    // `hidden` is about the bar as a whole and needs no rule on the label itself; its
    // text is still announced, because the span carrying the announcement is kept.
    if (working.effect === 'hidden') {
      return `[data-chat-running] > :not([role="status"]) { display: none !important; }\n`
    }
    const rules = [
      // The label's colour, and the band's: the shell paints its sweep with
      // `--dsw-alias-label-shimmer`, and the sample's own band reads that token too.
      `${WORKING_BAR} { color: ${working.color} !important; --dsw-alias-label-shimmer: ${working.sweep} !important; }`,
    ]
    if (working.effect === 'shimmer') {
      // No `prefers-reduced-motion` rule is needed: the shell stops its own band for
      // that preference, and the band is the whole animation here.
      if (working.shimmer === 'rainbow') {
        rules.push(
          `${WORKING_BAND_TEXT} {`
          + ` background-image: ${WORKING_SPECTRUM} !important;`
          // One tile across the band's own copy of the text. The shell's mask and its
          // two animations already travel; a gradient travelling a second time inside a
          // moving window would leave the colour standing still.
          + ' background-repeat: no-repeat !important;'
          + ' background-size: 100% 100% !important;'
          + ' background-clip: text !important;'
          + ' -webkit-background-clip: text !important;'
          + ' -webkit-text-fill-color: transparent !important; }',
        )
      }
    } else {
      // Static: the label keeps its colour and the band stops being drawn at all.
      rules.push(`${WORKING_BAND} { display: none !important; }`)
    }
    return `${rules.join('\n')}\n`
  }

  module.exports = { WORKING_KEY, WORKING_MAX_TEXTS, WORKING_MAX_LENGTH, WORKING_INTERVALS, WORKING_INTERVAL_DEFAULT, WORKING_EFFECTS, WORKING_EFFECT_LABELS, WORKING_SHIMMER_STYLES, WORKING_SHIMMER_LABELS, WORKING_EFFECT_DEFAULT, WORKING_SHIMMER_DEFAULT, WORKING_SOURCES, WORKING_SOURCE_DEFAULT, WORKING_SOURCE_LABELS, WORKING_COLOR_DEFAULT, WORKING_SWEEP_DEFAULT, WORKING_HEX, normalizeWorkingTexts, readWorkingColor, readSavedWorking, RUNNING_LABEL_KEY, PHRASE_STREAK_GAP, WORKING_BAR, WORKING_BAND, WORKING_BAND_TEXT, WORKING_SPECTRUM, workingEffectCss }
    }

    /** working/feed.cjs */
    bodies["./working/feed.cjs"           ] = function (module, exports, require) {
  /**
   * working/feed.cjs — what the model is doing, read off the shell's own chat view.
   *
   * The label the shell draws while a turn runs is built from one wording, and this
   * plugin rewords it (see `label.cjs`). The wording this module supplies is not a
   * phrasing of ours: it is the model's own clause, taken from the reasoning it is
   * streaming right now, which is what `phrase.cjs` reads out of a reasoning tail.
   *
   * Where the tail comes from: the shell's live chat view, the same snapshot its own
   * transcript renders — `uiConversation.binding(session).target('chat')`, whose
   * timeline holds the session's turns, each turn's steps, and each running step's
   * newest block with the text it has streamed so far. Both services are read through
   * `ctx.get`, never injected: a shell without them (or with the chat view unmounted,
   * on the settings page for instance) is not an error here, it is simply a label that
   * keeps the reader's own phrases.
   *
   * Nothing is subscribed to and no timer is kept: the label is re-read by the shell
   * once a second while a turn runs, and this module answers out of the snapshot at
   * that moment. That keeps its lifetime equal to the label's own, with no observer to
   * hand back when a turn ends.
   */

  const { activityPhrase } = require('./phrase.cjs')

  module.exports = function createWorkingFeed(deps) {
    const { ctx } = deps

    /**
     * One of the shell's client services, or undefined where this build has none.
     * @param name - Service key.
     * @returns The service, or undefined.
     */
    function service(name) {
      if (ctx === null || typeof ctx !== 'object' || typeof ctx.get !== 'function') return undefined
      try {
        return ctx.get(name)
      } catch {
        // A service that throws while being resolved is as good as an absent one: the
        // label falls back to the reader's phrases instead of taking the page down.
        return undefined
      }
    }

    /**
     * The session the shell is showing, as `uiSession` publishes it.
     * @returns The session id, or null on the home page.
     */
    function currentSession() {
      const key = service('uiSession')?.current?.value?.key
      return typeof key === 'string' && key !== '' ? key : null
    }

    /**
     * One session's chat snapshot, while the shell has that chat view built.
     * @param sessionId - Session id from {@link currentSession}.
     * @returns The snapshot, or null.
     */
    function chatSnapshot(sessionId) {
      const conversation = service('uiConversation')
      if (conversation === null || typeof conversation !== 'object' || typeof conversation.binding !== 'function') return null
      try {
        const target = conversation.binding(sessionId)?.target?.('chat')
        if (target === null || typeof target !== 'object' || typeof target.getSnapshot !== 'function') return null
        const snapshot = target.getSnapshot()
        return snapshot === null || typeof snapshot !== 'object' ? null : snapshot
      } catch {
        return null
      }
    }

    /**
     * The reasoning text of the step that is streaming, or null.
     *
     * Only an open turn counts — a closed one has nothing to narrate — and only while
     * the newest block of its newest step is the reasoning itself: once the model starts
     * writing its answer, or calls a tool, the clause it reasoned to is no longer what
     * the turn is doing.
     * @param snapshot - One chat snapshot.
     * @returns The reasoning text so far, or null.
     */
    function reasoningTail(snapshot) {
      const timeline = snapshot?.timeline
      const order = timeline?.turnOrder
      if (!Array.isArray(order) || order.length === 0) return null
      const turn = timeline?.turns?.get?.(order[order.length - 1])
      if (turn === null || typeof turn !== 'object' || turn.status !== 'open') return null
      const steps = turn.steps
      if (!Array.isArray(steps) || steps.length === 0) return null
      const step = steps[steps.length - 1]
      const assistant = step?.data?.get?.('assistant-step')
      if (assistant === null || typeof assistant !== 'object' || assistant.status !== 'running') return null
      const blocks = assistant.blocks
      if (!Array.isArray(blocks) || blocks.length === 0) return null
      const newest = blocks[blocks.length - 1]
      if (newest === null || typeof newest !== 'object' || newest.kind !== 'reasoning') return null
      return typeof newest.text === 'string' ? newest.text : null
    }

    /**
     * The clause to draw on the label right now, or null where the model's own words
     * say nothing the label can carry.
     * @returns The clause, without a trailing stop, or null.
     */
    function phrase() {
      const sessionId = currentSession()
      if (sessionId === null) return null
      const tail = reasoningTail(chatSnapshot(sessionId))
      if (tail === null) return null
      try {
        return activityPhrase(tail)
      } catch {
        // The label is drawn on the shell's own render pass: a reading that throws here
        // would take the row with it, so it is answered as "no clause" instead.
        return null
      }
    }

    return { phrase }
  }
    }

    /** working/index.cjs */
    bodies["./working/index.cjs"          ] = function (module, exports, require) {
  /**
   * working/index.cjs — the running phrase: rotation, streak resets and the settings behind them.
   */

  module.exports = function (deps) {
    const { ctx, feed } = deps

    const { PHRASE_STREAK_GAP, WORKING_KEY, normalizeWorkingTexts, readSavedWorking } = require('./constants.cjs')

  let workingSettings = readSavedWorking()
  /** Set by `apply` to re-point the running label as phrases come and go. */
  let runningLabelSync = null

  /** Persist the working-indicator choices and re-point the running label. */
  function setWorkingSettings(next) {
    // Normalize on the way in, so what is written is what the reader would have
    // accepted anyway: an emptied box stores no phrases rather than one empty one.
    localStorage.setItem(WORKING_KEY, JSON.stringify({
      texts: normalizeWorkingTexts(next.texts),
      source: next.source,
      interval: next.interval,
      effect: next.effect,
      shimmer: next.shimmer,
      color: next.color,
      sweep: next.sweep,
    }))
    // Re-read rather than trust the caller, so the stored and live values share
    // one normalization path and cannot drift apart.
    workingSettings = readSavedWorking()
    if (runningLabelSync !== null) runningLabelSync()
  }

  /** Wall clock of the first read of the current label streak. */
  let phraseStreakStart = 0
  /** Wall clock of the most recent read. */
  let phraseLastRead = 0
  /** Wall clock the cached phrase belongs to, and the phrase itself. */
  let phraseAt = 0
  let phraseText = ''
  /**
   * The rotation's own answer: the configured phrases, one per interval, with the streak
   * the shell's one-second clock reads them on.
   * @param now - Wall clock of this read.
   * @returns The phrase to draw, or '' when the reader keeps the shell's wording.
   */
  function rotatedPhrase(now) {
    const texts = workingSettings.texts
    if (texts.length === 0) return ''
    if (now - phraseLastRead > PHRASE_STREAK_GAP) phraseStreakStart = now
    phraseLastRead = now
    return texts.length === 1
      ? texts[0]
      : texts[Math.floor((now - phraseStreakStart) / workingSettings.interval) % texts.length]
  }

  /**
   * The wording the running label is drawn with.
   *
   * The model's own clause wins while it has one, because a turn that narrates its work
   * says more than a rotation can; the reader's phrases are what stands under it, and
   * what draws on its own while `source` is `phrases`. The rotation's clock is left
   * alone while a clause shows, so the list resumes where it would have without one.
   * @returns The label's wording, or '' for the shell's own.
   */
  function currentPhrase() {
    const now = Date.now()
    // One render reads the label twice — the row and the announcement that mirrors
    // it — so the millisecond they share resolves to one phrase.
    if (now === phraseAt) return phraseText
    phraseAt = now
    const clause = workingSettings.source === 'reasoning' && feed !== null && feed !== undefined
      ? feed.phrase()
      : ''
    phraseText = typeof clause === 'string' && clause !== '' ? clause : rotatedPhrase(now)
    return phraseText
  }

  /**
   * Point the running label's own rewrite at the seat that keeps it in step with
   * the phrase the indicator is about to draw.
   * @param sync - Called after every settings change.
   */
  function setRunningLabelSync(sync) {
    runningLabelSync = sync
  }

  /** The choices in force, re-read on every settings change. */
  function settings() {
    return workingSettings
  }

    // The settings in force are read through `settings()`: they are replaced on every settings
    // change, so handing the value out here would freeze the choices the module booted with.
    return {
      setWorkingSettings,
      setRunningLabelSync,
      currentPhrase,
      settings,
    }
  }
    }

    /** working/label.cjs */
    bodies["./working/label.cjs"          ] = function (module, exports, require) {
  /**
   * working/label.cjs — the shell's own running label, reworded through its locale lookup.
   */

  module.exports = function (deps) {
    const { ctx, currentPhrase } = deps

    const { RUNNING_LABEL_KEY } = require('./constants.cjs')

  /**
   * Reword the running label through the shell's own lookup.
   *
   * The label cannot be replaced at a seat of its own: the shell draws that row
   * inside its Chat view and registers no slot for it, and `ctx.locale.register`
   * throws for a namespace and locale pair that already exist. Every bound `t`
   * dispatches through `translate` though, so replacing that one method reaches the
   * wording itself and leaves everything around it — the whale-tail glyph, the
   * shimmer, the row's layout, the elapsed time the shell interpolates and the
   * announcement that mirrors the label — exactly as shipped.
   * @param locale - The shell's locale service.
   * @returns A detach function, or null when the service exposes no `translate`.
   */
  function installRunningLabel(locale) {
    const original = locale?.translate
    if (typeof original !== 'function') return null
    /** Whether the service already carried its own `translate`, rather than a prototype one. */
    const own = Object.prototype.hasOwnProperty.call(locale, 'translate')
    /**
     * Shipped parameter-free wording, remembered per namespace as it is read.
     *
     * One shell keys its clock template `chat.deepDivingFor` beside
     * `chat.deepDiving`; another keys the same pair `message.turnProcess.*` with no
     * parameter-free sibling at all. Remembering the wording whenever it is read
     * rewords either build, and only ever costs the first read of a render.
     */
    const bareWording = new Map()
    /**
     * The shell's own lookup, with the running wording swapped.
     * @param ns - dictionary namespace.
     * @param key - dictionary key.
     * @param params - placeholder values, when the caller passes any.
     * @returns The shipped text everywhere but the running label.
     */
    const patched = function (ns, key, params) {
      const text = original.call(this, ns, key, params)
      if (typeof key !== 'string' || !RUNNING_LABEL_KEY.test(key)) return text
      const phrase = currentPhrase()
      if (phrase === '') return text
      if (!key.endsWith('For')) {
        bareWording.set(ns, text)
        return phrase
      }
      // The elapsed-time template reads `〈wording〉，用时 {duration} ···`, so only the
      // wording is swapped: whatever the shell puts after it — the clock it passes
      // in, the separators, the trailing marks — is kept as it is.
      const plain = key.slice(0, -'For'.length)
      const sibling = original.call(this, ns, plain)
      const wording = sibling !== plain ? sibling : bareWording.get(ns) ?? ''
      return wording !== '' && text.startsWith(wording) ? phrase + text.slice(wording.length) : text
    }
    try {
      // The service is a plain instance in the shipped shell; a composition that
      // refuses an own property still exposes the same method on its prototype.
      locale.translate = patched
      if (locale.translate === patched) {
        return () => { if (own) locale.translate = original; else delete locale.translate }
      }
      const prototype = Object.getPrototypeOf(locale)
      prototype.translate = patched
      return () => { prototype.translate = original }
    } catch {
      // A frozen or exotic service is a supported failure: the label stays as shipped.
      return null
    }
  }

    return { installRunningLabel }
  }
    }

    /** working/phrase.cjs */
    bodies["./working/phrase.cjs"         ] = function (module, exports, require) {
  /**
   * working/phrase.cjs — the model's own clause, read out of the tail of its reasoning.
   *
   * Ported from `dsh-claude-style`'s `packages/client/src/shared/activity-phrase.ts`
   * (MIT, © Nwflower), which credits `dsh-chat-ux` (MIT) for the same reading. The rule
   * it encodes is narrow on purpose: the only sentence shape taken is an English
   * present or perfect progressive clause — "I'm checking the row", "I have been
   * checking it" — because that is the shape a model writes when it narrates what it is
   * doing. A plan, a conclusion, a negation, or a quotation of something it merely read
   * yields nothing, and the label keeps the reader's own phrase list.
   *
   * Kept free of the document, of React and of every service: `activityPhrase` is a
   * string in, a string or null out, which is what makes the reading testable without a
   * live turn. `working/feed.cjs` is what finds the reasoning text to hand it.
   */

  /** How much of the reasoning's tail one scan reads, in characters. */
  const PHRASE_TAIL_CHARS = 800

  /** A sentence has ended once it ends with one of these, closing marks aside. */
  const SENTENCE_MARKS = /[.!?\u2026\u3002\uff01\uff1f]+$/
  /** What may follow a sentence's end: whitespace, a closing quote or bracket. */
  const CLOSERS = /[\s"'\u201d\u2019\u300d\u300f\uff09)\]]+$/
  /** Where a clause stops inside its sentence: punctuation below the sentence's own end. */
  const CLAUSE_END = /[,;:\u2014\u2013)\uff0c\uff1b\uff1a\uff09]/
  /**
   * The quotations reasoning wraps what it read in: 「…」, 『…』, “…”, "...". A single
   * quote is left out — an apostrophe is not a quotation.
   */
  const QUOTED = /「[^」]*」|『[^』]*』|“[^”]*”|"[^"]*"/g
  /** A whole word, which is what an auxiliary, a qualifier and a participle are read as. */
  const WORD = /[A-Za-z\u2019']+/g
  /** Closed qualifier class; any other intervening word rejects the clause. */
  const QUALIFIERS = new Set(['not', 'now', 'currently', 'still', 'just', 'already', 'again', 'simply', 'only', 'also', 'really'])
  /** How many qualifiers one clause may carry. */
  const QUALIFIER_LIMIT = 2
  /**
   * `-ing` words that end a clause as nouns in reasoning ("It is morning", "There is
   * nothing left"), which the shape would otherwise read as a participle. An entry
   * belongs here only for a wording a real reasoning text carried.
   */
  const NOMINAL_ING = new Set(['nothing', 'anything', 'everything', 'something', 'thing', 'morning', 'evening'])
  /** The contraction tails that carry an auxiliary ("I'm", "it's", "I've"). */
  const CONTRACTED_AUX = /['\u2019](m|re|s|ve)$/

  /** The page's sentence rules, built once on first use. */
  let segmenter = null
  /** What the last scan read, and what it answered, so an unchanged tail costs one comparison. */
  let scannedText = ''
  let scannedPhrase = null

  /**
   * The sentences of `text` that have ended, newest first: a clause is never read out of
   * the sentence still growing at the end of the tail.
   * @param text - The reasoning tail.
   * @returns Ended sentences, newest first.
   */
  function endedSentences(text) {
    if (segmenter === null) segmenter = new Intl.Segmenter(undefined, { granularity: 'sentence' })
    const sentences = []
    for (const piece of segmenter.segment(text)) {
      if (SENTENCE_MARKS.test(piece.segment.replace(CLOSERS, ''))) sentences.push(piece.segment)
    }
    return sentences.reverse()
  }

  /**
   * The clause without the markers reasoning is written with; a pair of `**` or `__`
   * goes, a single `*` or `_` stays as an identifier's own.
   * @param text - Clause text as written.
   * @returns The same text, unmarked.
   */
  function stripMarkup(text) {
    return text.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/`|\*\*|__|~~/g, '')
}

/**
 * The sentence with the content of every quotation blanked out, its length kept so the
 * offsets still name the same places. What a quotation carries is what the model read
 * or is talking about, and reading a clause out of one would hand the row a sentence
 * the model never said about its own work.
 * @param sentence - One sentence.
 * @returns The sentence, quotations emptied.
 */
function withoutQuotes(sentence) {
  return sentence.replace(QUOTED, (quoted) => ' '.repeat(quoted.length))
}

/**
 * A participle: an `-ing` word the shape may anchor, the nominal ones left out.
 * @param token - One word.
 * @returns Whether it can anchor a clause.
 */
function isParticiple(token) {
  return /^[a-z]+ing$/i.test(token) && !NOMINAL_ING.has(token.toLowerCase())
}

/**
 * What a token carries: the present auxiliary, the perfect one (which needs `been`),
 * or either, as a bare `'s` can be.
   * @param token - One word.
   * @returns The aspect, or null when the word is no auxiliary.
   */
  function auxiliaryOf(token) {
    const lower = token.toLowerCase()
    const contracted = CONTRACTED_AUX.exec(lower)
    const form = contracted === null ? lower : contracted[1]
    if (form === 'am' || form === 'is' || form === 'are' || form === 'm' || form === 're') return 'present'
    if (form === 'have' || form === 'has' || form === 'had' || form === 've') return 'perfect'
    return form === 's' ? 'either' : null
  }

  /**
   * A clause's body: from the participle to the first stop inside the sentence, or to
   * the sentence's end. Where it stops is read off the sentence without its quotations,
   * so punctuation inside one does not cut a clause short, and the words carried come
   * from the sentence as the model wrote it.
   * @param scanned - The sentence with quotations blanked.
   * @param sentence - The sentence as written.
   * @param from - Offset just past the participle.
   * @returns The body, on one line.
   */
  function clauseBody(scanned, sentence, from) {
    const stop = scanned.slice(from).search(CLAUSE_END)
    const end = stop === -1 ? sentence.length : from + stop
    // The marks a sentence carries after its end go first: a sentence the segmenter
    // handed over keeps its own full stop and the space after it.
    return stripMarkup(sentence.slice(from, end))
      .replace(CLOSERS, '')
      .replace(SENTENCE_MARKS, '')
      .replace(/\s+/g, ' ')
      .trim()
  }

  /**
   * The model's own clause out of one English sentence, or null where the sentence says
   * nothing of the kind: the sentence's last clause whose auxiliary is followed by at
   * most two qualifiers and a participle. A negated clause is passed over rather than
   * ending the scan, since a clause before it may still say what the model is on.
   * @param sentence - One ended sentence.
   * @returns The clause, `Participle rest of it`, or null.
   */
  function englishClause(sentence) {
    const scanned = withoutQuotes(sentence)
    const words = [...scanned.matchAll(WORD)].map((match) => ({ text: match[0], end: (match.index ?? 0) + match[0].length }))
    let phrase = null
    for (let at = 0; at < words.length; at++) {
      const head = auxiliaryOf(words[at].text)
      if (head === null) continue
      let next = at + 1
      const aspect = head === 'either' ? (words[next]?.text.toLowerCase() === 'been' ? 'perfect' : 'present') : head
      if (aspect === 'perfect') {
        if (words[next]?.text.toLowerCase() !== 'been') continue
        next += 1
      }
      let negated = false
      let taken = 0
      while (taken < QUALIFIER_LIMIT && next < words.length && QUALIFIERS.has(words[next].text.toLowerCase())) {
        if (words[next].text.toLowerCase() === 'not') negated = true
        next += 1
        taken += 1
      }
      if (negated || next >= words.length || !isParticiple(words[next].text)) continue
      const participle = words[next].text
      const body = clauseBody(scanned, sentence, words[next].end)
      phrase = `${participle.charAt(0).toUpperCase()}${participle.slice(1)}${body === '' ? '' : ` ${body}`}`
    }
    return phrase
  }

  /**
   * What the model says it is doing, off one reasoning text, or null where it says
   * nothing of the kind: the newest ended sentence of the tail that hands the label a
   * clause — a sentence saying nothing, saying only what the model is not doing, or
   * saying it inside a quotation, lets the one before it speak.
   * @param text - The reasoning text, whole or still streaming.
   * @returns The clause, or null.
   */
  function activityPhrase(text) {
    // A runtime older than `Intl.Segmenter` has no sentence rules to read with; the
    // label then keeps the reader's own phrases rather than guessing at boundaries.
    if (typeof Intl.Segmenter !== 'function') return null
    if (text === scannedText) return scannedPhrase
    const tail = text.length <= PHRASE_TAIL_CHARS ? text : text.slice(-PHRASE_TAIL_CHARS)
    scannedText = text
    scannedPhrase = null
    for (const sentence of endedSentences(tail)) {
      const clause = englishClause(sentence)
      if (clause !== null) {
        scannedPhrase = clause
        break
      }
    }
    return scannedPhrase
  }

  module.exports = { PHRASE_TAIL_CHARS, activityPhrase }
    }

    return load("./index.cjs", '<entry>')
  },
})
