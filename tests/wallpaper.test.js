import test from "node:test";
import assert from "node:assert/strict";
import { addTouchEffect, advanceEffects, createEffects } from "../src/wallpaper.js";

test("touches add bounded ripples and a burst of particles", () => {
  const effects = createEffects();
  addTouchEffect(effects, 0.25, 0.75, () => 0.5);
  assert.equal(effects.ripples.length, 1);
  assert.equal(effects.ripples[0].x, 0.25);
  assert.equal(effects.particles.length, 18);

  for (let i = 0; i < 7; i += 1) addTouchEffect(effects, 0.5, 0.5, () => 0.5);
  assert.equal(effects.ripples.length, 5);
  assert.equal(effects.particles.length, 100);
});

test("effects advance, expire, and clamp unusually large frame deltas", () => {
  const effects = createEffects();
  addTouchEffect(effects, 0.5, 0.5, () => 0.5);
  const particle = effects.particles[0];
  const initialX = particle.x;
  advanceEffects(effects, 10);
  assert.equal(particle.age, 0.1);
  assert.notEqual(particle.x, initialX);

  for (let i = 0; i < 20; i += 1) advanceEffects(effects, 0.1);
  assert.equal(effects.ripples.length, 0);
  assert.equal(effects.particles.length, 0);
});

test("negative frame deltas do not move effects backward", () => {
  const effects = createEffects();
  addTouchEffect(effects, 0.5, 0.5, () => 0.5);
  advanceEffects(effects, -1);
  assert.equal(effects.ripples[0].age, 0);
  assert.equal(effects.particles[0].age, 0);
});
