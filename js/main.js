import {
  buildCsvContent,
  createSessionState,
  getEffectiveStreak,
  loadPersistedState,
  recordDailyDelta,
  savePersistedState,
  todayISO,
  updateStreakOnGoalComplete,
  validateBackupPayload,
} from "./storage.js";
import { launchConfetti, playTone } from "./audio.js";
import { parseVoiceTranscript } from "./voiceParser.js";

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
const trackerMoveLeftBtn = document.getElementById("tracker-move-left-btn");
const trackerMoveRightBtn = document.getElementById("tracker-move-right-btn");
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

let state = loadPersistedState();
let flowActive = false;
let autoTurboInterval = null;
let wakeLockSentinel = null;
let wakeLockEnabled = false;
let clickTimestamps = [];
let editingTrackerKey = null;
let recognition = null;
let voiceActive = false;

function current() {
  if (!state.sessions[state.activePreset]) {
    state.activePreset = Object.keys(state.sessions)[0];
  }
  return state.sessions[state.activePreset];
}

function haptic(ms = 12) {
  if (navigator.vibrate) navigator.vibrate(ms);
}

function setFeedback(text) {
  actionFeedback.innerText = text;
  flowFeedback.innerText = text;
}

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

function renderInsights() {
  const today = todayISO();
  insightToday.innerText = state.dailyLog[today] || 0;
  insightGoals.innerText = state.goalsCompletedTotal;

  const days = [];
  let sum7 = 0;
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const iso = todayISO(d);
    const val = state.dailyLog[iso] || 0;
    sum7 += val;
    days.push({ label: d.toLocaleDateString([], { weekday: "narrow" }), val });
  }
  insightAvg.innerText = Math.round(sum7 / 7);

  let topTracker = "—";
  let topCount = -1;
  for (const s of Object.values(state.sessions)) {
    if (s.count > topCount && s.count > 0) {
      topCount = s.count;
      topTracker = s.label;
    }
  }
  insightTop.textContent = topTracker;

  const maxVal = Math.max(1, ...days.map((d) => d.val));
  weeklyChart.textContent = "";
  for (const d of days) {
    const h = d.val === 0 ? 4 : Math.max(8, Math.round((d.val / maxVal) * 56));
    const col = document.createElement("div");
    col.className = "chart-col";
    col.title = `${d.val} units`;

    const bar = document.createElement("div");
    bar.className = "chart-bar";
    bar.style.height = `${h}px`;

    const dayLabel = document.createElement("span");
    dayLabel.className = "chart-day";
    dayLabel.textContent = d.label;

    col.append(bar, dayLabel);
    weeklyChart.appendChild(col);
  }
}

function renderChipList(container) {
  container.textContent = "";
  for (const [key, s] of Object.entries(state.sessions)) {
    const pct = Math.min(100, Math.round((s.count / s.goal) * 100));
    const activeStreak = getEffectiveStreak(s);
    const chip = document.createElement("button");
    chip.className = `preset-chip${key === state.activePreset ? " active" : ""}`;
    chip.dataset.preset = key;

    const chipTop = document.createElement("div");
    chipTop.className = "chip-top";
    const nameSpan = document.createElement("span");
    nameSpan.textContent = s.label;
    const tagSpan = document.createElement("span");
    tagSpan.className = "chip-tag";
    tagSpan.textContent = s.short;
    chipTop.append(nameSpan, tagSpan);

    const countDiv = document.createElement("div");
    countDiv.className = "chip-count";
    countDiv.textContent = `${s.count} / ${s.goal}${activeStreak > 0 ? ` · ${activeStreak}d` : ""}`;

    const miniBar = document.createElement("div");
    miniBar.className = "chip-mini-bar";
    const miniFill = document.createElement("div");
    miniFill.className = "chip-mini-fill";
    miniFill.style.width = `${pct}%`;
    miniBar.appendChild(miniFill);

    chip.append(chipTop, countDiv, miniBar);
    chip.addEventListener("click", () => {
      state.activePreset = key;
      setFeedback(`Switched to ${s.label}`);
      render();
    });
    container.appendChild(chip);
  }
}

function applySettingsToDOM() {
  const { settings } = state;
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

  if (recognition) recognition.lang = settings.voiceLang;
}

function render() {
  const s = current();
  const pct = Math.min(100, Math.round((s.count / s.goal) * 100));
  const remaining = Math.max(0, s.goal - s.count);
  const activeStreak = getEffectiveStreak(s);

  box.innerText = s.count;
  peakValue.innerText = s.peak;
  streakValue.innerText = `${activeStreak}d`;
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

  flowTrackerName.innerText = s.label;
  flowStreakPill.innerText = `Streak: ${activeStreak}d`;
  flowCountEl.innerText = s.count;
  flowGoalText.innerText =
    remaining === 0 ? `Goal Reached (${s.count}/${s.goal})` : `${remaining} left of ${s.goal}`;
  flowPercentText.innerText = `${pct}%`;
  flowProgressFill.style.width = `${pct}%`;

  historyList.textContent = "";
  if (s.timeline.length === 0) {
    const emptyLi = document.createElement("li");
    emptyLi.className = "history-empty";
    emptyLi.textContent = "Tap + or use Voice Control to begin";
    historyList.appendChild(emptyLi);
  } else {
    for (const item of s.timeline) {
      const li = document.createElement("li");
      li.className = "history-item";
      li.textContent = item;
      historyList.appendChild(li);
    }
  }

  savePersistedState(state);
}

function bumpNumber() {
  if (state.settings.reducedMotion) return;
  [box, flowCountEl].forEach((el) => {
    el.classList.remove("bump");
    void el.offsetWidth;
    el.classList.add("bump");
    setTimeout(() => el.classList.remove("bump"), 140);
  });
}

function updateSessionCount(
  presetKey,
  nextCount,
  actionText,
  soundKind,
  source = "Manual",
  customFeedback = null,
  isReset = false
) {
  const s = state.sessions[presetKey];
  if (!s) return;

  const prev = s.count;
  s.undoStack.push({ count: prev, isReset });
  if (s.undoStack.length > 30) s.undoStack.shift();

  s.count = Math.max(0, nextCount);
  if (s.count > s.peak) s.peak = s.count;

  if (!isReset) {
    recordDailyDelta(state.dailyLog, s.count - prev, todayISO());
  }

  haptic(12);
  if (presetKey === state.activePreset) {
    recordTapVelocity();
    bumpNumber();
  }
  pushTimelineFor(s, actionText, source);

  if (s.count >= s.goal && !s.goalCelebrated) {
    s.goalCelebrated = true;
    const isNewCompletionToday = updateStreakOnGoalComplete(s, todayISO());
    if (isNewCompletionToday) {
      state.goalsCompletedTotal += 1;
    }
    haptic(35);
    playTone("goal", s.count, state.settings);
    launchConfetti(confettiCanvas, state.settings.reducedMotion);
    setFeedback(customFeedback || `${s.label} → ${s.count}/${s.goal} (Goal reached!)`);
  } else {
    if (s.count < s.goal) s.goalCelebrated = false;
    playTone(soundKind, s.count, state.settings);
    setFeedback(customFeedback || `${s.label} ${actionText} → ${s.count}/${s.goal}`);
  }

  render();
}

function attachHoldAction(button, handler) {
  let holdTimeout = null;
  let repeatInterval = null;
  const stop = () => {
    clearTimeout(holdTimeout);
    clearInterval(repeatInterval);
  };
  button.addEventListener("pointerdown", () => {
    holdTimeout = setTimeout(() => {
      repeatInterval = setInterval(handler, Number(state.settings.turboSpeed) || 95);
    }, 360);
  });
  button.addEventListener("pointerup", stop);
  button.addEventListener("pointerleave", stop);
  button.addEventListener("pointercancel", stop);
}

function handleIncrement(source = "Manual") {
  const s = current();
  updateSessionCount(state.activePreset, s.count + s.step, `+${s.step}`, "up", source);
}

function handleDecrement(source = "Manual") {
  const s = current();
  if (s.count === 0) return;
  updateSessionCount(state.activePreset, s.count - s.step, `-${s.step}`, "down", source);
}

function handleUndo(source = "Manual") {
  const s = current();
  if (s.undoStack.length === 0) return;
  const prevCount = s.count;
  const entry = s.undoStack.pop();
  const restored = typeof entry === "number" ? entry : entry.count;
  const wasReset = typeof entry === "object" && Boolean(entry.isReset);

  s.count = Math.max(0, restored);
  if (!wasReset) {
    recordDailyDelta(state.dailyLog, s.count - prevCount, todayISO());
  }
  s.goalCelebrated = s.count >= s.goal;
  pushTimelineFor(s, "Undo", source);
  bumpNumber();
  playTone("down", s.count, state.settings);
  setFeedback(`${s.label}: Undid last action`);
  render();
}

function handleReset(source = "Manual") {
  const s = current();
  if (s.count === 0) return;
  s.goalCelebrated = false;
  updateSessionCount(state.activePreset, 0, "Reset", "reset", source, `${s.label}: Reset to 0`, true);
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
  s.goal = Math.max(1, Math.floor(Number(goalInput.value)) || 25);
  s.goalCelebrated = s.count >= s.goal;
  setFeedback(`${s.label}: Target set to ${s.goal}`);
  render();
});

modeBtn.addEventListener("click", () => {
  state.settings.theme = state.settings.theme === "dark" ? "light" : "dark";
  render();
});

soundBtn.addEventListener("click", () => {
  state.settings.soundEnabled = !state.settings.soundEnabled;
  setFeedback(state.settings.soundEnabled ? "Sound enabled" : "Sound muted");
  render();
});

insightsToggleBtn.addEventListener("click", () => {
  const expanded = insightsToggleBtn.getAttribute("aria-expanded") === "true";
  insightsToggleBtn.setAttribute("aria-expanded", String(!expanded));
  insightsBody.hidden = expanded;
  insightsChevron.innerText = expanded ? "+" : "−";
});

copySummaryBtn.addEventListener("click", async () => {
  const lines = Object.values(state.sessions).map(
    (s) => `${s.label}: ${s.count}/${s.goal} (Best: ${s.peak}, Streak: ${getEffectiveStreak(s)}d)`
  );
  const summary = `KinetoCount (${todayISO()}):\n` + lines.join("\n");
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
  const date = todayISO();
  const csv = "\uFEFF" + buildCsvContent(state.sessions, date);
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `kinetocount-${date}.csv`;
  a.click();
  URL.revokeObjectURL(url);
});

// ==========================================
// Tracker Create / Edit / Reorder / Delete
// ==========================================
function reorderTracker(key, direction) {
  const entries = Object.entries(state.sessions);
  const idx = entries.findIndex(([k]) => k === key);
  const nextIdx = idx + direction;
  if (idx < 0 || nextIdx < 0 || nextIdx >= entries.length) return;
  [entries[idx], entries[nextIdx]] = [entries[nextIdx], entries[idx]];
  state.sessions = Object.fromEntries(entries);
  render();
}

function openTrackerModal(mode = "create") {
  trackerModal.hidden = false;
  if (mode === "edit") {
    const s = current();
    editingTrackerKey = state.activePreset;
    trackerModalTitle.innerText = "Edit Tracker";
    templatePacks.hidden = true;
    trackerNameInput.value = s.label;
    trackerIconInput.value = s.short;
    trackerGoalInput.value = s.goal;
    trackerStepInput.value = s.step;
    trackerMoveLeftBtn.hidden = false;
    trackerMoveRightBtn.hidden = false;
    trackerDeleteBtn.hidden = Object.keys(state.sessions).length <= 1;
  } else {
    editingTrackerKey = null;
    trackerModalTitle.innerText = "New Tracker";
    templatePacks.hidden = false;
    trackerNameInput.value = "";
    trackerIconInput.value = "TR";
    trackerGoalInput.value = 20;
    trackerStepInput.value = 1;
    trackerMoveLeftBtn.hidden = true;
    trackerMoveRightBtn.hidden = true;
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
trackerMoveLeftBtn.addEventListener("click", () => reorderTracker(editingTrackerKey, -1));
trackerMoveRightBtn.addEventListener("click", () => reorderTracker(editingTrackerKey, 1));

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

  if (editingTrackerKey && state.sessions[editingTrackerKey]) {
    const s = state.sessions[editingTrackerKey];
    s.label = label;
    s.short = short;
    s.goal = goal;
    s.step = step;
    s.goalCelebrated = s.count >= goal;
    setFeedback(`Updated ${label}`);
  } else {
    const id = `custom_${Date.now()}`;
    state.sessions[id] = createSessionState(label, short, goal, step, true);
    state.activePreset = id;
    setFeedback(`Created ${label}`);
  }
  closeTrackerModal();
  render();
});

trackerDeleteBtn.addEventListener("click", () => {
  if (!editingTrackerKey || Object.keys(state.sessions).length <= 1) return;
  const target = state.sessions[editingTrackerKey];
  if (!confirm(`Delete tracker "${target.label}"?`)) return;
  delete state.sessions[editingTrackerKey];
  state.activePreset = Object.keys(state.sessions)[0];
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
  state.settings.theme = settingTheme.value;
  render();
});
settingAmbient.addEventListener("change", () => {
  state.settings.ambient = settingAmbient.value;
  render();
});
settingReducedMotion.addEventListener("change", () => {
  state.settings.reducedMotion = settingReducedMotion.checked;
  render();
});
settingSound.addEventListener("change", () => {
  state.settings.soundEnabled = settingSound.checked;
  render();
});
settingVolume.addEventListener("input", () => {
  state.settings.soundVolume = Number(settingVolume.value);
  savePersistedState(state);
});
settingVoiceLang.addEventListener("change", () => {
  state.settings.voiceLang = settingVoiceLang.value;
  render();
});
settingTurboSpeed.addEventListener("change", () => {
  state.settings.turboSpeed = Number(settingTurboSpeed.value);
  savePersistedState(state);
});

backupJsonBtn.addEventListener("click", () => {
  const data = JSON.stringify(state, null, 2);
  const blob = new Blob([data], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `kinetocount-backup-${todayISO()}.json`;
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
      const check = validateBackupPayload(parsed);
      if (!check.ok) {
        setFeedback(`Restore failed: ${check.error}`);
        alert(`Invalid backup: ${check.error}`);
        return;
      }
      savePersistedState(parsed);
      state = loadPersistedState();
      render();
      setFeedback("Backup restored");
    } catch {
      setFeedback("Restore failed: Invalid JSON");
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
      Math.max(250, (Number(state.settings.turboSpeed) || 95) * 3)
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
// Voice Execution & Recognition Lifecycle
// ==========================================
function setVoiceState(voiceState, tagText, messageText) {
  [voiceBtn, flowVoiceBtn, voiceBanner, flowVoiceBanner].forEach((el) => {
    el.dataset.voiceState = voiceState;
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

function applyVoiceTranscript(transcript) {
  setVoiceState("processing", "Processing", `"${transcript}"`);
  const parsed = parseVoiceTranscript(transcript, state.sessions, state.activePreset);

  if (parsed.stop) {
    stopVoice();
    return;
  }

  const confirmations = [];
  for (const act of parsed.actions) {
    const s = act.tracker ? state.sessions[act.tracker] : current();
    if (!s) continue;

    if (act.type === "set_goal") {
      s.goal = act.value;
      s.goalCelebrated = s.count >= act.value;
      confirmations.push(`${s.short} Target → ${act.value}`);
    } else if (act.type === "set_step") {
      s.step = act.value;
      confirmations.push(`${s.short} Step → +${act.value}`);
    } else if (act.type === "undo") {
      handleUndo("Voice");
      confirmations.push("Undid last action");
    } else if (act.type === "reset") {
      if (s.count === 0) {
        confirmations.push(`${s.label} already at 0`);
      } else {
        s.goalCelebrated = false;
        updateSessionCount(act.tracker, 0, "Reset", "reset", "Voice", null, true);
        confirmations.push(`${s.label} Reset`);
      }
    } else if (act.type === "switch") {
      state.activePreset = act.tracker;
      confirmations.push(`Switched to ${s.label}`);
    } else if (act.type === "decrement") {
      const delta = act.delta !== null ? act.delta : s.step;
      if (s.count > 0) {
        updateSessionCount(act.tracker, s.count - delta, `-${delta}`, "down", "Voice");
        confirmations.push(`${s.label} -${delta} → ${s.count}/${s.goal}`);
      } else {
        confirmations.push(`${s.label} already at 0`);
      }
    } else if (act.type === "increment") {
      const delta = act.delta !== null ? act.delta : s.step;
      state.activePreset = act.tracker;
      updateSessionCount(act.tracker, s.count + delta, `+${delta}`, "up", "Voice");
      confirmations.push(`${s.label} +${delta} → ${s.count}/${s.goal}`);
    } else if (act.type === "set_count") {
      const dir = act.value >= s.count ? "up" : "down";
      updateSessionCount(act.tracker, act.value, `${act.value}`, dir, "Voice");
      confirmations.push(`${s.label} → ${s.count}/${s.goal}`);
    }
  }

  if (confirmations.length > 0) {
    const summary = confirmations.join(" · ");
    setVoiceState("completed", "Completed", summary);
    setFeedback(summary);
    render();
  } else if (parsed.ambiguous) {
    setVoiceState("unclear", "Clarify", `"${transcript}" — which tracker?`);
  } else {
    setVoiceState("unclear", "Unclear", `"${transcript}" — try "Add five" or "Water next"`);
  }
}

const SpeechRecognition =
  window.SpeechRecognition || window.webkitSpeechRecognition;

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
    recognition.lang = state.settings.voiceLang;

    recognition.onresult = (event) => {
      const lastResult = event.results[event.results.length - 1];
      if (!lastResult) return;
      const text = lastResult[0].transcript.trim();
      if (!lastResult.isFinal) {
        setVoiceState("speech", "Hearing", text);
      } else {
        applyVoiceTranscript(text);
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
    recognition.lang = state.settings.voiceLang;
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

// Register PWA Service Worker when served over HTTP(S)
if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  navigator.serviceWorker.register("./sw.js").catch(() => {});
}

render();
