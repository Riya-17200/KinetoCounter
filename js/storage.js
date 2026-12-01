export const STORAGE_KEY = "pulse_counter_state_v4";
export const LEGACY_KEYS = [
  "pulse_counter_state_v3",
  "pulse_counter_state_v2",
  "pulse_counter_state_v1",
];

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function todayISO(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function previousDayISO(isoDate = todayISO()) {
  const [y, m, d] = isoDate.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() - 1);
  return todayISO(dt);
}

/**
 * Updates consecutive-day streak when a tracker's goal is completed.
 * Returns true if this is a newly recorded goal completion for `today`.
 */
export function updateStreakOnGoalComplete(session, today = todayISO()) {
  if (session.lastGoalDate === today) {
    return false;
  }
  if (session.lastGoalDate === previousDayISO(today)) {
    session.streak = (Number(session.streak) || 0) + 1;
  } else {
    session.streak = 1;
  }
  session.lastGoalDate = today;
  return true;
}

/**
 * Returns the active streak if completed today or yesterday; otherwise 0.
 */
export function getEffectiveStreak(session, today = todayISO()) {
  if (!session.streak || !session.lastGoalDate) return 0;
  if (
    session.lastGoalDate === today ||
    session.lastGoalDate === previousDayISO(today)
  ) {
    return session.streak;
  }
  return 0;
}

/**
 * Applies a net unit delta to dailyLog for `dateStr`, clamping at 0
 * and leaving all other dates untouched.
 */
export function recordDailyDelta(dailyLog, delta, dateStr = todayISO()) {
  if (!Number.isFinite(delta) || delta === 0) return;
  const currentVal = Number(dailyLog[dateStr]) || 0;
  dailyLog[dateStr] = Math.max(0, currentVal + delta);
}

export function normalizeDailyLog(rawLog) {
  const clean = {};
  if (!rawLog || typeof rawLog !== "object" || Array.isArray(rawLog)) return clean;
  for (const [k, v] of Object.entries(rawLog)) {
    if (ISO_DATE_RE.test(k) && Number.isFinite(Number(v)) && Number(v) >= 0) {
      clean[k] = Number(v);
    }
  }
  return clean;
}

export function createSessionState(label, short, defaultGoal, step = 1, isCustom = false) {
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

export function defaultSessions() {
  return {
    focus: createSessionState("Focus Session", "FC", 25, 1, false),
    hydration: createSessionState("Water Glasses", "WT", 8, 1, false),
    workout: createSessionState("Workout Reps", "RP", 30, 1, false),
    custom: createSessionState("Custom Session", "CS", 50, 1, false),
  };
}

export function defaultSettings() {
  return {
    theme: "dark",
    ambient: "medium",
    reducedMotion: false,
    soundEnabled: true,
    soundVolume: 0.08,
    voiceLang: "en-US",
    turboSpeed: 95,
  };
}

export function normalizeSession(key, val) {
  const cleanShort =
    (val.short || key.slice(0, 2).toUpperCase())
      .replace(/[^\w]/g, "")
      .slice(0, 4) || key.slice(0, 2).toUpperCase();
  const undoStack = Array.isArray(val.undoStack)
    ? val.undoStack.filter(
        (entry) =>
          (typeof entry === "number" && Number.isFinite(entry) && entry >= 0) ||
          (entry &&
            typeof entry === "object" &&
            typeof entry.count === "number" &&
            Number.isFinite(entry.count) &&
            entry.count >= 0)
      )
    : [];
  return {
    label: typeof val.label === "string" && val.label.trim() ? val.label.trim() : key,
    short: cleanShort,
    count: Math.max(0, Number(val.count) || 0),
    peak: Math.max(0, Number(val.peak) || 0),
    step: Math.max(1, Math.floor(Number(val.step)) || 1),
    goal: Math.max(1, Math.floor(Number(val.goal)) || 25),
    streak: Math.max(0, Math.floor(Number(val.streak)) || 0),
    lastGoalDate:
      typeof val.lastGoalDate === "string" && ISO_DATE_RE.test(val.lastGoalDate)
        ? val.lastGoalDate
        : null,
    undoStack,
    timeline: Array.isArray(val.timeline)
      ? val.timeline.filter((item) => typeof item === "string")
      : [],
    goalCelebrated: Boolean(val.goalCelebrated),
    isCustom: Boolean(val.isCustom),
  };
}

export function loadPersistedState() {
  const state = {
    sessions: defaultSessions(),
    settings: defaultSettings(),
    activePreset: "focus",
    dailyLog: {},
    goalsCompletedTotal: 0,
  };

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
    if (!raw) return state;
    const saved = JSON.parse(raw);

    if (saved.sessions && typeof saved.sessions === "object" && !Array.isArray(saved.sessions)) {
      const merged = {};
      for (const [key, val] of Object.entries(saved.sessions)) {
        if (val && typeof val === "object") {
          merged[key] = normalizeSession(key, val);
        }
      }
      if (Object.keys(merged).length > 0) state.sessions = merged;
    }

    if (saved.settings && typeof saved.settings === "object" && !Array.isArray(saved.settings)) {
      state.settings = { ...state.settings, ...saved.settings };
    } else {
      state.settings.theme = saved.theme === "light" ? "light" : "dark";
      state.settings.soundEnabled = saved.soundEnabled !== false;
    }

    state.activePreset = state.sessions[saved.activePreset]
      ? saved.activePreset
      : Object.keys(state.sessions)[0];
    state.dailyLog = normalizeDailyLog(saved.dailyLog);
    state.goalsCompletedTotal = Math.max(0, Number(saved.goalsCompletedTotal) || 0);
  } catch {
    // Ignore corrupted storage
  }

  return state;
}

export function savePersistedState(state) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

// ==========================================
// CSV Escaping & Formula Injection Protection
// ==========================================
export function escapeCsvCell(value) {
  let str = value === null || value === undefined ? "" : String(value);
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\n\r]/.test(str) || str.startsWith("'")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildCsvContent(sessions, dateStr = todayISO()) {
  const rows = [["Tracker", "Count", "Target", "Best", "StreakDays", "Date"]];
  for (const s of Object.values(sessions)) {
    rows.push([
      s.label,
      s.count,
      s.goal,
      s.peak,
      getEffectiveStreak(s, dateStr),
      dateStr,
    ]);
  }
  return rows.map((row) => row.map(escapeCsvCell).join(",")).join("\r\n");
}

// ==========================================
// JSON Backup Validation
// ==========================================
function isPlainObject(val) {
  return Boolean(val) && typeof val === "object" && !Array.isArray(val);
}

export function validateBackupPayload(data) {
  if (!isPlainObject(data)) {
    return { ok: false, error: "Backup must be a JSON object." };
  }
  if (!isPlainObject(data.sessions) || Object.keys(data.sessions).length === 0) {
    return { ok: false, error: "Backup must contain at least one tracker in 'sessions'." };
  }

  for (const [key, s] of Object.entries(data.sessions)) {
    if (!isPlainObject(s)) {
      return { ok: false, error: `Tracker "${key}" is not a valid object.` };
    }
    if (typeof s.label !== "string" || !s.label.trim()) {
      return { ok: false, error: `Tracker "${key}" is missing a valid label.` };
    }
    if (typeof s.count !== "number" || !Number.isFinite(s.count) || s.count < 0) {
      return { ok: false, error: `Tracker "${key}" has an invalid count.` };
    }
    if (typeof s.goal !== "number" || !Number.isFinite(s.goal) || s.goal < 1) {
      return { ok: false, error: `Tracker "${key}" has an invalid target/goal.` };
    }
    if (s.step !== undefined && (typeof s.step !== "number" || !Number.isFinite(s.step) || s.step < 1)) {
      return { ok: false, error: `Tracker "${key}" has an invalid step.` };
    }
    if (
      s.lastGoalDate !== undefined &&
      s.lastGoalDate !== null &&
      (typeof s.lastGoalDate !== "string" || !ISO_DATE_RE.test(s.lastGoalDate))
    ) {
      return { ok: false, error: `Tracker "${key}" has an invalid lastGoalDate.` };
    }
    if (s.undoStack !== undefined && !Array.isArray(s.undoStack)) {
      return { ok: false, error: `Tracker "${key}" has an invalid undoStack.` };
    }
    if (s.timeline !== undefined && !Array.isArray(s.timeline)) {
      return { ok: false, error: `Tracker "${key}" has an invalid timeline.` };
    }
  }

  if (data.settings !== undefined) {
    if (!isPlainObject(data.settings)) {
      return { ok: false, error: "Backup 'settings' must be an object." };
    }
    if (data.settings.theme !== undefined && !["dark", "light"].includes(data.settings.theme)) {
      return { ok: false, error: "Backup 'settings.theme' must be 'dark' or 'light'." };
    }
    if (data.settings.ambient !== undefined && !["off", "low", "medium"].includes(data.settings.ambient)) {
      return { ok: false, error: "Backup 'settings.ambient' must be 'off', 'low', or 'medium'." };
    }
  }

  if (data.dailyLog !== undefined) {
    if (!isPlainObject(data.dailyLog)) {
      return { ok: false, error: "Backup 'dailyLog' must be an object." };
    }
    for (const [dateKey, val] of Object.entries(data.dailyLog)) {
      if (!ISO_DATE_RE.test(dateKey) || typeof val !== "number" || !Number.isFinite(val) || val < 0) {
        return { ok: false, error: `Invalid dailyLog entry for "${dateKey}".` };
      }
    }
  }

  return { ok: true };
}
