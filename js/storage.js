export const STORAGE_KEY = "pulse_counter_state_v4";
export const LEGACY_KEYS = [
  "pulse_counter_state_v3",
  "pulse_counter_state_v2",
  "pulse_counter_state_v1",
];

export function todayISO() {
  return new Date().toISOString().slice(0, 10);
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
