import React, { useEffect, useRef } from 'react';
import { Chart as ChartJS, CategoryScale, LinearScale, LineElement, PointElement } from 'chart.js';
import { Line } from 'react-chartjs-2';
import { activityTrend } from './utils/dashboard-stats';
import { handleLegendSelection } from './utils/legend-selection';
import { useTheme } from './ThemeProvider';

ChartJS.register(CategoryScale, LinearScale, LineElement, PointElement);

const palettes = {
  light: ['#6550cf', '#0d9488', '#d97706', '#e34d72', '#2581c4', '#64748b'],
  dark: ['#a78bfa', '#2dd4bf', '#fbbf24', '#fb7185', '#60b8fa', '#94a3b8']
};

function duration(minutes) {
  const total = Math.round(minutes * 60);
  const h = Math.floor(total / 3600);
  const m = Math.floor(total / 60) % 60;
  const s = total % 60;
  return (h ? h + '時間' : '') + (m ? m + '分' : '') + (s ? s + '秒' : '') || '0分';
}

export default function ActivityLineChart({ stats, dateRange, bucketBy, interval, title }) {
  const { resolvedTheme } = useTheme();
  const legendSelection = useRef({ exclusiveIndex: null, pendingSingleClick: null });
  useEffect(() => () => clearTimeout(legendSelection.current.pendingSingleClick), []);
  const text = resolvedTheme === 'light' ? '#526078' : '#b6c4d8';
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
        grid: { color: 'rgba(148, 163, 184, 0.2)' },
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
