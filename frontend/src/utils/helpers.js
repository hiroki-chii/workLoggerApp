// ステータスに応じた色を返すヘルパー
export const getStatusColor = (statusName) => {
  if (statusName === 'Critical') return '#ef4444';
  if (statusName === 'Strained') return '#f97316';
  return '#10b981';
};

// ステータスに応じたテキスト色を返すヘルパー
export const getStatusTextColor = (statusName) => {
  if (statusName === 'Critical') return '#f87171';
  if (statusName === 'Strained') return '#fb923c';
  return '#34d399';
};

// ステータスに応じた背景・ボーダー色を返すヘルパー
export const getStatusTheme = (statusName) => {
  if (statusName === 'Critical') return {
    bg: 'rgba(239, 68, 68, 0.1)',
    border: '1px solid rgba(239, 68, 68, 0.2)',
    text: '#f87171'
  };
  if (statusName === 'Strained') return {
    bg: 'rgba(249, 115, 22, 0.1)',
    border: '1px solid rgba(249, 115, 22, 0.2)',
    text: '#fb923c'
  };
  return {
    bg: 'rgba(16, 185, 129, 0.1)',
    border: '1px solid rgba(16, 185, 129, 0.2)',
    text: '#34d399'
  };
};

// プログレスバーの幅を算出するヘルパー
export const calcProgressWidth = (fatigueData, localRemainingSeconds) => {
  if (fatigueData.pomodoro) {
    const phaseMin = fatigueData.pomodoro.phase === 'work'
      ? fatigueData.pomodoro.workMin
      : fatigueData.pomodoro.breakMin;
    const totalSec = phaseMin * 60;
    const remaining = localRemainingSeconds ?? fatigueData.pomodoro.remainingSeconds;
    return `${Math.max(0, Math.min(100, ((totalSec - remaining) / totalSec) * 100))}%`;
  }
  if (fatigueData.statusName === 'Initializing') return 0;
  return `${100 - fatigueData.idleRate}%`;
};

// プログレスバーのグラデーション色を算出するヘルパー
export const calcProgressGradient = (fatigueData) => {
  if (fatigueData.pomodoro) {
    return fatigueData.pomodoro.phase === 'work'
      ? 'linear-gradient(90deg, var(--primary), var(--accent))'
      : 'linear-gradient(90deg, #10b981, #34d399)';
  }
  if (fatigueData.statusName === 'Critical') return 'linear-gradient(90deg, #ef4444, #f87171)';
  if (fatigueData.statusName === 'Strained') return 'linear-gradient(90deg, #f97316, #fb923c)';
  return 'linear-gradient(90deg, #10b981, #34d399)';
};

// ウィンドウ名置換ルールの適用関数
export const applyWindowRules = (title, rules = []) => {
  if (!title || title === 'アイドル状態' || title === '無操作') return { displayTitle: title, originalTitle: title, isReplaced: false, color: null };

  for (const rule of rules) {
    let match = false;
    if (rule.match_type === 'exact') match = title === rule.keyword;
    else if (rule.match_type === 'startsWith') match = title.startsWith(rule.keyword);
    else match = title.includes(rule.keyword); // contains

    if (match) {
      return { displayTitle: rule.replace_with, originalTitle: title, isReplaced: true, color: rule.color };
    }
  }
  return { displayTitle: title, originalTitle: title, isReplaced: false, color: null };
};

// ポモドーロの残り時間を表示用にフォーマット
export const formatRemainingTime = (localRemainingSeconds, pomodoroData) => {
  const sec = localRemainingSeconds ?? pomodoroData?.remainingSeconds ?? 0;
  const min = Math.floor(sec / 60);
  const s = (sec % 60).toString().padStart(2, '0');
  return `${min}:${s}`;
};
