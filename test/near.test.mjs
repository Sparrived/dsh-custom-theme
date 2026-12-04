/**
 * The near-field light's arithmetic: which surfaces are worth lighting, how far "near" is,
 * and how bright the edge is at a given distance.
 *
 * No browser is involved. The overlay is one radial gradient and one mask, which the cascade
 * answers; what can be wrong here is the distance, the falloff and the gates.
 */
import assert from 'node:assert/strict'
import test from 'node:test'

import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const { NEAR_RADIUS, acceptsSurface, distanceToRect, proximity } = require('../src/client/near/rim.cjs')

/** The composer's box in viewport coordinates: wide, short, and 16px round. */
const composer = { left: 300, top: 600, right: 1100, bottom: 720, width: 800, height: 120 }

test('the distance is the gap to the nearest edge, and zero anywhere inside', () => {
  assert.equal(distanceToRect(composer, 700, 660), 0, 'a point inside the box is at no distance')
  assert.equal(distanceToRect(composer, 700, 120), 480, 'straight above the box')
  assert.equal(distanceToRect(composer, 1140, 660), 40, 'just to the right of it')
  assert.equal(Math.round(distanceToRect(composer, 1170, 740)), 73, 'past the corner, the gap is the diagonal')
})

test('the light falls off to nothing at the edge of the field', () => {
  assert.equal(proximity(0), 1, 'an edge the pointer is on is fully lit')
  assert.equal(proximity(NEAR_RADIUS), 0, 'the field ends where it says it does')
  assert.equal(proximity(NEAR_RADIUS + 400), 0, 'and nothing beyond it is lit')
  // Over a linear ramp the light would wash evenly; the exponent gathers it at the edge.
  assert.ok(proximity(NEAR_RADIUS / 2) < 0.4, 'halfway out is dimmer than a linear ramp')
  assert.ok(proximity(20) > proximity(100) && proximity(100) > proximity(200), 'it only gets brighter nearer')
  assert.equal(proximity(-8), 1, 'inside the box counts as lit, not as a negative distance')
  assert.equal(proximity(Number.NaN), 0, 'a distance that is not a number lights nothing')
  assert.equal(proximity(30, 0), 0, 'a field of no reach lights nothing')
})

test('only a large, rounded surface is lit', () => {
  assert.equal(acceptsSurface(composer, '16px'), true, 'the composer')
  assert.equal(acceptsSurface({ ...composer, height: 260 }, '14px'), true, 'a card')
  assert.equal(acceptsSurface(composer, '0px'), false, 'a squared-off box would read as a selection outline')
  assert.equal(acceptsSurface(composer, ''), false, 'no radius computed means no edge to light')
  assert.equal(acceptsSurface({ ...composer, width: 120 }, '8px'), false, 'a control is not a surface')
  assert.equal(acceptsSurface({ ...composer, height: 24 }, '7px'), false, 'nor is a list row')
  assert.equal(acceptsSurface(undefined, '8px'), false, 'a zone that is not on the page is not a surface')
})
