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
