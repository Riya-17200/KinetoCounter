export const STORAGE_KEY = "pulse_counter_state_v4";
export const LEGACY_KEYS = [
  "pulse_counter_state_v3",
  "pulse_counter_state_v2",
  "pulse_counter_state_v1",
];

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

    if (saved.sessions && typeof saved.sessions === "object") {
      const merged = {};
      for (const [key, val] of Object.entries(saved.sessions)) {
        merged[key] = normalizeSession(key, val);
      }
      if (Object.keys(merged).length > 0) state.sessions = merged;
    }

    if (saved.settings) {
      state.settings = { ...state.settings, ...saved.settings };
    } else {
      state.settings.theme = saved.theme === "light" ? "light" : "dark";
      state.settings.soundEnabled = saved.soundEnabled !== false;
    }

    state.activePreset = state.sessions[saved.activePreset]
      ? saved.activePreset
      : Object.keys(state.sessions)[0];
    state.dailyLog =
      saved.dailyLog && typeof saved.dailyLog === "object" ? saved.dailyLog : {};
    state.goalsCompletedTotal = Number(saved.goalsCompletedTotal) || 0;
  } catch {
    // Ignore corrupted storage
  }

  return state;
}

export function savePersistedState(state) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}
