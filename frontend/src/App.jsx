import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Calendar, ChartLine, ChevronDown, Clock, Download, Grid, List,
  Pause, PictureInPicture2, PieChart, Play, RotateCcw, Timer, X
} from 'lucide-react';
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from 'chart.js';
import AppShell from './AppShell';
import { SettingsView, HelpView } from './Preferences';
import { duration } from './ActivityLineChart';
import ActivityStats from './ActivityStats';
import { RemainingTime, ActivityProgress } from './ActivityTimer';
import { mergeAndSortStats, timeBucketFor } from './utils/dashboard-stats';
import { createScreenLoader } from './utils/screen-data.mjs';
import { applyWindowRules, getStatusTheme } from './utils/helpers';
import { desktopApi } from './infrastructure/desktop';

ChartJS.register(ArcElement, Tooltip, Legend);

// 当日の週の日曜日から土曜日までの範囲を計算
const getWeekRange = () => {
  const now = new Date();
  const day = now.getDay(); // 0:日, 1:月, ... 6:土
  const start = new Date(now);
  start.setDate(now.getDate() - day);
  const end = new Date(start);
  end.setDate(start.getDate() + 6);
  return {
    start: start.toLocaleDateString('sv-SE'),
    end: end.toLocaleDateString('sv-SE')
  };
};

const parseStartTime = (str) => {
  if (!str) return '記録なし';
  try {
    let parsedStr = str;
    if (!str.includes('T')) {
      parsedStr = str.replace(' ', 'T');
    }
    if (!parsedStr.includes('Z') && !parsedStr.includes('+')) {
      parsedStr += 'Z';
    }
    const d = new Date(parsedStr);
    return isNaN(d.getTime()) ? '記録なし' : d.toLocaleTimeString('ja-JP', { hour: '2-digit', minute: '2-digit' });
  } catch (err) {
    return '記録なし';
  }
};


// ウィンドウタイトル表示用の共通ヘルパー
const renderWindowTitle = (log) => {
  if (log.isReplaced) {
    return (
      <>
        <span style={{ color: log.color || 'var(--primary)', fontWeight: '600', marginRight: '8px' }}>{log.displayTitle}</span>
        <span style={{ color: 'var(--text-muted)', fontSize: '0.85em' }} title={log.originalTitle}>({log.originalTitle})</span>
      </>
    );
  }
  return <span title={log.displayTitle}>{log.displayTitle}</span>;
};

const getFatigueAdvice = (statusName, pomodoro = null) => {
  if (pomodoro) {
    return pomodoro.phase === 'work'
      ? '作業フェーズです。\n集中して進めましょう！'
      : '休憩フェーズです。\nしっかり休んでリフレッシュ！';
  }
  if (statusName === 'Critical') return "少し頑張りすぎていませんか？\nそろそろ小休憩を！";
  if (statusName === 'Strained') return "そろそろ疲れていませんか？\n深呼吸でリフレッシュを！";
  if (statusName === 'Focused') return "良いペースです。\nこの調子で進めましょう。";
  if (statusName === 'Calm') return "リラックスして取り組みましょう。";
  if (statusName === 'Restored') return "新鮮な気持ちで始めましょう。";
  return "作業を始めると、ここに状態が表示されます。";
};

const PetIcon = ({ status, size = 40 }) => {
  let bodyColor = '#10b981';
  let eyeLeft = <circle cx="14" cy="18" r="2" fill="#fff" />;
  let eyeRight = <circle cx="26" cy="18" r="2" fill="#fff" />;
  let mouth = <path d="M 18 24 Q 20 27 22 24" stroke="#fff" strokeWidth="2" fill="none" strokeLinecap="round" />;
  let className = 'pet-bounce';

  if (status === 'Restored') {
    bodyColor = '#10b981';
    className = 'pet-bounce';
    mouth = <path d="M 18 23 Q 20 26 22 23" stroke="#fff" strokeWidth="2" fill="none" strokeLinecap="round" />;
  } else if (status === 'Focused') {
    bodyColor = '#29bf92';
    className = 'pet-pulse-subtle';
    mouth = <path d="M 18 22 Q 20 25 22 22" stroke="#fff" strokeWidth="2" fill="none" strokeLinecap="round" />;
  } else if (status === 'Calm') {
    bodyColor = '#38bdf8';
    className = 'pet-float';
    eyeLeft = <path d="M 12 18.5 L 16 18" stroke="#fff" strokeWidth="2" strokeLinecap="round" />;
    eyeRight = <path d="M 24 18 L 28 18.5" stroke="#fff" strokeWidth="2" strokeLinecap="round" />;
    mouth = <path d="M 18 24 Q 20 27 22 24" stroke="#fff" strokeWidth="2" fill="none" strokeLinecap="round" />;
  } else if (status === 'Strained') {
    bodyColor = '#fb923c';
    className = 'pet-shake';
    // 左右非対称にするために目を左寄りに
    eyeLeft = <circle cx="12" cy="18" r="1.5" fill="#fff" />;
    eyeRight = <circle cx="24" cy="18" r="1.5" fill="#fff" />;
    mouth = <path d="M 15 25 Q 18 21 21 25" stroke="#fff" strokeWidth="2" fill="none" strokeLinecap="round" />;
  } else { // Critical
    bodyColor = '#f87171';
    className = 'pet-danger-shake';
    // 左右非対称にするために目を左寄りに
    eyeLeft = <path d="M 10 16 L 14 20 M 14 16 L 10 20" stroke="#fff" strokeWidth="2" strokeLinecap="round" />;
    eyeRight = <path d="M 22 16 L 26 20 M 26 16 L 22 20" stroke="#fff" strokeWidth="2" fill="none" strokeLinecap="round" />;
    mouth = <path d="M 15 25 Q 18 21 21 25" stroke="#fff" strokeWidth="2" fill="none" strokeLinecap="round" />;
  }

  return (
    <svg className={className} width={size} height={size} viewBox="0 0 40 40" style={{ display: 'inline-block', verticalAlign: 'middle', WebkitAppRegion: 'no-drag' }}>
      <path d="M 4 24 C 4 10, 36 10, 36 24 C 36 34, 28 36, 20 36 C 12 36, 4 34, 4 24 Z" fill={bodyColor} />
      {(status === 'Restored' || status === 'Focused') && (
        <>
          <ellipse cx="9" cy="23" rx="2.2" ry="1.4" fill="#ffbcbf" />
          <ellipse cx="31" cy="23" rx="2.2" ry="1.4" fill="#ffbcbf" />
        </>
      )}
      <g transform="translate(0 3)">
        {eyeLeft}
        {eyeRight}
        {mouth}
      </g>
      {status === 'Focused' && (
        <>
          <path d="M5 10 Q5 14 2 14 Q5 14 5 18 Q5 14 8 14 Q5 14 5 10" fill="#f6ba48" className="pet-sparkle" />
          <path d="M34 3 Q34 9 29 9 Q34 9 34 15 Q34 9 39 9 Q34 9 34 3" fill="#f6ba48" className="pet-sparkle" style={{ animationDelay: '0.4s' }} />
        </>
      )}
      {(status === 'Critical' || status === 'Strained') && (
        <>
          <path d="M 31 11 Q 33 13 32 15 Q 31 16 30 14 Q 29 13 31 11 Z" fill="#38bdf8" />
          <path d="M 34 14 Q 36 16 35 18 Q 34 19 33 17 Q 32 16 34 14 Z" fill="#38bdf8" />
        </>
      )}
    </svg>
  );
};

const PET_PREVIEW_STATES = [
  { status: 'Restored', label: '回復', motion: '元気に跳ねます' },
  { status: 'Calm', label: '穏やか', motion: 'ゆっくり浮かびます' },
  { status: 'Focused', label: '集中', motion: 'きらめきながら小さく伸び縮みします' },
  { status: 'Strained', label: '疲れ気味', motion: '左右に歩きます' },
  { status: 'Critical', label: '限界', motion: '左右に速く歩きます' }
];

const PetPreview = () => {
  const [status, setStatus] = useState('Restored');
  const selected = PET_PREVIEW_STATES.find(state => state.status === status);

  return (
    <section className="pet-preview" aria-labelledby="pet-preview-title">
      <h2 id="pet-preview-title">ペットのアニメーション</h2>
      <p className="pet-preview-description">状態を選ぶと、ミニ画面のペットの動きを確認できます。</p>
      <div className="pet-preview-content">
        <div className="pet-preview-stage" role="img" aria-label={`${selected.label}（${status}）のペット：${selected.motion}`}>
          <PetIcon key={status} status={status} size={80} />
        </div>
        <div className="pet-preview-controls">
          <label htmlFor="pet-preview-status">プレビューする状態</label>
          <select id="pet-preview-status" value={status} onChange={event => setStatus(event.target.value)}>
            {PET_PREVIEW_STATES.map(state => (
              <option key={state.status} value={state.status}>{state.label}（{state.status}）</option>
            ))}
          </select>
          <p className="pet-preview-description" aria-live="polite">{selected.motion}</p>
          <p className="pet-preview-description">プレビューは実際の疲労状態や記録には影響しません。</p>
        </div>
      </div>
    </section>
  );
};

function Modal({ title, onClose, children, className = '' }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-label={title}
      className={className}
      onCancel={onClose}
      onClick={event => { if (event.target === ref.current) onClose(); }}
    >
      <div className="modal-content">
        <header className="modal-header">
          <h2>{title}</h2>
          <button className="icon-btn" onClick={onClose} aria-label="閉じる"><X size={19} /></button>
        </header>
        {children}
      </div>
    </dialog>
  );
}

function DateFields({ range, onChange }) {
  return (
    <div className="date-fields">
      <label>
        開始日
        <input type="date" required value={range.start} max={range.end}
          onChange={event => onChange({ ...range, start: event.target.value })} />
      </label>
      <label>
        終了日
        <input type="date" required value={range.end} min={range.start}
          onChange={event => onChange({ ...range, end: event.target.value })} />
      </label>
    </div>
  );
}

function DateRangePicker({ value, onChange }) {
  const [draft, setDraft] = useState(null);
  const today = new Date().toLocaleDateString('sv-SE');
  function format(date) {
    const [year, month, day] = date.split('-');
    const prefix = year === today.slice(0, 4) ? '' : year + '年';
    return `${prefix}${Number(month)}月${Number(day)}日`;
  }

  function apply(range) {
    onChange(range);
    setDraft(null);
  }

  return (
    <>
      <button className="btn date-button" onClick={() => setDraft(value)} aria-haspopup="dialog">
        <Calendar size={16} />
        {format(value.start)}{value.start !== value.end && ' 〜 ' + format(value.end)}
        <ChevronDown size={14} />
      </button>
      {draft && (
        <Modal title="集計期間" onClose={() => setDraft(null)}>
          <form onSubmit={event => { event.preventDefault(); apply(draft); }}>
            <DateFields range={draft} onChange={setDraft} />
            <div className="modal-actions">
              <button type="button" className="btn" onClick={() => apply({ start: today, end: today })}>今日</button>
              <button type="button" className="btn" onClick={() => apply(getWeekRange())}>今週</button>
              <button type="submit" className="btn primary">適用</button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}

const trackingTitles = {
  Initializing: '稼働状況を集計しています',
  Restored: 'リフレッシュできています',
  Calm: '穏やかなペースです',
  Focused: '集中しています',
  Strained: '少し疲れがたまっています',
  Critical: 'ひと休みしましょう'
};

function WorkDuration({ seconds }) {
  const minutes = Math.floor(seconds / 60);
  return (
    <strong>
      {minutes >= 60 && <>{Math.floor(minutes / 60)}<small>時間</small></>}
      {minutes % 60}<small>分</small>
    </strong>
  );
}

function FocusPanel({ fatigue, interval, onModeChange, onControl }) {
  const { statusName, pomodoro } = fatigue;
  const isBreak = pomodoro?.phase === 'break';
  const paused = pomodoro?.status === 'paused';
  const title = pomodoro ? (isBreak ? '休憩タイム' : '集中タイム') : trackingTitles[statusName];
  const pet = pomodoro ? (isBreak ? 'Restored' : 'Focused') : statusName;
  const initializing = statusName === 'Initializing';

  return (
    <section className="focus-panel">
      <div className="focus-message">
        <div aria-hidden="true">
          <PetIcon status={pet === 'Initializing' ? 'Calm' : pet} size={72} />
        </div>
        <h2>{title}</h2>
        <p>{getFatigueAdvice(statusName, pomodoro).replace('\n', '')}</p>
      </div>
      <div className="work-dock">
        <label className="mode-select">
          <Timer size={18} />
          <select aria-label="作業モード" value={fatigue.currentMode} onChange={event => onModeChange(event.target.value)}>
            <option value="tracking">トラッキング</option>
            <option value="pomodoro15">ポモドーロ 15分</option>
            <option value="pomodoro25">ポモドーロ 25分</option>
            <option value="pomodoro50">ポモドーロ 50分</option>
          </select>
          <ChevronDown size={14} />
        </label>
        {pomodoro ? (
          <div className="timer-controls">
            <strong><RemainingTime pomodoro={pomodoro} /></strong>
            <button className="btn primary" onClick={() => onControl(paused ? 'start' : 'pause')}>
              {paused ? <Play size={14} /> : <Pause size={14} />}
              {paused ? 'スタート' : '一時停止'}
            </button>
            <button className="icon-btn" onClick={() => onControl('reset')} title="リセット" aria-label="リセット">
              <RotateCcw size={17} />
            </button>
          </div>
        ) : (
          <div className="readings">
            <div><span>作業開始</span><strong>{parseStartTime(fatigue.startTime)}</strong></div>
            <div><span>実稼働</span><WorkDuration seconds={fatigue.activeLogs * interval} /></div>
            <div><span>経過時間</span><WorkDuration seconds={fatigue.elapsedSeconds} /></div>
            <div>
              <span>稼働率</span>
              <strong>{initializing ? '集計中' : <>{100 - fatigue.idleRate}<small>%</small></>}</strong>
            </div>
          </div>
        )}
        <button className="icon-btn show-mini" title="ミニ画面を表示" aria-label="ミニ画面を表示" onClick={() => desktopApi.showMiniWindow()}>
          <PictureInPicture2 size={18} />
        </button>
        {pomodoro && (
          <div className="timer-progress"><ActivityProgress fatigue={fatigue} /></div>
        )}
      </div>
    </section>
  );
}

function LogTable({ logs }) {
  return (
    <table className="logs-table">
      <thead>
        <tr>
          <th>時刻</th>
          <th>アプリ名</th>
          <th>ウィンドウタイトル</th>
        </tr>
      </thead>
      <tbody>
        {logs.map(log => (
          <tr key={log.id}>
            <td><time dateTime={log.timestamp}>{new Date(log.timestamp).toLocaleTimeString('ja-JP')}</time></td>
            <td title={log.appName}>{log.appName}</td>
            <td title={log.originalTitle}>{renderWindowTitle(log)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function App() {
  const isMiniMode = window.location.search.includes('mini=true');
  const requestRef = useRef(null);
  const loaderRef = useRef(null);
  const miniDragRef = useRef(null);
  const miniDragMoveRef = useRef(null);
  const miniDragMoveScheduledRef = useRef(false);
  if (!loaderRef.current) loaderRef.current = createScreenLoader(desktopApi);
  const [dashboard, setDashboard] = useState(null);
  const { stats = [], totalAppsCount = 0, totalWindowsCount = 0 } = dashboard ?? {};

  const flushMiniDragMove = () => {
    if (miniDragMoveScheduledRef.current) return;

    miniDragMoveScheduledRef.current = true;
    requestAnimationFrame(async () => {
      miniDragMoveScheduledRef.current = false;
      const move = miniDragMoveRef.current;
      miniDragMoveRef.current = null;
      if (!move) return;

      try {
        await desktopApi.moveMiniWindow(move.x, move.y);
      } catch (error) {
        console.error('ミニ画面を移動できませんでした', error);
      }
    });
  };

  const handleMiniDragStart = async (event) => {
    if (event.button !== 0 || !window.__TAURI_INTERNALS__) return;

    const target = event.target;
    if (target instanceof Element && target.closest('button, input, select, textarea, a, label, [role="button"], [data-no-drag]')) {
      return;
    }

    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    miniDragRef.current = {
      pointerId: event.pointerId,
      offsetX: null,
      offsetY: null,
      latestX: event.screenX,
      latestY: event.screenY,
      ended: false
    };

    try {
      const [x, y] = await desktopApi.getMiniWindowPosition();
      const drag = miniDragRef.current;
      if (!drag || drag.pointerId !== event.pointerId) return;

      const scaleFactor = window.devicePixelRatio || 1;
      drag.offsetX = event.screenX - x / scaleFactor;
      drag.offsetY = event.screenY - y / scaleFactor;

      // The first pointer move can arrive before the asynchronous position lookup.
      // Apply the latest recorded location once the lookup finishes.
      miniDragMoveRef.current = {
        x: Math.round((drag.latestX - drag.offsetX) * scaleFactor),
        y: Math.round((drag.latestY - drag.offsetY) * scaleFactor)
      };
      flushMiniDragMove();

      if (drag.ended) miniDragRef.current = null;
    } catch (error) {
      miniDragRef.current = null;
      console.error('ミニ画面の位置を取得できませんでした', error);
    }
  };

  const handleMiniDragMove = (event) => {
    const drag = miniDragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;

    drag.latestX = event.screenX;
    drag.latestY = event.screenY;
    if (drag.offsetX === null || drag.offsetY === null) return;

    const scaleFactor = window.devicePixelRatio || 1;
    miniDragMoveRef.current = {
      x: Math.round((event.screenX - drag.offsetX) * scaleFactor),
      y: Math.round((event.screenY - drag.offsetY) * scaleFactor)
    };
    flushMiniDragMove();
  };

  const handleMiniDragEnd = (event) => {
    handleMiniDragMove(event);
    if (miniDragRef.current?.pointerId === event.pointerId) {
      miniDragRef.current.ended = true;
      if (miniDragRef.current.offsetX !== null) miniDragRef.current = null;
    }
  };
  const [heatmapData, setHeatmapData] = useState([]);
  const [logs, setLogs] = useState([]);
  const [settings, setSettings] = useState({ sampling_interval: '10', default_activity_color: '#6366f1' });
  const [windowTitles, setWindowTitles] = useState([]);
  const [fatigueData, setFatigueData] = useState({
    fatigueLevel: 0,
    idleRate: 100,
    statusName: 'Initializing',
    startTime: null,
    elapsedSeconds: 0,
    activeLogs: 0,
    expectedLogs: 0,
    currentMode: 'tracking',
    pomodoro: null
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [isRecording, setIsRecording] = useState(false);
  const [idleSeconds, setIdleSeconds] = useState(0);
  // ローカル時刻基準で 'YYYY-MM-DD' を取得
  const today = new Date().toLocaleDateString('sv-SE');
  const weekRange = getWeekRange();

  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [exportRange, setExportRange] = useState({ start: today, end: today });
  const [dateRange, setDateRange] = useState(weekRange);
  const [viewMode, setViewMode] = useState('pie');
  const bucketBy = viewMode === 'line' ? timeBucketFor(dateRange) : undefined;
  const [groupBy, setGroupBy] = useState('appName');
  const [breakdownLogs, setBreakdownLogs] = useState([]);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [isBreakdownModalOpen, setIsBreakdownModalOpen] = useState(false);
  const [breakdownLoading, setBreakdownLoading] = useState(false);
  const [breakdownError, setBreakdownError] = useState(null);
  const [breakdownGroupBy, setBreakdownGroupBy] = useState('windowTitle'); // 'appName', 'windowTitle'
  const [windowRules, setWindowRules] = useState([]);
  const [editingRuleId, setEditingRuleId] = useState(null);
  const [editForm, setEditForm] = useState({ keyword: '', replace_with: '', match_type: 'contains', color: '#5c6ac4' });



  const fetchData = async ({ refreshMetadata = true } = {}) => {
    if (refreshMetadata) loaderRef.current.invalidate();
    if (document.hidden) return;
    if (requestRef.current) {
      if (!refreshMetadata) return;
      requestRef.current.abort();
    }
    const controller = new AbortController();
    requestRef.current = controller;
    const timeout = setTimeout(() => controller.abort(), 15000);
    try {
      const range = {
        startDate: dateRange.start,
        endDate: dateRange.end
      };

      const data = await loaderRef.current.load({
        mini: isMiniMode, tab: activeTab, range, groupBy, bucketBy, signal: controller.signal
      });
      if (controller.signal.aborted) return;
      const { statsApps: statsAppsData, statsWindows: statsWindowsData, logs: logsData,
        heatmap: heatmapData, settings: settingsData, titles: titlesData, rules: rulesData } = data;
      setFatigueData(data.fatigue);
      setIdleSeconds(data.status.idleSeconds);
      checkRecordingStatus();
      if (data.needs.rules) setWindowRules(rulesData);

      // フロントエンドでの表示名置換と再集計
      const processedLogs = logsData.map(log => ({ ...log, ...applyWindowRules(log.windowTitle, rulesData) }));

      // heatmapData の置換
      const processedHeatmap = heatmapData.map(cell => {
        const titleToApply = cell.topWindow || '';
        const ruleResult = applyWindowRules(titleToApply, rulesData);
        return { ...cell, topWindowDisplay: ruleResult.displayTitle, topWindowOriginal: ruleResult.originalTitle, color: ruleResult.color };
      });

      if (data.needs.stats) {
        const apps = mergeAndSortStats(statsAppsData);
        const windows = mergeAndSortStats(statsWindowsData, rulesData);
        setDashboard({
          dateRange, groupBy, bucketBy,
          stats: groupBy === 'windowTitle' ? windows.items : apps.items,
          totalAppsCount: apps.totalUnique,
          totalWindowsCount: windows.totalUnique
        });
      }
      if (data.needs.logs) setLogs(processedLogs);
      if (data.needs.heatmap) setHeatmapData(processedHeatmap);
      setSettings(settingsData);
      if (data.needs.titles) setWindowTitles(Array.isArray(titlesData) ? titlesData : []);
      setError(null);
      setLoading(false);
    } catch (err) {
      if (controller.signal.aborted) return;
      console.error('データの取得に失敗しました:', err);
      setError('サーバーの準備が整うのを待っています。しばらくお待ちください...');
      setLoading(false);
    } finally {
      clearTimeout(timeout);
      if (requestRef.current === controller) requestRef.current = null;
    }
  };

  const checkRecordingStatus = async () => {
    try {
      setIsRecording(await desktopApi.getRecordingStatus());
    } catch (err) {
      console.error('記録状態の取得に失敗しました:', err);
    }
  };

  const toggleRecording = async () => {
    const status = isRecording
      ? await desktopApi.stopRecording()
      : await desktopApi.startRecording();
    setIsRecording(status);
  };

  const handleModeChange = async (newMode) => {
    // Critical時にポモドーロモードへ切り替える際の警告
    if (newMode.startsWith('pomodoro') && fatigueData.currentMode === 'tracking' && fatigueData.statusName === 'Critical') {
      const message = "現在、疲労状態が『Critical』です。\nポモドーロモードで作業を再開する前に、まずは十分な休憩を取ることを強くお勧めします。\nこのまま切り替えますか？";

      const confirmed = await desktopApi.confirm({
        title: '休憩のおすすめ',
        message
      });
      // Desktop adapter が確認 UI を提供しない場合は、ブラウザ確認にフォールバックする。
      if (confirmed === false) return;
      if (confirmed === null && !window.confirm(message)) return;
    }

    try {
      const now = Date.now().toString();
      let initialRemainingMs = '0';
      if (newMode.startsWith('pomodoro')) {
        const mins = parseInt(newMode.replace('pomodoro', ''));
        initialRemainingMs = (mins * 60 * 1000).toString();
      }

      await desktopApi.updateSettings({
        current_mode: newMode, pomodoro_start_ms: now,
        pomodoro_status: newMode === 'tracking' ? 'running' : 'paused',
        pomodoro_remaining_ms: initialRemainingMs, pomodoro_paused_phase: 'work'
      });
      fetchData();
      desktopApi.notifyAppChanged();
    } catch (err) {
      console.error('Mode change error:', err);
    }
  };

  const handlePomodoroControl = async (action) => {
    try {
      await desktopApi.controlPomodoro(action);
      fetchData();
      desktopApi.notifyAppChanged();
    } catch (err) {
      console.error('Pomodoro control error:', err);
    }
  };

  const jumpToCurrentTime = () => {
    const now = new Date();
    const dateStr = now.toLocaleDateString('sv-SE');
    const h = now.getHours();
    const m = Math.floor(now.getMinutes() / 15) * 15;
    const mStr = m.toString().padStart(2, '0');

    const elementId = `cell-${dateStr}-${h}-${mStr}`;
    const element = document.getElementById(elementId);

    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'center' });
      // 一時的にハイライト
      element.style.outline = '3px solid var(--accent)';
      element.style.outlineOffset = '2px';
      element.style.zIndex = '100';
      setTimeout(() => {
        element.style.outline = '';
        element.style.outlineOffset = '';
        element.style.zIndex = '';
      }, 3000);
    } else {
      alert('現在の日時が表示範囲外です。');
    }
  };




  useEffect(() => {
    let disposed = false;
    let timer;
    const refresh = async (refreshMetadata = false) => {
      clearTimeout(timer);
      if (disposed || document.hidden) return;
      await fetchData({ refreshMetadata });
      if (!disposed && !document.hidden) timer = setTimeout(() => refresh(), 10000);
    };
    const visibilityChanged = () => {
      if (!isMiniMode) {
        document.documentElement.classList.toggle('app-hidden', document.hidden);
      }
      clearTimeout(timer);
      requestRef.current?.abort();
      requestRef.current = null;
      if (!document.hidden) refresh(true);
    };
    const unsubscribe = desktopApi.onAppChanged(() => {
      loaderRef.current.invalidate();
      refresh(true);
    });
    document.addEventListener('visibilitychange', visibilityChanged);
    visibilityChanged();
    return () => {
      disposed = true;
      clearTimeout(timer);
      requestRef.current?.abort();
      requestRef.current = null;
      document.removeEventListener('visibilitychange', visibilityChanged);
      unsubscribe();
    };
  }, [dateRange, groupBy, bucketBy, activeTab, isMiniMode]);

  useEffect(() => {
    document.documentElement.classList.add('power-saving');
  }, []);

  const heatmapBySlot = useMemo(() => new Map(heatmapData.map(cell =>
    [`${cell.logDate}:${Number(cell.hour)}:${Number(cell.minute)}`, cell]
  )), [heatmapData]);

  const handleSaveSetting = async (key, value) => {
    let finalValue = value.toString();

    try {
      await desktopApi.updateSettings({ [key]: finalValue });
      setSettings(prev => ({ ...prev, [key]: finalValue }));
      desktopApi.notifyAppChanged();
    } catch (err) {
      console.error('設定の保存に失敗しました:', err);
    }
  };

  const handleClearLogs = async () => {
    if (!window.confirm('本当にすべてのログを削除しますか？\nこの操作は取り消せません。')) {
      return;
    }

    try {
      await desktopApi.clearActivityHistory();
      alert('ログをすべて削除しました。');
      fetchData(); // データをリフレッシュ
      desktopApi.notifyAppChanged();
    } catch (err) {
      console.error('ログの削除に失敗しました:', err);
      alert('削除に失敗しました。');
    }
  };

  const triggerDownload = (url, filename) => {
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleExport = async (type) => {
    const range = { startDate: exportRange.start, endDate: exportRange.end };
    try {
      if (type === 'timetable') {
        triggerDownload(await desktopApi.getTimetableExportUrl(range), 'work_timetable.csv');
      } else {
        triggerDownload(await desktopApi.getHistoryExportUrl(range), 'work_logs.csv');
      }
      setIsExportModalOpen(false);
    } catch (err) {
      console.error('CSV の出力に失敗しました:', err);
      alert('CSVの出力に失敗しました。もう一度お試しください。');
    }
  };

  const handleCellClick = async (date, hour, minute) => {
    const normalizedHour = Number(hour);
    const normalizedMinute = Number(minute);
    setSelectedSlot({ date, hour: normalizedHour, minute: normalizedMinute });
    setIsBreakdownModalOpen(true);
    setBreakdownLogs([]); // Reset previous logs
    setBreakdownError(null);
    setBreakdownLoading(true);

    try {
      const data = await desktopApi.getActivityBreakdown({
        date,
        hour: normalizedHour,
        minute: normalizedMinute
      });
      const processedData = data.map(log => ({ ...log, ...applyWindowRules(log.windowTitle, windowRules) }));
      setBreakdownLogs(processedData);
    } catch (err) {
      console.error('内訳の取得に失敗しました:', err);
      setBreakdownError('ログの内訳を取得できませんでした。もう一度お試しください。');
    } finally {
      setBreakdownLoading(false);
    }
  };

  const getBreakdownSummary = () => {
    if (!breakdownLogs.length) return [];

    const summaryMap = Object.create(null);
    breakdownLogs.forEach(log => {
      const key = breakdownGroupBy === 'appName' ? log.appName : log.displayTitle;
      if (!summaryMap[key]) {
        summaryMap[key] = {
          count: 0,
          name: key,
          isReplaced: breakdownGroupBy === 'windowTitle' ? log.isReplaced : false,
          color: breakdownGroupBy === 'windowTitle' ? log.color : null,
          originalTitle: breakdownGroupBy === 'windowTitle' ? log.originalTitle : null
        };
      }
      summaryMap[key].count++;
    });

    const total = breakdownLogs.length;
    return Object.values(summaryMap)
      .map(item => ({
        ...item,
        percentage: Math.round((item.count / total) * 100),
        duration: Math.round((item.count * interval)) // 秒単位で計算
      }))
      .sort((a, b) => b.count - a.count);
  };

  const interval = Number(settings.sampling_interval) || 10;
  const pending = dashboard?.dateRange !== dateRange || dashboard.groupBy !== groupBy ||
    (bucketBy && dashboard.bucketBy !== bucketBy);
  const bucketLabel = { hour: '時間別', day: '日別', month: '月別' }[bucketBy];

  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard':
        return (
          <>
            <FocusPanel
              fatigue={fatigueData}
              interval={interval}
              onModeChange={handleModeChange}
              onControl={handlePomodoroControl}
            />
            <section className="analysis">
              <div className="analysis-header">
                <h2>
                  {viewMode === 'line' ? '作業時間の推移' : '作業時間の内訳'}
                  {bucketLabel && <small>{bucketLabel}</small>}
                </h2>
                <DateRangePicker value={dateRange} onChange={setDateRange} />
              </div>
              <div className="chart-toolbar">
                <div className="group-tabs" role="group" aria-label="集計単位">
                  <button aria-pressed={groupBy === 'appName'} onClick={() => setGroupBy('appName')}>アプリ別</button>
                  <button aria-pressed={groupBy === 'windowTitle'} onClick={() => setGroupBy('windowTitle')}>ウィンドウ別</button>
                </div>
                <div className="segmented" role="group" aria-label="表示形式">
                  <button aria-pressed={viewMode === 'pie'} onClick={() => setViewMode('pie')} title="円グラフ" aria-label="円グラフ">
                    <PieChart size={16} />
                  </button>
                  <button aria-pressed={viewMode === 'line'} onClick={() => setViewMode('line')} title="折れ線グラフ" aria-label="折れ線グラフ">
                    <ChartLine size={16} />
                  </button>
                  <button aria-pressed={viewMode === 'list'} onClick={() => setViewMode('list')} title="リスト表示" aria-label="リスト表示">
                    <List size={16} />
                  </button>
                </div>
              </div>
              {pending || stats.length === 0 ? (
                <p className="empty-state" role="status">
                  {pending ? (error ? '集計できませんでした' : '集計中…') : '期間内のデータはまだありません'}
                </p>
              ) : (
                <ActivityStats
                  stats={stats}
                  totalAppsCount={totalAppsCount}
                  totalWindowsCount={totalWindowsCount}
                  dateRange={dateRange}
                  groupBy={groupBy}
                  bucketBy={bucketBy}
                  viewMode={viewMode}
                  interval={interval}
                />
              )}
            </section>
          </>
        );

      case 'timetable':
        const dates = [];
        let tCurr = new Date(dateRange.start);
        const tLast = new Date(dateRange.end);
        while (tCurr <= tLast) {
          dates.push(tCurr.toISOString().split('T')[0]);
          tCurr.setDate(tCurr.getDate() + 1);
        }

        const intervals = [];
        for (let i = 0; i < 24; i++) {
          const h = (i + 6) % 24;
          for (let m = 0; m < 60; m += 15) {
            intervals.push({ h, m: m.toString().padStart(2, '0') });
          }
        }

        return (
          <>
            <div className="timetable-toolbar">
              <DateRangePicker value={dateRange} onChange={setDateRange} />
              <button onClick={jumpToCurrentTime} className="btn">
                <Clock size={15} /> 現在時刻へ
              </button>
            </div>
            <div className="timetable-container">
              <div className="timetable-grid" style={{ gridTemplateColumns: `54px repeat(${dates.length}, minmax(85px, 1fr))` }}>
                <div className="time-label-header sticky-header sticky-left"></div>
                {dates.map(d => {
                  const dateObj = new Date(d);
                  const yyyy = dateObj.getFullYear();
                  const mm = (dateObj.getMonth() + 1).toString().padStart(2, '0');
                  const dd = dateObj.getDate().toString().padStart(2, '0');
                  const dayName = ['日', '月', '火', '水', '木', '金', '土'][dateObj.getDay()];
                  const dayType = dateObj.getDay() === 0 ? 'is-sunday' : dateObj.getDay() === 6 ? 'is-saturday' : '';

                  return (
                    <div key={d} className={`day-label sticky-header ${dayType}`} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', lineHeight: '1.2', padding: '0.25rem 0' }}>
                      <div style={{ fontSize: '0.7rem', opacity: 0.7, fontWeight: 'normal' }}>{yyyy}</div>
                      <div style={{ fontSize: '0.8rem', fontWeight: '700' }}>{`${mm}/${dd}(${dayName})`}</div>
                    </div>
                  );
                })}


                {intervals.map(({ h, m }) => (
                  <React.Fragment key={`${h}:${m}`}>
                    <div className={`time-label sticky-left ${m === '00' ? 'is-hour-start' : ''}`}>{m === '00' ? `${h}:00` : `:${m}`}</div>
                    {dates.map(date => {
                      const cell = heatmapBySlot.get(`${date}:${h}:${Number(m)}`);
                      const isIdle = cell && (cell.topApp === 'アイドル状態' || cell.topApp === '無操作');
                      const cellColor = cell?.color || settings.default_activity_color || 'var(--accent)';
                      const durationStr = cell && duration(cell.count * interval / 60);
                      return (
                        <button
                          disabled={!cell}
                          key={date}
                          id={`cell-${date}-${h}-${m}`}
                          className={`timetable-cell ${m === '00' ? 'is-hour-start' : ''} ${new Date(date).getDay() === 0 ? 'is-sunday' : new Date(date).getDay() === 6 ? 'is-saturday' : ''}`}
                          style={{ backgroundColor: (cell && !isIdle) ? cellColor : undefined }}
                          onClick={() => cell && handleCellClick(date, h, m)}
                          title={cell ? `${date} ${h}:${m}\nアプリ: ${cell.topApp}\nウィンドウ: ${cell.topWindowDisplay}${cell.topWindowDisplay !== cell.topWindowOriginal ? ` (${cell.topWindowOriginal})` : ''}\nサンプリング数: ${cell.count} samples\n合計時間: ${durationStr}\n(クリックで内訳を表示)` : undefined}
                        />
                      );
                    })}
                  </React.Fragment>
                ))}
              </div>
            </div>
          </>
        );

      case 'history':
        return (
          <>
            <h2>直近の作業履歴 <small>最大1,000件</small></h2>
            {logs.length > 0 ? <LogTable logs={logs} /> : (
              <p className="empty-state">{loading ? '読み込み中…' : 'まだ記録はありません'}</p>
            )}
          </>
        );

      case 'settings':
        return (
          <SettingsView
            settings={settings}
            windowTitles={windowTitles}
            windowRules={windowRules}
            handleSaveSetting={handleSaveSetting}
            handleClearLogs={handleClearLogs}
            fetchData={fetchData}
            editingRuleId={editingRuleId}
            setEditingRuleId={setEditingRuleId}
            editForm={editForm}
            setEditForm={setEditForm}
          >
            <PetPreview />
          </SettingsView>
        );

      case 'help':
        return <HelpView />;

      default:
        return null;
    }
  };

  useEffect(() => {
    if (isMiniMode) document.documentElement.classList.add('mini-mode');
  }, [isMiniMode]);

  if (isMiniMode) {
    const { pomodoro, statusName, idleRate, activeLogs } = fatigueData;
    const paused = pomodoro?.status === 'paused';
    const pet = PET_PREVIEW_STATES.find(state => state.status === statusName);
    const phase = pomodoro?.phase === 'work' ? '作業' : '休憩';

    return (
      <div
        className="mini-window-container"
        onPointerDown={handleMiniDragStart}
        onPointerMove={handleMiniDragMove}
        onPointerUp={handleMiniDragEnd}
        onPointerCancel={handleMiniDragEnd}
      >
        <header title="ドラッグして移動">
          <strong>{pomodoro ? 'ポモドーロ' : 'トラッキング'}</strong>
          <button className="btn" onClick={() => desktopApi.showMainWindow()}>メイン</button>
        </header>
        <div className="mini-status">
          {pomodoro ? (
            <>
              <strong>{phase}</strong>
              <RemainingTime pomodoro={pomodoro} />
            </>
          ) : (
            <>
              <strong title={statusName}>{pet?.label || '集計中'}</strong>
              {pet && <span>稼働率 {100 - idleRate}%</span>}
              {pet && settings.show_pet_in_mini === 'true' && <PetIcon status={statusName} />}
            </>
          )}
        </div>
        <div className="mini-progress"><ActivityProgress fatigue={fatigueData} /></div>
        {pomodoro ? (
          <div className="mini-actions">
            <button className="btn primary" onClick={() => handlePomodoroControl(paused ? 'start' : 'pause')}>
              {paused ? <Play size={12} /> : <Pause size={12} />}
              {paused ? 'スタート' : '一時停止'}
            </button>
            <button className="btn" onClick={() => handlePomodoroControl('reset')}>
              <RotateCcw size={12} /> リセット
            </button>
          </div>
        ) : (
          <p className="mini-advice" style={{ background: getStatusTheme(statusName).bg }}>
            {getFatigueAdvice(statusName)}
          </p>
        )}
        <div className="mini-options">
          <label title="メイン画面を閉じたらミニ画面を表示">
            <input
              type="checkbox"
              checked={settings.show_mini_on_close === 'true'}
              onChange={async event => {
                const checked = event.target.checked;
                await handleSaveSetting('show_mini_on_close', String(checked));
                if (!checked) await desktopApi.showMainWindow();
              }}
            />
            閉じたら表示
          </label>
          {!pomodoro && (
            <label>
              <input
                type="checkbox"
                checked={settings.show_pet_in_mini === 'true'}
                onChange={event => handleSaveSetting('show_pet_in_mini', String(event.target.checked))}
              />
              ペットを表示
            </label>
          )}
        </div>
        <footer>
          <span>稼働 {Math.floor(activeLogs * interval / 60)}分</span>
          {idleSeconds < 60 && (
            <span className="mini-dots">
              <i className={isRecording ? 'active' : ''} title={isRecording ? 'アプリ記録中' : '記録停止中'} />
              {idleSeconds < 10 && <i className="pc-active" title="PC操作中" />}
            </span>
          )}
        </footer>
      </div>
    );
  }

  return (
    <>
      <AppShell
        activeTab={activeTab}
        onNavigate={setActiveTab}
        isRecording={isRecording}
        idleSeconds={idleSeconds}
        onRecord={toggleRecording}
        onExport={() => {
          setExportRange(dateRange);
          setIsExportModalOpen(true);
        }}
        error={error}
      >
        {renderContent()}
      </AppShell>
      {isExportModalOpen && (
        <Modal title="CSV出力" onClose={() => setIsExportModalOpen(false)}>
          <form onSubmit={event => {
            event.preventDefault();
            handleExport(event.nativeEvent.submitter?.value);
          }}>
            <DateFields range={exportRange} onChange={setExportRange} />
            <div className="modal-actions">
              <button className="btn" value="history"><Download size={15} /> 履歴CSV</button>
              <button className="btn primary" value="timetable"><Grid size={15} /> タイムテーブルCSV</button>
            </div>
          </form>
        </Modal>
      )}

      {isBreakdownModalOpen && (
        <Modal title="ログの内訳" className="breakdown-modal" onClose={() => setIsBreakdownModalOpen(false)}>
          <div className="breakdown-period">
            {selectedSlot.date} {selectedSlot.hour}:{String(selectedSlot.minute).padStart(2, '0')} から15分間
            {breakdownLogs.length > 0 && <span>合計記録時間　{duration(breakdownLogs.length * interval / 60)}</span>}
          </div>
          {breakdownLoading ? (
            <p role="status" className="empty-state">データを読み込み中…</p>
          ) : breakdownError ? (
            <p role="alert" className="page-error">{breakdownError}</p>
          ) : breakdownLogs.length === 0 ? (
            <p className="empty-state">この時間帯の記録はありません。</p>
          ) : (
            <div className="breakdown-detail">
              <div className="group-tabs" role="group" aria-label="内訳の集計単位">
                <button aria-pressed={breakdownGroupBy === 'appName'} onClick={() => setBreakdownGroupBy('appName')}>アプリ別</button>
                <button aria-pressed={breakdownGroupBy === 'windowTitle'} onClick={() => setBreakdownGroupBy('windowTitle')}>ウィンドウ別</button>
              </div>
              {getBreakdownSummary().map(item => (
                <div key={item.name} className="breakdown-row">
                  <div title={item.originalTitle || item.name}>
                    {item.isReplaced ? renderWindowTitle({ ...item, displayTitle: item.name }) : item.name}
                  </div>
                  <span>{duration(item.duration / 60)}　{item.percentage}%</span>
                  <div className="breakdown-track">
                    <div style={{ width: item.percentage + '%', backgroundColor: item.color || 'var(--accent)' }} />
                  </div>
                </div>
              ))}
              <h3>詳しい履歴</h3>
              <LogTable logs={breakdownLogs} />
            </div>
          )}
          <div className="modal-actions">
            <button className="btn primary" onClick={() => setIsBreakdownModalOpen(false)}>閉じる</button>
          </div>
        </Modal>
      )}
    </>
  );
}

export default App;

