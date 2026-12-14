import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Check, ListVideo, Pause, Play, RotateCcw } from 'lucide-react';
import { useTheme } from './ThemeProvider';
import { drawPet, getPet, petElapsedSeconds, PETS, PET_SPEEDS, PET_STATES, POSE_SECONDS, previewFrame } from './petAnimation';

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)');

// プレビューでは再生位置を直接指定し、ライブ表示では設定した速度でループする。
export function PetIcon({ petId, status, size = 40, seconds, speed = 1 }) {
  const ref = useRef(null);
  const { resolvedTheme } = useTheme();
  const pixels = Math.ceil(size * Math.max(2, window.devicePixelRatio));

  useLayoutEffect(() => {
    const paint = time => drawPet(ref.current, petId, status, time, resolvedTheme === 'dark');
    paint(seconds ?? 0);
    if (seconds !== undefined) return;

    let frame;
    let last = 0;
    const start = performance.now();
    function tick(now) {
      if (now - last >= 1000 / 30 - 1) {
        paint(petElapsedSeconds(now - start, speed) % POSE_SECONDS);
        last = now;
      }
      frame = requestAnimationFrame(tick);
    }
    function sync() {
      cancelAnimationFrame(frame);
      // ダッシュボードとミニ画面のペットは、画面が見えている間は常に動かす。
      if (!document.hidden) frame = requestAnimationFrame(tick);
    }
    sync();
    document.addEventListener('visibilitychange', sync);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener('visibilitychange', sync);
    };
  }, [petId, status, seconds, speed, resolvedTheme, pixels]);

  return (
    <canvas className="pet-icon" ref={ref} width={pixels} height={pixels}
      style={{ width: size, height: size }} aria-hidden="true" />
  );
}

export function PetSettings({ petId, speed, onSave }) {
  const pet = getPet(petId);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const [startIndex, setStartIndex] = useState(0);
  const [position, setPosition] = useState(0);
  const [playing, setPlaying] = useState(false);
  const { index, seconds, duration } = previewFrame(startIndex, position);
  const { status, label } = PET_STATES[index];
  const finished = position >= duration;

  useEffect(() => {
    if (!playing) return;
    let frame;
    let last = performance.now();
    function tick(now) {
      const elapsed = now - last;
      if (elapsed >= 1000 / 30 - 1) {
        setPosition(previous => Math.min(duration, previous + petElapsedSeconds(elapsed, speed)));
        last = now;
      }
      frame = requestAnimationFrame(tick);
    }
    const pause = () => setPlaying(false);
    const motion = reducedMotion();
    frame = requestAnimationFrame(tick);
    document.addEventListener('visibilitychange', pause);
    motion.addEventListener('change', pause);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener('visibilitychange', pause);
      motion.removeEventListener('change', pause);
    };
  }, [playing, duration, speed]);

  useEffect(() => {
    if (finished) setPlaying(false);
  }, [finished]);

  function preview(nextIndex) {
    setStartIndex(nextIndex);
    setPosition(0);
    setPlaying(nextIndex === null || !reducedMotion().matches);
  }

  async function saveSetting(key, value) {
    setFailed(false);
    setSaving(true);
    const saved = await onSave(key, value);
    setSaving(false);
    setFailed(!saved);
    return saved;
  }

  async function selectPet(id) {
    if (id !== pet.id && !(await saveSetting('pet_type', id))) return;
    preview(index);
  }

  return (
    <section className="pet-settings" aria-labelledby="pet-heading">
      <h2 id="pet-heading">ペット</h2>
      <div className="pet-choices" role="group" aria-label="表示するペット">
        {PETS.map(({ id, name }) => (
          <button key={id} type="button" disabled={saving} aria-pressed={id === pet.id}
            onClick={() => selectPet(id)}>
            <PetIcon petId={id} status="Focused" size={44} seconds={0} />
            {name}
            {id === pet.id && <Check size={15} aria-hidden="true" />}
          </button>
        ))}
      </div>
      {failed && <p role="alert">ペットの設定を保存できませんでした。もう一度お試しください。</p>}

      <h3>アニメーションプレビュー</h3>
      <p>再生速度はダッシュボードとミニ画面にも反映されます。状態の切り替えはプレビューのみです。</p>
      <div className="pet-preview">
        <div className="pet-stage" role="img" aria-label={pet.name + 'のプレビュー（' + label + '）'}>
          {[[144, '拡大'], [72, 'ダッシュボード 72px'], [40, 'ミニ 40px']].map(([size, title]) => (
            <div key={size}>
              <PetIcon petId={pet.id} status={status} size={size} seconds={seconds} />
              <span>{title}</span>
            </div>
          ))}
        </div>
        <div className="pet-controls">
          <div className="segmented pet-states" role="group" aria-label="プレビューする状態">
            {PET_STATES.map((state, i) => (
              <button key={state.status} type="button" aria-pressed={i === index}
                onClick={() => preview(i)}>{state.label}</button>
            ))}
          </div>
          <div className="pet-motion" aria-live="polite">{label}　{pet.motions[index]}</div>
          <div className="pet-timeline">
            <input type="range" min="0" max={duration} step="0.01" value={position}
              aria-label="再生位置" aria-valuetext={position.toFixed(1) + '秒'}
              onChange={event => {
                setPlaying(false);
                setPosition(Number(event.target.value));
              }} />
            <span>{position.toFixed(1)} / {duration} 秒</span>
          </div>
          <div className="pet-actions">
            <button type="button" className="btn primary" onClick={() => {
              if (finished) setPosition(0);
              setPlaying(!playing);
            }}>
              {playing ? <Pause size={14} /> : finished ? <RotateCcw size={14} /> : <Play size={14} />}
              {playing ? '一時停止' : finished ? 'もう一度' : position > 0 ? '再開' : '再生'}
            </button>
            <button type="button" className="btn" onClick={() => preview(null)}>
              <ListVideo size={16} />5段階を通し再生
            </button>
            <select value={speed} aria-label="再生速度" disabled={saving}
              onChange={event => saveSetting('pet_animation_speed', event.target.value)}>
              {PET_SPEEDS.map(rate => (
                <option key={rate} value={rate}>{rate === 1 ? '標準速度' : rate + '倍速'}</option>
              ))}
            </select>
          </div>
        </div>
      </div>
    </section>
  );
}
