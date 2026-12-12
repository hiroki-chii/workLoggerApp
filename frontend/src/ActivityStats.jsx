import React, { useState } from 'react';
import { Doughnut } from 'react-chartjs-2';
import ActivityLineChart, { duration, durationParts, palettes } from './ActivityLineChart';
import { useTheme } from './ThemeProvider';
import './ActivityStats.css';

function Breakdown({ stats, interval, pie, title }) {
  const { resolvedTheme } = useTheme();
  const [hidden, setHidden] = useState([]);
  const colors = stats.map((item, i) => item.color || palettes[resolvedTheme][i]);
  const counts = stats.map((item, i) => hidden.includes(i) ? 0 : item.count);
  const total = counts.reduce((sum, count) => sum + count, 0);
  const Row = pie ? 'button' : 'div';

  function toggle(index) {
    setHidden(previous => previous.includes(index)
      ? previous.filter(i => i !== index)
      : [...previous, index]);
  }

  return (
    <div className={pie ? 'activity-breakdown with-ring' : 'activity-breakdown'}>
      {pie && (
        <div className="activity-ring">
          <Doughnut
            aria-label={title + 'の円グラフ'}
            data={{
              labels: stats.map(item => item.name),
              datasets: [{ data: counts, backgroundColor: colors, borderWidth: 0, spacing: 2 }]
            }}
            options={{
              responsive: true,
              maintainAspectRatio: false,
              animation: false,
              cutout: '74%',
              plugins: {
                legend: { display: false },
                tooltip: {
                  callbacks: {
                    label: item => ' ' + duration(item.parsed * interval / 60)
                  }
                }
              }
            }}
          />
          <div className="ring-total">
            <span>{hidden.length ? '表示中の合計' : '合計時間'}</span>
            <strong>
              {durationParts(total * interval / 60).map(([value, unit]) => (
                <span key={unit}>{value}<small>{unit}</small></span>
              ))}
            </strong>
          </div>
        </div>
      )}
      <div className="activity-entries">
        {stats.map((item, i) => {
          const share = total ? counts[i] * 100 / total : 0;
          const visible = !hidden.includes(i);
          return (
            <Row
              key={i}
              className="activity-entry"
              style={{ '--entry-color': colors[i] }}
              aria-pressed={pie ? visible : undefined}
              onClick={pie ? () => toggle(i) : undefined}
              title={item.name}
            >
              <span className="entry-name">{item.name}</span>
              {!pie && (
                <span className="entry-track">
                  <span style={{ width: share + '%' }} />
                </span>
              )}
              <strong>{duration(item.count * interval / 60)}</strong>
              <span className="entry-share">{visible ? Math.round(share) + '%' : '—'}</span>
            </Row>
          );
        })}
      </div>
    </div>
  );
}

export default function ActivityStats({
  stats, totalAppsCount, totalWindowsCount, dateRange, groupBy, bucketBy, viewMode, interval
}) {
  const total = stats.reduce((sum, item) => sum + item.count, 0);
  const title = groupBy === 'appName' ? 'アプリごとの時間' : 'ウィンドウごとの時間';
  const period = { hour: '時間別', day: '日別', month: '月別' }[bucketBy];

  return (
    <div className="activity-stats">
      {viewMode === 'line' ? (
        <div className="activity-trend">
          <ActivityLineChart
            key={groupBy}
            stats={stats}
            dateRange={dateRange}
            bucketBy={bucketBy}
            interval={interval}
            title={`${title}（${period}の折れ線グラフ）`}
          />
        </div>
      ) : (
        <Breakdown
          key={JSON.stringify([viewMode, groupBy, ...stats.map(item => item.name)])}
          stats={stats}
          interval={interval}
          pie={viewMode === 'pie'}
          title={title}
        />
      )}
      <div className="activity-summary">
        <span>記録回数 <strong>{total.toLocaleString('ja-JP')}回</strong></span>
        <span>アプリ <strong>{totalAppsCount.toLocaleString('ja-JP')}</strong></span>
        <span>ウィンドウ <strong>{totalWindowsCount.toLocaleString('ja-JP')}</strong></span>
      </div>
    </div>
  );
}
