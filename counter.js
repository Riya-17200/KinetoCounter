// ==========================================
// DOM References
// ==========================================
const box = document.getElementById("count-display");
const incBtn = document.querySelector(".select1");
const decBtn = document.querySelector(".select2");
const resetBtn = document.querySelector(".select3");
const undoBtn = document.getElementById("undo-btn");
const modeBtn = document.getElementById("mode");
const soundBtn = document.getElementById("sound-toggle");
const voiceBtn = document.getElementById("voice-toggle");
const voiceBanner = document.getElementById("voice-banner");
const voiceStateTag = document.getElementById("voice-state-tag");
const voiceStatus = document.getElementById("voice-status");
const soundIconOn = document.getElementById("sound-icon-on");
const soundIconOff = document.getElementById("sound-icon-off");
const themeIconDark = document.getElementById("theme-icon-dark");
const themeIconLight = document.getElementById("theme-icon-light");

const goalInput = document.getElementById("goal-input");
const goalStatus = document.getElementById("goal-status");
const remainingStatus = document.getElementById("remaining-status");
const presetBadge = document.getElementById("preset-badge");
const presetLabel = document.getElementById("preset-label");
const presetBar = document.getElementById("preset-bar");
const addTrackerBtn = document.getElementById("add-tracker-btn");
const editTrackerBtn = document.getElementById("edit-tracker-btn");
const copySummaryBtn = document.getElementById("copy-summary-btn");
const exportCsvBtn = document.getElementById("export-csv-btn");
const cpsValue = document.getElementById("cps-value");
const streakValue = document.getElementById("streak-value");
const peakValue = document.getElementById("peak-value");
const percentValue = document.getElementById("percent-value");
const historyList = document.getElementById("history-list");
const actionFeedback = document.getElementById("action-feedback");
const ringFg = document.querySelector(".ring-fg");
const ringWrapper = document.getElementById("ring-wrapper");
const stepBtns = document.querySelectorAll(".step-btn");
const confettiCanvas = document.getElementById("confetti-canvas");

// Insights DOM
const insightsToggleBtn = document.getElementById("insights-toggle-btn");
const insightsChevron = document.getElementById("insights-chevron");
const insightsBody = document.getElementById("insights-body");
const insightToday = document.getElementById("insight-today");
const insightGoals = document.getElementById("insight-goals");
const insightAvg = document.getElementById("insight-avg");
const insightTop = document.getElementById("insight-top");
const weeklyChart = document.getElementById("weekly-chart");

// Flow Mode DOM
const flowEnterBtn = document.getElementById("flow-enter-btn");
const flowOverlay = document.getElementById("flow-overlay");
const flowExitBtn = document.getElementById("flow-exit-btn");
const flowTurboBtn = document.getElementById("flow-turbo-btn");
const flowWakeLockBtn = document.getElementById("flow-wakelock-btn");
const flowVoiceBtn = document.getElementById("flow-voice-btn");
const flowVoiceBanner = document.getElementById("flow-voice-banner");
const flowVoiceStateTag = document.getElementById("flow-voice-state-tag");
const flowVoiceStatus = document.getElementById("flow-voice-status");
const flowSwitcher = document.getElementById("flow-switcher");
const flowTrackerName = document.getElementById("flow-tracker-name");
const flowStreakPill = document.getElementById("flow-streak-pill");
const flowCountEl = document.getElementById("flow-count");
const flowGoalText = document.getElementById("flow-goal-text");
const flowPercentText = document.getElementById("flow-percent-text");
const flowProgressFill = document.getElementById("flow-progress-fill");
const flowFeedback = document.getElementById("flow-feedback");
const flowIncBtn = document.getElementById("flow-inc-btn");
const flowDecBtn = document.getElementById("flow-dec-btn");
const flowUndoBtn = document.getElementById("flow-undo-btn");

// Tracker Modal DOM
const trackerModal = document.getElementById("tracker-modal");
const trackerModalTitle = document.getElementById("tracker-modal-title");
const trackerModalClose = document.getElementById("tracker-modal-close");
const templatePacks = document.getElementById("template-packs");
const trackerForm = document.getElementById("tracker-form");
const trackerNameInput = document.getElementById("tracker-name-input");
const trackerIconInput = document.getElementById("tracker-icon-input");
const trackerGoalInput = document.getElementById("tracker-goal-input");
const trackerStepInput = document.getElementById("tracker-step-input");
const trackerDeleteBtn = document.getElementById("tracker-delete-btn");

// Settings Modal DOM
const settingsOpenBtn = document.getElementById("settings-open-btn");
const settingsModal = document.getElementById("settings-modal");
const settingsModalClose = document.getElementById("settings-modal-close");
const settingTheme = document.getElementById("setting-theme");
const settingAmbient = document.getElementById("setting-ambient");
const settingReducedMotion = document.getElementById("setting-reduced-motion");
const settingSound = document.getElementById("setting-sound");
const settingVolume = document.getElementById("setting-volume");
const settingVoiceLang = document.getElementById("setting-voice-lang");
const settingTurboSpeed = document.getElementById("setting-turbo-speed");
const backupJsonBtn = document.getElementById("backup-json-btn");
const restoreJsonBtn = document.getElementById("restore-json-btn");
const restoreFileInput = document.getElementById("restore-file-input");

const RING_CIRCUMFERENCE = 2 * Math.PI * 96;
const STORAGE_KEY = "pulse_counter_state_v4";
const LEGACY_KEYS = ["pulse_counter_state_v3", "pulse_counter_state_v2", "pulse_counter_state_v1"];

function createSessionState(label, short, defaultGoal, step = 1, isCustom = false) {
  return {
    label,
    short,
    count: 0,
    peak: 0,
    step,
    goal: defaultGoal,
    streak: 0,
    lastGoalDate: null,
    undoStack: [],
    timeline: [],
    goalCelebrated: false,
    isCustom,
  };
}

let sessions = {
  focus: createSessionState("Focus Session", "FC", 25, 1, false),
  hydration: createSessionState("Water Glasses", "WT", 8, 1, false),
  workout: createSessionState("Workout Reps", "RP", 30, 1, false),
  custom: createSessionState("Custom Session", "CS", 50, 1, false),
};

let settings = {
  theme: "dark",
  ambient: "medium",
  reducedMotion: false,
  soundEnabled: true,
  soundVolume: 0.08,
  voiceLang: "en-US",
  turboSpeed: 95,
};

let activePreset = "focus";
let dailyLog = {};
let goalsCompletedTotal = 0;

let flowActive = false;
let autoTurboInterval = null;
let wakeLockSentinel = null;
let wakeLockEnabled = false;
let clickTimestamps = [];
let editingTrackerKey = null;
let confettiRaf = null;

function current() {
  if (!sessions[activePreset]) {
    activePreset = Object.keys(sessions)[0];
  }
  return sessions[activePreset];
}

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

function haptic(ms = 12) {
  if (navigator.vibrate) navigator.vibrate(ms);
}

function setFeedback(text) {
  actionFeedback.innerText = text;
  flowFeedback.innerText = text;
}

// ==========================================
// Web Audio Musical Feedback
// ==========================================
let audioCtx = null;

function playTone(kind, value) {
  if (!settings.soundEnabled) return;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return;
  if (!audioCtx) audioCtx = new AudioCtx();
  if (audioCtx.state === "suspended") audioCtx.resume();

  const vol = Number(settings.soundVolume) || 0.08;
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

// ==========================================
// Confetti Celebration
// ==========================================
function launchConfetti() {
  if (settings.reducedMotion) return;
  if (confettiRaf) cancelAnimationFrame(confettiRaf);

  const ctx = confettiCanvas.getContext("2d");
  confettiCanvas.width = window.innerWidth;
  confettiCanvas.height = window.innerHeight;

  const colors = ["#35E0C1", "#5796FF", "#9B87FF", "#72E6A5", "#FFD166"];
  const particles = Array.from({ length: 65 }, () => ({
    x: confettiCanvas.width / 2,
    y: confettiCanvas.height / 2 - 40,
    vx: (Math.random() - 0.5) * 11,
    vy: (Math.random() - 0.8) * 11,
    size: Math.random() * 5 + 4,
    color: colors[Math.floor(Math.random() * colors.length)],
    life: 1,
  }));

  function frame() {
    ctx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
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
      ctx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
      confettiRaf = null;
    }
  }
  confettiRaf = requestAnimationFrame(frame);
}

// ==========================================
// Telemetry, Persistence & Safe Migration
// ==========================================
function recordTapVelocity() {
  const now = Date.now();
  clickTimestamps.push(now);
  clickTimestamps = clickTimestamps.filter((t) => now - t <= 1000);
  const cps = clickTimestamps.length;
  cpsValue.innerText = `${cps.toFixed(1)}/s`;
  ringWrapper.classList.toggle("fast-pulse", cps >= 3);
}

setInterval(() => {
  const now = Date.now();
  clickTimestamps = clickTimestamps.filter((t) => now - t <= 1000);
  const cps = clickTimestamps.length;
  cpsValue.innerText = `${cps.toFixed(1)}/s`;
  if (cps < 3) ringWrapper.classList.remove("fast-pulse");
}, 250);

function pushTimelineFor(session, actionText, source = "Manual") {
  const time = new Date().toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
  session.timeline.unshift(`${actionText} ${session.label} · ${source} · ${time}`);
  session.timeline = session.timeline.slice(0, 8);
}

function saveState() {
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({
      sessions,
      settings,
      activePreset,
      dailyLog,
      goalsCompletedTotal,
    })
  );
}

function normalizeSession(key, val) {
  const cleanShort = (val.short || key.slice(0, 2).toUpperCase())
    .replace(/[^\w]/g, "")
    .slice(0, 4) || key.slice(0, 2).toUpperCase();
  return {
    label: val.label || key,
    short: cleanShort,
    count: Number(val.count) || 0,
    peak: Number(val.peak) || 0,
    step: Math.max(1, Number(val.step) || 1),
    goal: Math.max(1, Number(val.goal) || 25),
    streak: Number(val.streak) || 0,
    lastGoalDate: val.lastGoalDate || null,
    undoStack: Array.isArray(val.undoStack) ? val.undoStack : [],
    timeline: Array.isArray(val.timeline) ? val.timeline : [],
    goalCelebrated: Boolean(val.goalCelebrated),
    isCustom: Boolean(val.isCustom),
  };
}

function loadState() {
  try {
    let raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      for (const legacyKey of LEGACY_KEYS) {
        const legacy = localStorage.getItem(legacyKey);
        if (legacy) {
          raw = legacy;
          break;
        }
      }
    }
    if (!raw) return;
    const saved = JSON.parse(raw);

    if (saved.sessions && typeof saved.sessions === "object") {
      const merged = {};
      for (const [key, val] of Object.entries(saved.sessions)) {
        merged[key] = normalizeSession(key, val);
      }
      if (Object.keys(merged).length > 0) sessions = merged;
    }

    if (saved.settings) {
      settings = { ...settings, ...saved.settings };
    } else {
      settings.theme = saved.theme === "light" ? "light" : "dark";
      settings.soundEnabled = saved.soundEnabled !== false;
    }

    activePreset = sessions[saved.activePreset] ? saved.activePreset : Object.keys(sessions)[0];
    dailyLog = saved.dailyLog && typeof saved.dailyLog === "object" ? saved.dailyLog : {};
    goalsCompletedTotal = Number(saved.goalsCompletedTotal) || 0;
  } catch {
    // Ignore corrupted storage
  }
}

// ==========================================
// Insights & Rendering
// ==========================================
function renderInsights() {
  const today = todayISO();
  const todayVal = dailyLog[today] || 0;
  insightToday.innerText = todayVal;
  insightGoals.innerText = goalsCompletedTotal;

  const days = [];
  let sum7 = 0;
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const iso = d.toISOString().slice(0, 10);
    const val = dailyLog[iso] || 0;
    sum7 += val;
    days.push({
      label: d.toLocaleDateString([], { weekday: "narrow" }),
      val,
    });
  }
  insightAvg.innerText = Math.round(sum7 / 7);

  let topTracker = "—";
  let topCount = -1;
  for (const s of Object.values(sessions)) {
    if (s.count > topCount && s.count > 0) {
      topCount = s.count;
      topTracker = s.label;
    }
  }
  insightTop.innerText = topTracker;

  const maxVal = Math.max(1, ...days.map((d) => d.val));
  weeklyChart.innerHTML = days
    .map((d) => {
      const h = d.val === 0 ? 4 : Math.max(8, Math.round((d.val / maxVal) * 56));
      return `<div class="chart-col" title="${d.val} actions">
        <div class="chart-bar" style="height:${h}px"></div>
        <span class="chart-day">${d.label}</span>
      </div>`;
    })
    .join("");
}

function renderChipList(container) {
  container.innerHTML = "";
  for (const [key, s] of Object.entries(sessions)) {
    const pct = Math.min(100, Math.round((s.count / s.goal) * 100));
    const chip = document.createElement("button");
    chip.className = `preset-chip${key === activePreset ? " active" : ""}`;
    chip.dataset.preset = key;
    chip.innerHTML = `
      <div class="chip-top">
        <span>${s.label}</span>
        <span class="chip-tag">${s.short}</span>
      </div>
      <div class="chip-count">${s.count} / ${s.goal}${s.streak > 0 ? ` · ${s.streak}d` : ""}</div>
      <div class="chip-mini-bar"><div class="chip-mini-fill" style="width:${pct}%"></div></div>
    `;
    chip.addEventListener("click", () => {
      activePreset = key;
      setFeedback(`Switched to ${s.label}`);
      render();
    });
    container.appendChild(chip);
  }
}

function applySettingsToDOM() {
  document.body.classList.toggle("light", settings.theme === "light");
  document.body.classList.toggle("dark", settings.theme === "dark");
  document.body.dataset.ambient = settings.ambient;
  document.body.dataset.motion = settings.reducedMotion ? "reduced" : "normal";

  themeIconDark.hidden = settings.theme === "light";
  themeIconLight.hidden = settings.theme === "dark";
  soundIconOn.hidden = !settings.soundEnabled;
  soundIconOff.hidden = settings.soundEnabled;

  settingTheme.value = settings.theme;
  settingAmbient.value = settings.ambient;
  settingReducedMotion.checked = settings.reducedMotion;
  settingSound.checked = settings.soundEnabled;
  settingVolume.value = settings.soundVolume;
  settingVoiceLang.value = settings.voiceLang;
  settingTurboSpeed.value = String(settings.turboSpeed);

  if (recognition) {
    recognition.lang = settings.voiceLang;
  }
}

function render() {
  const s = current();
  const pct = Math.min(100, Math.round((s.count / s.goal) * 100));
  const remaining = Math.max(0, s.goal - s.count);

  box.innerText = s.count;
  peakValue.innerText = s.peak;
  streakValue.innerText = `${s.streak}d`;
  goalInput.value = s.goal;
  percentValue.innerText = `${pct}%`;

  const offset = RING_CIRCUMFERENCE * (1 - Math.min(1, s.count / s.goal));
  ringFg.style.strokeDashoffset = offset;
  ringWrapper.classList.toggle("goal-glow", s.count >= s.goal);

  presetBadge.innerText = s.short;
  presetLabel.innerText = s.label;
  goalStatus.innerText = `${s.count} / ${s.goal} (${pct}%)`;
  remainingStatus.innerText = remaining === 0 ? "Target Complete" : `${remaining} left`;

  undoBtn.disabled = s.undoStack.length === 0;
  flowUndoBtn.disabled = s.undoStack.length === 0;

  stepBtns.forEach((b) =>
    b.classList.toggle("active", Number(b.dataset.step) === s.step)
  );

  renderChipList(presetBar);
  renderChipList(flowSwitcher);
  renderInsights();
  applySettingsToDOM();

  // Flow Mode Sync
  flowTrackerName.innerText = s.label;
  flowStreakPill.innerText = `Streak: ${s.streak}d`;
  flowCountEl.innerText = s.count;
  flowGoalText.innerText = remaining === 0 ? `Goal Reached (${s.count}/${s.goal})` : `${remaining} left of ${s.goal}`;
  flowPercentText.innerText = `${pct}%`;
  flowProgressFill.style.width = `${pct}%`;

  if (s.timeline.length === 0) {
    historyList.innerHTML =
      '<li class="history-empty">Tap + or use Voice Control to begin</li>';
  } else {
    historyList.innerHTML = s.timeline
      .map((item) => `<li class="history-item">${item}</li>`)
      .join("");
  }

  saveState();
}

function bumpNumber() {
  if (settings.reducedMotion) return;
  [box, flowCountEl].forEach((el) => {
    el.classList.remove("bump");
    void el.offsetWidth;
    el.classList.add("bump");
    setTimeout(() => el.classList.remove("bump"), 140);
  });
}

function updateSessionCount(presetKey, nextCount, actionText, soundKind, source = "Manual", customFeedback = null) {
  const s = sessions[presetKey];
  if (!s) return;

  const prev = s.count;
  s.undoStack.push(prev);
  if (s.undoStack.length > 30) s.undoStack.shift();

  s.count = Math.max(0, nextCount);
  if (s.count > s.peak) s.peak = s.count;

  const delta = s.count - prev;
  if (delta > 0) {
    const today = todayISO();
    dailyLog[today] = (dailyLog[today] || 0) + delta;
  }

  haptic(12);
  if (presetKey === activePreset) {
    recordTapVelocity();
    bumpNumber();
  }
  pushTimelineFor(s, actionText, source);

  if (s.count >= s.goal && !s.goalCelebrated) {
    s.goalCelebrated = true;
    goalsCompletedTotal += 1;
    const today = todayISO();
    if (s.lastGoalDate !== today) {
      s.streak += 1;
      s.lastGoalDate = today;
    }
    haptic(35);
    playTone("goal", s.count);
    launchConfetti();
    setFeedback(customFeedback || `${s.label} → ${s.count}/${s.goal} (Goal reached!)`);
  } else {
    if (s.count < s.goal) s.goalCelebrated = false;
    playTone(soundKind, s.count);
    setFeedback(customFeedback || `${s.label} ${actionText} → ${s.count}/${s.goal}`);
  }

  render();
}

// ==========================================
// Hold-to-Turbo & Button Handlers
// ==========================================
function attachHoldAction(button, handler) {
  let holdTimeout = null;
  let repeatInterval = null;

  const stop = () => {
    clearTimeout(holdTimeout);
    clearInterval(repeatInterval);
  };

  button.addEventListener("pointerdown", () => {
    holdTimeout = setTimeout(() => {
      repeatInterval = setInterval(handler, Number(settings.turboSpeed) || 95);
    }, 360);
  });

  button.addEventListener("pointerup", stop);
  button.addEventListener("pointerleave", stop);
  button.addEventListener("pointercancel", stop);
}

function handleIncrement(source = "Manual") {
  const s = current();
  updateSessionCount(activePreset, s.count + s.step, `+${s.step}`, "up", source);
}

function handleDecrement(source = "Manual") {
  const s = current();
  if (s.count === 0) return;
  updateSessionCount(activePreset, s.count - s.step, `-${s.step}`, "down", source);
}

function handleUndo(source = "Manual") {
  const s = current();
  if (s.undoStack.length === 0) return;
  s.count = s.undoStack.pop();
  s.goalCelebrated = s.count >= s.goal;
  pushTimelineFor(s, "Undo", source);
  bumpNumber();
  playTone("down", s.count);
  setFeedback(`${s.label}: Undid last action`);
  render();
}

function handleReset(source = "Manual") {
  const s = current();
  if (s.count === 0) return;
  s.goalCelebrated = false;
  updateSessionCount(activePreset, 0, "Reset", "reset", source, `${s.label}: Reset to 0`);
}

incBtn.addEventListener("click", () => handleIncrement("Manual"));
decBtn.addEventListener("click", () => handleDecrement("Manual"));
flowIncBtn.addEventListener("click", () => handleIncrement("Flow"));
flowDecBtn.addEventListener("click", () => handleDecrement("Flow"));

attachHoldAction(incBtn, () => handleIncrement("Turbo"));
attachHoldAction(decBtn, () => handleDecrement("Turbo"));
attachHoldAction(flowIncBtn, () => handleIncrement("Turbo"));
attachHoldAction(flowDecBtn, () => handleDecrement("Turbo"));

undoBtn.addEventListener("click", () => handleUndo("Manual"));
flowUndoBtn.addEventListener("click", () => handleUndo("Flow"));
resetBtn.addEventListener("click", () => handleReset("Manual"));

stepBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    current().step = Number(btn.dataset.step);
    setFeedback(`Step set to +${current().step}`);
    render();
  });
});

goalInput.addEventListener("change", () => {
  const s = current();
  s.goal = Math.max(1, Number(goalInput.value) || 25);
  s.goalCelebrated = s.count >= s.goal;
  setFeedback(`${s.label}: Target set to ${s.goal}`);
  render();
});

modeBtn.addEventListener("click", () => {
  settings.theme = settings.theme === "dark" ? "light" : "dark";
  render();
});

soundBtn.addEventListener("click", () => {
  settings.soundEnabled = !settings.soundEnabled;
  setFeedback(settings.soundEnabled ? "Sound enabled" : "Sound muted");
  render();
});

insightsToggleBtn.addEventListener("click", () => {
  const expanded = insightsToggleBtn.getAttribute("aria-expanded") === "true";
  insightsToggleBtn.setAttribute("aria-expanded", String(!expanded));
  insightsBody.hidden = expanded;
  insightsChevron.innerText = expanded ? "+" : "−";
});

// ==========================================
// Copy & Export CSV
// ==========================================
copySummaryBtn.addEventListener("click", async () => {
  const lines = Object.values(sessions).map(
    (s) => `${s.label}: ${s.count}/${s.goal} (Best: ${s.peak}, Streak: ${s.streak}d)`
  );
  const summary = `PulseCounter (${todayISO()}):\n` + lines.join("\n");
  try {
    await navigator.clipboard.writeText(summary);
    const prev = copySummaryBtn.innerText;
    copySummaryBtn.innerText = "Copied";
    setTimeout(() => (copySummaryBtn.innerText = prev), 1400);
  } catch {
    alert(summary);
  }
});

exportCsvBtn.addEventListener("click", () => {
  const rows = [["Tracker", "Count", "Target", "Best", "StreakDays", "Date"]];
  const date = todayISO();
  for (const s of Object.values(sessions)) {
    rows.push([`"${s.label}"`, s.count, s.goal, s.peak, s.streak, date]);
  }
  const csv = rows.map((r) => r.join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `pulsecounter-${date}.csv`;
  a.click();
  URL.revokeObjectURL(url);
});

// ==========================================
// Tracker Create / Edit / Delete Modal
// ==========================================
function openTrackerModal(mode = "create") {
  trackerModal.hidden = false;
  if (mode === "edit") {
    const s = current();
    editingTrackerKey = activePreset;
    trackerModalTitle.innerText = "Edit Tracker";
    templatePacks.hidden = true;
    trackerNameInput.value = s.label;
    trackerIconInput.value = s.short;
    trackerGoalInput.value = s.goal;
    trackerStepInput.value = s.step;
    trackerDeleteBtn.hidden = Object.keys(sessions).length <= 1;
  } else {
    editingTrackerKey = null;
    trackerModalTitle.innerText = "New Tracker";
    templatePacks.hidden = false;
    trackerNameInput.value = "";
    trackerIconInput.value = "TR";
    trackerGoalInput.value = 20;
    trackerStepInput.value = 1;
    trackerDeleteBtn.hidden = true;
  }
  trackerNameInput.focus();
}

function closeTrackerModal() {
  trackerModal.hidden = true;
}

addTrackerBtn.addEventListener("click", () => openTrackerModal("create"));
editTrackerBtn.addEventListener("click", () => openTrackerModal("edit"));
trackerModalClose.addEventListener("click", closeTrackerModal);

document.querySelectorAll(".template-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    trackerNameInput.value = btn.dataset.name;
    trackerIconInput.value = btn.dataset.icon;
    trackerGoalInput.value = btn.dataset.goal;
    trackerStepInput.value = btn.dataset.step;
  });
});

trackerForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const label = trackerNameInput.value.trim();
  if (!label) return;
  const short = (trackerIconInput.value.trim() || label.slice(0, 2)).toUpperCase();
  const goal = Math.max(1, Number(trackerGoalInput.value) || 20);
  const step = Math.max(1, Number(trackerStepInput.value) || 1);

  if (editingTrackerKey && sessions[editingTrackerKey]) {
    const s = sessions[editingTrackerKey];
    s.label = label;
    s.short = short;
    s.goal = goal;
    s.step = step;
    s.goalCelebrated = s.count >= goal;
    setFeedback(`Updated ${label}`);
  } else {
    const id = `custom_${Date.now()}`;
    sessions[id] = createSessionState(label, short, goal, step, true);
    activePreset = id;
    setFeedback(`Created ${label}`);
  }
  closeTrackerModal();
  render();
});

trackerDeleteBtn.addEventListener("click", () => {
  if (!editingTrackerKey || Object.keys(sessions).length <= 1) return;
  const target = sessions[editingTrackerKey];
  if (!confirm(`Delete tracker "${target.label}"?`)) return;
  delete sessions[editingTrackerKey];
  activePreset = Object.keys(sessions)[0];
  closeTrackerModal();
  setFeedback(`Deleted ${target.label}`);
  render();
});

// ==========================================
// Settings Modal & Backup/Restore
// ==========================================
settingsOpenBtn.addEventListener("click", () => {
  settingsModal.hidden = false;
});
settingsModalClose.addEventListener("click", () => {
  settingsModal.hidden = true;
});

settingTheme.addEventListener("change", () => {
  settings.theme = settingTheme.value;
  render();
});
settingAmbient.addEventListener("change", () => {
  settings.ambient = settingAmbient.value;
  render();
});
settingReducedMotion.addEventListener("change", () => {
  settings.reducedMotion = settingReducedMotion.checked;
  render();
});
settingSound.addEventListener("change", () => {
  settings.soundEnabled = settingSound.checked;
  render();
});
settingVolume.addEventListener("input", () => {
  settings.soundVolume = Number(settingVolume.value);
  saveState();
});
settingVoiceLang.addEventListener("change", () => {
  settings.voiceLang = settingVoiceLang.value;
  render();
});
settingTurboSpeed.addEventListener("change", () => {
  settings.turboSpeed = Number(settingTurboSpeed.value);
  saveState();
});

backupJsonBtn.addEventListener("click", () => {
  const data = JSON.stringify(
    { sessions, settings, activePreset, dailyLog, goalsCompletedTotal },
    null,
    2
  );
  const blob = new Blob([data], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `pulsecounter-backup-${todayISO()}.json`;
  a.click();
  URL.revokeObjectURL(url);
});

restoreJsonBtn.addEventListener("click", () => restoreFileInput.click());
restoreFileInput.addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(reader.result);
      if (parsed.sessions) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed));
        loadState();
        render();
        setFeedback("Backup restored");
      }
    } catch {
      alert("Invalid backup JSON file.");
    }
  };
  reader.readAsText(file);
  restoreFileInput.value = "";
});

// ==========================================
// Flow Mode & Screen Wake Lock
// ==========================================
async function toggleWakeLock(forceState) {
  const target = typeof forceState === "boolean" ? forceState : !wakeLockEnabled;

  if (!("wakeLock" in navigator)) {
    flowWakeLockBtn.innerText = "Wake Lock: Unsupported";
    flowWakeLockBtn.disabled = true;
    return;
  }

  if (target) {
    try {
      wakeLockSentinel = await navigator.wakeLock.request("screen");
      wakeLockEnabled = true;
      flowWakeLockBtn.innerText = "Wake Lock: On";
      wakeLockSentinel.addEventListener("release", () => {
        wakeLockEnabled = false;
        flowWakeLockBtn.innerText = "Wake Lock: Off";
      });
    } catch {
      wakeLockEnabled = false;
      flowWakeLockBtn.innerText = "Wake Lock: Off";
    }
  } else {
    if (wakeLockSentinel) {
      await wakeLockSentinel.release();
      wakeLockSentinel = null;
    }
    wakeLockEnabled = false;
    flowWakeLockBtn.innerText = "Wake Lock: Off";
  }
}

function stopAutoTurbo() {
  if (autoTurboInterval) {
    clearInterval(autoTurboInterval);
    autoTurboInterval = null;
  }
  flowTurboBtn.innerText = "Turbo: Hold";
}

flowTurboBtn.addEventListener("click", () => {
  if (autoTurboInterval) {
    stopAutoTurbo();
  } else {
    flowTurboBtn.innerText = "Turbo: Auto";
    autoTurboInterval = setInterval(
      () => handleIncrement("Turbo"),
      Math.max(250, (Number(settings.turboSpeed) || 95) * 3)
    );
  }
});

function enterFlowMode() {
  flowActive = true;
  document.body.classList.add("in-flow");
  flowOverlay.hidden = false;
  document.body.style.overflow = "hidden";
  render();
}

function exitFlowMode() {
  flowActive = false;
  document.body.classList.remove("in-flow");
  flowOverlay.hidden = true;
  document.body.style.overflow = "";
  stopAutoTurbo();
  if (wakeLockEnabled) toggleWakeLock(false);
}

flowEnterBtn.addEventListener("click", enterFlowMode);
flowExitBtn.addEventListener("click", exitFlowMode);
flowWakeLockBtn.addEventListener("click", () => toggleWakeLock());

// Keyboard Shortcuts
window.addEventListener("keydown", (e) => {
  const tag = document.activeElement?.tagName;
  if (tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA") return;

  if (e.key === "Escape") {
    if (!trackerModal.hidden) closeTrackerModal();
    else if (!settingsModal.hidden) settingsModal.hidden = true;
    else if (flowActive) exitFlowMode();
    return;
  }

  if (e.key === "ArrowUp" || e.key === "+") {
    e.preventDefault();
    handleIncrement("Keyboard");
  } else if (e.key === "ArrowDown" || e.key === "-") {
    e.preventDefault();
    handleDecrement("Keyboard");
  } else if (e.key.toLowerCase() === "z") {
    handleUndo("Keyboard");
  } else if (e.key.toLowerCase() === "r" && !flowActive) {
    handleReset("Keyboard");
  } else if (e.key.toLowerCase() === "f") {
    if (flowActive) exitFlowMode();
    else enterFlowMode();
  } else if (e.key.toLowerCase() === "v") {
    voiceBtn.click();
  } else if (e.key.toLowerCase() === "m") {
    soundBtn.click();
  }
});

// ==========================================
// Natural-Language Multi-Tracker Voice Parser
// ==========================================
const SMALL_NUMS = {
  zero: 0, one: 1, won: 1, two: 2, too: 2, to: 2,
  three: 3, four: 4, for: 4, five: 5, six: 6,
  seven: 7, eight: 8, ate: 8, nine: 9, ten: 10,
  eleven: 11, twelve: 12, thirteen: 13, fourteen: 14,
  fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19,
};

const TENS_NUMS = {
  twenty: 20, thirty: 30, forty: 40, fifty: 50,
  sixty: 60, seventy: 70, eighty: 80, ninety: 90,
};

function parseSpokenNumber(phrase) {
  const digitMatch = phrase.match(/\b\d+\b/);
  if (digitMatch) return Number(digitMatch[0]);

  const words = phrase.toLowerCase().replace(/[^a-z0-9\s-]/g, " ").split(/[\s-]+/);
  let currentVal = 0;
  let total = 0;
  let found = false;

  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    if (w === "to" || w === "for") {
      const prev = words[i - 1] || "";
      if (["switch", "go", "target", "goal", "step", "add", "plus", "studied"].includes(prev)) {
        continue;
      }
      if (i < words.length - 1 && !(words[i + 1] in SMALL_NUMS) && !(words[i + 1] in TENS_NUMS)) {
        continue;
      }
    }

    if (w in SMALL_NUMS) {
      currentVal += SMALL_NUMS[w];
      found = true;
    } else if (w in TENS_NUMS) {
      currentVal += TENS_NUMS[w];
      found = true;
    } else if (w === "hundred" && found) {
      currentVal = (currentVal || 1) * 100;
    } else if (found) {
      total += currentVal;
      currentVal = 0;
    }
  }
  total += currentVal;
  return found ? total : null;
}

const TRACKER_ALIASES = {
  hydration: ["water", "hydration", "glass", "glasses", "drink", "drank"],
  workout: ["workout", "rep", "reps", "push-up", "push-ups", "pushup", "pushups", "squat", "squats", "exercise"],
  focus: ["focus", "study", "studied", "question", "questions", "session", "sessions", "pomodoro"],
  custom: ["custom"],
};

function findTrackersInClause(clause) {
  const matches = new Set();
  for (const [key, s] of Object.entries(sessions)) {
    const nameLower = s.label.toLowerCase();
    if (clause.includes(nameLower)) matches.add(key);
  }
  for (const [key, aliases] of Object.entries(TRACKER_ALIASES)) {
    if (!sessions[key]) continue;
    for (const alias of aliases) {
      if (new RegExp(`\\b${alias}\\b`, "i").test(clause)) {
        matches.add(key);
        break;
      }
    }
  }
  return Array.from(matches);
}

function executeVoiceClause(clause) {
  const clean = clause.toLowerCase().trim();
  if (!clean) return { status: "none" };

  // Target / Goal / Step commands
  if (/\b(target|goal)\b/.test(clean)) {
    const num = parseSpokenNumber(clean);
    if (num !== null && num > 0) {
      const matched = findTrackersInClause(clean);
      const targetKey = matched[0] || activePreset;
      sessions[targetKey].goal = num;
      sessions[targetKey].goalCelebrated = sessions[targetKey].count >= num;
      render();
      return { status: "ok", msg: `${sessions[targetKey].short} Target → ${num}` };
    }
    return { status: "unclear" };
  }

  if (/\bstep\b/.test(clean)) {
    const num = parseSpokenNumber(clean);
    if (num !== null && num > 0) {
      const matched = findTrackersInClause(clean);
      const targetKey = matched[0] || activePreset;
      sessions[targetKey].step = num;
      render();
      return { status: "ok", msg: `${sessions[targetKey].short} Step → +${num}` };
    }
    return { status: "unclear" };
  }

  if (/\b(undo|undo last)\b/.test(clean)) {
    handleUndo("Voice");
    return { status: "ok", msg: "Undid last action" };
  }

  if (/\b(reset|clear)\b/.test(clean)) {
    const matched = findTrackersInClause(clean);
    const targetKey = matched[0] || activePreset;
    sessions[targetKey].goalCelebrated = false;
    updateSessionCount(targetKey, 0, "Reset", "reset", "Voice");
    return { status: "ok", msg: `${sessions[targetKey].label} Reset` };
  }

  const matchedList = findTrackersInClause(clean);
  if (matchedList.length > 1) {
    return { status: "ambiguous", msg: "Multiple trackers in one phrase — please clarify" };
  }
  const matchedTracker = matchedList[0] || null;
  const num = parseSpokenNumber(clean);

  // Explicit switch
  if (
    matchedTracker &&
    num === null &&
    /\b(switch|open|go to|start|tracker)\b/.test(clean) &&
    !/\b(next|add|plus|minus|subtract|increase|decrease)\b/.test(clean)
  ) {
    activePreset = matchedTracker;
    render();
    return { status: "ok", msg: `Switched to ${sessions[matchedTracker].label}` };
  }

  const targetKey = matchedTracker || activePreset;
  const s = sessions[targetKey];

  // Decrement
  if (/\b(minus|subtract|decrease|back|down)\b/.test(clean)) {
    const delta = num !== null ? num : s.step;
    if (s.count > 0) {
      updateSessionCount(targetKey, s.count - delta, `-${delta}`, "down", "Voice");
    }
    return { status: "ok", msg: `${s.label} -${delta} → ${s.count}/${s.goal}` };
  }

  // Increment / Natural activity
  if (
    /\b(add|plus|increase|next|count|did|drank|solved|studied|completed|finished)\b/.test(clean) ||
    (matchedTracker && num !== null)
  ) {
    const delta = num !== null ? num : s.step;
    activePreset = targetKey;
    updateSessionCount(targetKey, s.count + delta, `+${delta}`, "up", "Voice");
    return { status: "ok", msg: `${s.label} +${delta} → ${s.count}/${s.goal}` };
  }

  // Direct spoken number
  if (num !== null && clean.split(/\s+/).length <= 3) {
    const dir = num >= s.count ? "up" : "down";
    updateSessionCount(targetKey, num, `${num}`, dir, "Voice");
    return { status: "ok", msg: `${s.label} → ${s.count}/${s.goal}` };
  }

  // Single tracker name spoken alone
  if (matchedTracker && clean.split(/\s+/).length <= 2) {
    activePreset = matchedTracker;
    render();
    return { status: "ok", msg: `Switched to ${sessions[matchedTracker].label}` };
  }

  return { status: "unclear" };
}

function handleVoiceCommand(transcript) {
  const clean = transcript.toLowerCase().trim();
  setVoiceState("processing", "Processing", `"${clean}"`);

  if (/\b(stop listening|mic off|stop voice)\b/.test(clean)) {
    stopVoice();
    return;
  }

  const clauses = clean
    .split(/\b(?:and then|and|then)\b|,/i)
    .map((c) => c.trim())
    .filter(Boolean);

  const confirmations = [];
  let sawAmbiguous = false;

  for (const clause of clauses) {
    const res = executeVoiceClause(clause);
    if (res.status === "ok") confirmations.push(res.msg);
    else if (res.status === "ambiguous") sawAmbiguous = true;
  }

  if (confirmations.length > 0) {
    const summary = confirmations.join(" · ");
    setVoiceState("completed", "Completed", summary);
    setFeedback(summary);
  } else if (sawAmbiguous) {
    setVoiceState("unclear", "Clarify", `"${clean}" — which tracker?`);
  } else {
    setVoiceState("unclear", "Unclear", `"${clean}" — try "Add five" or "Water next"`);
  }
}

// ==========================================
// Web Speech Recognition Lifecycle
// ==========================================
const SpeechRecognition =
  window.SpeechRecognition || window.webkitSpeechRecognition;
let recognition = null;
let voiceActive = false;

function setVoiceState(state, tagText, messageText) {
  [voiceBtn, flowVoiceBtn, voiceBanner, flowVoiceBanner].forEach((el) => {
    el.dataset.voiceState = state;
  });
  voiceStateTag.innerText = tagText;
  flowVoiceStateTag.innerText = tagText;
  voiceStatus.innerText = messageText;
  flowVoiceStatus.innerText = messageText;
}

function syncVoiceVisibility(showBanner) {
  voiceBanner.hidden = !showBanner;
  flowVoiceBanner.hidden = !showBanner;
}

function stopVoice() {
  voiceActive = false;
  syncVoiceVisibility(false);
  setVoiceState("idle", "Idle", "Microphone off");
  if (recognition) {
    try {
      recognition.stop();
    } catch {
      // Ignore stop errors
    }
  }
}

function startVoice() {
  if (!SpeechRecognition) {
    syncVoiceVisibility(true);
    setVoiceState("unsupported", "Unsupported", "Voice control requires Chrome or Edge.");
    return;
  }

  if (!recognition) {
    recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = settings.voiceLang;

    recognition.onresult = (event) => {
      const lastResult = event.results[event.results.length - 1];
      if (!lastResult) return;
      const text = lastResult[0].transcript.trim();
      if (!lastResult.isFinal) {
        setVoiceState("speech", "Hearing", text);
      } else {
        handleVoiceCommand(text);
      }
    };

    recognition.onerror = (event) => {
      if (event.error === "not-allowed" || event.error === "service-not-allowed") {
        voiceActive = false;
        syncVoiceVisibility(true);
        setVoiceState("denied", "Denied", "Microphone permission denied. Use Live Server / HTTPS.");
      }
    };

    recognition.onend = () => {
      if (voiceActive) {
        try {
          recognition.start();
        } catch {
          // Ignore restart race
        }
      }
    };
  } else {
    recognition.lang = settings.voiceLang;
  }

  voiceActive = true;
  syncVoiceVisibility(true);
  setVoiceState("listening", "Listening", 'Say "Add five to workout and one to water"');

  try {
    recognition.start();
  } catch {
    // Already started
  }
}

voiceBtn.addEventListener("click", () => {
  if (voiceActive) stopVoice();
  else startVoice();
});

flowVoiceBtn.addEventListener("click", () => {
  if (voiceActive) stopVoice();
  else startVoice();
});

loadState();
render();
