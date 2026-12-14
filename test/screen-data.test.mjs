import test from 'node:test';
import assert from 'node:assert/strict';
import { createScreenLoader } from '../frontend/src/utils/screen-data.mjs';

test('mini window fetches only lightweight live state', async () => {
  const calls = [];
  const loader = createScreenLoader({
    getSettings: () => { calls.push('settings'); return {}; },
    getFatigue: () => { calls.push('fatigue'); return { statusName: 'Focused' }; },
    getStatus: () => { calls.push('status'); return { idleSeconds: 0 }; }
  });
  await loader.load({ mini: true, tab: 'dashboard', range: {}, signal: new AbortController().signal });
  assert.deepEqual(calls.sort(), ['fatigue', 'settings', 'status']);
});

test('dashboard and mini window reload the saved pet speed after a settings change', async () => {
  let speed = '1';
  const api = {
    getSettings: () => ({ pet_animation_speed: speed }),
    getWindowRules: () => [],
    getActivityStatistics: () => [],
    getFatigue: () => ({}),
    getStatus: () => ({})
  };
  const screens = [false, true].map(mini => ({
    loader: createScreenLoader(api),
    request: { mini, tab: 'dashboard', range: {}, signal: new AbortController().signal }
  }));
  for (const { loader, request } of screens) {
    assert.equal((await loader.load(request)).settings.pet_animation_speed, '1');
  }
  speed = '1.5';
  for (const { loader, request } of screens) {
    loader.invalidate();
    assert.equal((await loader.load(request)).settings.pet_animation_speed, '1.5');
  }
});

test('dashboard skips log history, heatmap and title scan', async () => {
  const calls = [];
  const loader = createScreenLoader({
    getSettings: () => { calls.push('settings'); return {}; },
    getWindowRules: () => { calls.push('rules'); return []; },
    getActivityStatistics: ({ groupBy }) => { calls.push(`stats:${groupBy}`); return []; },
    getFatigue: () => { calls.push('fatigue'); return {}; },
    getStatus: () => { calls.push('status'); return {}; }
  });
  await loader.load({ mini: false, tab: 'dashboard', range: { startDate: '2026-09-20', endDate: '2026-09-20' }, signal: new AbortController().signal });
  assert.equal(calls.includes('logs'), false);
  assert.equal(calls.includes('heatmap'), false);
  assert.equal(calls.includes('titles'), false);
  assert.deepEqual(calls.filter(call => call.startsWith('stats:')).sort(), ['stats:appName', 'stats:windowTitle']);
});

test('line chart requests time buckets only for the visible grouping', async () => {
  const calls = [];
  const loader = createScreenLoader({
    getSettings: () => ({}),
    getWindowRules: () => [],
    getActivityStatistics: ({ groupBy, bucketBy }) => { calls.push([groupBy, bucketBy]); return []; },
    getFatigue: () => ({}),
    getStatus: () => ({})
  });
  const request = { mini: false, tab: 'dashboard', range: {}, signal: new AbortController().signal };
  await loader.load({ ...request, groupBy: 'appName', bucketBy: 'day' });
  await loader.load({ ...request, groupBy: 'windowTitle', bucketBy: 'hour' });
  await loader.load({ ...request, groupBy: 'windowTitle' });
  assert.deepEqual(calls, [
    ['appName', 'day'], ['windowTitle', undefined],
    ['appName', undefined], ['windowTitle', 'hour'],
    ['appName', undefined], ['windowTitle', undefined]
  ]);
});
