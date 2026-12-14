export const PET_STATES = [
  { status: 'Restored', label: '回復' },
  { status: 'Calm', label: '穏やか' },
  { status: 'Focused', label: '集中' },
  { status: 'Strained', label: '疲れ気味' },
  { status: 'Critical', label: '限界' }
];

export const PETS = [
  {
    id: 'mochi', name: 'ふたばもち', ink: '#164b43', darkEdge: '#4c9986', jump: 5, sweatX: 34, sweatY: 45,
    motions: ['葉を揺らして跳ねる', 'ゆっくり浮かぶ', '葉が揺れて星が光る', '葉を傾けて左右に揺れる', '汗を流しながら葉を垂らして震える']
  },
  {
    id: 'cat', name: 'ひなたネコ', ink: '#552f29', darkEdge: '#b57b65', jump: 6, sweatX: 36, sweatY: 32,
    motions: ['しっぽを振って跳ねる', '目を閉じてゆっくり呼吸する', '耳がぴくっと動く', '耳が下がって首をかしげる', '汗を流しながら前足に顔をうずめる']
  },
  {
    id: 'penguin', name: '音ペンギン', ink: '#1a304f', darkEdge: '#5277a5', jump: 4, sweatX: 37, sweatY: 30,
    motions: ['羽を広げて跳ねる', '目を閉じて体を揺らす', '音符に合わせて首を振る', 'こくんとうなずく', '汗を流しながら頭を傾ける']
  },
  {
    id: 'robot', name: 'ピコロボ', ink: '#292340', darkEdge: '#70689a', jump: 4, sweatX: 35, sweatY: 22,
    motions: ['アンテナを光らせて跳ねる', 'ゆっくり上下する', 'ランプが順番に光る', '少しずつ腰が落ちる', '汗が流れ、最後の目盛りが点滅する']
  }
];

export function getPet(id) {
  return PETS.find(pet => pet.id === id) ?? PETS[0];
}

export const POSE_SECONDS = 4;
export const PET_SPEEDS = [0.1, 0.25, 0.5, 1, 1.5, 2];

export function getPetSpeed(value) {
  const speed = Number(value);
  return PET_SPEEDS.includes(speed) ? speed : 1;
}

export function petElapsedSeconds(elapsedMs, speed) {
  return elapsedMs * speed / 1000;
}

export function previewFrame(startIndex, position) {
  const duration = POSE_SECONDS * (startIndex === null ? PET_STATES.length : 1);
  const elapsed = Math.max(0, Math.min(position, duration));
  const index = startIndex ?? Math.min(Math.floor(elapsed / POSE_SECONDS), PET_STATES.length - 1);
  const seconds = startIndex === null ? elapsed - index * POSE_SECONDS : elapsed;
  return { index, seconds, duration };
}

// 固定の輪郭を再利用し、動きは描画時の座標変換で表す。
const paths = new Map();
function pathFor(d) {
  if (!paths.has(d)) paths.set(d, new Path2D(d));
  return paths.get(d);
}

export function drawPet(canvas, petId, status, seconds, isDark) {
  const pet = getPet(petId);
  const isTired = status === 'Strained' || status === 'Critical';
  const stateIndex = PET_STATES.findIndex(state => state.status === status);
  if (stateIndex < 0)
    return;
  const ctx = canvas.getContext('2d'), w = canvas.width;
  ctx.setTransform(w / 100, 0, 0, w / 100, 0, 0);
  ctx.clearRect(0, 0, 100, 100);
  ctx.lineJoin = ctx.lineCap = 'round';
  const paper = '#fffdf2', ink = pet.ink;
  const edge = isDark ? pet.darkEdge : ink;
  const pink = '#ff9682', gold = '#ffb328';

  const draw = (shape, fill, stroke, width = 3) => {
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill(shape);
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = width;
      ctx.stroke(shape);
    }
  };
  const path = (d, fill, stroke, width) => draw(pathFor(d), fill, stroke, width);
  const line = (d, stroke = ink, width = 3) => path(d, null, stroke, width);
  const oval = (x, y, rx, ry, fill, stroke, width) => {
    const shape = new Path2D();
    shape.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    draw(shape, fill, stroke, width);
  };
  const circle = (x, y, r, fill) => oval(x, y, r, r, fill);
  const rect = (x, y, width, height, fill) => {
    ctx.fillStyle = fill;
    ctx.fillRect(x, y, width, height);
  };
  const group = (x, y, r, fx, fy, fn) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(r);
    ctx.scale(fx, fy);
    ctx.translate(-x, -y);
    fn();
    ctx.restore();
  };
  const flip = fn => { fn(); group(50, 0, 0, -1, 1, fn); };
  const grad = (y, endY, top, bottom) => {
    const gradient = ctx.createLinearGradient(0, y, 0, endY);
    gradient.addColorStop(0, top);
    gradient.addColorStop(1, bottom);
    return gradient;
  };

  const wave = seconds * Math.PI * 2, pulse = Math.sin(wave * [1.25, .5, 1, .75, .5][stateIndex]), nod = Math.sin(wave * .5);
  const hop = (seconds * 1.25) % 1, lift = Math.max(0, 1 - Math.pow((hop - .4) / .35, 2));
  const blink = Math.max(0, 1 - Math.abs(seconds % POSE_SECONDS - 2.32) * 10);
  const dip = (1 - Math.cos(wave * .5)) * .5;
  const flutter = Math.sin(wave * 2) * Math.pow(Math.max(0, Math.sin(wave * .5)), 3);
  const weary = status === 'Critical' ? dip : status === 'Strained' ? Math.pow(dip, 3) : 0;
  const spark = (x, y, r) => group(x, y, 0, r / 10, r / 10, () => {
    ctx.translate(x, y);
    path('M0 -10 q1 9 8 10 q-7 1 -8 10 q-1 -9 -8 -10 q7 -1 8 -10', gold);
  });

  const sweat = (x, y, size = 1) => group(x, y, 0, size, size, () => {
    ctx.translate(x, y);
    if (pet.id === 'robot') {
      path('M-2 -8 H2 V-4 H4 V0 H6 V5 H3 V7 H-3 V5 H-6 V0 H-4 V-4 H-2 Z', '#77d9ff', '#226b95', 2);
      rect(-3, 0, 2.5, 3, paper);
    } else {
      path('M0 -8 Q10 5 0 7 Q-10 5 0 -8', '#77d9ff', '#226b95', 2);
      line('M-2 1 L-2 3', paper, 1.5);
    }
  });

  const eyes = (y, dx, style = ink) => {
    flip(() => {
      const x = 50 - dx;
      ctx.save();
      ctx.translate(x, y);
      if (status === 'Restored')
        line('M-5 1 Q0 -8 5 1', style, 3.5);
      if (status === 'Calm')
        line('M-5 0 Q0 4 5 0', style, 3.2);
      if (status === 'Focused') {
        ctx.scale(1, 1 - .9 * blink);
        oval(0, 0, 4.2, 5.5, style);
        circle(-1, -2, 1.4, paper);
      }
      if (status === 'Strained') {
        line('M-5 -1 L5 0', style, 3.3);
        line('M-4 -7 L2 -9', style, 2.2);
        line('M-2 4 L2 4', style, 1.6);
      }
      if (status === 'Critical')
        line('M-4 -4 L4 0 L-4 4', style, 3.5);
      ctx.restore();
    });
  };

  const jump = status === 'Restored'
    ? pet.jump * (pet.id === 'robot' ? Math.round(lift) : lift)
    : status === 'Calm' && pet.id === 'mochi' ? nod * 3 : 0;
  const squash = [1, .97, 1, .9, .75][stateIndex] + pulse * (status === 'Calm' ? .034 : .016) - weary * .058 - (status === 'Restored' ? .09 * Math.max(0, -pulse) : 0);
  oval(50, 90, 28 - jump, 4, isDark ? '#ffffff20' : '#21273718');
  ctx.save();
  ctx.translate(0, -jump);
  if (pet.id === 'mochi' && isTired)
    ctx.translate(status === 'Strained' ? pulse * 2 : Math.sin(wave * 3) * weary * 1.5, 0);

  if (pet.id === 'mochi') {
    const mint = ['#68e6ae', '#84d9ec', '#45dbb6', '#ffb076', '#ff877b'][stateIndex];
    const green = ['#9fdf49', '#8ed9a6', '#92d946', '#e8c548', '#dfa065'][stateIndex];
    const top = 88 - 53 * squash;
    group(50, top, 0, 1, 1, () => {
      ctx.translate(50, top);
      ctx.rotate([-.04, .08, -.04, .36, .72][stateIndex] + [.10, .16, .09, .14, .10][stateIndex] * pulse + .17 * weary);
      ctx.scale(1, [.72, .78, .88, .92, .92][stateIndex]);
      line('M0 3 Q-2 -9 1 -16', edge, 4);
      path('M0 -12 C-17 -8 -25 -15 -25 -26 C-9 -28 -2 -24 0 -12', green, edge, 2.6);
      group(0, -13, status === 'Critical' ? .5 + .22 * weary : status === 'Strained' ? .26 + .25 * weary : 0, 1, 1, () => {
        path('M0 -13 Q3 -32 25 -30 Q26 -10 0 -13', green, edge, 2.6);
        line('M2 -14 L13 -21', ink, 2);
      });
    });
    group(50, 88, 0, 1 + (1 - squash) * .28, squash, () => {
      path('M11 69 C12 49 27 33 50 33 C73 33 88 49 89 69 Q91 88 66 88 L34 88 Q9 88 11 69', grad(35, 88, '#ebfff5', mint), edge, 3.2);
      path('M14 68 Q16 82 37 82 L65 82 Q84 82 87 68 Q89 86 66 86 L34 86 Q12 86 14 68', mint);
      line('M25 51 Q29 46 36 44', paper, 4.5);
      flip(() => oval(26, 68, 5.7, 3.7, pink));
      eyes(61, 14);
      if (status === 'Restored')
        path('M44 66 H56 Q54 80 46 73 Z', '#ed796a', ink, 2.5);
      else if (status === 'Critical')
        oval(50, 71, 4, 5, ink);
      else
        line(['', 'M45 67 Q50 72 55 67', 'M46 67 Q50 71 54 67', 'M45 71 Q50 66 55 71'][stateIndex]);
    });
    if (status === 'Focused')
      spark(86, 31, 7 + 3 * pulse);
    if (status === 'Strained')
      sweat(84, 44 + 4 * nod);
  }

  if (pet.id === 'cat') {
    const fur = grad(23, 85, '#ffbf65', '#ef813a');
    const y = 87 - 62 * squash;
    group(50, 86, 0, 1, squash, () => {
      group(80, 72, .13 * pulse, 1, 1, () => {
        path('M79 76 C102 73 96 48 87 52 Q82 54 85 61 Q88 66 77 67', fur, edge, 3);
        line('M87 62 L94 60', '#9f4b2a', 3);
      });
      oval(48, 70, 31, 17, '#df733b', edge);
    });
    ctx.save();
    ctx.translate(0, y - 25);
    const headTilt = [0, .045 * nod, 0, -.04 - .07 * weary, .03 + .045 * nod][stateIndex];
    const headWidth = [1, 1, 1, .915, .91][stateIndex];
    group(50, 56, headTilt, headWidth, status === 'Critical' ? .86 : 1, () => {
      flip(() => {
        group(27, 39, [-.09, -.3, -.09, -.59, -.98][stateIndex] + .07 * pulse + (status === 'Focused' ? .21 * flutter : -.17 * weary), isTired ? .91 : 1, isTired ? .85 : 1, () => {
          path('M16 45 Q12 27 17 10 Q21 4 41 27 L37 45', fur, edge, 3.2);
          path('M20 34 Q18 26 21 18 L32 30 Z', '#ff8b81');
        });
      });
      path('M14 48 Q19 23 50 23 Q81 23 86 48 C94 71 75 78 50 78 C25 78 6 71 14 48', fur, edge, 3.2);
      path('M15 53 Q26 59 37 52 Q50 41 63 52 Q74 59 85 53 C86 70 69 76 50 76 C31 76 14 70 15 53', paper);
      flip(() => {
        path('M16 46 L25 50 L15 51 M18 39 L26 44 L17 43', '#ac502a');
        oval(26, 59, 5, 3, pink);
        line('M21 57 L8 55 M21 62 L10 65', ink, 2.1);
      });
      line('M50 25 L50 34 M41 26 L43 32 M59 26 L57 32', '#b7562a', 4);
      eyes(50, 15);
      path('M46 55 Q50 53 54 55 Q50 63 46 55', ink);
      if (status === 'Critical')
        oval(50, 64, 4, 4, ink);
      else if (status === 'Strained')
        line('M45 63 Q50 59 55 63', ink, 2.5);
      else
        line('M42 60 Q45 65 50 59 Q55 65 58 60', ink, 2.5);
    });
    ctx.restore();
    flip(() => { oval(31, 82, 11, 7, paper, edge, 2.8); line('M28 85 L28 88 M34 85 L34 88', '#d99a75', 1.7); });
    if (status === 'Focused')
      spark(91, 16, 8 + pulse * 2);
    if (status === 'Strained')
      sweat(84, 25 + 4 * nod);
  }

  if (pet.id === 'penguin') {
    const navy = '#25436b', pad = ['#54d9aa', '#79c8ed', '#ffc448', '#ff9659', '#fa666a'][stateIndex];
    flip(() => oval(34, 84, 11, 5.5, '#ffb241', edge, 2.6));
    group(50, 85, 0, 1, squash, () => {
      flip(() => group(28, 60, status === 'Restored' ? .8 + .47 * pulse : status === 'Focused' ? .18 + .15 * pulse : -.16, 1, 1, () => oval(23, 65, 9, 16, navy, edge)));
      oval(50, 61, 28, 24, navy, edge);
      oval(50, 64, 21, 20, paper);
    });
    ctx.save();
    ctx.translate(0, [0, 2, 0, 7, 15][stateIndex] + [0, 2, 2, 7, 5][stateIndex] * (isTired ? weary : pulse));
    const headTilt = [-.1 + .09 * nod, .04 + .09 * nod, .13 * pulse, -.06 - .21 * weary, .1 + .15 * weary][stateIndex];
    group(50, 50, headTilt, 1, 1, () => {
      line('M13 45 C9 1 91 1 87 45', edge, 8);
      line('M13 45 C9 1 91 1 87 45', pad, 3.6);
      oval(50, 44, 34, 28, grad(18, 70, '#4167a0', navy), edge, 3);
      path('M50 37 C36 21 19 40 23 54 Q27 69 50 69 Q73 69 77 54 C81 40 64 21 50 37', paper);
      flip(() => {
        oval(15, 47, 8.5, 13, pad, edge, 3);
        line('M12 44 V50', paper, 2.7);
        oval(32, 55, 5, 3, pink);
      });
      eyes(46, 13);
      path(status === 'Restored' ? 'M41 53 Q50 44 59 53 Q50 70 41 53' : 'M41 53 Q50 44 59 53 Q50 62 41 53', '#ffb328', ink, 2.2);
      if (status === 'Restored')
        line('M44 54 Q50 56 56 54', ink, 2);
    });
    ctx.restore();
    if (status === 'Focused') {
      ctx.save();
      ctx.translate(1.6 * nod, 2 + 3 * pulse);
      line('M84 19 L84 8 L93 6 L93 10 L85 12', ink === edge ? navy : '#9ebfff', 3);
      oval(80, 19, 5, 3.5, isDark ? '#9ebfff' : navy);
      ctx.restore();
    }
    if (status === 'Strained')
      sweat(86, 30 + 4 * nod);
  }

  if (pet.id === 'robot') {
    const u = 5, lilac = '#b5a1ff', shade = '#8170d6', tone = ['#6bf2a6', '#70dafa', '#83ffd7', '#ffb64f', '#ff747b'][stateIndex];
    const block = (x, y, a, b, f) => rect(x * u, y * u, a * u, b * u, f);
    const frame = (x, y, a, b, f) => {
      block(x + 1, y, a - 2, b, edge);
      block(x, y + 1, a, b - 2, edge);
      block(x + 1, y + 1, a - 2, b - 2, f);
    };
    flip(() => { block(5, 15, 4, 3, edge); block(6, 16, 2, 1, shade); });
    const fall = status === 'Critical' ? 1 + Math.round(weary) : status === 'Strained' ? Math.round(weary) : status === 'Calm' ? Math.round(dip * .8) : 0;
    ctx.save();
    ctx.translate(0, fall * u);
    block(9, 3, 2, 3, edge);
    block(8, 1, 4, 3, edge);
    block(9, 2, 2, 1, (status === 'Critical' ? dip > .45 : pulse < -.65) ? shade : tone);
    frame(3, 4, 14, 12, lilac);
    block(5, 5, 9, 1, '#e8e3ff');
    block(4, 13, 12, 2, shade);
    flip(() => { block(1, 8, 3, 5, edge); block(2, 9, 1, 3, shade); });
    frame(4, 6, 12, 7, ink);
    flip(() => {
      if (status === 'Restored') {
        block(6, 9, 1, 1, tone);
        block(7, 8, 1, 1, tone);
        block(8, 9, 1, 1, tone);
      }
      if (status === 'Calm')
        block(6, 9, 3, 1, tone);
      if (status === 'Focused')
        block(7, blink > .4 ? 9 : 8, 1, blink > .4 ? 1 : 3, tone);
      if (status === 'Strained') {
        block(6, 9, 3, 1, tone);
        block(8, 10, 1, 1, tone);
      }
      if (status === 'Critical') {
        block(6, 8, 1, 1, tone);
        block(8, 8, 1, 1, tone);
        block(7, 9, 1, 1, tone);
        block(6, 10, 1, 1, tone);
        block(8, 10, 1, 1, tone);
      }
    });
    block(5, 13, 10, 2, ink);
    for (let i = 0; i < 5; i++) {
      const lit = i < 5 - stateIndex && !(status === 'Critical' && dip > .45);
      const highlight = status === 'Focused' && Math.floor(seconds * 4) % 3 === i;
      block(5.5 + 2 * i, 13.5, 1.2, 1, lit ? (highlight ? paper : tone) : '#534965');
    }
    ctx.restore();
    if (status === 'Focused' && pulse > -.45) {
      block(17, 2, 1, 3, gold);
      block(16, 3, 3, 1, gold);
    }
  }

  if (status === 'Critical') {
    for (const side of [-1, 1]) {
      const phase = (seconds + (side === 1 ? .18 : .68)) % 1;
      const slide = pet.id === 'robot' ? Math.floor(phase * 5) * 4 : 20 * phase * phase;
      const x = 50 + side * (pet.sweatX + slide * .18);
      const y = pet.sweatY + slide + 3 * weary + (side === 1 ? 0 : 4);
      ctx.globalAlpha = Math.min(1, phase * 9, (1 - phase) * 6);
      sweat(x, y, side === 1 ? 1.32 : 1.08);
    }
  }
  ctx.restore();
}
