const React = require('react')
const { SPEED_URL } = require('../shared/endpoints.cjs')

const namespace = 'extra-service-tier'
const tiers = ['standard', 'fast', 'ultrafast']
const normalizeTier = id => id === 'default' ? 'standard' : id
const tierKey = id => 'speed' + id[0].toUpperCase() + id.slice(1)

// The slider and the button are separate slot trees. Share only the confirmed
// visual state of an open menu; the Host alone owns session preferences.
const visible = new Map()
const listeners = new Set()
function subscribe(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

function useSliderSpeed(sessionId) {
  return React.useSyncExternalStore(subscribe, () => visible.get(sessionId)?.tier ?? 'standard')
}

function useMenuSpeed(sessionId, tier) {
  React.useLayoutEffect(() => {
    if (!tier || tier === 'standard') return
    const menu = { tier }
    visible.set(sessionId, menu)
    for (const notify of listeners) notify()
    return () => {
      // A replacement menu can already own the same session in another view.
      if (visible.get(sessionId) !== menu) return
      visible.delete(sessionId)
      for (const notify of listeners) notify()
    }
  }, [sessionId, tier])
}

function useForm(form) {
  const subscribe = React.useCallback(listener => form.subscribe(listener), [form])
  return React.useSyncExternalStore(subscribe, () => form.getSnapshot())
}

async function post(data) {
  const response = await fetch(SPEED_URL, {
    method: 'POST', credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data),
  })
  if (!response.ok) throw new Error('Inference speed unavailable')
  return response.json()
}

module.exports = { namespace, tiers, normalizeTier, tierKey, useForm, useMenuSpeed, useSliderSpeed, post }
