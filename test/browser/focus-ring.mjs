import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { launch, attach } from './driver.mjs'

const bundle = await readFile(new URL('../../lib/client.js', import.meta.url), 'utf8')
const browser = await launch({ port: 9362 })
let page

try {
  page = await attach(browser.endpoint)
  await page.send('Emulation.setFocusEmulationEnabled', { enabled: true })
  await page.evaluate(`(() => {
    document.body.innerHTML = '<div data-composer-card style="width:420px;height:72px;border-radius:16px"><input><button>Inside</button></div><button id="outside">Outside</button>';
    const storage = new Map();
    Object.defineProperty(window, 'localStorage', { value: {
      getItem: key => storage.get(key) ?? null,
      setItem: (key, value) => storage.set(key, value),
    }});
    window.__ModuleLoader__ = { load(definition) { window.plugin = definition; } };
    (0, eval)(${JSON.stringify(bundle)});
    const { createFocusRing } = window.plugin.factory(() => ({ memo: fn => fn })).__internals;
    window.ring = createFocusRing({ doc: document, win: window, enabled: () => true, sheets: {
      mount({ text }) {
        const style = document.createElement('style');
        style.textContent = text;
        return document.head.appendChild(style);
      }
    }});
    window.sample = () => [...document.querySelectorAll('[data-dct-focus-ring] path')].map(path => {
      const style = getComputedStyle(path);
      return [0.1, 0.9].map(fraction => style.visibility === 'visible' &&
        path.isPointInStroke(path.getPointAtLength(path.getTotalLength() * fraction)));
    });
    window.seek = (fraction, waitTime) => {
      sample();
      const animations = document.getAnimations();
      const stroke = animations.find(animation => animation.transitionProperty.startsWith('stroke-dash'));
      const timing = stroke?.effect.getTiming();
      const time = waitTime ?? (timing ? timing.delay + fraction * timing.duration : 0);
      for (const animation of animations) {
        animation.pause();
        animation.currentTime = time;
      }
      return sample();
    };
    window.finish = () => {
      for (const animation of document.getAnimations()) animation.finish();
      return sample();
    };
  })()`)

  const composer = 'document.querySelector("input").focus()'
  const outside = 'document.querySelector("#outside").focus()'
  const top = [[true, false], [true, false]]
  const bottom = [[false, true], [false, true]]
  const full = [[true, true], [true, true]]
  const hidden = [[false, false], [false, false]]

  assert.deepEqual(await page.evaluate(`${composer}; seek(0.5)`), top, 'focus grows down from the top on both sides')
  assert.deepEqual(await page.evaluate('finish()'), full)
  assert.deepEqual(await page.evaluate('document.querySelector("[data-composer-card] button").focus(); sample()'), full,
    'moving focus inside the composer leaves the border intact')
  const setDelay = ms => `localStorage.setItem('dsh-custom-theme.ring-blur-delay', '${ms}')`
  assert.deepEqual(await page.evaluate(`${setDelay(1000)}; ${outside}; seek(0, 999)`), full,
    'the full ring remains visible during the configured one-second hold')
  assert.deepEqual(await page.evaluate(`${composer}; finish()`), full, 'refocusing cancels the pending retraction')
  assert.equal(await page.evaluate('document.getAnimations().length'), 0)
  assert.deepEqual(await page.evaluate(`${outside}; seek(0.5)`), bottom, 'after the hold, blur erases from the top')
  assert.deepEqual(await page.evaluate(`${composer}; sample()`), bottom, 'refocusing mid-exit starts from the still-visible bottom')
  assert.deepEqual(await page.evaluate('finish()'), full)
  assert.deepEqual(await page.evaluate(`${setDelay(0)}; ${outside}; seek(0.5, 280)`), bottom, 'zero delay starts the retraction immediately')
  assert.deepEqual(await page.evaluate('finish()'), hidden)
  assert.deepEqual(await page.evaluate(`${composer}; seek(0.5)`), top, 'a new focus after complete blur grows from the top again')

  const setEnabled = enabled => `localStorage.setItem('dsh-custom-theme.ring-enabled', '${enabled}'); ring.sync()`
  assert.deepEqual(await page.evaluate(`finish(); ${setDelay(1000)}; ${outside}; seek(0, 500)`), full)
  assert.deepEqual(await page.evaluate(`${setEnabled(false)}; sample()`), [], 'disabling cancels a pending retraction immediately')
  assert.deepEqual(await page.evaluate(`${composer}; sample()`), [], 'focusing while disabled does not show a ring')
  assert.equal(await page.evaluate('document.activeElement.matches("input")'), true)
  assert.deepEqual(await page.evaluate(`${setEnabled(true)}; seek(0.5)`), top, 'enabling works on the already focused composer')
  await page.evaluate('finish()')
  await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })
  assert.deepEqual(await page.evaluate(`${outside}; sample()`), hidden)
  assert.deepEqual(await page.evaluate(`${composer}; sample()`), full)
  console.log('Composer focus ring: both directions, configured delay, toggle, interruption, and reduced motion passed')
} finally {
  page?.close()
  await browser.close()
}
