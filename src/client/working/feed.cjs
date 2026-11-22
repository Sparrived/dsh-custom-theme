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
