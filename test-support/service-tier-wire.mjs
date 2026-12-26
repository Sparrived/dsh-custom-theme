import assert from 'node:assert/strict'
import { once } from 'node:events'
import { createServer } from 'node:http'
import { createRequire, registerHooks } from 'node:module'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { zstdDecompressSync } from 'node:zlib'

// Launched by service-tier.test.mjs outside Node's default test discovery.
// Only the isolated test process resolves the host's peer packages this way.
const parentURL = pathToFileURL(join(process.env.DSH_INSTALL_DIR, 'package.json')).href
const { WebSocketServer } = createRequire(parentURL)('ws')
registerHooks({ resolve(id, context, next) {
  return next(id, id.startsWith('@deepseek-ai/') || id.startsWith('@earendil-works/') ? { ...context, parentURL } : context)
} })
const { Context } = await import('@deepseek-ai/cordis')
const llm = await import('@deepseek-ai/dsh-llm')
const { PiAiAdapter } = await import('@deepseek-ai/dsh-llm-pi-ai')
const speed = await import('../src/service-tier/index.mjs')
const protocols = {
  'openai-responses': await import('@earendil-works/pi-ai/api/openai-responses'),
  'openai-completions': await import('@earendil-works/pi-ai/api/openai-completions'),
  'openai-codex-responses': await import('@earendil-works/pi-ai/api/openai-codex-responses'),
}
const paths = { responses: '/v1/responses', chat: '/v1/chat/completions', codex: '/v1/codex/responses' }
const requests = []
let rejectNext = false
function events(path) {
  if (path === paths.chat) return [{ id: 'mock', choices: [{ index: 0, delta: { content: 'ok' }, finish_reason: 'stop' }] }]
  const item = { id: 'msg_1', type: 'message', role: 'assistant', content: [] }
  const part = { type: 'output_text', text: 'ok', annotations: [] }
  const complete = { ...item, status: 'completed', content: [part] }
  return [
    { type: 'response.output_item.added', output_index: 0, item },
    { type: 'response.content_part.added', output_index: 0, content_index: 0, part: { ...part, text: '' } },
    { type: 'response.output_text.delta', output_index: 0, content_index: 0, delta: 'ok' },
    { type: 'response.output_item.done', output_index: 0, item: complete },
    { type: 'response.completed', response: { id: 'mock', status: 'completed', output: [complete] } },
  ]
}
const server = createServer(async (req, res) => {
  const chunks = []
  for await (const chunk of req) chunks.push(chunk)
  const data = Buffer.concat(chunks)
  const body = JSON.parse(req.headers['content-encoding'] === 'zstd' ? zstdDecompressSync(data) : data)
  assert.equal(req.headers['x-amkr-codex-tier'], undefined)
  assert.ok(!Object.hasOwn(body, 'service_tier_policy'))
  requests.push({ path: req.url, body })
  if (rejectNext) {
    rejectNext = false
    res.writeHead(503, { 'content-type': 'application/json' })
    return res.end(JSON.stringify({ error: { message: 'mock unavailable' } }))
  }
  res.writeHead(200, { 'content-type': 'text/event-stream' })
  for (const event of events(req.url)) res.write(`data: ${JSON.stringify(event)}\n\n`)
  res.end('data: [DONE]\n\n')
})
const sockets = new WebSocketServer({ server })
sockets.on('connection', (socket, req) => {
  assert.equal(req.headers['x-amkr-codex-tier'], undefined)
  socket.on('message', data => {
    requests.push({ path: req.url, body: JSON.parse(data) })
    for (const event of events(req.url)) socket.send(JSON.stringify(event))
  })
})
server.listen(0, '127.0.0.1')
await once(server, 'listening')
const baseUrl = `http://127.0.0.1:${server.address().port}/v1`
const provider = 'gateway'
const descriptions = { responses: 'openai-responses', chat: 'openai-completions', codex: 'openai-codex-responses' }
function profile(provider) {
  const models = Object.entries(descriptions).map(([id, api]) => Object.freeze({
    provider, id, name: id, baseUrl, api, reasoning: true, input: ['text'], contextWindow: 64000, maxTokens: 4096,
    cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
  }))
  return {
    modelErrors: new Map(), configuredMaxTokens: new Map(), streamIdleTimeoutMs: 5000, transport: 'sse',
    piProvider: {
      id: provider, name: provider, auth: { apiKey: { name: 'mock', resolve: async () => ({ source: 'mock', auth: {} }) } },
      getModels: () => models,
      streamSimple: (model, ...args) => protocols[model.api].streamSimple(model, ...args),
      stream: (model, ...args) => protocols[model.api].stream(model, ...args),
    },
  }
}
let profiles = new Map([provider, 'outside'].map(id => [id, profile(id)]))
const ctx = new Context()
const runtime = new llm.LlmRuntime(ctx)
const sessions = new Map([['a', {}], ['b', {}]])
ctx.provide('sessions', sessions)
ctx.provide('dshHome', process.cwd())
let route
ctx.provide('connection', { fetch: { register(options) {
  route = options
  return () => { route = undefined }
} } })
async function post(op, fields = {}) {
  assert.equal(route.path, '/api/dsh-custom-theme/service-tier')
  const response = await route.fetch(new Request(baseUrl + route.path, {
    method: 'POST', body: JSON.stringify({ op, ...fields }),
  }))
  assert.equal(response.status, 200)
  return response.json()
}
const mockClaim = { 'https://api.openai.com/auth': { chatgpt_account_id: 'mock' } }
const adapter = new PiAiAdapter({ profiles: () => profiles,
  resolveApiKey: async () => `fake.${Buffer.from(JSON.stringify(mockClaim)).toString('base64url')}.fake`,
})

// Simulate an existing callback returning a frozen replacement.
const stream = adapter.streamWithSnapshot
let seed = false
let priorCalls = 0
adapter.streamWithSnapshot = function (request, snapshot) {
  if (!seed) return stream.call(this, request, snapshot)
  const { models } = snapshot
  return stream.call(this, request, { ...snapshot, models: {
    getModel: models.getModel.bind(models),
    streamSimple(model, context, options) {
      return models.streamSimple(model, context, { ...options, async onPayload(body) {
        priorCalls++
        return Object.freeze({ ...body, service_tier: 'flex', metadata: { origin: 'prior' } })
      } })
    },
  } })
}
const original = adapter.streamWithSnapshot
runtime.registerAdapter([...profiles.keys()], adapter)
async function send(model = 'responses', { sessionId = 'a', route = provider, purpose, loop = true, history = [], replace = false,
  signal = new AbortController().signal, expectError = false } = {}) {
  const call = await runtime.prepareCall({ provider: route, model, reasoningEffort: 'high' }, signal)
  if (replace) {
    profiles = new Map(profiles)
    adapter.current()
  }
  const request = Object.freeze({ ...call.config, sessionId, purpose, signal, messages: Object.freeze([
    llm.createUserMessage({ content: [{ type: 'text', text: `session-${sessionId}` }] }), ...history,
  ]) })
  let finish
  for await (const chunk of call.stream(loop ? llm.markAgentLoopRequest(request) : request)) {
    if (!expectError && chunk.type === 'finish' && chunk.reason.kind === 'error') assert.fail(chunk.reason.failure?.message ?? 'mock stream error')
    if (chunk.type === 'finish') finish = chunk.reason.kind
  }
  assert.equal(finish, expectError ? 'error' : 'stop')
  const last = requests.at(-1)
  assert.equal(last.path, paths[model])
  assert.equal(last.body.model, model)
  assert.equal(last.body.reasoning?.effort ?? last.body.reasoning_effort, 'high')
  return last.body
}
const config = { defaultTier: 'fast', routes: [{ provider }] }
const choice = (sessionId, tier) => post('session', { sessionId, provider, model: 'responses', tier })
const noTier = body => assert.ok(!Object.hasOwn(body, 'service_tier'))
try {
  const fiber = ctx.plugin(speed, {})
  await fiber.await()
  const catalog = await post('catalog')
  assert.equal(catalog.incompatible, false)
  assert.equal(catalog.providers[0].models.length, 3)
  assert.equal((await choice('a', 'fast')).available, false)
  noTier(await send())
  await fiber.update({ routes: [{ provider }] })
  await fiber.await()
  assert.equal((await choice('a')).configured, 'standard')
  assert.equal((await choice('a', 'default')).available, false)
  seed = true
  noTier(await send())
  assert.equal((await send('responses', { route: 'outside' })).service_tier, 'flex')
  assert.equal((await send('responses', { purpose: 'title' })).service_tier, 'flex')
  assert.equal((await send('responses', { loop: false })).service_tier, 'flex')
  await fiber.update(config)
  await fiber.await()
  for (const model of Object.keys(paths)) {
    const count = priorCalls
    for (const [tier, expected] of [['standard', undefined], ['fast', 'priority'], ['ultrafast', 'ultrafast']]) {
      assert.equal((await choice('a', tier)).override, tier)
      const body = await send(model)
      assert.deepEqual(body.metadata, { origin: 'prior' })
      if (expected === undefined) noTier(body)
      else assert.equal(body.service_tier, expected)
    }
    assert.equal(priorCalls - count, 3)
    console.log(`${paths[model]}: flex → [absent, priority, ultrafast]; effort=high`)
  }
  seed = false
  assert.equal((await choice('b', 'standard')).override, 'standard')
  await Promise.all([send(), send('responses', { sessionId: 'b' })])
  const pair = requests.slice(-2).map(x => x.body)
  assert.equal(pair.find(x => JSON.stringify(x.input).includes('session-a')).service_tier, 'ultrafast')
  noTier(pair.find(x => JSON.stringify(x.input).includes('session-b')))
  sessions.set('a', {}) // Reopen with the same id, not the same live Session.
  assert.equal((await send('responses', { replace: true })).service_tier, 'priority')
  await fiber.update({ ...config, routes: [{ provider, model: 'responses' }] })
  await fiber.await()
  noTier(await send('chat'))
  // Prepared calls are single-use; a loop retry prepares a fresh call with the same signal.
  const signal = new AbortController().signal
  rejectNext = true
  assert.equal((await send('responses', { signal, expectError: true })).service_tier, 'priority')
  await choice('a', 'standard')
  noTier(await send('responses', { signal }))
  await choice('a', 'inherit')
  profiles = new Map(profiles).set(provider, { ...profile(provider), transport: 'auto' })
  await fiber.update(config)
  await fiber.await()
  const frame = await send('codex')
  assert.equal(frame.type, 'response.create', 'must use a WebSocket frame, not an SSE fallback')
  assert.equal(frame.service_tier, 'priority')
  console.log('Codex WebSocket response.create: priority; effort=high')
  await fiber.update({ ...config, routes: [{ provider, tier: 'ultrafast' }, { provider, model: 'responses', tier: 'default' }] })
  await fiber.await()
  seed = true
  assert.equal((await choice('a')).configured, 'standard', 'legacy default is standard, not inherit')
  noTier(await send())
  assert.equal((await send('chat')).service_tier, 'ultrafast')
  seed = false

  if (process.env.DEP_TEST_ROOT) await checkAudio(fiber)
  else await fiber.dispose()
  assert.equal(route, undefined)
  assert.equal(adapter.streamWithSnapshot, original)
  seed = true
  assert.equal((await send()).service_tier, 'flex')

  // A future adapter that locks its implementation must remain usable.
  Object.defineProperty(adapter, 'streamWithSnapshot', { configurable: false, writable: false })
  const locked = ctx.plugin(speed, config)
  await locked.await()
  assert.equal((await send()).service_tier, 'flex')
  assert.equal((await post('catalog')).incompatible, true)
  await locked.dispose()
} finally {
  protocols['openai-codex-responses'].closeOpenAICodexWebSocketSessions()
  for (const client of sockets.clients) client.terminate()
  sockets.close()
  await ctx.fiber.dispose()
  server.closeAllConnections()
  await new Promise(resolve => server.close(resolve))
}

// Optional cross-bundle regression; the theme runs without DEP installed.
async function checkAudio(fiber) {
  const { installReplay, saveAudio } = await import(pathToFileURL(join(process.env.DEP_TEST_ROOT, 'src/audio/direct.mjs')))
  const audio = ctx.plugin(c => installReplay(c, { directRoutes: { get: () => 'gateway/chat' } }))
  await audio.await()
  const selected = adapter.current().models.getModel(provider, 'chat')
  const receipt = await saveAudio(ctx, { session: 'a', selected }, Buffer.from('mock'), 'wav', 'file')
  const history = [
    llm.createAssistantMessage({ source: { provider, model: 'chat' }, content: [{ type: 'tool-call', id: 'call_a', name: 'listen_audio', arguments: '{}' }] }),
    llm.createToolResultMessage({ callId: 'call_a', isError: false, content: [{ type: 'text', text: receipt }] }),
  ]
  const withAudio = async () => {
    const body = await send('chat', { history })
    assert.equal(body.messages.flatMap(m => m.content).filter(p => p?.type === 'input_audio').length, 1)
    return body
  }
  seed = true
  const wrapper = adapter.streamWithSnapshot
  assert.equal((await withAudio()).service_tier, 'ultrafast')
  assert.equal(adapter.streamWithSnapshot, wrapper, 'both bundles should share one wrapper')
  await fiber.dispose()
  assert.equal(route, undefined)
  assert.equal((await withAudio()).service_tier, 'flex')
  const reloaded = ctx.plugin(speed, config)
  await reloaded.await()
  assert.equal((await withAudio()).service_tier, 'priority')
  await audio.dispose()
  const body = await send('chat', { history })
  assert.equal(body.service_tier, 'priority')
  assert.ok(!JSON.stringify(body).includes('input_audio'))
  await reloaded.dispose()
  console.log('DEP audio: single wrapper, both disposal orders and reload passed')
}
