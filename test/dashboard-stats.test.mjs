import test from 'node:test';
import assert from 'node:assert/strict';
import { activityTrend, mergeAndSortStats, timeBucketFor } from '../frontend/src/utils/dashboard-stats.js';

test('hourly data uses local hours, the sampling interval and gaps only for future hours', () => {
  const range = { start: '2026-01-01', end: '2026-01-01' };
  const { items } = mergeAndSortStats([
    { name: 'Code', count: 3, bucket: '00:00' },
    { name: 'Code', count: 1, bucket: '09:00' }
  ]);
  const { labels, series } = activityTrend(items, range, timeBucketFor(range), 30, new Date(2026, 0, 1, 9, 30));
  assert.equal(labels.length, 24);
  assert.equal(labels[23], '23:00');
  assert.deepEqual(series[0].slice(0, 11), [1.5, 0, 0, 0, 0, 0, 0, 0, 0, 0.5, null]);
});

test('daily series merge renamed windows, preserve color and cover leap days', () => {
  const range = { start: '2024-02-28', end: '2024-03-02' };
  const rows = [
    { name: 'A - Code', count: 8, bucket: '2024-02-28' },
    { name: 'B - Code', count: 4, bucket: '2024-02-28' },
    { name: 'B - Code', count: 3, bucket: '2024-03-01' }
  ];
  const rules = [{ keyword: 'Code', match_type: 'contains', replace_with: '開発', color: '#123456' }];
  const { items, totalUnique } = mergeAndSortStats(rows, rules);
  assert.equal(totalUnique, 1);
  assert.equal(items[0].name, '開発');
  assert.equal(items[0].color, '#123456');
  assert.equal(items[0].count, 15);
  const { labels, series } = activityTrend(items, range, timeBucketFor(range), 10, new Date(2024, 2, 1));
  assert.deepEqual(labels, ['2024-02-28', '2024-02-29', '2024-03-01', '2024-03-02']);
  assert.deepEqual(series, [[2, 0, 0.5, null]]);
});

test('ranking and other totals match the summary across the entire period', () => {
  const rows = Array.from({ length: 7 }, (_, i) => ({ name: String(i), count: 8 - i, bucket: '2025-01-01' }));
  rows.push({ name: '6', count: 1, bucket: '2025-01-02' });
  const { items, totalUnique } = mergeAndSortStats(rows);
  const totals = mergeAndSortStats(rows.map(({ name, count }) => ({ name, count })));
  assert.equal(totalUnique, 7);
  assert.deepEqual(items.map(({ buckets, ...item }) => item), totals.items);
  assert.equal(items.length, 6);
  assert.equal(items[5].name, 'その他');
  assert.equal(items[5].count, 6);
  assert.equal(items[5].buckets.get('2025-01-01'), 5);
  assert.equal(items[5].buckets.get('2025-01-02'), 1);
});

test('ranges over 366 days use calendar months, including partial first and last months', () => {
  assert.equal(timeBucketFor({ start: '2024-01-01', end: '2024-12-31' }), 'day');
  const range = { start: '2023-12-31', end: '2025-01-01' };
  assert.equal(timeBucketFor(range), 'month');
  const { labels, series } = activityTrend([], range, 'month', 10);
  assert.equal(labels.length, 14);
  assert.equal(labels[0], '2023-12');
  assert.equal(labels.at(-1), '2025-01');
  assert.deepEqual(series, []);
});
