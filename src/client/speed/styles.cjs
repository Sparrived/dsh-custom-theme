const { ROW_PADDING_BLOCK, MINIMAX_AURA_PERIOD, MINIMAX_SPEAK_PERIOD } = require('../effort/constants.cjs')

// The model menu's two buttons precede the display:contents options slot.
// Leave the normal menu row alone if the slider or that layout is absent.
const slider = '.ces-inline[data-ces-part=host]'
const menu = `[data-model-menu]:has(> button + button > span:first-child ~ ${slider}):has(.dct-speed-trigger, .dct-speed-pending)`
const row = `${menu} > button:has(> ${slider})`

const SPEED_CSS = `
.dct-speed-settings { display: grid; gap: 8px; min-width: 0; grid-template-columns: minmax(0, 1fr); }
.dct-speed-settings .dct-row { gap: 8px; }
.dct-speed-settings .dct-text { overflow-wrap: anywhere; min-width: 0; flex: 1 1 155px; }
.dct-speed-settings .dct-select { min-width: 0; max-width: 100%; }
.dct-speed-add .dct-select { flex: 1 1 140px; }
.dct-speed-item {
  display: flex; width: 100%; align-items: center; gap: 6px; text-align: start;
  padding: 7px 8px; border: 0; background: none; border-radius: 8px; cursor: pointer;
  font: inherit; font-size: 13px; line-height: 1.35; color: var(--dsw-alias-label-primary, inherit);
  box-sizing: border-box; white-space: normal;
}
@media (hover: hover) and (pointer: fine) {
  .dct-speed-item:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover, color-mix(in srgb, currentColor 8%, transparent)); }
}
.dct-speed-item:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary, currentColor); outline-offset: -2px; }
.dct-speed-item:disabled { opacity: .6; cursor: default; }
.dct-speed-item.dct-error { color: var(--dsw-alias-state-error-primary, inherit); }
.dct-speed-trigger[data-tier=fast], .ces-inline[data-speed=fast] {
  --dct-charge: var(--dsw-alias-brand-primary, currentColor); --dct-beat: ${MINIMAX_AURA_PERIOD}s;
}
.dct-speed-trigger[data-tier=ultrafast], .ces-inline[data-speed=ultrafast] {
  --dct-charge: var(--dsw-alias-state-warn-primary, currentColor); --dct-beat: ${MINIMAX_SPEAK_PERIOD}s;
}
.dct-speed-bolt { position: relative; display: inline-flex; font-size: 16px; color: var(--dct-charge, var(--dsw-alias-label-secondary, inherit)); }
.dct-speed-trigger:is([data-tier=fast], [data-tier=ultrafast]) svg { fill: currentColor; }
/* The halo and the knob share a pulse. Neither changes the actual hit box. */
@media (forced-colors: none) {
  .dct-speed-trigger:not(:disabled):is([data-tier=fast], [data-tier=ultrafast]) .dct-speed-bolt::before,
  .ces-inline:is([data-speed=fast], [data-speed=ultrafast]) .ces-knob::before {
    content: ''; position: absolute; pointer-events: none; border-radius: inherit; inset: -2px;
    color: var(--dct-charge); box-shadow: 0 0 6px currentColor, inset 0 0 0 1px currentColor; opacity: .45;
  }
  .dct-speed-trigger:is([data-tier=fast], [data-tier=ultrafast]) .dct-speed-bolt::before {
    inset: -4px; border-radius: 50%; box-shadow: none; background: radial-gradient(currentColor, transparent 70%);
  }
  .dct-speed-trigger[data-tier=ultrafast] .dct-speed-bolt::before { box-shadow: inset 0 0 0 1px currentColor; }
}
@media (prefers-reduced-motion: no-preference) and (forced-colors: none) {
  .dct-speed-bolt { transition: transform .12s cubic-bezier(.23, 1, .32, 1); }
  .dct-speed-trigger:active:not(:disabled):not(:focus-visible) .dct-speed-bolt { transform: scale(.9); }
  .dct-speed-bolt::before, .ces-inline[data-motion=full][data-speed] .ces-knob::before {
    animation: dct-charge var(--dct-beat) ease-in-out infinite;
  }
}
@keyframes dct-charge {
  0%, 100% { opacity: .28; transform: scale(.97); }
  50% { opacity: .68; transform: scale(1.05); }
}
/* Both buttons occupy the same grid cell but remain separate focus targets.
   The model and the following options flow above and below that cell. */
${menu} {
  display: grid; grid-template-columns: minmax(0, 1fr); grid-template-areas: 'model' 'effort';
  --dct-speed-size: 24px; --dct-effort-line: 20px;
}
${row}, ${menu} .dct-speed-trigger { grid-area: effort; }
${row} > span:first-child {
  margin-inline-start: var(--dct-speed-size); line-height: var(--dct-effort-line);
}
${menu} .dct-speed-trigger {
  place-self: start; z-index: 1; padding: 0; justify-content: center;
  width: var(--dct-speed-size); height: var(--dct-speed-size); margin-inline-start: 4px;
  margin-block-start: calc(${ROW_PADDING_BLOCK} + (var(--dct-effort-line) - var(--dct-speed-size)) / 2);
}
${menu} .dct-speed-caption { display: none; }
`

module.exports = { SPEED_CSS }
