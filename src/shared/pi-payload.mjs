import { AsyncLocalStorage } from 'node:async_hooks'

// rc.4 prepares a snapshot *before* llm/stream, then projects the frozen
// request and dispatches lazily. Bind the edits to this dispatch, not to a
// session's last request, the current model collection, or a global SDK.
// Both independently installable bundles carry this small adapter. Discover
// one another on our own wrapper only; no global registry or SDK modification.
const shared = Symbol.for('sparrived.dsh.pi-payload.v1')

export function canWrap(adapter) {
  if (typeof adapter?.streamWithSnapshot !== 'function') return false
  const own = Object.getOwnPropertyDescriptor(adapter, 'streamWithSnapshot')
  return own ? own.configurable : Object.isExtensible(adapter)
}

function withPayload(models, edits) {
  return Object.create(models, {
    getModel: { value: models.getModel.bind(models) },
    streamSimple: { value(model, context, options) {
      const { request, handlers } = edits
      if (model?.id !== request.model || model.provider !== request.provider || options?.sessionId !== request.sessionId) {
        return models.streamSimple(model, context, options)
      }
      const previous = options.onPayload
      const forwarded = {
        async onPayload(payload, wireModel) {
          edits.called = true
          const prior = await previous?.call(this, payload, wireModel)
          let body = prior === undefined ? payload : prior
          if (!body || typeof body !== 'object' || Array.isArray(body)) return prior
          for (const { owner, edit, warn } of handlers) {
            if (!owner.active) continue
            try {
              body = await edit(body, model, context, { sessionId: request.sessionId, signal: options.signal })
            } catch {
              warn()
            }
          }
          return body
        },
      }
      // pi-ai enumerates its options. Let it resolve them itself, without
      // spreading credentials into a plugin-owned copy or changing the original.
      for (const key of Object.keys(options)) {
        if (key !== 'onPayload') Object.defineProperty(forwarded, key, { enumerable: true, get: () => options[key] })
      }
      return models.streamSimple(model, context, forwarded)
    } },
  })
}

function acquire(adapter) {
  const descriptor = Object.getOwnPropertyDescriptor(adapter, 'streamWithSnapshot')
  const original = adapter.streamWithSnapshot
  const dispatch = new AsyncLocalStorage()
  function stream(options, snapshot, ...rest) {
    const edits = dispatch.getStore()
    const request = edits?.request
    if (request && options && !options.purpose && options.provider === request.provider
      && options.model === request.model && options.sessionId === request.sessionId && options.signal === request.signal) {
      try {
        const models = snapshot.models
        if (typeof models.streamSimple !== 'function') throw new TypeError()
        snapshot = { ...snapshot, models: withPayload(models, edits) }
      } catch {
        for (const { warn } of edits.handlers) warn()
      }
    }
    return original.call(this, options, snapshot, ...rest)
  }
  const bridge = {
    dispatch, users: 0,
    release() {
      if (--bridge.users || adapter.streamWithSnapshot !== stream) return
      if (descriptor) Object.defineProperty(adapter, 'streamWithSnapshot', descriptor)
      else delete adapter.streamWithSnapshot
    },
  }
  Object.defineProperty(stream, shared, { value: bridge })
  Object.defineProperty(adapter, 'streamWithSnapshot', { value: stream, configurable: true, writable: true })
  return bridge
}

// Async generators execute under the caller of next(), not their creator.
function scoped(dispatch, edits, next) {
  const result = dispatch.run(edits, next)
  if (!result?.[Symbol.asyncIterator]) return result
  return {
    [Symbol.asyncIterator]() {
      const iterator = dispatch.run(edits, () => result[Symbol.asyncIterator]())
      return {
        async next(...args) {
          const step = await dispatch.run(edits, () => iterator.next(...args))
          // A successful stream with no callback indicates a changed adapter contract.
          if (edits && !edits.called && step.value?.type === 'finish' && step.value.reason?.kind === 'stop') {
            for (const { owner, warn } of edits.handlers) if (owner.active) warn()
          }
          return step
        },
        return: (...args) => dispatch.run(edits, () => iterator.return?.(...args) ?? { done: true }),
      }
    },
  }
}

/** Each feature selects a request-local edit or returns undefined to pass through. */
export function installPayload(ctx, select, warn) {
  const owner = { active: true }
  const held = new Set()
  ctx.effect(() => () => {
    owner.active = false
    for (const bridge of held) bridge.release()
    held.clear()
  })
  ctx.on('llm/stream', (request, next) => {
    let bridge, current, edits
    try {
      const adapter = ctx.get('llm')?.adapters?.get(request.provider)?.adapter
      bridge = adapter?.streamWithSnapshot?.[shared]
      current = bridge?.dispatch.getStore()
      const edit = !request.purpose && request.sessionId && select(request)
      if (edit) {
        if (!canWrap(adapter)) throw new TypeError()
        bridge ??= acquire(adapter)
        if (!held.has(bridge)) {
          held.add(bridge)
          bridge.users++
        }
        const handler = { owner, edit, warn }
        if (current?.request === request) current.handlers.push(handler)
        else edits = { request, handlers: [handler] }
      }
    } catch {
      warn()
    }
    // A nested auxiliary call can share the outer signal and route. Mask the
    // outer scope even when the nested call has no edits of its own.
    return edits || (current && current.request !== request) ? scoped(bridge.dispatch, edits, next) : next()
  })
}
