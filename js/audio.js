let audioCtx = null;
let confettiRaf = null;

export function playTone(kind, value, { soundEnabled, soundVolume }) {
  if (!soundEnabled) return;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return;
  if (!audioCtx) audioCtx = new AudioCtx();
  if (audioCtx.state === "suspended") audioCtx.resume();

  const vol = Number(soundVolume) || 0.08;
  const now = audioCtx.currentTime;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();

  if (kind === "up") {
    const freq = Math.min(260 + value * 14, 920);
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
  } else if (kind === "down") {
    osc.type = "triangle";
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(140, now + 0.1);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
  } else if (kind === "goal") {
    [523.25, 659.25, 783.99].forEach((note, idx) => {
      const o = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      o.type = "triangle";
      o.frequency.setValueAtTime(note, now + idx * 0.06);
      g.gain.setValueAtTime(vol, now + idx * 0.06);
      g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.06 + 0.35);
      o.connect(g);
      g.connect(audioCtx.destination);
      o.start(now + idx * 0.06);
      o.stop(now + idx * 0.06 + 0.36);
    });
    return;
  } else {
    osc.type = "sine";
    osc.frequency.setValueAtTime(180, now);
    gain.gain.setValueAtTime(vol * 0.8, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
  }

  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start(now);
  osc.stop(now + 0.13);
}

export function launchConfetti(canvas, reducedMotion) {
  if (reducedMotion || !canvas) return;
  if (confettiRaf) cancelAnimationFrame(confettiRaf);

  const ctx = canvas.getContext("2d");
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;

  const colors = ["#35E0C1", "#5796FF", "#9B87FF", "#72E6A5", "#FFD166"];
  const particles = Array.from({ length: 65 }, () => ({
    x: canvas.width / 2,
    y: canvas.height / 2 - 40,
    vx: (Math.random() - 0.5) * 11,
    vy: (Math.random() - 0.8) * 11,
    size: Math.random() * 5 + 4,
    color: colors[Math.floor(Math.random() * colors.length)],
    life: 1,
  }));

  function frame() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    let alive = false;
    for (const p of particles) {
      if (p.life <= 0) continue;
      alive = true;
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.26;
      p.life -= 0.02;
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x, p.y, p.size, p.size);
    }
    ctx.globalAlpha = 1;
    if (alive) {
      confettiRaf = requestAnimationFrame(frame);
    } else {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      confettiRaf = null;
    }
  }
  confettiRaf = requestAnimationFrame(frame);
}
