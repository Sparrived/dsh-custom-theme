/**
 * The running label's two sources: the model's own clause, and the reader's rotation.
 *
 * `working/phrase.cjs` reads one English progressive clause out of a reasoning tail;
 * `working/feed.cjs` finds that tail in the shell's live chat view and hands the clause
 * to the label the plugin rewords. Neither needs a window: the reading is a string in,
 * a string or null out, and the feed is driven here through the two services the shell
 * publishes, as the bundle's `apply` reaches them.
 *
 * What only a live turn can show — the label on screen wearing that wording — is not
 * asserted anywhere; `test/browser/working-row.mjs` says the same about the wording it
 * cannot start a turn for.
 */

import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import test from 'node:test'

import { boot } from './harness.mjs'

const require = createRequire(import.meta.url)
const { PHRASE_TAIL_CHARS, activityPhrase } = require('../src/client/working/phrase.cjs')
const { WORKING_SOURCE_DEFAULT, readSavedWorking } = require('../src/client/working/constants.cjs')

/** The browser half's sources, asserted on where a boot cannot reach the settings row. */
const ENTRY_SOURCE = readFileSync(new URL('../src/client/index.cjs', import.meta.url), 'utf8')
const WORKING_SOURCE = readFileSync(new URL('../src/client/working/index.cjs', import.meta.url), 'utf8')
const PAGE_SOURCE = readFileSync(new URL('../src/client/settings/page.cjs', import.meta.url), 'utf8')

test('a present progressive clause is read out of the sentence the model wrote', () => {
  assert.equal(activityPhrase("I'm checking the composer row."), 'Checking the composer row')
  // The qualifier class belongs to the clause, not to the label: "now" and "still" are
  // what a model writes while it narrates, and they are dropped with the auxiliary.
  assert.equal(activityPhrase('I am now walking the tree.'), 'Walking the tree')
  assert.equal(activityPhrase('I still have been reading the file, so far.'), 'Reading the file')
})

test('a sentence still growing is not read, and neither is a negated clause', () => {
  // No stop at the end: the sentence the model is in the middle of says nothing yet.
  assert.equal(activityPhrase('I am checking the row'), null)
  assert.equal(activityPhrase("I'm not changing the header."), null)
  // The clause before a denial still speaks: the newest sentence hands the label nothing.
  assert.equal(activityPhrase("I'm reading the diff. I'm not changing the header."), 'Reading the diff')
})

test('a quotation, a nominal -ing and a Chinese reasoning tail all read as no clause', () => {
  assert.equal(activityPhrase('The file says "I am thinking about it".'), null)
  assert.equal(activityPhrase('There is nothing left.'), null)
  assert.equal(activityPhrase('It is morning again.'), null)
  assert.equal(activityPhrase('我先看一下这个文件，然后再决定。'), null)
})

test('only the tail of a long reasoning is read, and an unchanged tail answers at once', () => {
  const long = `${'Filler sentence about the repository. '.repeat(60)}I am reading the last line.`
  assert.equal(activityPhrase(long), 'Reading the last line')
  // The same text answered twice is one comparison: the reading is cached against the
  // text it was made from, which is what keeps a streaming label's per-second read cheap.
  assert.equal(activityPhrase(long), 'Reading the last line')
  assert.equal(activityPhrase('x'.repeat(PHRASE_TAIL_CHARS + 10)), null)
})

/** One live chat snapshot, shaped as the shell's chat view publishes it. */
function chatSnapshot({ blocks, status = 'running', turnStatus = 'open' }) {
  const step = { data: { get: (kind) => (kind === 'assistant-step' ? { status, blocks } : undefined) } }
  const turn = { turn: 1, status: turnStatus, steps: [step] }
  return { timeline: { turnOrder: [1], turns: new Map([[1, turn]]) } }
}

/** The two client services `working/feed.cjs` reads, with one session's snapshot behind them. */
function services(snapshot, sessionId = 's1') {
  return {
    uiSession: { current: { value: { key: sessionId } } },
    uiConversation: {
      binding: (id) => (id === sessionId
        ? { target: (name) => (name === 'chat' ? { getSnapshot: () => snapshot } : null) }
        : undefined),
    },
  }
}

test('the label wears the clause the running step is narrating', () => {
  const booted = boot({
    services: services(chatSnapshot({ blocks: [{ kind: 'reasoning', text: "I'm checking the drain." }] })),
  })
  assert.equal(booted.t('chat.deepDiving'), 'Checking the drain')
  // The clock template keeps everything the shell puts after the wording.
  assert.equal(booted.t('chat.deepDivingFor', { duration: '13秒' }), 'Checking the drain，用时 13秒 ···')
})

test('a turn that stopped reasoning hands the label back to the rotation', () => {
  // The newest block is the answer, so the clause the model reasoned to is no longer
  // what the turn is doing — the reader's own phrases stand under it again.
  const answering = boot({
    working: { texts: ['大肥鱼吃饭中'], interval: 2400 },
    services: services(chatSnapshot({ blocks: [{ kind: 'reasoning', text: "I'm checking the drain." }, { kind: 'text', text: 'Done.' }] })),
  })
  assert.equal(answering.t('chat.deepDiving'), '大肥鱼吃饭中')

  const closed = boot({
    working: { texts: ['大肥鱼吃饭中'], interval: 2400 },
    services: services(chatSnapshot({ blocks: [{ kind: 'reasoning', text: "I'm checking the drain." }], turnStatus: 'closed' })),
  })
  assert.equal(closed.t('chat.deepDiving'), '大肥鱼吃饭中')

  const settled = boot({
    working: { texts: ['大肥鱼吃饭中'], interval: 2400 },
    services: services(chatSnapshot({ blocks: [{ kind: 'reasoning', text: "I'm checking the drain." }], status: 'settled' })),
  })
  assert.equal(settled.t('chat.deepDiving'), '大肥鱼吃饭中')
})

test('a shell without the chat view, or a reader who chose the rotation, keeps the phrases', () => {
  const noServices = boot({ working: { texts: ['大肥鱼吃饭中'], interval: 2400 } })
  assert.equal(noServices.t('chat.deepDiving'), '大肥鱼吃饭中')

  const homePage = boot({
    working: { texts: ['大肥鱼吃饭中'], interval: 2400 },
    services: { uiSession: { current: { value: {} } }, uiConversation: { binding: () => undefined } },
  })
  assert.equal(homePage.t('chat.deepDiving'), '大肥鱼吃饭中')

  const chosen = boot({
    working: { texts: ['大肥鱼吃饭中'], source: 'phrases', interval: 2400 },
    services: services(chatSnapshot({ blocks: [{ kind: 'reasoning', text: "I'm checking the drain." }] })),
  })
  assert.equal(chosen.t('chat.deepDiving'), '大肥鱼吃饭中', 'the chosen source was overridden by a clause')
})

test('with no phrase and no clause the shell wording is left alone', () => {
  const booted = boot({ services: services(chatSnapshot({ blocks: [{ kind: 'reasoning', text: '我先看一下。' }] }) ) })
  assert.equal(booted.t('chat.deepDiving'), '深度求索中')
  assert.equal(booted.t('chat.deepDivingFor', { duration: '13秒' }), '深度求索中，用时 13秒 ···')
  // A reader whose source is the rotation and who configured none is not touched at all.
  const untouched = boot({ working: { texts: [], source: 'phrases' } })
  assert.equal(untouched.locale.translate, untouched.originalTranslate, 'the lookup was replaced with nothing to say')
})

test('the source is stored, normalized, and offered by the settings card', () => {
  assert.equal(WORKING_SOURCE_DEFAULT, 'reasoning')
  const storage = new Map()
  const original = globalThis.localStorage
  globalThis.localStorage = { getItem: (key) => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value) }
  try {
    assert.equal(readSavedWorking().source, 'reasoning', 'an empty store did not take the default')
    storage.set('dsh-custom-theme.working', JSON.stringify({ source: 'phrases' }))
    assert.equal(readSavedWorking().source, 'phrases')
    // An unknown value is dropped the way an unknown effect is: only listed ones draw.
    storage.set('dsh-custom-theme.working', JSON.stringify({ source: 'nonsense' }))
    assert.equal(readSavedWorking().source, 'reasoning')
  } finally {
    globalThis.localStorage = original
  }
  // The write path has to carry the field too, or the next save would drop the choice.
  assert.match(WORKING_SOURCE, /source: next\.source/u)
  assert.match(PAGE_SOURCE, /dct-source/u)
  assert.match(PAGE_SOURCE, /WORKING_SOURCE_LABELS\[source\]/u)
  // And the feed is built once, from the entry, and handed to the label's own feature.
  assert.match(ENTRY_SOURCE, /createWorking\(\{ ctx, feed: createWorkingFeed\(\{ ctx \}\) \}\)/u)
})
