import React, { useEffect, useRef } from 'react';
import { Chart as ChartJS, CategoryScale, LinearScale, LineElement, PointElement } from 'chart.js';
import { Line } from 'react-chartjs-2';
import { activityTrend } from './utils/dashboard-stats';
import { handleLegendSelection } from './utils/legend-selection';
import { useTheme } from './ThemeProvider';

ChartJS.register(CategoryScale, LinearScale, LineElement, PointElement);

export const palettes = {
  light: ['#2ab892', '#7f8be2', '#f5b665', '#77bae8', '#e1899e', '#9299a3'],
  dark: ['#4dc9a8', '#939cf5', '#ffc277', '#80c3f4', '#f49cb1', '#adb2bc']
};

export function durationParts(minutes) {
  const total = Math.round(minutes * 60);
  const h = Math.floor(total / 3600);
  const m = Math.floor(total / 60) % 60;
  const s = total % 60;
  if (!total) return [[0, '分']];
  return [[h, '時間'], [m, '分'], [s, '秒']].filter(([value]) => value > 0);
}

export function duration(minutes) {
  return durationParts(minutes).map(([value, unit]) => value + unit).join('');
}

export default function ActivityLineChart({ stats, dateRange, bucketBy, interval, title }) {
  const { resolvedTheme } = useTheme();
  const legendSelection = useRef({ exclusiveIndex: null, pendingSingleClick: null });
  useEffect(() => () => clearTimeout(legendSelection.current.pendingSingleClick), []);
  const text = resolvedTheme === 'light' ? '#67696c' : '#b2b2b5';
  const { labels, series } = activityTrend(stats, dateRange, bucketBy, interval);
  const data = {
    labels,
    datasets: stats.map((item, i) => {
      const color = item.color || palettes[resolvedTheme][i];
      return {
        label: item.name,
        data: series[i],
        borderColor: color,
        backgroundColor: color,
        borderWidth: 2.5,
        pointRadius: labels.length > 31 ? 0 : 3,
        pointHoverRadius: 5
      };
    })
  };
  const options = {
    responsive: true,
    maintainAspectRatio: false,
    animation: false,
    interaction: { mode: 'index', intersect: false },
    scales: {
      x: {
        grid: { display: false },
        ticks: {
          color: text, maxRotation: 0, autoSkipPadding: 14,
          callback: index => bucketBy === 'day' ? labels[index].slice(5).replace('-', '/') : labels[index]
        }
      },
      y: {
        beginAtZero: true,
        suggestedMax: 1,
        grid: { color: resolvedTheme === 'light' ? '#e6e6e6' : '#393939' },
        ticks: { color: text, maxTicksLimit: 6, callback: value => value + '分' }
      }
    },
    plugins: {
      legend: {
        position: 'bottom',
        labels: { color: text, usePointStyle: true, boxHeight: 7, padding: 14 },
        onClick: (event, item, legend) =>
          handleLegendSelection(legend.chart, item.datasetIndex, event.native?.detail ?? 1, legendSelection.current)
      },
      tooltip: {
        padding: 12,
        callbacks: {
          title: ([item]) => bucketBy === 'hour'
            ? item.label + '〜' + String(item.dataIndex + 1).padStart(2, '0') + ':00'
            : item.label.replaceAll('-', '/'),
          label: item => ' ' + item.dataset.label + '　' + duration(item.parsed.y)
        }
      }
    }
  };
  return <Line data={data} options={options} aria-label={title} />;
}
