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
