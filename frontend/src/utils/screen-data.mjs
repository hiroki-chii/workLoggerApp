export function screenNeeds(mini, tab) {
  return {
    stats: !mini && tab === 'dashboard',
    logs: !mini && tab === 'history',
    heatmap: !mini && tab === 'timetable',
    titles: !mini && tab === 'settings',
    rules: !mini && ['dashboard', 'history', 'timetable', 'settings'].includes(tab)
  };
}

export function createScreenLoader(desktopApi) {
  let cache = {};
  return {
    invalidate() { cache = {}; },
    async load({ mini, tab, range, groupBy, bucketBy, signal }) {
      const needs = screenNeeds(mini, tab);
      // 折れ線で表示する集計だけを時系列で取得し、もう一方は件数表示用の合計に留める。
      const statistics = (unit) => needs.stats
        ? desktopApi.getActivityStatistics({ ...range, groupBy: unit, bucketBy: unit === groupBy ? bucketBy : undefined, signal })
        : [];
      const [settings, rules, titles, statsApps, statsWindows, logs, heatmap, fatigue, status] = await Promise.all([
        cache.settings ?? desktopApi.getSettings(signal),
        needs.rules ? cache.rules ?? desktopApi.getWindowRules(signal) : [],
        needs.titles ? cache.titles ?? desktopApi.getWindowTitles(signal) : [],
        statistics('appName'),
        statistics('windowTitle'),
        needs.logs ? desktopApi.getActivityHistory(signal) : [],
        needs.heatmap ? desktopApi.getHeatmap({ ...range, signal }) : [],
        desktopApi.getFatigue(signal), desktopApi.getStatus(signal)
      ]);
      if (signal.aborted) throw new DOMException('Aborted', 'AbortError');
      cache.settings = settings;
      if (needs.rules) cache.rules = rules;
      if (needs.titles) cache.titles = titles;
      return { needs, settings, rules, titles, statsApps, statsWindows, logs, heatmap, fatigue, status };
    }
  };
}
