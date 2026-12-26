/**
 * Client-half tests.
 *
 * `lib/client.js` is the browser half: hand-written JavaScript that the shell's client
 * module system materializes in the page. `test/harness.mjs` materializes it the same
 * way — a fake `window.__ModuleLoader__` capturing the definition, a fake `require` for
 * the two modules it asks for, and a context double carrying only the faces `apply`
 * touches — and this suite asserts on the one thing it does to the shell: the wording of
 * the running label, and the stylesheet each text effect writes.
 *
 * Both are reached through the locale service and through the plugin's own style element
 * rather than the DOM, which is what makes them drivable from here at all: no browser and
 * no live turn are needed to read what `chat.deepDiving` resolves to or which rules an
 * effect emits. What only a real window can show — the label on screen, its shimmer, the
 * clock beside it, and the pixels an effect paints — is `test/browser/working-effects.mjs`
 * and `test/browser/working-row.mjs`.
 */

import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { createRequire } from "node:module"
import test from "node:test"

import { CHAT, boot, createElement, createLocale, definition, documentStub, fakeRequire, storage, zoneSurface } from "./harness.mjs"

const require = createRequire(import.meta.url)
const { SHEET_RANK, createSheetRack } = require('../src/client/shared/sheets.cjs')

/** The browser half's own source: asserted on where a live window cannot reach. */
const CLIENT_SOURCE = readFileSync(new URL("../lib/client.js", import.meta.url), "utf8")

test('the browser half asks the loader for the faces it uses', () => {
  assert.equal(definition.id, 'dsh-custom-theme')
  const asked = []
  const plugin = definition.factory((id) => {
    asked.push(id)
    return fakeRequire(id)
  })
  assert.deepEqual(plugin.inject, ['slots', 'locale', 'theme'])
  assert.equal(typeof plugin.apply, 'function')
  // The slider draws into the shell's own menu row, so the module needs a portal as well as
  // elements. A host that cannot answer `react-dom` fails here rather than in the composer.
  assert.ok(asked.includes('react'), `the module never asked for React: ${asked.join(', ')}`)
  assert.ok(asked.includes('react-dom'), `the module never asked for react-dom: ${asked.join(', ')}`)
})

test('no phrase leaves the shell lookup untouched', () => {
  const booted = boot({ working: { texts: [], source: 'phrases' } })
  assert.equal(booted.locale.translate, booted.originalTranslate, 'the lookup was replaced with no phrase configured')
  assert.equal(booted.t('chat.deepDiving'), '深度求索中')
  assert.equal(booted.t('chat.deepDivingFor', { duration: '13秒' }), '深度求索中，用时 13秒 ···')
  // With the model's own clause as the source and no turn to read, the lookup is held
  // but nothing is read out of it: the shipped wording is what every read answers.
  const reasoning = boot({ working: { texts: [], source: 'reasoning' } })
  assert.equal(reasoning.t('chat.deepDiving'), '深度求索中')
  assert.equal(reasoning.t('chat.deepDivingFor', { duration: '13秒' }), '深度求索中，用时 13秒 ···')
})

test('a phrase replaces the wording and keeps everything the shell puts after it', () => {
  const booted = boot({ working: { texts: ['大肥鱼吃饭中'], interval: 2400 } })
  assert.equal(booted.t('chat.deepDiving'), '大肥鱼吃饭中')
  assert.equal(booted.t('chat.deepDivingFor', { duration: '13秒' }), '大肥鱼吃饭中，用时 13秒 ···')
})

test('a clock template with no parameter-free sibling still gets the phrase', () => {
  // The older build keys the clock template `message.turnProcess.deepDivingFor` and
  // ships no `message.turnProcess.deepDiving` beside it, so the wording it is built on
  // can only be learned from the reads the row makes itself.
  const locale = createLocale({
    chat: {
      zh: { ...CHAT.zh, 'message.turnProcess.deepDivingFor': '深度求索中，用时 {duration}' },
      en: CHAT.en,
    },
  })
  const booted = boot({ working: { texts: ['大肥鱼吃饭中'], interval: 2400 }, locale })
  assert.equal(
    booted.locale.bind('chat')('message.turnProcess.deepDivingFor', { duration: '13秒' }),
    '深度求索中，用时 13秒',
    'a template whose wording is not known yet was rewritten anyway',
  )
  assert.equal(booted.t('chat.deepDiving'), '大肥鱼吃饭中')
  assert.equal(
    booted.locale.bind('chat')('message.turnProcess.deepDivingFor', { duration: '13秒' }),
    '大肥鱼吃饭中，用时 13秒',
  )
})

test('every other key reads as shipped, this plugin’s own namespace included', () => {
  const booted = boot({ working: { texts: ['大肥鱼吃饭中'], interval: 2400 } })
  assert.equal(booted.t('message.turnProcess.worked'), '已完成')
  assert.equal(booted.t('message.turnProcess.took'), '已完成，用时 ')
  assert.equal(booted.t('message.turnProcess.failed'), '处理失败')
  assert.equal(booted.locale.bind('dshCustomTheme')('nav'), '主题与背景')
  assert.equal(booted.locale.bind('dshCustomTheme')('workTitle'), '工作时文字')
})

test('the phrase rotates on the reads the shell makes, and restarts with a turn', (t) => {
  t.mock.timers.enable({ apis: ['Date'] })
  const booted = boot({ working: { texts: ['甲', '乙'], interval: 1200 } })
  t.mock.timers.setTime(1000)
  assert.equal(booted.t('chat.deepDiving'), '甲', 'the first read of a turn shows the first phrase')
  t.mock.timers.setTime(2300)
  assert.equal(booted.t('chat.deepDiving'), '乙', 'the next read is one interval later')
  t.mock.timers.setTime(3500)
  assert.equal(booted.t('chat.deepDiving'), '甲', 'the rotation keeps wrapping inside one turn')
  // Five and a half seconds with no read is longer than a live turn ever goes quiet, so
  // the next read is a new turn: the list starts over rather than continuing to '乙',
  // which is where the uninterrupted clock would have it (9000 / 1200 % 2).
  t.mock.timers.setTime(9000)
  assert.equal(booted.t('chat.deepDiving'), '甲', 'a gap in the reads did not restart the rotation')
})

test('an empty stored list reads back as no phrase at all', () => {
  const booted = boot({ working: { texts: [], interval: 1200 } })
  assert.equal(booted.t('chat.deepDiving'), '深度求索中')
})

test('a corrupt stored list falls back to the shipped label', () => {
  const booted = boot({ raw: '{ this is not json' })
  assert.equal(booted.t('chat.deepDiving'), '深度求索中')
})

test('disposing the plugin puts the shell lookup back', () => {
  const booted = boot({ working: { texts: ['大肥鱼吃饭中'], interval: 2400 } })
  assert.equal(booted.t('chat.deepDiving'), '大肥鱼吃饭中')
  booted.dispose()
  assert.equal(booted.locale.translate, booted.originalTranslate, 'the original lookup was not restored')
  assert.equal(booted.t('chat.deepDiving'), '深度求索中')
  assert.equal(booted.t('chat.deepDivingFor', { duration: '13秒' }), '深度求索中，用时 13秒 ···')
})

test('a service that refuses the replacement leaves the shipped label in place', () => {
  const frozen = createLocale()
  Object.freeze(frozen)
  const booted = boot({ working: { texts: ['大肥鱼吃饭中'], interval: 2400 }, locale: frozen })
  assert.equal(booted.t('chat.deepDiving'), '深度求索中')
  assert.ok(
    booted.warnings.some((line) => line.includes('no locale lookup the running label can be reworded through')),
    `the refusal was not reported: ${JSON.stringify(booted.warnings)}`,
  )
  booted.dispose()
})

test('a shell exposing no lookup is reported rather than crashed into', () => {
  const booted = boot({ working: { texts: ['大肥鱼吃饭中'] }, locale: createLocale({ translate: false }) })
  assert.ok(
    booted.warnings.some((line) => line.includes('no locale lookup the running label can be reworded through')),
    `the missing lookup was not reported: ${JSON.stringify(booted.warnings)}`,
  )
  booted.dispose()
})

test('the plugin adds no chat-node renderer of its own', () => {
  const booted = boot({ working: { texts: ['大肥鱼吃饭中'], interval: 2400 } })
  assert.ok(!booted.injected.includes('conversation.chat.node'), 'a chat-node entry is still registered')
  assert.deepEqual(booted.injected, [
    // The three seats the branding feature asks for. Asking is not taking: with no
    // custom mark or wordmark configured, none of them is registered into.
    'sidebar.brand.mark',
    'sidebar.brand.name',
    'conversation.hero.brand.mark',
    'settings.section',
    'plugins.detail.actions',
    'plugins.detail.badge',
    'plugins.detail.section',
  ])
})

/**
 * The two marks the shipped build puts on the row the effects dress: the bar itself,
 * which carries the label's colour and the token its band is painted with, and the
 * decorative copy of the text that band is drawn from. Hashed class names are never
 * addressed, because they change between builds.
 */
const BAR = '[data-chat-running], .dct-work-preview'
const BAND = '[data-chat-running] [data-shimmer] > span[aria-hidden="true"], '
  + '[data-chat-running] [data-text-shimmer] > span[aria-hidden="true"], '
  + '.dct-work-effect .dct-work-sweep'
const BAND_TEXT = '[data-chat-running] [data-shimmer] > span[aria-hidden="true"] [data-shimmer-text], '
  + '[data-chat-running] [data-text-shimmer] > span[aria-hidden="true"] [data-shimmer-text], '
  + '.dct-work-effect .dct-work-sweep-text'

/** The generated rules, one per line. */
const rulesOf = (css) => css.split('\n').filter(Boolean)

test('the shipped look writes no effect into the page', () => {
  const booted = boot({ working: { texts: ['大肥鱼吃饭中'], interval: 2400 } })
  assert.equal(booted.effectCss(), '', 'a stylesheet was written for the shipped look')
  assert.ok(booted.workingStyle() !== null, 'the stylesheet the effect is written into is missing')
})

test('a matte shimmer tints the shell’s own band and leaves the glyphs alone', () => {
  const booted = boot({
    working: { texts: ['大肥鱼吃饭中'], interval: 2400, effect: 'shimmer', shimmer: 'matte', color: '#ff0000', sweep: '#00ff00' },
  })
  // One rule, and it only sets colours: the label keeps a solid fill and the shell's own
  // masked band keeps travelling, which is what the official look is made of.
  const css = booted.effectCss()
  assert.equal(css, `${BAR} { color: #ff0000 !important; --dsw-alias-label-shimmer: #00ff00 !important; }\n`)
  assert.ok(!css.includes('text-fill-color'), 'the glyphs were filled, which is the glossy look this replaced')
  assert.ok(!css.includes('background-image'), 'the glyphs got a gradient behind them')
  assert.ok(!css.includes('animation'), 'the band is already animated by the shell')
  assert.ok(!css.includes('display: none'), 'the shell’s own band was switched off, so nothing would sweep at all')
})

test('a rainbow shimmer puts the spectrum in the band, not over the label', () => {
  const css = boot({ working: { texts: ['甲'], effect: 'shimmer', shimmer: 'rainbow', color: '#ff0000', sweep: '#00ff00' } }).effectCss()
  const rules = rulesOf(css)
  assert.equal(rules.length, 2, `the rainbow should add exactly one rule to the colours: ${css}`)
  assert.equal(rules[0], `${BAR} { color: #ff0000 !important; --dsw-alias-label-shimmer: #00ff00 !important; }`)
  const band = rules[1]
  // The band's own copy of the text is what carries the spectrum — the label underneath
  // keeps its solid colour, which is what keeps the look matte.
  assert.ok(band.startsWith(`${BAND_TEXT} { `), `the spectrum is not written on the band: ${band}`)
  assert.ok(band.includes('background-image: linear-gradient(100deg, #ff5a5a 0%, #ffb03a 7%'), 'the spectrum is not the Deeptop one')
  assert.ok(band.includes('background-size: 100% 100% !important;'), 'the spectrum should sit still under the band’s mask')
  assert.ok(band.includes('background-repeat: no-repeat !important;'), 'the spectrum should cover the band once')
  assert.ok(band.includes('background-clip: text !important;'), 'the spectrum is not clipped to the glyphs')
  assert.ok(band.includes('-webkit-text-fill-color: transparent !important;'), 'the band’s copy would be painted twice')
  assert.ok(!band.includes('animation'), 'the band is already animated by the shell')
  assert.ok(!band.includes('background-position'), 'the spectrum should not travel inside the travelling mask')
})

test('静态 keeps the colour and stops the band', () => {
  const css = boot({ working: { texts: ['甲'], effect: 'none', color: '#123456', sweep: '#654321' } }).effectCss()
  assert.deepEqual(rulesOf(css), [
    `${BAR} { color: #123456 !important; --dsw-alias-label-shimmer: #654321 !important; }`,
    `${BAND} { display: none !important; }`,
  ], 'a still label needs its colour, and the band it must not have')
})

test('隐藏 collapses the bar and keeps the announcement', () => {
  const booted = boot({ working: { texts: ['甲'], effect: 'hidden' } })
  assert.equal(booted.effectCss(), '[data-chat-running] > :not([role="status"]) { display: none !important; }\n')
  // The page shows its own note instead of a sample, so nothing addresses the sample.
  assert.ok(!booted.effectCss().includes('.dct-work-effect'))
})

test('an unknown effect, shimmer or colour falls back rather than reaching the stylesheet', () => {
  // The two effects this plugin no longer offers are unknown now, and fall back with the
  // rest: a stored value can only pick from what the select offers.
  for (const effect of ['pulse', 'glow', 'sparkle']) {
    const unknown = boot({ working: { texts: ['甲'], effect } })
    assert.equal(unknown.effectCss(), '', `a stored ${effect} still produced rules`)
  }
  const shimmer = boot({
    working: { texts: ['甲'], effect: 'shimmer', shimmer: 'sparkle', color: '#ff0000; } body { display: none', sweep: '#12345' },
  })
  assert.equal(
    shimmer.effectCss(),
    `${BAR} { color: #4176e6 !important; --dsw-alias-label-shimmer: #5ee0ff !important; }\n`,
    'the stored colours were not normalized away',
  )
  assert.ok(!shimmer.effectCss().includes('body { display: none'), 'a stored value reached the stylesheet unchecked')
})

test('disposing the plugin takes the effect stylesheet with it', () => {
  const booted = boot({ working: { texts: ['甲'], effect: 'shimmer' } })
  assert.ok(booted.effectCss() !== '')
  booted.dispose()
  assert.equal(booted.workingStyle(), null, 'the effect stylesheet outlived the plugin')
})

test('the browser half never restructures nodes the shell renders', () => {
  // 0.3.1's streaming fade rewrote the live message into its own spans. React still held
  // the original text nodes, so its next commit threw `NotFoundError: Failed to execute
  // 'removeChild' on 'Node'` out of `conversation.chat.node`, and the shell dropped the
  // whole assistant body. Every one of these APIs can do the same thing again: the plugin
  // creates its own elements and styles the surfaces it marks with `data-dct-*`, and it
  // never edits a node inside content the shell renders. (Writing `textContent` or calling
  // `remove()` on the plugin's own `<style>` / probe elements stays allowed — both are
  // asserted elsewhere in this suite.)
  const forbidden = [
    'createTextNode', 'splitText', 'replaceChild', 'removeChild', 'insertBefore',
    'replaceWith', 'insertAdjacentHTML', 'insertAdjacentElement', 'insertAdjacentText',
    'innerHTML', 'outerHTML', 'document.write', '.before(', '.after(', '.data =',
  ]
  for (const api of forbidden) {
    assert.ok(!CLIENT_SOURCE.includes(api), `the client uses ${api}: it must not touch nodes React owns`)
  }
})

test('a rebuilt zone is repainted inside the observer callback, not on a timer', () => {
  const picture = { name: 'bg.jpg', opacity: 0.2, panelOpacity: 90, blur: 0, size: 'cover', position: 'center' }
  const booted = boot({ backgrounds: { global: picture } })
  const surface = zoneSurface('[class*="_centerCol"]')
  assert.ok(surface !== null, 'the harness handed out no conversation surface')
  assert.equal(surface.getAttribute('data-dct-zone'), 'conversation', 'the conversation zone was never painted')

  // Re-reading the stored choices is what a repaint does, so counting reads counts repaints.
  const originalGetItem = storage.getItem
  let reads = 0
  storage.getItem = (key) => {
    reads += 1
    return originalGetItem(key)
  }
  try {
    // The shell swaps the panel for a fresh element; the painted one goes with it.
    surface.remove()
    booted.triggerMutation()
    assert.ok(reads > 0, 'the rebuild was not repainted by the time the callback returned')
  } finally {
    storage.getItem = originalGetItem
  }
  booted.dispose()
})

test('a surface the shell mounts after a pass is painted, not left behind the picture', () => {
  const picture = { name: 'bg.jpg', opacity: 0.2, panelOpacity: 90, blur: 0, size: 'cover', position: 'center' }
  const booted = boot({ backgrounds: { global: picture } })
  const column = booted.document.querySelector('[class*="_centerCol"]')
  const oldSurface = zoneSurface('[class*="_centerCol"]')

  // A session switch: the shell tears the conversation's panel down and mounts the next one a
  // commit later, and the observer is only told about the commit it lands in. Here the pass
  // runs with the panel already gone, so the column is all it can paint — exactly what the
  // shell's own timing produces.
  oldSurface.remove()
  booted.triggerMutation([{ type: 'childList', target: column, addedNodes: [], removedNodes: [oldSurface] }])
  assert.equal(column.getAttribute('data-dct-zone'), 'conversation',
    'the pass did not fall back to the column with the panel gone')

  // The replacement panel then arrives. Nothing the pass painted left the document, so only
  // the zone can say that the picture is now behind an element newer than itself; without
  // that the column keeps a picture nothing can see for the rest of the session.
  const surface = createElement('div')
  surface.rect = { ...column.rect }
  surface.computedBackground = 'rgb(24, 24, 24)'
  column.append(surface)
  booted.triggerMutation([{ type: 'childList', target: column, addedNodes: [surface], removedNodes: [] }])

  assert.equal(surface.getAttribute('data-dct-zone'), 'conversation',
    'the panel that arrived after the pass was left off the picture')
  assert.equal(column.getAttribute('data-dct-zone'), null, 'the column kept a picture it no longer shows')
  booted.dispose()
})

test('a growing transcript does not repaint the zones', () => {
  const picture = { name: 'bg.jpg', opacity: 0.2, panelOpacity: 90, blur: 0, size: 'cover', position: 'center' }
  const booted = boot({ backgrounds: { global: picture } })
  const surface = zoneSurface('[class*="_centerCol"]')
  assert.equal(surface.getAttribute('data-dct-zone'), 'conversation', 'the conversation zone was never painted')

  // Re-reading the stored choices is what a repaint does, so counting reads counts repaints.
  const originalGetItem = storage.getItem
  let reads = 0
  storage.getItem = (key) => {
    reads += 1
    return originalGetItem(key)
  }
  // The gate runs on every commit of a reply, so it may not read layout either: a forced reflow
  // per commit is the cost the pass itself is kept away from. Every box the gate could ask about
  // is counted — the painted surface, the zone element it was resolved from, the blocks that
  // arrive.
  let boxes = 0
  const countBox = (element) => {
    const original = element.getBoundingClientRect
    element.getBoundingClientRect = function countedBox(...args) {
      boxes += 1
      return original.apply(this, args)
    }
  }
  countBox(surface)
  countBox(surface.parent)
  try {
    // A streaming reply commits blocks into the transcript, which is inside the panel the
    // picture was painted on. That is a childList mutation inside a zone the picture is on,
    // but nothing the pass painted leaves the document and nothing arrives outside it, so the
    // observer must return without re-reading the store. This is what keeps a markdown-dense
    // reply off the repaint path entirely.
    for (let index = 0; index < 20; index += 1) {
      const block = createElement('p')
      countBox(block)
      surface.append(block)
      booted.triggerMutation([{ type: 'childList', target: surface, addedNodes: [block], removedNodes: [] }])
    }
    assert.equal(reads, 0, 'a growing transcript re-ran the repaint pass')
    assert.equal(boxes, 0, 'the zone observer read layout to decide whether a reply commit owed a repaint')
  } finally {
    storage.getItem = originalGetItem
  }
  booted.dispose()
})

/** One of the plugin's own stylesheets, by the role it publishes. */
function sheetCss(booted, role) {
  const element = booted.document.head.children.find((candidate) => candidate.dataset?.role === role)
  return element === undefined || element === null ? '' : element.textContent
}

test('the zone picker spreads across the whole row', () => {
  const page = sheetCss(boot({}), 'page')
  const row = page.match(/\.dct-zones \{[^}]*\}/)?.[0] ?? ''
  assert.ok(row.includes('display: grid'), `the zone picker is not a grid: ${row}`)
  assert.ok(row.includes('repeat(auto-fit, minmax(84px, 1fr))'), `the zone picker does not fill its row: ${row}`)
  assert.ok(!row.includes('flex-wrap'), 'the content-sized flex row is what left the picker short of the row')
})

test('a painted zone takes the shell’s own rules and fades out of the picture', () => {
  const picture = { name: 'bg.jpg', opacity: 0.2, panelOpacity: 90, blur: 0, size: 'cover', position: 'center' }

  const sidebar = boot({ backgrounds: { sidebar: picture } })
  const sidebarCss = sheetCss(sidebar, 'background-layer')
  assert.ok(sidebarCss.includes('[class*="_sidebarCol"] { border-color: transparent !important; }'),
    `the sidebar's own rule was left over the picture: ${sidebarCss}`)
  assert.ok(sidebarCss.includes('[class*="_treeBody"] > [class*="_fade"] { background-image: none !important; }'),
    `the workspace list fade was left over the picture: ${sidebarCss}`)
  // A zone with no picture keeps its chrome, and no other zone's chrome is written for it.
  assert.ok(!sidebarCss.includes('_header'), 'conversation chrome was written for a zone with no picture')
  assert.ok(!sidebarCss.includes('_composerSeat'), 'the composer fade was written for a zone with no picture')
  sidebar.dispose()

  const conversation = boot({ backgrounds: { conversation: picture } })
  const conversationCss = sheetCss(conversation, 'background-layer')
  // `:has(titleRow)` is what separates the conversation's header from the header of every code
  // card, terminal block and question panel that renders inside a reply.
  assert.ok(conversationCss.includes('[class*="_centerCol"] [class*="_header"]:has([class*="_titleRow"]) { border-color: transparent !important; }'),
    `the conversation header's rule was left over the picture: ${conversationCss}`)
  // The seat's dark gradient is cleared so a custom background picture shows through without
  // an opaque block, and the scroll container is offset by the composer height so messages do
  // not run underneath the input box.
  assert.ok(conversationCss.includes('[class*="_composerSeat"] { background: none; background-image: none !important; }'),
    `the composer's gradient was left over a picture: ${conversationCss}`)
  assert.ok(conversationCss.includes('margin-bottom: var(--dsh-composer-height'),
    `the transcript was not offset above the composer: ${conversationCss}`)
  assert.ok(!conversationCss.includes('_treeBody'), 'the sidebar fade was written for a zone with no picture')
  conversation.dispose()

  // A spread picture paints every zone, so every zone's chrome steps aside with it.
  const spread = boot({ backgrounds: { global: picture } })
  const spreadCss = sheetCss(spread, 'background-layer')
  assert.ok(spreadCss.includes('[class*="_treeBody"] > [class*="_fade"]'), `a spread picture left the workspace list fade: ${spreadCss}`)
  assert.ok(spreadCss.includes('[class*="_header"]:has([class*="_titleRow"])'), `a spread picture left the conversation header's rule: ${spreadCss}`)
  assert.ok(spreadCss.includes('[class*="_composerSeat"] { background: none; background-image: none !important; }'),
    `a spread picture left the composer with its dark gradient: ${spreadCss}`)
  spread.dispose()
})

test('a painted picture carries the grain layer, with its strength left to the theme', () => {
  const picture = { name: 'bg.jpg', opacity: 0.2, panelOpacity: 90, blur: 0, size: 'cover', position: 'center' }
  const booted = boot({ backgrounds: { conversation: picture } })
  const surface = zoneSurface('[class*="_centerCol"]')
  const css = sheetCss(booted, 'background-layer')
  const layer = surface.getAttribute('data-dct-layer')
  assert.ok(layer !== null, 'the conversation surface got no picture layer')
  assert.ok(css.includes(`[data-dct-layer="${layer}"]::after {`), `the picture got no grain layer: ${css}`)
  // A theme decides how strong the grain is; this sheet only names the token. Baking a value in
  // here would make the grain follow the background instead of the theme that asked for it.
  assert.ok(css.includes('opacity: var(--dct-prism-grain, 0)'), 'the grain strength is hard-coded instead of left to the theme')
  assert.ok(css.includes('mix-blend-mode: overlay'), 'the grain would lift or tint the picture instead of breaking up its steps')
  booted.dispose()

  // No picture, no grain: the layer belongs to the picture, not to the surface.
  const bare = boot({})
  assert.equal(sheetCss(bare, 'background-layer').includes('::after'), false, 'a zone with no picture wrote a grain layer')
  bare.dispose()
})

test('a zone nested inside another writes its own fill instead of stacking it', () => {
  const picture = { name: 'bg.jpg', opacity: 0.25, panelOpacity: 91, blur: 0, size: 'cover', position: 'center' }
  const booted = boot({ backgrounds: { global: picture } })
  const surface = zoneSurface('[class*="_centerCol"]')
  const seat = surface.children.find((child) => child.getAttribute('data-composer-seat') !== null)
  assert.ok(seat !== undefined, 'the double no longer hangs the composer seat inside the conversation surface')
  assert.ok(surface.getAttribute('data-dct-layer') !== null, 'the conversation surface got no picture layer')

  // The seat sits inside the panel, so that picture is already behind it: a second copy of the
  // same image would read stronger than the opacity the user asked for.
  assert.equal(seat.getAttribute('data-dct-layer'), null, 'the nested zone painted a second copy of the same picture')

  // Two 91% fills composite to 99% — the near-black block over the picture — so the inner
  // fill is written for the two of them to come to the configured 91% together, which for
  // equal values means no fill at all.
  const fill = seat.style.getPropertyValue('background-color')
  assert.ok(/(^|,\s*)0\)$/.test(fill), `the nested fill was left to compound the outer one: ${fill}`)
  booted.dispose()
})

test('the whole-window picture reaches the zones the frame covers', () => {
  const picture = { name: 'bg.jpg', opacity: 0.25, panelOpacity: 91, blur: 16, size: 'cover', position: 'center' }
  const booted = boot({ backgrounds: { global: picture } })
  const frame = booted.document.querySelector('[class*="_frame"]')
  const sidebar = booted.document.querySelector('[class*="_sidebarCol"]')
  const column = booted.document.querySelector('[class*="_centerCol"]')
  assert.ok(frame.contains(column), 'the double no longer hangs the columns inside the frame')

  // The frame's layer sits behind the shell's opaque columns, so it is invisible in every
  // zone — which is the whole reason the spread pass paints each zone as well. Counting the
  // frame as covering them left the entire window without a picture.
  for (const [name, element] of [['sidebar', sidebar], ['conversation', zoneSurface('[class*="_centerCol"]')]]) {
    assert.ok(element.getAttribute('data-dct-layer') !== null,
      `the ${name} zone got no picture layer with only the whole-window picture set`)
  }
  assert.ok(sheetCss(booted, 'background-layer').includes('background-attachment: fixed'),
    'the spread picture lost its viewport anchoring')
  booted.dispose()
})

test('the window bar never becomes a stacking context the shell’s own popovers get trapped in', () => {
  const picture = { name: 'bg.jpg', opacity: 0.25, panelOpacity: 94, blur: 4, size: 'cover', position: 'center' }
  const booted = boot({ backgrounds: { windowbar: picture } })
  const header = booted.document.querySelector('header')
  assert.equal(header.getAttribute('data-dct-zone'), 'windowbar', 'the window bar was never painted')

  // The shell renders the conversation's header actions — and the background-jobs list they
  // open, which carries `z-index: 100` — inside this element, and every ancestor above it is
  // left unstacked so those popovers float over the conversation by escaping to the root
  // stacking context. An `isolation` here traps them under the conversation's own positioned
  // content, which is the panel painting behind the transcript.
  assert.equal(header.style.getPropertyValue('isolation'), '', 'a stacking context on the header traps the shell’s popovers')
  assert.equal(header.getAttribute('data-dct-layer'), null, 'the header got a picture layer, which needs a stacking context to stay under its content')
  assert.equal(header.style.getPropertyValue('position'), '', 'a flat zone needs no containing block for a layer it never gets')
  assert.equal(sheetCss(booted, 'background-layer'), '', 'the bar wrote a layer rule for a layer it does not have')

  // The picture still reaches the bar: on the element's own background, above the panel fill
  // and under the header's buttons and labels, which needs no stacking context at all.
  const image = header.style.getPropertyValue('background-image')
  assert.ok(image.includes('bg.jpg'), `the picture never reached the window bar: ${image}`)
  assert.ok(image.startsWith('linear-gradient('), `the picture's strength was not baked into a wash over it: ${image}`)
  assert.ok(image.includes('rgba('), `the wash carries no colour of its own: ${image}`)
  assert.equal(header.style.getPropertyValue('background-size'), '100% 100%, cover',
    `the wash and the picture were not sized to the bar: ${header.style.getPropertyValue('background-size')}`)
  assert.equal(header.style.getPropertyValue('background-position'), '0 0, center')
  assert.equal(header.style.getPropertyValue('background-attachment'), '', 'a picture chosen for the bar alone is not the window’s')
  // A background layer carries no filter, so the zone's blur cannot come with it: what must
  // not happen is a sharp picture advertised as blurred.
  assert.equal(header.style.getPropertyValue('filter'), '')
  booted.dispose()
})

test('a whole-window picture reaches the window bar through the column behind it', () => {
  const picture = { name: 'bg.jpg', opacity: 0.25, panelOpacity: 91, blur: 4, size: 'cover', position: 'center' }
  const booted = boot({ backgrounds: { global: picture } })
  const header = booted.document.querySelector('header')

  // The header is transparent, so the conversation column behind it already shows the spread
  // picture at the strength and blur the user asked for. A second copy on the bar could only
  // be the one sharp picture in a blurred window — and it would need the stacking context
  // that the shell's popovers cannot survive.
  assert.equal(header.getAttribute('data-dct-zone'), null, 'the spread painted the window bar as well')
  assert.equal(header.style.getPropertyValue('background-image'), '', 'the spread wrote its picture onto the bar')
  assert.equal(header.style.getPropertyValue('isolation'), '')
  assert.ok(zoneSurface('[class*="_centerCol"]').getAttribute('data-dct-layer') !== null,
    'the conversation column behind the bar stopped carrying the spread')
  booted.dispose()
})

test('focus ring settings preserve the delay when the ring is turned off and on', () => {
  const booted = boot()
  try {
    const settings = booted.registrations.find(({ options }) => options.name === 'settings.section').component
    const control = (id) => {
      const find = (node) => node?.props?.id === id ? node.props : node?.children?.map(find).find(Boolean)
      return find(settings({}))
    }
    const slider = () => control('dct-ring-blur-delay')
    const checkbox = () => control('dct-ring-enabled')
    assert.equal(checkbox().checked, true)
    assert.equal(slider().value, 0.3)
    assert.deepEqual([slider().min, slider().max, slider().step], [0, 1, 0.1])
    for (const seconds of [0, 1]) {
      slider().onChange({ target: { valueAsNumber: seconds } })
      assert.equal(slider().value, seconds)
    }
    checkbox().onChange({ target: { checked: false } })
    assert.equal(checkbox().checked, false)
    assert.equal(slider().disabled, true)
    checkbox().onChange({ target: { checked: true } })
    assert.equal(checkbox().checked, true)
    assert.equal(slider().disabled, false)
    assert.equal(slider().value, 1)
  } finally {
    booted.dispose()
  }
})

test('disposing the plugin takes the appearance stylesheet with it', () => {
  const booted = boot()
  assert.ok(booted.appearanceStyle() !== null)
  booted.dispose()
  assert.equal(booted.appearanceStyle(), null, 'the appearance stylesheet outlived the plugin')
})

test('applying monokai-pro theme synthesizes shiki tokens and strips root token declarations', async () => {
  const booted = boot({ themeId: 'monokai-pro' })
  await booted.waitTheme()

  const overrides = booted.appliedOverrides()
  assert.ok(overrides !== null, 'theme tokens were registered')
  assert.equal(overrides.source, 'dsh-custom-theme')

  const tokens = overrides.tokens
  assert.deepEqual(tokens['--dsw-alias-label-primary'], { light: '#2d2a2e', dark: '#fcfcfa' })
  // Shiki foreground must be synthesized from label-primary so untokenized runs/diffs invert in dark mode
  assert.deepEqual(tokens['--shiki-foreground'], { light: '#2d2a2e', dark: '#fcfcfa' })
  // Shiki background must be synthesized from bg-base (as markdown-code-block is not explicitly defined)
  assert.deepEqual(tokens['--shiki-background'], { light: '#fbfaf9', dark: '#2d2a2e' })

  // Pure token declarations must be stripped from the theme stylesheet to avoid :root pollution
  const css = booted.themeCss()
  assert.equal(css, '', 'monokai-pro has no non-token rules, so stylesheet text is empty')
  booted.dispose()
  // The override layer is stacked on the shell's own theme runtime rather than registered as a
  // theme, so disposing has to take it off again: one unload must not leave a layer behind for the
  // next one to stack on top of.
  assert.equal(booted.appliedOverrides(), null, 'the override layer outlived the plugin')
})

test('applying claude theme carries both palettes and the serif prose stack', async () => {
  const booted = boot({ themeId: 'claude' })
  await booted.waitTheme()

  const tokens = booted.appliedOverrides().tokens
  assert.deepEqual(tokens['--dsw-alias-bg-base'], { light: '#ffffff', dark: '#191919' })
  assert.deepEqual(tokens['--dsw-alias-brand-primary'], { light: '#d97757', dark: '#d97757' })
  assert.match(tokens['--dsw-font-markdown-base'].light, /var\(--dct-claude-serif\)/u)
  assert.match(tokens['--dsw-font-markdown-base'].dark, /var\(--dct-claude-serif\)/u)
  assert.match(tokens['--dct-claude-serif'].light, /var\(--dsh-font-family-text, "Anthropic Serif Web Text"/u)
  assert.match(tokens['--dct-claude-serif'].dark, /Georgia/u)
  assert.equal(booted.themeCss(), '', 'claude has no non-token rules, so stylesheet text is empty')
  booted.dispose()
})

test('an accent colour overrides the theme action tokens and leaves its canvas', async () => {
  const booted = boot({ themeId: 'claude', accent: '#2f6fd0' })
  await booted.waitTheme()

  const tokens = booted.appliedOverrides().tokens
  assert.equal(tokens['--dsw-alias-bg-base'].light, '#ffffff', 'the accent moved the canvas')
  assert.notEqual(tokens['--dsw-alias-brand-primary'].light, '#d97757', "the theme's own accent survived")
  assert.equal(tokens['--dsw-alias-button-primary-fill'].light, tokens['--dsw-alias-brand-primary'].light)
  assert.equal(tokens['--dsw-alias-link'].dark, tokens['--dsw-alias-brand-primary'].dark)
  booted.dispose()
})

test('an accent with no theme reaches the runtime on its own, and clearing it removes the layer', async () => {
  const booted = boot({ accent: '#2f6fd0' })
  await booted.waitTheme()
  const overrides = booted.appliedOverrides()
  assert.ok(overrides !== null, 'the accent never reached the theme runtime')
  assert.equal(overrides.tokens['--dsw-alias-bg-base'], undefined, 'an accent borrowed a whole palette')
  booted.dispose()

  const cleared = boot({ accent: '' })
  await cleared.waitTheme()
  assert.equal(cleared.appliedOverrides(), null, 'an empty accent still registered a layer')
  cleared.dispose()
})

test('applying gov theme keeps non-token rules and synthesizes shiki tokens', async () => {
  const booted = boot({ themeId: 'gov' })
  await booted.waitTheme()

  const overrides = booted.appliedOverrides()
  assert.ok(overrides !== null)
  const tokens = overrides.tokens
  assert.deepEqual(tokens['--shiki-foreground'], { light: '#1a1714', dark: '#f0e6d2' })
  assert.deepEqual(tokens['--shiki-background'], { light: '#f4eee3', dark: '#1f1a14' })

  // Non-token font-family rule is preserved, while custom properties are stripped
  const css = booted.themeCss()
  assert.ok(css.includes('font-family: var(--dsh-font-family-text, "Source Han Serif SC"'))
  assert.ok(!css.includes('--dsw-alias-bg-base'))
  assert.ok(!css.includes('--dsw-alias-label-primary'))
  booted.dispose()
})

test('applying one-dark dual-palette theme populates both light and dark shiki tokens', async () => {
  const booted = boot({ themeId: 'one-dark' })
  await booted.waitTheme()

  const overrides = booted.appliedOverrides()
  assert.ok(overrides !== null)
  const tokens = overrides.tokens
  assert.deepEqual(tokens['--shiki-foreground'], { light: '#282c34', dark: '#abb2bf' })
  assert.deepEqual(tokens['--shiki-background'], { light: '#f6f8fb', dark: '#282c34' })
  assert.equal(booted.themeCss(), '')
  booted.dispose()
})

test('custom theme preserves explicit shiki tokens and adapts dark non-token selectors', async () => {
  const customCss = `
@property --test-progress { syntax: "<number>"; inherits: false; initial-value: 0; }
:root {
  --dsw-alias-label-primary: #111;
  --dsw-alias-bg-base: #fff;
  --shiki-foreground: #333;
}
:root[data-theme="dark"] {
  --dsw-alias-label-primary: #eee;
  --dsw-alias-bg-base: #000;
  --shiki-foreground: #ccc;
  font-size: 15px;
}
.probe::after {
  --probe-progress: 0;
  color: red;
}
`
  const booted = boot({ themeId: 'custom-theme', themeCssMock: customCss })
  await booted.waitTheme()

  const overrides = booted.appliedOverrides()
  assert.ok(overrides !== null)
  const tokens = overrides.tokens
  // Explicit shiki token is preserved without being overwritten by label-primary
  assert.deepEqual(tokens['--shiki-foreground'], { light: '#333', dark: '#ccc' })
  // Background synthesized from bg-base fallback
  assert.deepEqual(tokens['--shiki-background'], { light: '#fff', dark: '#000' })

  // Dark selector adapted to body[data-ds-dark-theme]
  const css = booted.themeCss()
  assert.ok(css.includes('body[data-ds-dark-theme] {\n  font-size: 15px;\n}'))
  assert.ok(css.includes('@property --test-progress {\nsyntax: "<number>"; inherits: false; initial-value: 0;\n}'))
  assert.ok(!css.includes('--dsw-alias-label-primary'))
  // A component-scoped variable is not a palette token: that component animates
  // it, so stripping it would leave the rule reading a value nothing declares.
  assert.ok(css.includes('--probe-progress: 0'), 'a component-scoped variable was stripped with the palette')
  assert.ok(css.includes('color: red'), 'the component rule lost its ordinary declarations')
  booted.dispose()
})

test('the composer ring grows from the top middle along both halves', () => {
  const geometry = definition.factory(fakeRequire).__internals.ringGeometry
  const ring = geometry(420, 72, 1.5, 16)
  // Both halves start at the middle of the top edge and end at the middle of the
  // bottom edge, one clockwise and one counter-clockwise.
  for (const [name, path, sweep] of [['clockwise', ring.clockwise, '0 0 1'], ['counter', ring.counterClockwise, '0 0 0']]) {
    assert.ok(path.startsWith('M 210 '), `the ${name} half does not start at the top middle: ${path}`)
    assert.ok(path.trim().endsWith('H 210'), `the ${name} half does not reach the bottom middle: ${path}`)
    assert.ok(path.includes(`A 14.5 14.5 ${sweep}`), `the ${name} half turns the wrong way: ${path}`)
  }
  // Perimeter of the inset rounded rect; each dash is exactly half of it.
  const expected = 2 * (417 - 2 * 14.5) + 2 * (69 - 2 * 14.5) + 2 * Math.PI * 14.5
  assert.ok(Math.abs(ring.length - expected) < 0.001, `the perimeter is wrong: ${ring.length} vs ${expected}`)
  assert.ok(Math.abs(ring.half * 2 - ring.length) < 0.001, 'the two dashes do not add up to one ring')
  // A radius larger than the box is clamped, so the halves still meet.
  const squat = geometry(120, 12, 1.5, 16)
  assert.ok(squat.length > 0 && squat.length < 2 * (117 + 9) + 1, `a squat card produced no usable path: ${squat.length}`)
})

/**
 * The reasoning-effort slider's stylesheet and wiring.
 *
 * `lib/client.js` writes the control into the always-on page sheet under `.ces-*` — the class
 * names `dsh-codex-effort-slider` (MIT) uses, kept verbatim so the two stylesheets can be read
 * side by side rule for rule, which is what "the effects match" means in practice. The control
 * itself, its maths and its DOM bridge are driven in `test/effort.test.mjs`, which has a
 * stateful React double; what is asserted here is the sheet and the wiring a page needs before
 * any component renders.
 */

/** The slider's own section of the page sheet, from its first rule to the end of the sheet. */
function sliderCss() {
  const page = sheetCss(boot({}), 'page')
  const at = page.indexOf('.ces-inline {')
  assert.ok(at >= 0, 'the page sheet carries no effort slider')
  return page.slice(at)
}

/**
 * One rule's declarations, read at the selector the sheet writes it with.
 * @param css - Stylesheet text.
 * @param selector - Selector text, before the rule's opening brace.
 * @returns The declarations, or the empty string when no rule names that selector.
 */
function ruleAt(css, selector) {
  const at = css.indexOf(`${selector} {`)
  if (at < 0) return ''
  const open = css.indexOf('{', at)
  const close = css.indexOf('}', open)
  return open < 0 || close < 0 ? '' : css.slice(open + 1, close)
}

/**
 * Every rule body written at this selector.
 *
 * A selector can be written twice — the rail names the focused stop once for its label and
 * once for its ring — so a caller that means the pair reads them together.
 * @param css - Stylesheet text.
 * @param selector - Selector text, before the rule's opening brace.
 * @returns One entry per rule, in source order.
 */
function rulesAt(css, selector) {
  const bodies = []
  let cursor = 0
  for (;;) {
    const at = css.indexOf(`${selector} {`, cursor)
    if (at < 0) return bodies
    const open = css.indexOf('{', at)
    const close = css.indexOf('}', open)
    if (open < 0 || close < 0) return bodies
    bodies.push(css.slice(open + 1, close))
    cursor = close
  }
}

/**
 * The body of the first at-rule opened by this header, braces balanced.
 * @param css - Stylesheet text.
 * @param header - The at-rule's header, e.g. `@media (prefers-reduced-motion: reduce)`.
 * @returns The block's text, or the empty string when the at-rule is not there.
 */
function blockAt(css, header) {
  const at = css.indexOf(header)
  if (at < 0) return ''
  const open = css.indexOf('{', at)
  if (open < 0) return ''
  let depth = 0
  for (let index = open; index < css.length; index += 1) {
    if (css[index] === '{') depth += 1
    else if (css[index] === '}') {
      depth -= 1
      if (depth === 0) return css.slice(open + 1, index)
    }
  }
  return ''
}

/**
 * Every rule of a stylesheet as `{ selector, body }`, comments dropped and at-rule headers
 * unwrapped, so a rule nested in a media query is reported by its own selector.
 * @param css - Stylesheet text.
 * @returns One entry per rule, in source order.
 */
function leafRules(css) {
  return [...css.replace(/\/\*[\s\S]*?\*\//gu, '').matchAll(/([^{}]+)\{([^{}]*)\}/gu)]
    .map(([, selector, body]) => ({ selector: selector.replace(/\s+/gu, ' ').trim(), body }))
    .filter((rule) => rule.selector !== '')
}

test('the track, its parts and the knob share one geometry', () => {
  const css = sliderCss()
  const track = ruleAt(css, '.ces-track')
  assert.ok(track.includes('height: 28px'), `the track is not 28px tall: ${track}`)
  assert.ok(track.includes('border-radius: 999px'), `the track is not a pill: ${track}`)
  assert.ok(track.includes('touch-action: none'), 'a touch drag would scroll the menu under the finger')
  assert.ok(track.includes('cursor: pointer'), 'the track does not read as something to press and drag')
  // The knob is the track's own height across, and centred on the position it is handed, so
  // the circle is never cut by the menu's overflow the way a narrower set of insets would be.
  const knob = ruleAt(css, '.ces-knob')
  assert.ok(knob.includes('width: 28px') && knob.includes('height: 28px'), `the knob is not the track's height: ${knob}`)
  assert.ok(knob.includes('margin: -14px 0 0 -14px'), `the knob is not centred on its position: ${knob}`)
  // Nothing but the track itself is hit-testable; everything else is painted over it. The dot
  // is left out of the list on purpose: `pointer-events` inherits from its `.ces-star` strip.
  for (const part of ['.ces-knob', '.ces-fill', '.ces-tick', '.ces-star', '.ces-stars', '.ces-energy']) {
    assert.ok(ruleAt(css, part).includes('pointer-events: none'), `${part} would take the track's own presses`)
  }
  assert.ok(ruleAt(css, '.ces-track:focus-visible').includes('var(--dsw-focus-ring-color'),
    'the keyboard lost its ring')
  assert.ok(ruleAt(css, '.ces-error').includes('var(--dsw-alias-state-error-primary'),
    'a failed write is not shown in the shell’s error colour')
})

test('the energy is one variable driving the nebula, the glow and the parking', () => {
  const css = sliderCss()
  const energy = ruleAt(css, '.ces-energy')
  assert.ok(energy.includes('opacity: var(--ces-energy, 0)'), `the nebula is not driven by the energy: ${energy}`)
  assert.ok(energy.includes('linear-gradient(90deg, #3b1178 0%, #6d28d9 30%, #9333ea 62%, #c084fc 100%)'),
    `the nebula is not the reference's gradient: ${energy}`)
  // The component gives this layer exactly the fill's width, so the nebula stops at the knob.
  assert.ok(energy.includes('left: 0'), 'the nebula would not start at the track’s left end')
  // The row's glow follows the same number, so "powering up" is one composited transition.
  assert.ok(ruleAt(css, ".ces-inline[data-energy='1'] .ces-track").includes('calc(var(--ces-energy, 0) * 16px)'),
    'the lit track does not glow with the energy')
  // Invisible stars must not animate: 22 of them would burn a compositor layer for nothing.
  const parked = ruleAt(css, ".ces-inline[data-energy='0'] .ces-star, .ces-inline[data-energy='0'] .ces-energy__sweep")
  assert.ok(parked.includes('animation-play-state: paused'), `the particles keep running while invisible: ${parked}`)
  // The sweep is the only travelling light in the nebula. It is read by its whole selector:
  // the parked rule above also ends in `.ces-energy__sweep`.
  const sweep = leafRules(css).find((rule) => rule.selector === '.ces-energy__sweep')
  assert.ok(sweep !== undefined, 'the nebula has no sweep rule of its own')
  assert.ok(sweep.body.includes('animation: ces-sweep 2.4s linear infinite'),
    `the nebula has no travelling light: ${sweep.body}`)
})

test('the starfield never disappears, and bright is also bigger', () => {
  const css = sliderCss()
  // Every star is a full-width strip crossing the track; only the two ends fade, and both are
  // outside the visible window — which is what makes the field look as if it never empties.
  const star = ruleAt(css, '.ces-star')
  assert.ok(star.includes('animation-name: ces-star-sweep'), `the stars do not cross: ${star}`)
  assert.ok(star.includes('left: 0') && star.includes('right: 0'), `a star does not span the track: ${star}`)
  const frames = blockAt(css, '@keyframes ces-star-sweep')
  assert.ok(frames.includes('translate3d(-100%, 0, 0)'), `the crossing is not a full width: ${frames}`)
  assert.match(frames, /0% \{[^}]*opacity: 0/u, `a star is visible at the track's edge: ${frames}`)
  assert.match(frames, /6% \{ opacity: 1; \}/u, `the fade-in is not over the first few percent: ${frames}`)
  assert.match(frames, /94% \{ opacity: 1; \}/u, `the fade-out starts too early: ${frames}`)
  // Brightness is size as well as opacity, so the field reads with depth rather than as dots.
  const dot = ruleAt(css, '.ces-star__dot')
  assert.ok(dot.includes('opacity: var(--ces-b, 1)'), `the dot has no brightness variable: ${dot}`)
  assert.ok(dot.includes('transform: scale(var(--ces-b, 1))'), `the dot's size does not follow its brightness: ${dot}`)
  // The stars ride their own layer: nesting them in the nebula would halve them with its opacity.
  assert.ok(!ruleAt(css, '.ces-stars').includes('opacity: var(--ces-energy'), 'the stars fade with the nebula')
  // Only composited properties move, so no frame of the field touches layout.
  const cheap = new Set(['transform', 'opacity'])
  for (const [, property] of frames.matchAll(/([a-z-]+)\s*:/gu)) {
    assert.ok(cheap.has(property), `the starfield animates ${property}, which is not a cheap property`)
  }
})

test('the slider is dressed in the shell’s tokens and names no hashed class', () => {
  const css = sliderCss()
  assert.ok(ruleAt(css, '.ces-track').includes('var(--dsw-alias-border-l1'), 'the track bed ignores the palette')
  assert.ok(ruleAt(css, '.ces-inline').includes('var(--dsw-alias-state-business-primary'), 'the accent is not the shell’s')
  assert.ok(ruleAt(css, '.ces-inline').includes('var(--dsw-static-blue-450, #4d93f8)'),
    'the reference’s own blue is not the last fallback')
  assert.ok(ruleAt(css, '.ces-tick').includes('color-mix(in srgb, var(--dsw-alias-label-primary'),
    'the ticks do not follow the palette')
  assert.ok(css.includes('body[data-ds-dark-theme] .ces-star__dot'), 'the dark palette has no star colour of its own')
  for (const rule of leafRules(css)) {
    if (rule.selector === 'from' || rule.selector === 'to' || /^[\d@]/u.test(rule.selector)) continue
    assert.ok(!/\[class[*^~|$]?=/u.test(rule.selector), `a class fragment cannot survive a rebuild: ${rule.selector}`)
    assert.ok(!/\.[A-Za-z0-9-]+_[A-Za-z0-9-]+/u.test(rule.selector), `a hashed class name: ${rule.selector}`)
  }
})

test('reduced motion keeps the energy and drops the travel', () => {
  const css = sliderCss()
  const guard = blockAt(css, '@media (prefers-reduced-motion: reduce)')
  assert.ok(guard.includes('.ces-energy__sweep { display: none; }'), `the guard leaves the sweep running: ${guard}`)
  assert.ok(guard.includes('transition: none'), `the guard leaves the nebula's fade animating: ${guard}`)
  // The stars are slowed in the component instead: their durations are inline, where a media
  // query cannot reach them, and freezing them would erase the "energy is flowing" reading.
  assert.ok(!guard.includes('.ces-star'), 'a media query cannot reach an inline animation duration')
})

test('the quota notice is a text-only overlay that flips in place', () => {
  const css = sliderCss()
  const notice = ruleAt(css, '.ces-notice')
  assert.ok(notice.includes('position: absolute'), `the notice would take a line of the row: ${notice}`)
  assert.ok(notice.includes('pointer-events: none'), 'the notice swallows the clicks meant for the row')
  assert.ok(notice.includes('white-space: nowrap'), 'the warning is wider than the value cell and must not wrap')
  // The cell is wider than the word in it and the shell draws that word flush right, so both
  // faces end at the cell's right edge: centring strands a short name like "Max" mid-row.
  assert.ok(notice.includes('justify-content: flex-end'), `the phrase is not drawn where the value is: ${notice}`)
  const inner = ruleAt(css, '.ces-notice__inner')
  assert.ok(inner.includes('transform-style: preserve-3d'), 'a flat box cannot carry two faces')
  assert.ok(inner.includes('inset: 0'), `the box is not the cell's own: ${inner}`)
  assert.ok(inner.includes('transition: transform'), `the flip is not animated: ${inner}`)
  // Both faces fill the same box: a flip that leaves one of them in flow is a swap, not a turn.
  const face = ruleAt(css, '.ces-notice__face')
  assert.ok(face.includes('position: absolute') && face.includes('inset: 0'), `the faces are not one box: ${face}`)
  assert.ok(face.includes('backface-visibility: hidden'), 'both faces would show through each other')
  assert.ok(face.includes('justify-content: flex-end'), `a face is not aligned on the other: ${face}`)
  assert.ok(ruleAt(css, '.ces-notice__face--back').includes('rotateX(180deg)'), 'the second face is not mirrored')
  assert.ok(ruleAt(css, ".ces-notice[data-flipped='1'] .ces-notice__inner").includes('rotateX(180deg)'),
    'the notice has no flipped state to land on')
  // The shell's own value text is hushed instead of covered, which is what lets the notice be
  // text on the row's own look rather than a box that has to match a colour it guessed.
  assert.ok(ruleAt(css, '.ces-cell-hushed').includes('color: transparent !important'),
    'the cell under the notice is not hushed')
  // Reduced motion keeps the flip; it only stops it travelling.
  const guard = blockAt(css, '@media (prefers-reduced-motion: reduce)')
  assert.ok(guard.includes('.ces-notice__inner { transition-duration: 1ms; }'), `the guard misses the flip: ${guard}`)
})

/*
 * The wiring.
 *
 * The control is not registered on the plugin's own injection list. A shell that does not
 * expose `modelDirectories` must still get the themes, the backgrounds and the rest, so the
 * slider asks for the service in a nested injection and only the slider goes quiet when it is
 * missing — which is the difference between a control that is absent and a settings page that
 * never loads.
 */

test('the effort control asks for the model directory in a nested injection', () => {
  const booted = boot({ modelDirectories: { directoryFor: () => { throw new Error('the session scope is not bound yet') } } })
  try {
    const nested = booted.nestedInjections.filter((entry) => entry.services.includes('modelDirectories'))
    assert.equal(nested.length, 1, 'the control never asked for the model directory')
    assert.deepEqual(nested[0].services, ['slots', 'modelDirectories'])
    assert.ok(nested[0].ran, 'the injection never ran although the service was there')
    assert.ok(booted.injected.includes('conversation.input.right'),
      `the control registered nowhere: ${booted.injected.join(', ')}`)
  } finally {
    booted.dispose()
  }
})

test('the control reads the model directory off the scope it was handed, not the plugin context', () => {
  const directories = { directoryFor: () => { throw new Error('the session scope is not bound yet') } }
  const booted = boot({ modelDirectories: directories })
  try {
    const entry = booted.registrations.find((row) => row.options.id === 'dsh-custom-theme-effort')
    assert.ok(entry !== undefined, 'the control registered no entry in the composer slot')
    // Rendering the entry is what makes the context it closes over visible. A context that
    // never injected `modelDirectories` reads undefined there, so the directory never resolves,
    // the level list stays empty and the slider stays invisible — while its anchor still
    // renders and every other row of the plugin keeps working.
    const element = entry.component({ sessionId: 'session-1' })
    assert.equal(element.props.__ctx.modelDirectories, directories,
      'the control was handed a context it cannot read modelDirectories from')
  } finally {
    booted.dispose()
  }
})

test('a shell without the model directory still gets everything else', () => {
  const booted = boot()
  try {
    assert.ok(!booted.injected.includes('conversation.input.right'),
      'the control registered although its service was never available')
    const page = sheetCss(booted, 'page')
    assert.ok(page.includes('.dct-page {'), 'the settings page stylesheet went missing')
    assert.ok(page.includes('.ces-track {'), 'the slider stylesheet went missing with the service')
  } finally {
    booted.dispose()
  }
})

test('the plugin’s own injection list stays the three faces it always was', () => {
  assert.deepEqual(definition.factory(fakeRequire).inject, ['slots', 'locale', 'theme'])
})

test('the replaced rail is gone from the page sheet', () => {
  const css = sheetCss(boot({}), 'page')
  for (const gone of ['dct-effort-accent', 'dct-effort-fill', 'dct-effort-thumb', 'menuitemradio', 'nth-of-type(-n+']) {
    assert.ok(!css.includes(gone), `the replaced rail is still in the sheet: ${gone}`)
  }
  // What replaced it: the effort row is now dressed by the slider's own rules.
  assert.ok(css.includes('.ces-inline {'), 'nothing replaced the rail')
})

test('the reasoning-level switch is wired to the route the host half serves', () => {
  const exposed = definition.factory(fakeRequire).__internals
  assert.equal(exposed.EFFORT_LEVELS_URL, '/dsh-custom-theme/effort-levels')
  // The row asks the Host to write the profile file, so it posts: a read-only call would leave
  // the switch looking like it worked while the file stayed exactly as it was.
  assert.match(CLIENT_SOURCE, /EFFORT_LEVELS_URL, \{\s*method: 'POST'/u, 'the switch never writes')
  assert.ok(CLIENT_SOURCE.includes("body: JSON.stringify({ enabled })"), 'the switch sends no state to write')
  assert.ok(CLIENT_SOURCE.includes("className: 'dct-efforts'"), 'the row is not in the settings page')
  // The Host can be older than the bundle — it is imported once at boot — so the row has to
  // recognise the route's absence rather than report a failure about the models.
  assert.ok(CLIENT_SOURCE.includes('status: response.status'), 'the row cannot tell an old Host from a broken one')
})

test('the switch says what the profile holds, in the plugin’s own words', () => {
  const booted = boot({})
  try {
    const message = definition.factory(fakeRequire).__internals.effortMessage
    const t = booted.locale.bind('dshCustomTheme')
    // A key the dictionaries do not carry resolves to the key itself, so these assertions are
    // also what keeps the two dictionaries in step.
    assert.equal(message(t, null), '读取中…')
    assert.equal(message(t, { status: 404 }), '插件已更新，重启 DSH 后这一项才会生效')
    assert.equal(message(t, { status: 405 }), '插件已更新，重启 DSH 后这一项才会生效')
    assert.equal(message(t, { failure: 'boom' }), '宿主未能读写配置，详见日志')
    assert.equal(message(t, { failure: 'boom', status: 500 }), '宿主未能读写配置，详见日志 (HTTP 500)')
    assert.equal(message(t, { file: null, enabled: true }), '未在 profile 中找到 cordis.patch.yml，无法补全')
    assert.equal(message(t, { file: 'cordis.patch.yml', enabled: false, undeclared: [] }), '已关闭')
    assert.equal(message(t, { file: 'cordis.patch.yml', enabled: false, undeclared: ['a', 'b'] }),
      '已关闭 · 待补全模型数： 2')
    assert.equal(message(t, { file: 'cordis.patch.yml', enabled: true, managed: ['a'], restartRequired: true }),
      '已补全模型数： 1 · 重启 DSH 后生效')
    assert.equal(message(t, { file: 'cordis.patch.yml', enabled: true, managed: ['a'], restartRequired: false }),
      '已补全模型数： 1')
    assert.equal(message(t, { file: 'cordis.patch.yml', enabled: true, managed: [] }),
      '所有模型都已自己声明档位，无需补全')
  } finally {
    booted.dispose()
  }
})

test('the row the settings page adds shows the state and asks for the change', () => {
  const booted = boot({})
  try {
    const row = definition.factory(fakeRequire).__internals.effortLevelsRow
    const t = booted.locale.bind('dshCustomTheme')
    const asked = []
    const render = (state) => row(fakeRequire('react').createElement, t, state, (next) => asked.push(next))
    const [text, control] = render({ file: 'cordis.patch.yml', enabled: true, managed: ['a'], restartRequired: true }).children
    assert.equal(text.children[0].children[0], '自动补全推理档位')
    assert.equal(text.children[1].children[0], '未声明档位的第三方模型自动获得 off / low / high / max')
    assert.equal(text.children[2].children[0], '已补全模型数： 1 · 重启 DSH 后生效')
    const label = control.children[0]
    const box = label.children[0]
    assert.equal(box.props.type, 'checkbox')
    assert.equal(box.props.className, 'dct-efforts')
    assert.equal(box.props.checked, true)
    assert.equal(box.props.disabled, false)
    assert.equal(box.props['aria-label'], '自动补全推理档位')
    assert.equal(label.children[1].children[0], '自动')
    box.props.onChange({ target: { checked: false } })
    assert.deepEqual(asked, [false], 'moving the switch asked for nothing')

    // Before the first answer, and while a write is in flight, there is no state to show and
    // nothing to click; a profile the Host cannot find is shown the same way.
    for (const state of [null, { file: 'x', enabled: true, busy: true }, { file: null, enabled: true }]) {
      const [, pending] = render(state).children
      const pendingBox = pending.children[0].children[0]
      assert.equal(pendingBox.props.disabled, true, `the switch is live with nothing to write: ${JSON.stringify(state)}`)
      // What it shows is the wish, not the file: a write in flight stays on, and a profile with
      // no patch file still reports the state the Host remembered.
      assert.equal(pendingBox.props.checked, state !== null && state.enabled === true)
    }
    // Off says so, and the models still waiting are counted.
    const [, off] = render({ file: 'x', enabled: false, undeclared: ['a', 'b'] }).children
    assert.equal(off.children[0].children[0].props.checked, false)
    assert.equal(off.children[0].children[1].children[0], '关闭')
  } finally {
    booted.dispose()
  }
})

test('the DeepSeek deep-sea and whale styles are included in the page stylesheet', () => {
  const css = sliderCss()
  assert.ok(css.includes(".ces-inline[data-theme='deepseek'] .ces-energy"), 'DeepSeek energy style is missing')
  assert.ok(css.includes('#082f49 0%, #0369a1 30%, #0284c7 62%, #38bdf8 100%'), 'DeepSeek gradient is missing')
  assert.ok(css.includes('rgba(56, 189, 248, .6)'), 'DeepSeek cyan track glow is missing')
  assert.ok(css.includes('@keyframes ces-whale-swim'), 'Whale swimming animation is missing')
  assert.ok(css.includes('@keyframes ces-bubble-sweep'), 'Bubble sweep animation is missing')
  assert.ok(css.includes('@keyframes ces-ocean-sweep'), 'Ocean sweep animation is missing')
  assert.ok(css.includes('.ces-whale__svg'), 'Whale svg styling is missing')

  const booted = boot({})
  try {
    const tZh = booted.locale.bind('dshCustomTheme')
    assert.equal(tZh('effortThemeTitle'), '滑条特效风格')
    assert.equal(tZh('effortThemeCodex'), 'Codex 星空')
    assert.equal(tZh('effortThemeDeepSeek'), 'DeepSeek 深海')
  } finally {
    booted.dispose()
  }
})

test('the Gemini dot matrix keeps an independent four-color gradient beneath the dots', () => {
  const css = sliderCss()
  const track = ".ces-inline[data-theme='gemini'] .ces-track"
  assert.match(ruleAt(css, track), /background: linear-gradient\(90deg,/u)
  const fill = ruleAt(css, '.ces-gemini-track')
  assert.match(fill, /mask-image: linear-gradient/u)
  assert.match(ruleAt(css, '.ces-gemini-pixels'), /mask: url.*repeat-x/u)
  const motion = blockAt(css, '@media (prefers-reduced-motion: no-preference) and (forced-colors: none)')
  const activePixels = ".ces-inline[data-motion='full'] .ces-gemini-track[data-flow='1'] .ces-gemini-pixels"
  assert.match(ruleAt(motion, activePixels + '::after'), /animation: ces-gemini-wave/u)
  assert.doesNotMatch(ruleAt(motion, activePixels), /animation:|transform:/u)
  assert.match(motion, /animation: ces-gemini-glint/u)
  assert.doesNotMatch(blockAt(css, '@keyframes ces-gemini-glint'), /transform:/u)

  const booted = boot({})
  try {
    const tZh = booted.locale.bind('dshCustomTheme')
    assert.equal(tZh('effortThemeGemini'), 'Gemini 四色点阵')
  } finally {
    booted.dispose()
  }
})

test('the Claude terracotta ember, blooming motes and knob spark are included in the page stylesheet', () => {
  const css = sliderCss()
  assert.ok(css.includes(".ces-inline[data-theme='claude'] .ces-energy"), 'Claude energy style is missing')
  // The ember is the kiln the energy layer becomes at `ultrathink`: the heat gathers at the knob
  // over a fire that has darkened the whole way through.
  assert.ok(css.includes('radial-gradient(130% 170% at 100% 50%, rgba(255, 138, 70, .42) 0%, rgba(255, 138, 70, 0) 46%)'),
    'Claude ember gradient is missing')
  assert.ok(css.includes('linear-gradient(90deg, #22100a 0%, #34170d 55%, #4a1f10 100%)'), 'Claude kiln gradient is missing')
  assert.ok(css.includes('rgba(217, 119, 87, .5)'), 'Claude terracotta track glow is missing')
  assert.ok(css.includes('@keyframes ces-claude-ember'), 'Claude mote bloom animation is missing')
  assert.ok(css.includes('@keyframes ces-claude-turn'), 'Claude spark spin animation is missing')
  assert.ok(css.includes('@keyframes ces-claude-breathe'), 'Claude breath animation is missing')
  assert.ok(ruleAt(css, ".ces-inline[data-theme='claude'] .ces-star__dot").includes('background: #ffd9b0'),
    'the Claude motes are not burning in the ember colour')
  // The spark is drawn on the knob, so it must not take the pointer, and it turns while there is
  // thinking at all — the off level parks it, never the energy, which is only ever the glow.
  const spark = ruleAt(css, '.ces-claude-spark')
  assert.ok(spark.includes('pointer-events: none'), `the spark takes the pointer from the track: ${spark}`)
  // The spark is a dozen strokes, not one filled path: the rays' stroke and the hub seed's fill
  // are what carry the orange into the DOM.
  assert.ok(ruleAt(css, '.ces-claude-ray').includes('stroke: #d97757'), 'the rays are not drawn in the Claude orange')
  assert.ok(ruleAt(css, '.ces-claude-seed').includes('fill: #d97757'), 'the spark’s hub is not drawn in the Claude orange')
  const parked = leafRules(css).find((rule) => rule.selector.split(',').some((one) => one.trim() === ".ces-inline[data-off='1'] .ces-claude-spark"))
  assert.ok(parked !== undefined && parked.body.includes('animation-play-state: paused'),
    `the spark turns with nothing to think about: ${parked === undefined ? 'nothing parks it' : parked.body}`)
  // Less motion stops the spark and the words, but the motes keep flowing at the pace the
  // component slows them to: reduced motion must never freeze a mote outright.
  assert.ok(blockAt(css, '@media (prefers-reduced-motion: reduce)')
    .includes('.ces-claude-spark, .ces-claude-spark__whirl, .ces-claude-spark__breath, .ces-claude-verb { animation: none; }'),
    'the spark keeps turning for a reader who asked for less motion')
  const frozenMotes = leafRules(css).filter((rule) => rule.body.includes('animation: none')
    && rule.selector.split(',').some((one) => one.includes('.ces-star')))
  assert.equal(frozenMotes.length, 0,
    `the motes are stopped rather than slowed for a reader who asked for less motion: ${frozenMotes[0]?.selector ?? ''}`)

  const service = createLocale()
  const registered = new Map()
  const register = service.register
  service.register = (ns, dicts, dict) => {
    registered.set(ns, dicts)
    return register(ns, dicts, dict)
  }
  const booted = boot({ locale: service })
  try {
    assert.equal(booted.locale.bind('dshCustomTheme')('effortThemeClaude'), 'Claude 陶土星芒')
    assert.equal(registered.get('dshCustomTheme').en.effortThemeClaude, 'Claude Spark')
  } finally {
    booted.dispose()
  }
})

test('the MiniMax voiceprint, its ripple and the bars on its knob are included in the page stylesheet', () => {
  const css = sliderCss()
  assert.ok(css.includes(".ces-inline[data-theme='minimax'] .ces-track"), 'MiniMax track style is missing')
  // The voice is the part left of the knob: it is cut where the knob stands, and it is the only
  // layer that moves.
  const voice = rulesAt(css, '.ces-minimax-voice').find((body) => body.includes('clip-path'))
  assert.ok(voice !== undefined && voice.includes('calc(100% - var(--ces-minimax-edge, 0px))'), 'the voice is not cut at the knob')
  // The ripple is gated on the motion the reader asked for and on a voice that speaks, so it is
  // written once, at that selector, and nowhere else.
  assert.match(ruleAt(css, ".ces-inline[data-motion='full'][data-voice='1'] .ces-minimax-voice .ces-minimax-bar"), /animation: ces-minimax-speak/u)
  assert.ok(css.includes('@keyframes ces-minimax-speak'), 'the ripple has no keyframes')
  // The bars the knob carries stand at the loudness, so a level change eases them rather than
  // redrawing them. (The first rule that names the glyph is the one that hides it elsewhere.)
  const glyph = rulesAt(css, '.ces-minimax-glyph').find((body) => body.includes('transform: scaleY'))
  assert.ok(glyph !== undefined && /scaleY\(calc\(\.16 \+ \.84 \* var\(--ces-minimax-voice, 0\)\)\)/u.test(glyph),
    `the knob's bars do not stand at the loudness: ${glyph ?? 'no rule moves them'}`)

  const booted = boot({})
  try {
    const tZh = booted.locale.bind('dshCustomTheme')
    assert.equal(tZh('effortThemeMiniMax'), 'MiniMax 声波')
  } finally {
    booted.dispose()
  }
})

test("every look's signature part is hidden by the themed root, not by the host around it", () => {
  const css = sliderCss()
  // The bridge mounts the slider into a `.ces-inline` of its own that carries no theme, and the
  // slider root is portalled inside that host, so a hide rule written as a bare
  // `.ces-inline:not([data-theme=…])` matches through the host and hides the part under its own
  // theme as well — every signature part vanishes from all four looks. Each hide rule therefore has
  // to ask for the theme on the ancestor it speaks about.
  const parts = [
    ['.ces-whale-track', 'deepseek'],
    ['.ces-gemini-track', 'gemini'],
    ['.ces-claude-spark', 'claude'],
    ['.ces-minimax-track', 'minimax'],
    ['.ces-minimax-aura', 'minimax'],
    ['.ces-minimax-voice', 'minimax'],
    ['.ces-minimax-glyph', 'minimax'],
  ]
  for (const [part, theme] of parts) {
    const hides = leafRules(css).filter((rule) => rule.selector.split(',').some((one) => one.includes(part))
      && rule.body.includes('display: none'))
    assert.ok(hides.length >= 1, `${part} has no rule hiding it under the other looks`)
    for (const rule of hides) {
      for (const one of rule.selector.split(',').map((selector) => selector.trim()).filter((selector) => selector.includes(part))) {
        assert.ok(/^\.ces-inline\[data-theme\]:not\(\[data-theme='[a-z]+'\]\) /u.test(one),
          `this rule also matches the theme-less host the slider sits in: ${one}`)
        assert.ok(one.includes(`:not([data-theme='${theme}'])`),
          `the rule that hides ${part} does not name its own theme: ${one}`)
      }
    }
  }
})
test('the half mounts its sheets in one ranked order, whatever built them', () => {
  const booted = boot()
  const roles = booted.document.head.children
    .filter((node) => node.dataset.plugin === 'dsh-custom-theme')
    .map((node) => node.dataset.role)
  const ranks = roles.filter((role) => role in SHEET_RANK).map((role) => SHEET_RANK[role])
  assert.ok(ranks.length >= 3, `too few ranked sheets were mounted: ${roles.join(', ')}`)
  assert.deepEqual(ranks, [...ranks].sort((a, b) => a - b), `the sheets mounted out of rank order: ${roles.join(', ')}`)
  booted.dispose()
})

test('a sheet mounted late lands at its rank, and a re-mount keeps its seat', () => {
  // A row switched on from the plugins page is built after the page's own sheets: without
  // the rack its rules would land after every one of them, whatever the cascade wanted.
  documentStub.head.children.length = 0
  const rack = createSheetRack(documentStub)
  const pet = rack.mount({ role: 'pet', text: '.' })
  const theme = rack.mount({ role: 'theme', text: 'a { color: red }' })
  assert.deepEqual(
    documentStub.head.children.map((node) => node.dataset.role),
    ['theme', 'pet'],
    'the late, lower-ranked sheet was appended behind the one it must precede',
  )
  // The same role twice is the same seat: the text is rewritten, the position is kept.
  assert.equal(rack.mount({ role: 'theme', text: 'b { color: blue }' }), theme)
  assert.equal(theme.textContent, 'b { color: blue }')
  assert.deepEqual(documentStub.head.children.map((node) => node.dataset.role), ['theme', 'pet'])
  assert.ok(pet !== theme)
  rack.release()
  assert.equal(documentStub.head.children.length, 0, 'a released rack left a sheet behind')
  documentStub.head.children.length = 0
})
