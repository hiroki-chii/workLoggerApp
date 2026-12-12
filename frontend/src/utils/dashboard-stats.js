import { applyWindowRules } from './helpers.js';

const MAX_ITEMS = 6;
const DAY_MS = 86400000;

export function timeBucketFor({ start, end }) {
  if (start === end) return 'hour';
  return Date.parse(end) - Date.parse(start) >= 366 * DAY_MS ? 'month' : 'day';
}

function addCount(item, count, bucket) {
  item.count += count;
  if (bucket != null) {
    item.buckets ??= new Map();
    item.buckets.set(bucket, (item.buckets.get(bucket) ?? 0) + count);
  }
}

// どの表示形式でも、期間全体の順位で表示項目と「その他」の内訳を決める。
export function mergeAndSortStats(rows, windowRules = null) {
  const merged = new Map();
  const fallback = windowRules ? '不明なウィンドウ' : '不明なアプリ';
  for (const row of rows) {
    const raw = row.name || fallback;
    const rule = windowRules && applyWindowRules(raw, windowRules);
    const title = rule?.displayTitle || raw;
    const name = title.length > 20 ? title.slice(0, 20) + '...' : title;
    if (!merged.has(name)) merged.set(name, { name, count: 0, color: rule?.color ?? null });
    addCount(merged.get(name), row.count, row.bucket);
  }
  const items = [...merged.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'ja'));
  if (items.length > MAX_ITEMS) {
    const others = { name: 'その他', count: 0, color: '#94a3b8' };
    for (const item of items.splice(MAX_ITEMS - 1)) {
      if (item.buckets) {
        for (const [bucket, count] of item.buckets) addCount(others, count, bucket);
      } else {
        addCount(others, item.count);
      }
    }
    items.push(others);
  }
  return { items, totalUnique: merged.size };
}

// SQLite が返すローカル日付をカレンダー上で進める。夏時間による時差の影響を避ける。
function bucketKeys({ start, end }, bucketBy) {
  if (bucketBy === 'hour') {
    return Array.from({ length: 24 }, (_, hour) => String(hour).padStart(2, '0') + ':00');
  }
  const monthly = bucketBy === 'month';
  const cursor = new Date(start);
  if (monthly) cursor.setUTCDate(1);
  const last = Date.parse(end);
  const keys = [];
  while (cursor.getTime() <= last) {
    keys.push(cursor.toISOString().slice(0, monthly ? 7 : 10));
    if (monthly) cursor.setUTCMonth(cursor.getUTCMonth() + 1);
    else cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return keys;
}

export function activityTrend(stats, range, bucketBy, interval, now = new Date()) {
  const labels = bucketKeys(range, bucketBy);
  const today = now.toLocaleDateString('sv-SE');
  const currentHour = String(now.getHours()).padStart(2, '0') + ':00';
  const current = bucketBy === 'hour' ? today + ' ' + currentHour
    : bucketBy === 'month' ? today.slice(0, 7) : today;
  // 未記録の過去は 0 分、まだ来ていない日時は線を描かない。
  const defaults = labels.map(key => (bucketBy === 'hour' ? range.start + ' ' + key : key) > current ? null : 0);
  const series = stats.map(item => labels.map((key, i) => {
    const count = item.buckets?.get(key);
    return count == null ? defaults[i] : count * interval / 60;
  }));
  return { labels, series };
}
