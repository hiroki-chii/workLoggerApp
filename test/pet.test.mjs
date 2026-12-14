import test from 'node:test';
import assert from 'node:assert/strict';
import { getPet, getPetSpeed, petElapsedSeconds, PETS, PET_STATES, POSE_SECONDS, previewFrame } from '../frontend/src/petAnimation.js';

test('pet speed defaults to normal and scales preview and live animation time', () => {
  for (const value of [undefined, '', 'invalid', '0', '-1', '3']) {
    assert.equal(getPetSpeed(value), 1);
  }
  for (const [rate, afterThreeSeconds] of [
    [0.1, 0.3], [0.25, 0.75], [0.5, 1.5], [1, 3], [1.5, 4.5], [2, 6]
  ]) {
    const speed = getPetSpeed(String(rate));
    assert.equal(petElapsedSeconds(1000, speed), rate);
    const elapsed = petElapsedSeconds(3000, speed);
    assert.equal(previewFrame(0, elapsed).seconds, Math.min(afterThreeSeconds, POSE_SECONDS));
    assert.equal(elapsed % POSE_SECONDS, afterThreeSeconds % POSE_SECONDS);
  }
});

test('pet selection resolves saved choices and defaults to mochi for older settings', () => {
  assert.equal(getPet().id, 'mochi');
  assert.equal(getPet('unknown').id, 'mochi');
  assert.deepEqual(PETS.map(p => p.id), ['mochi', 'cat', 'penguin', 'robot']);
  for (const pet of PETS) {
    assert.equal(getPet(pet.id), pet);
    assert.equal(pet.motions.length, PET_STATES.length);
  }
});

test('a single preview stays on the selected state through the final frame', () => {
  for (let index = 0; index < PET_STATES.length; index++) {
    assert.deepEqual(previewFrame(index, 1.5), { index, seconds: 1.5, duration: 4 });
    assert.deepEqual(previewFrame(index, 4.1), { index, seconds: 4, duration: 4 });
  }
});

test('seeking through all five states resets local time and stops at Critical', () => {
  const order = ['Restored', 'Calm', 'Focused', 'Strained', 'Critical'];
  for (const [index, status] of order.entries()) {
    const frame = previewFrame(null, index * 4);
    assert.equal(PET_STATES[frame.index].status, status);
    assert.equal(frame.seconds, 0);
    assert.equal(frame.duration, 20);
  }
  assert.deepEqual(previewFrame(null, 19.5), { index: 4, seconds: 3.5, duration: 20 });
  assert.deepEqual(previewFrame(null, 20), { index: 4, seconds: 4, duration: 20 });
  assert.deepEqual(previewFrame(null, -1), { index: 0, seconds: 0, duration: 20 });
});
