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
