import Schema from '@deepseek-ai/schemastery'
import * as llm from '@deepseek-ai/dsh-llm'
import { canWrap, installPayload } from '../shared/pi-payload.mjs'
import { markSubpluginActive } from '../host/subplugins.mjs'

// Keep the original Cordis patch id so a move between bundles does not reset
// the user's allowlist, overrides or disabled flag.
export const name = 'extra-service-tier'
export const inject = ['llm']

// Read old profiles without a migration write. `default` is no longer a
// separate request mode: an explicit old rule still wins over its parent.
const tiers = ['standard', 'fast', 'ultrafast']
const storedTiers = [...tiers, 'default']
const protocols = new Set(['openai-responses', 'openai-completions', 'openai-codex-responses'])

export const Config = Schema.object({
  defaultTier: Schema.union(storedTiers).default('standard').volatile(),
  routes: Schema.array(Schema.object({
    provider: Schema.string().required(),
    model: Schema.string().default(''),
    tier: Schema.union(['inherit', ...storedTiers]).default('inherit'),
  })).default([]).volatile(),
})

// A rule grants access as well as optionally overriding the less specific rule.
function configured(config, provider, model) {
  const rules = config.routes.get()
  const exact = rules.find(r => r.provider === provider && r.model === model)
  const group = rules.find(r => r.provider === provider && (r.model === '' || r.model === undefined))
  if (!exact && !group) return
  const tier = [exact?.tier, group?.tier, config.defaultTier.get()].find(t => storedTiers.includes(t))
  return tier === 'default' || !tier ? 'standard' : tier
}

function applyTier(body, tier) {
  if (tier === 'standard') {
    if (!Object.hasOwn(body, 'service_tier')) return body
    const { service_tier, ...rest } = body
    return rest
  }
  return { ...body, service_tier: tier === 'fast' ? 'priority' : 'ultrafast' }
}

export function apply(ctx, config) {
  ctx.effect(() => markSubpluginActive(name))
  // The live Session object, not its reusable id, owns a temporary choice.
  const overrides = new WeakMap()
  const sessionOf = id => ctx.get('sessions')?.get(id)
  const adapterOf = id => ctx.get('llm')?.adapters?.get(id)?.adapter
  const supported = typeof llm.isAgentLoopRequest === 'function'
  let dispatchFailed = false
  function warn() {
    if (dispatchFailed) return
    dispatchFailed = true
    console.warn('extra-service-tier: DSH / pi-ai 请求接口不兼容，未应用速度偏好。请检查插件版本。')
  }

  const service = {
    catalog() {
      const providers = []
      // Report a dispatch failure once; a refresh rechecks current snapshots.
      let incompatible = dispatchFailed
      dispatchFailed = false
      if (!supported) return { providers, incompatible: true }
      let error = false
      // Only the already configured descriptors. listModels() would resolve
      // credentials; never expose provider profiles, headers or endpoints.
      for (const { id, name } of ctx.get('llm').listProviders()) {
        try {
          const adapter = adapterOf(id)
          if (!canWrap(adapter) || typeof adapter.current !== 'function') {
            if (config.routes.get().some(r => r.provider === id)) incompatible = true
            continue
          }
          const collection = adapter.current().models
          if (typeof collection.streamSimple !== 'function' || typeof collection.getModels !== 'function') {
            incompatible = true
            continue
          }
          const models = collection.getModels(id).filter(m => protocols.has(m.api))
            .map(({ id, name, api }) => ({ id, name, api }))
          if (models.length) providers.push({ id, name, models })
        } catch { error = true }
      }
      return { providers, incompatible, error }
    },
    session({ sessionId, provider, model, tier }) {
      const session = typeof sessionId === 'string' && sessionOf(sessionId)
      if (!session || !supported) return { available: false }
      if (!provider && !model) ({ provider, model } = ctx.get('agentDefaultModel')?.currentSelection() ?? {})
      if (!provider || !model) return { available: false }
      const preference = configured(config, provider, model)
      if (!preference) return { available: false }
      const adapter = adapterOf(provider)
      const models = canWrap(adapter) && adapter.current?.()?.models
      if (typeof models?.streamSimple !== 'function' || !protocols.has(models.getModel?.(provider, model)?.api)) return { available: false }
      if (tier === 'inherit') overrides.delete(session)
      else if (tiers.includes(tier)) overrides.set(session, tier)
      else if (tier !== undefined) return { available: false }
      return { available: true, provider, model, configured: preference, override: overrides.get(session) ?? 'inherit' }
    },
  }

  // Use Connection's authenticated API, not the public theme asset route.
  // Headless sessions must not need a Web transport for the policy to run.
  ctx.inject(['connection'], child => {
    child.effect(() => child.connection.fetch.register({
      path: '/api/dsh-custom-theme/service-tier', methods: ['POST'], requestBody: 'buffered',
      async fetch(request) {
        const body = await request.json().catch(() => null)
        if (body?.op !== 'catalog' && body?.op !== 'session') return new Response(null, { status: 400 })
        try {
          return Response.json(service[body.op](body))
        } catch {
          return new Response(null, { status: 503 })
        }
      },
    }))
  })

  if (!supported) return warn()
  installPayload(ctx, request => {
    if (!llm.isAgentLoopRequest(request)) return
    const preference = configured(config, request.provider, request.model)
    if (!preference) return
    const tier = overrides.get(sessionOf(request.sessionId)) ?? preference
    return (body, selected) => protocols.has(selected.api) ? applyTier(body, tier) : body
  }, warn)
}
