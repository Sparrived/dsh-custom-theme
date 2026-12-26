const React = require('react')
const { h } = require('../shared/element.cjs')
const { tiers, normalizeTier, tierKey, useForm, post } = require('./shared.cjs')

const option = (value, label) => h('option', { key: value, value }, label)
const label = item => item.name && item.name !== item.id ? `${item.name} (${item.id})` : item.id
const hint = text => h('div', { className: 'dct-hint' }, text)

function SpeedSettings({ form, t, send = post }) {
  const snapshot = useForm(form)
  const [catalog, setCatalog] = React.useState(null)
  const [reload, setReload] = React.useState(0)
  const [provider, setProvider] = React.useState('')
  const [model, setModel] = React.useState(null)
  const [draft, setDraft] = React.useState(null)
  const [status, setStatus] = React.useState('')
  React.useEffect(() => {
    setStatus(current => current === 'speedSaved' ? '' : current)
  }, [snapshot.revision])
  React.useEffect(() => {
    if (snapshot.status !== 'ready') return
    let live = true
    setCatalog(null)
    send({ op: 'catalog' }).then(value => { if (live) setCatalog(value) },
      () => { if (live) setCatalog({ error: true, providers: [] }) })
    return () => { live = false }
  }, [snapshot.status, reload])
  if (snapshot.status !== 'ready') return hint(t(snapshot.status === 'loading' ? 'loading' : 'rowNotMounted'))

  const values = draft ?? snapshot.value ?? {}
  const base = normalizeTier(values.defaultTier ?? 'standard')
  const routes = (values.routes ?? []).map(rule => rule.tier === 'default' ? { ...rule, tier: 'standard' } : rule)
  const busy = status === 'speedSaving'
  const disabled = !snapshot.writable || busy
  const providers = catalog?.providers ?? []
  const selected = providers.find(p => p.id === provider)
  const duplicate = routes.some(r => r.provider === provider && (r.model || '') === model)
  function change(defaultTier, routes) {
    setDraft({ defaultTier, routes, revision: draft?.revision ?? snapshot.revision })
    setStatus('')
  }
  async function save() {
    setStatus('speedSaving')
    try {
      const ops = ['defaultTier', 'routes'].map(key => ({ op: 'set', path: [key], value: draft[key] }))
      const ok = await form.mutate(ops, draft.revision)
      if (ok) setDraft(null)
      setStatus(ok ? 'speedSaved' : 'speedSaveFailed')
    } catch { setStatus('speedSaveFailed') }
  }
  const select = (label, value, choices, update, locked) => h('select', {
    className: 'dct-select', 'aria-label': label, value, disabled: disabled || !!locked,
    onChange: e => update(e.target.value),
  }, ...choices)
  const button = (key, onClick, disabled, label) => h('button', {
    type: 'button', className: 'dct-button', 'aria-label': label, disabled, onClick,
  }, t(key))
  const choices = tiers.map(id => option(id, t(tierKey(id))))
  const ruleRow = (rule, i) => {
    const name = rule.provider + ' / ' + (rule.model || t('speedAll'))
    const group = rule.model && routes.find(r => r.provider === rule.provider && !r.model)
    const inherited = tiers.includes(group?.tier) ? group.tier : base
    const present = providers.some(p => p.id === rule.provider && (!rule.model || p.models.some(m => m.id === rule.model)))
    return h('div', { className: 'dct-row', key: JSON.stringify([rule.provider, rule.model]) },
      h('div', { className: 'dct-text' }, name, catalog && !catalog.error && !present && hint(t('speedMissing'))),
      select(name, rule.tier || 'inherit', [option('inherit', t('speedInherit') + ' · ' + t(tierKey(inherited))), ...choices],
        tier => change(base, routes.map((r, j) => i === j ? { ...r, tier } : r))),
      button('speedRemove', () => change(base, routes.filter((_, j) => j !== i)), disabled, t('speedRemove') + ' ' + name))
  }
  return h('div', { className: 'dct-speed-settings' },
    h('div', { className: 'dct-row' }, h('strong', null, t('speedBase')),
      select(t('speedBase'), base, choices, tier => change(tier, routes))),
    h('div', { className: 'dct-hint' }, ...tiers.map(id => h('div', { key: id },
      h('strong', null, t(tierKey(id))), ' · ', t(tierKey(id) + 'Hint')))),
    h('div', { className: 'dct-row' }, h('strong', null, t('speedScope')),
      button('speedRefresh', () => { setProvider(''); setModel(null); setReload(reload + 1) }, !catalog || busy)),
    hint(t('speedOrder')),
    h('div', { role: 'status' },
      catalog?.incompatible && h('div', { className: 'dct-error' }, t('speedIncompatible')),
      !catalog ? hint(t('loading')) : catalog.error ? hint(t('speedOffline')) : !providers.length && hint(t('speedNone'))),
    ...(routes.length ? routes.map(ruleRow) : [hint(t('speedEmpty'))]),
    providers.length > 0 && h('div', { className: 'dct-row dct-speed-add' },
      select(t('speedProvider'), selected?.id ?? '', [option('', t('speedProvider')), ...providers.map(p => option(p.id, label(p)))],
        id => { setProvider(id); setModel(null) }),
      // No selection, provider-wide access and a specific model are distinct.
      select(t('speedModel'), model === null ? '' : JSON.stringify(model),
        [option('', t('speedModel')), option('""', t('speedAll')), ...(selected?.models ?? []).map(m => option(JSON.stringify(m.id), label(m)))],
        id => setModel(id ? JSON.parse(id) : null), !selected),
      button(duplicate ? 'speedDuplicate' : 'speedAdd', () => {
        change(base, routes.concat({ provider, model, tier: 'inherit' }))
        setModel(null)
      }, disabled || duplicate || !selected || model === null || (!!model && !selected.models.some(m => m.id === model)))),
    h('div', { className: 'dct-row' },
      button(busy ? 'speedSaving' : 'speedSave', save, disabled || !draft),
      draft && button('speedDiscard', () => { setDraft(null); setStatus('') }, busy),
      h('span', { role: 'status', className: status === 'speedSaveFailed' ? 'dct-error' : 'dct-hint' },
        !snapshot.writable ? t('speedReadOnly') : status && !busy ? t(status) : '')))
}

module.exports = { SpeedSettings }
