import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, ChevronDown, Edit2, Trash2 } from 'lucide-react';
import { desktopApi } from './infrastructure/desktop';
import './Preferences.css';

const matchTypes = {
  contains: 'を含む',
  startsWith: 'から始まる',
  exact: 'と同じ'
};

function RuleFields({ value, onChange, editing = false }) {
  const prefix = editing ? 'editRule' : 'newRule';
  const change = (event) => onChange({ ...value, [event.target.name]: event.target.value });

  return (
    <>
      <input
        id={prefix + 'Keyword'}
        type="text"
        name="keyword"
        list="windowTitlesList"
        aria-label="キーワード"
        placeholder="キーワード（例：Chrome）"
        value={value.keyword}
        onChange={change}
      />
      <select
        id={prefix + 'MatchType'}
        name="match_type"
        aria-label="一致条件"
        value={value.match_type}
        onChange={change}
      >
        {Object.entries(matchTypes).map(([type, label]) => (
          <option key={type} value={type}>{label}</option>
        ))}
      </select>
      <input
        id={prefix + 'Replace'}
        type="text"
        name="replace_with"
        aria-label="変更後の名前"
        placeholder="変更後の名前"
        value={value.replace_with}
        onChange={change}
      />
      <input
        id={prefix + 'Color'}
        type="color"
        name="color"
        title="表示色を選択"
        aria-label="表示色"
        value={value.color}
        onChange={change}
      />
    </>
  );
}

function AutostartSetting() {
  const [state, setState] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const pending = useRef(false);

  async function sync(enabled) {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setError('');
    try {
      const next = enabled === undefined
        ? await desktopApi.getAutostart()
        : await desktopApi.setAutostart(enabled);
      setState(next);
      if ((enabled && next === 'disabled') || (enabled === false && next === 'enabled')) {
        setError('自動起動の設定を変更できませんでした。');
      }
    } catch (err) {
      console.error(err);
      setError(enabled === undefined
        ? '自動起動の設定を確認できませんでした。'
        : '自動起動の設定を変更できませんでした。');
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  useEffect(() => {
    const refresh = () => sync();
    refresh();
    window.addEventListener('focus', refresh);
    return () => window.removeEventListener('focus', refresh);
  }, []);

  const managed = state === 'disabledByPolicy' || state === 'enabledByPolicy';
  return (
    <section>
      <h2>起動</h2>
      <label className="preference-row">
        <span>
          PC起動時にゆとリズムを開く
          <small>{managed
            ? 'この設定は組織によって管理されています。'
            : state === 'disabledByUser'
              ? 'Windowsの「設定」→「アプリ」→「スタートアップ」で有効にできます。'
              : 'Windowsにサインインすると、メイン画面が自動で開きます。'}</small>
        </span>
        <input
          type="checkbox"
          checked={state === 'enabled' || state === 'enabledByPolicy'}
          disabled={busy || !state || managed || state === 'disabledByUser'}
          onChange={event => sync(event.target.checked)}
        />
      </label>
      {error && <p role="alert">{error} <button className="btn" onClick={() => sync()}>再読み込み</button></p>}
    </section>
  );
}

export function SettingsView({
  settings, windowTitles, windowRules, handleSaveSetting, handleClearLogs,
  fetchData, editingRuleId, setEditingRuleId, editForm, setEditForm, children
}) {
  const [newRule, setNewRule] = useState({
    keyword: '', replace_with: '', match_type: 'contains', color: '#8b5cf6'
  });
  const [saving, setSaving] = useState(false);

  const refresh = () => {
    fetchData();
    desktopApi.notifyAppChanged();
  };

  const saveRule = async (rule, id) => {
    if (saving) return;
    if (!rule.keyword || !rule.replace_with) {
      alert('キーワードと変更後の名前を入力してください。');
      return;
    }
    setSaving(true);
    try {
      if (id == null) {
        await desktopApi.createWindowRule(rule);
        setNewRule({ ...rule, keyword: '', replace_with: '' });
      } else {
        await desktopApi.updateWindowRule(id, rule);
        setEditingRuleId(null);
      }
      refresh();
    } catch (error) {
      console.error(error);
      alert('ルールを保存できませんでした。');
    } finally {
      setSaving(false);
    }
  };

  const deleteRule = async (id) => {
    try {
      await desktopApi.deleteWindowRule(id);
      refresh();
    } catch (error) {
      console.error(error);
      alert('ルールを削除できませんでした。');
    }
  };

  const resetToday = async () => {
    if (!window.confirm('今日の記録を消去し、作業開始時間をリセットしますか？')) return;
    try {
      await desktopApi.resetFatigue();
      refresh();
      alert('今日の記録と作業開始時間をリセットしました。');
    } catch (error) {
      console.error(error);
      alert('リセットできませんでした。');
    }
  };

  return (
    <div className="preferences">
      <AutostartSetting />
      <section>
        <h2>トラッキング</h2>
        <label className="preference-row">
          <span>
            疲労状態の算出基準時間
            <small>直近の稼働率を計算する期間です。短いほど最近の変化が早く反映されます。</small>
          </span>
          <select
            aria-label="疲労状態の算出基準時間"
            value={settings.sliding_window_size || '90'}
            onChange={event => handleSaveSetting('sliding_window_size', event.target.value)}
          >
            <option value="60">60分（短期）</option>
            <option value="90">90分（標準）</option>
            <option value="120">120分（長期）</option>
          </select>
        </label>
        <label className="preference-row">
          <span>
            疲労アラート
            <small>疲労状態が「限界」に達したときに、休憩を促す通知を表示します。</small>
          </span>
          <input
            type="checkbox"
            checked={settings.enable_fatigue_alert === 'true'}
            onChange={event => handleSaveSetting('enable_fatigue_alert', String(event.target.checked))}
          />
        </label>
      </section>

      <section>
        <h2>ミニ画面</h2>
        <label className="preference-row">
          メイン画面を閉じたら表示
          <input
            type="checkbox"
            checked={settings.show_mini_on_close === 'true'}
            onChange={async event => {
              const checked = event.target.checked;
              await handleSaveSetting('show_mini_on_close', String(checked));
              if (!checked) await desktopApi.showMainWindow();
            }}
          />
        </label>
        <label className="preference-row">
          ミニ画面にペットを表示
          <input
            type="checkbox"
            checked={settings.show_pet_in_mini === 'true'}
            onChange={event => handleSaveSetting('show_pet_in_mini', String(event.target.checked))}
          />
        </label>
      </section>

      {children}

      <details>
        <summary>表示名の変更ルール <ChevronDown size={17} /></summary>
        <p>ウィンドウタイトルに一致する条件と、表示する名前と色を指定します。</p>
        <datalist id="windowTitlesList">
          {windowTitles.map(title => <option key={title} value={title} />)}
        </datalist>
        <fieldset className="rule-fields" aria-label="ルールの追加" disabled={saving}>
          <RuleFields value={newRule} onChange={setNewRule} />
          <button className="btn primary" onClick={() => saveRule(newRule)}>追加</button>
        </fieldset>
        {windowRules.map(rule => editingRuleId === rule.id ? (
          <fieldset
            key={rule.id}
            className="rule-fields"
            aria-label="ルールの編集"
            disabled={saving}
            onKeyDown={event => {
              if (event.nativeEvent.isComposing) return;
              if (event.key === 'Escape') setEditingRuleId(null);
              if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
                event.preventDefault();
                saveRule(editForm, rule.id);
              }
            }}
          >
            <RuleFields value={editForm} onChange={setEditForm} editing />
            <div className="rule-actions">
              <button className="btn primary" onClick={() => saveRule(editForm, rule.id)} title="保存 (Ctrl + Enter)">保存</button>
              <button className="btn" onClick={() => setEditingRuleId(null)} title="取消 (Esc)">取消</button>
            </div>
          </fieldset>
        ) : (
          <div className="preference-row" key={rule.id}>
            <div className="rule-label">
              <span>{rule.keyword}</span>
              <span>{matchTypes[rule.match_type] || matchTypes.contains}</span>
              <ArrowRight size={15} aria-hidden="true" />
              <span><i style={{ backgroundColor: rule.color || 'var(--text)' }} />{rule.replace_with}</span>
            </div>
            <div className="rule-actions">
              <button
                className="icon-btn"
                title="編集"
                disabled={saving}
                onClick={() => {
                  setEditingRuleId(rule.id);
                  setEditForm({
                    keyword: rule.keyword,
                    replace_with: rule.replace_with,
                    match_type: rule.match_type,
                    color: rule.color || '#5c6ac4'
                  });
                }}
              >
                <Edit2 size={16} />
              </button>
              <button className="icon-btn remove-rule" title="削除" disabled={saving} onClick={() => deleteRule(rule.id)}>
                <Trash2 size={16} />
              </button>
            </div>
          </div>
        ))}
        {!windowRules.length && <p>設定されたルールはありません。</p>}
      </details>

      <details className="reset-options">
        <summary>記録の削除とリセット <ChevronDown size={17} /></summary>
        <div className="preference-row">
          <p>午前4時を区切りに、今日の記録を削除して作業開始時間をリセットします。</p>
          <button className="btn" onClick={resetToday}>今日の記録をリセット</button>
        </div>
        <div className="preference-row">
          <p>これまでに記録したすべての作業履歴を削除します。この操作は取り消せません。</p>
          <button className="btn" onClick={handleClearLogs}>すべてのログを削除</button>
        </div>
      </details>
    </div>
  );
}

export function HelpView() {
  return (
    <div className="preferences help-view">
      <h2>ゆとリズムの使い方</h2>
      <details>
        <summary>自動記録と停止 <ChevronDown size={17} /></summary>
        <p>操作中のアプリとウィンドウタイトルを定期的に記録します。画面右上の「記録を停止」「記録を開始」で切り替えられます。</p>
        <p>無操作が60秒続くと記録を一時停止し、再び操作すると再開します。スリープ中や電源を切っている間も記録は止まります。</p>
        <p>メイン画面を閉じてもバックグラウンドで動作します。完全に終了するには、サイドバー下部の電源ボタンを押してください。</p>
      </details>
      <details>
        <summary>作業時間の内訳と推移 <ChevronDown size={17} /></summary>
        <p>ダッシュボードで期間を指定し、アプリ別とウィンドウ別を切り替えられます。円グラフやリストで内訳を、折れ線グラフで時間の推移を確認できます。</p>
        <p>折れ線グラフの集計単位は、1日なら時間別、2〜366日なら日別、それ以上なら月別です。凡例をクリックすると各線の表示が切り替わります。ダブルクリックすると選んだ線だけを表示し、もう一度ダブルクリックすると全体に戻ります。</p>
      </details>
      <details>
        <summary>タイムテーブル <ChevronDown size={17} /></summary>
        <p>15分ごとに、最も長く使ったウィンドウの色を表示します。枠を選ぶと、その時間帯の作業時間と割合、詳しい履歴をアプリ別・ウィンドウ別に確認できます。</p>
        <p>「現在時刻へ」を押すと今の枠を強調表示します。記録がない時間帯は空欄です。</p>
      </details>
      <details>
        <summary>トラッキングと疲労状態 <ChevronDown size={17} /></summary>
        <p>直近の稼働率から、回復・穏やか・集中・疲れ気味・限界の5段階で状態を表示します。設定で算出基準時間を60分、90分、120分から選べます。標準は90分です。</p>
        <p>疲労アラートをオンにすると、状態が限界に達したときに休憩を促す通知が届きます。</p>
      </details>
      <details>
        <summary>ポモドーロ <ChevronDown size={17} /></summary>
        <p>ダッシュボードの「トラッキング」から、作業時間を15分、25分、50分のいずれかに切り替えます。スタート、一時停止、リセットはタイマーの横で操作できます。</p>
        <p>作業と休憩が切り替わるタイミングで通知が届きます。ポモドーロ中は稼働率の計算を休止します。</p>
      </details>
      <details>
        <summary>ミニ画面 <ChevronDown size={17} /></summary>
        <p>ダッシュボードの作業モード欄の右端からミニ画面を開けます。ドラッグで位置を調整し、作業しながら稼働率や残り時間を確認できます。</p>
        <p>設定で「メイン画面を閉じたら表示」をオンにすると、メイン画面を閉じたときや最小化したときに自動で開きます。ペットの表示も設定で切り替えられます。</p>
      </details>
      <details>
        <summary>表示名の変更ルール <ChevronDown size={17} /></summary>
        <p>設定で「表示名の変更ルール」を開き、キーワード、一致条件、変更後の名前と表示色を選びます。過去の履歴にもルールが反映され、元のタイトルはそのまま保存されます。</p>
        <p>編集時は Ctrl + Enter で保存、Esc で取り消せます。</p>
      </details>
      <details>
        <summary>プライバシーと保存先 <ChevronDown size={17} /></summary>
        <p>ウィンドウタイトルには個人情報や機密情報が含まれることがあります。記録を避けたいときは画面右上で停止してください。</p>
        <p>作業履歴、設定、表示名の変更ルールは、このPCの <code>%APPDATA%\workloggerapp\logs.db</code> に保存されます。</p>
        <p>サイドバーの「CSV出力」から期間を指定して履歴やタイムテーブルを保存できます。保存先はダウンロード設定に従います。</p>
      </details>
    </div>
  );
}
