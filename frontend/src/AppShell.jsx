import React, { useEffect, useState } from 'react';
import {
  CalendarDays, CircleHelp, Download, History, LayoutDashboard,
  Monitor, Moon, PanelLeft, Play, Power, Settings, Square, Sun
} from 'lucide-react';
import { useTheme } from './ThemeProvider';
import { desktopApi } from './infrastructure/desktop';

const pages = {
  dashboard: { name: 'ダッシュボード', icon: LayoutDashboard },
  timetable: { name: 'タイムテーブル', icon: CalendarDays },
  history: { name: '履歴', icon: History },
  help: { name: 'ヘルプ', icon: CircleHelp },
  settings: { name: '設定', icon: Settings }
};

const themes = [
  { value: 'light', name: 'ライトモード', icon: Sun },
  { value: 'dark', name: 'ダークモード', icon: Moon },
  { value: 'system', name: 'システム設定', icon: Monitor }
];

function Sidebar({ activeTab, onNavigate, onExport, collapsed, onToggle }) {
  const { theme, setTheme } = useTheme();
  const toggleLabel = collapsed ? 'サイドバーを開く' : 'サイドバーを閉じる';

  function navButton(id) {
    const { name, icon: Icon } = pages[id];
    return (
      <button
        aria-current={activeTab === id ? 'page' : undefined}
        aria-label={name}
        title={collapsed ? name : undefined}
        onClick={() => onNavigate(id)}
      >
        <Icon size={18} />
        {!collapsed && name}
      </button>
    );
  }

  async function quit() {
    if (window.confirm('アプリケーションを完全に終了しますか？\n（バックグラウンドでの記録も停止します）')) {
      await desktopApi.quitApplication();
    }
  }

  return (
    <aside className="sidebar">
      <div className="brand">
        {!collapsed && (
          <>
            <img src="./favicon.svg" alt="" width="32" height="32" />
            ゆとリズム
          </>
        )}
        <button className="icon-btn" onClick={onToggle} title={toggleLabel} aria-label={toggleLabel} aria-expanded={!collapsed}>
          <PanelLeft size={18} />
        </button>
      </div>
      <nav aria-label="メインメニュー">
        {navButton('dashboard')}
        {navButton('timetable')}
        {navButton('history')}
        <button onClick={onExport} aria-label="CSV出力" title={collapsed ? 'CSV出力' : undefined}>
          <Download size={18} />
          {!collapsed && 'CSV出力'}
        </button>
      </nav>
      <nav aria-label="アプリの管理">
        {navButton('help')}
        {navButton('settings')}
      </nav>
      <div className="sidebar-footer">
        <div className="segmented" role="group" aria-label="配色">
          {themes.map(({ value, name, icon: Icon }) => (
            <button
              key={value}
              aria-label={name}
              title={name}
              aria-pressed={theme === value}
              onClick={() => setTheme(value)}
            >
              <Icon size={16} />
            </button>
          ))}
        </div>
        <button onClick={quit} className="icon-btn quit" aria-label="アプリを終了" title="アプリを完全に終了します">
          <Power size={18} />
        </button>
      </div>
    </aside>
  );
}

export default function AppShell({ activeTab, onNavigate, onExport, isRecording, onRecord, idleSeconds, error, children }) {
  const [compact, setCompact] = useState(() => window.matchMedia('(max-width: 700px)').matches);
  const [collapsed, setCollapsed] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const showDrawer = compact && drawerOpen;

  useEffect(() => {
    const media = window.matchMedia('(max-width: 700px)');
    const update = () => {
      setCompact(media.matches);
      setDrawerOpen(false);
    };
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);

  function navigate(id) {
    setDrawerOpen(false);
    onNavigate(id);
  }

  return (
    <div
      className={`dashboard ${(compact || collapsed) ? 'collapsed' : ''} ${showDrawer ? 'drawer-open' : ''}`}
      onKeyDown={event => { if (event.key === 'Escape') setDrawerOpen(false); }}
    >
      <Sidebar
        activeTab={activeTab}
        onNavigate={navigate}
        onExport={() => { setDrawerOpen(false); onExport(); }}
        collapsed={compact ? !drawerOpen : collapsed}
        onToggle={() => compact ? setDrawerOpen(!drawerOpen) : setCollapsed(!collapsed)}
      />
      {showDrawer && <button className="drawer-backdrop" aria-label="メニューを閉じる" onClick={() => setDrawerOpen(false)} />}
      <main className="main-content" inert={showDrawer}>
        <header className="page-header">
          <h1>{pages[activeTab].name}</h1>
          <div className="recording">
            <span className={isRecording ? 'recording-on' : ''} role="status" title={idleSeconds < 10 ? 'PC操作中' : 'PC無操作'}>
              {isRecording ? '記録中' : '停止中'}
            </span>
            <button className={isRecording ? 'btn' : 'btn primary'} onClick={onRecord}>
              {isRecording ? <Square size={11} fill="currentColor" /> : <Play size={12} fill="currentColor" />}
              {isRecording ? '記録を停止' : '記録を開始'}
            </button>
          </div>
        </header>
        {error && <p role="alert" className="page-error">{error}</p>}
        <div key={activeTab} className={`workspace page-${activeTab}`}>
          {children}
        </div>
      </main>
    </div>
  );
}
