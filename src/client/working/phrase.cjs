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
