import test from "node:test";
import assert from "node:assert/strict";
import {
  STORAGE_KEY,
  buildCsvContent,
  createSessionState,
  defaultSessions,
  escapeCsvCell,
  getEffectiveStreak,
  loadPersistedState,
  normalizeDailyLog,
  normalizeSession,
  previousDayISO,
  recordDailyDelta,
  savePersistedState,
  todayISO,
  updateStreakOnGoalComplete,
  validateBackupPayload,
} from "../js/storage.js";

function createMockStorage(initial = {}) {
  const store = { ...initial };
  return {
    getItem(k) {
      return Object.prototype.hasOwnProperty.call(store, k) ? store[k] : null;
    },
    setItem(k, v) {
      store[k] = String(v);
    },
  };
}

test("normalizeSession cleans legacy emoji prefixes and enforces bounds", () => {
  const s = normalizeSession("hydration", {
    label: "Water Glasses",
    short: "💧 Water",
    count: 4,
    goal: 0,
    step: -2,
  });
  assert.equal(s.short, "Wate");
  assert.equal(s.goal, 25); // 0 falls back to 25
  assert.equal(s.step, 1);  // negative clamped to 1
  assert.equal(s.count, 4);
});

test("loadPersistedState migrates legacy v3 storage into v4 shape", () => {
  globalThis.localStorage = createMockStorage({
    pulse_counter_state_v3: JSON.stringify({
      sessions: {
        hydration: { label: "Water Glasses", short: "💧 Water", count: 5, goal: 8, streak: 2 },
      },
      activePreset: "hydration",
      theme: "light",
      soundEnabled: false,
    }),
  });

  const loaded = loadPersistedState();
  assert.equal(loaded.activePreset, "hydration");
  assert.equal(loaded.sessions.hydration.count, 5);
  assert.equal(loaded.sessions.hydration.streak, 2);
  assert.equal(loaded.settings.theme, "light");
  assert.equal(loaded.settings.soundEnabled, false);
});

test("savePersistedState and loadPersistedState round-trip cleanly", () => {
  globalThis.localStorage = createMockStorage();
  const state = {
    sessions: defaultSessions(),
    settings: { theme: "dark", ambient: "low", reducedMotion: true, soundEnabled: true, soundVolume: 0.1, voiceLang: "en-IN", turboSpeed: 65 },
    activePreset: "workout",
    dailyLog: { "2026-12-01": 12 },
    goalsCompletedTotal: 3,
  };
  state.sessions.custom_1 = createSessionState("Push-ups", "PU", 40, 2, true);

  savePersistedState(state);
  assert.ok(globalThis.localStorage.getItem(STORAGE_KEY));

  const reloaded = loadPersistedState();
  assert.equal(reloaded.activePreset, "workout");
  assert.equal(reloaded.goalsCompletedTotal, 3);
  assert.equal(reloaded.sessions.custom_1.label, "Push-ups");
  assert.equal(reloaded.settings.voiceLang, "en-IN");
});

test("updateStreakOnGoalComplete increments only on consecutive days and resets after missed days", () => {
  const s = createSessionState("Water", "WT", 8);

  // Day 1: first completion -> streak = 1
  assert.equal(updateStreakOnGoalComplete(s, "2026-12-01"), true);
  assert.equal(s.streak, 1);

  // Same day again -> idempotent (false, streak stays 1)
  assert.equal(updateStreakOnGoalComplete(s, "2026-12-01"), false);
  assert.equal(s.streak, 1);

  // Consecutive Day 2 -> streak = 2
  assert.equal(updateStreakOnGoalComplete(s, "2026-12-02"), true);
  assert.equal(s.streak, 2);

  // Missed Day 3, completed on Day 4 -> streak resets to 1
  assert.equal(updateStreakOnGoalComplete(s, "2026-12-04"), true);
  assert.equal(s.streak, 1);
  assert.equal(s.lastGoalDate, "2026-12-04");
});

test("getEffectiveStreak returns 0 when streak is expired", () => {
  const s = createSessionState("Focus", "FC", 25);
  s.streak = 5;
  s.lastGoalDate = "2026-12-01";

  assert.equal(previousDayISO("2026-12-02"), "2026-12-01");
  assert.equal(getEffectiveStreak(s, "2026-12-01"), 5); // today
  assert.equal(getEffectiveStreak(s, "2026-12-02"), 5); // yesterday (still active)
  assert.equal(getEffectiveStreak(s, "2026-12-03"), 0); // missed a day -> expired
});

test("recordDailyDelta handles increment, decrement, clamp at 0, and preserves past days", () => {
  const log = { "2026-11-30": 14 };
  recordDailyDelta(log, 5, "2026-12-01");
  assert.equal(log["2026-12-01"], 5);

  recordDailyDelta(log, -2, "2026-12-01");
  assert.equal(log["2026-12-01"], 3);

  // Decrement/undo cannot go below 0 and never alters past days
  recordDailyDelta(log, -10, "2026-12-01");
  assert.equal(log["2026-12-01"], 0);
  assert.equal(log["2026-11-30"], 14);
});

test("todayISO uses local calendar date", () => {
  const d = new Date(2026, 11, 1, 23, 55, 0); // Dec 1, 2026 23:55 local
  assert.equal(todayISO(d), "2026-12-01");
});

test("escapeCsvCell & buildCsvContent escape special characters and prevent formula injection", () => {
  assert.equal(escapeCsvCell('Water, "Cold"\nDaily'), '"Water, ""Cold""\nDaily"');
  assert.equal(escapeCsvCell("=SUM(A1:A2)"), "\"'=SUM(A1:A2)\"");
  assert.equal(escapeCsvCell("+1+1"), "\"'+1+1\"");
  assert.equal(escapeCsvCell("-cmd"), "\"'-cmd\"");
  assert.equal(escapeCsvCell("@evil"), "\"'@evil\"");
  assert.equal(escapeCsvCell("Push-ups 💪"), "Push-ups 💪");

  const sessions = {
    a: { label: '=HYPERLINK("x")', count: 3, goal: 10, peak: 5, streak: 1, lastGoalDate: "2026-12-01" },
  };
  const csv = buildCsvContent(sessions, "2026-12-01");
  assert.ok(csv.includes("\"'=HYPERLINK(\"\"x\"\")\",3,10,5,1,2026-12-01"));
});

test("validateBackupPayload accepts valid backups and rejects malformed ones", () => {
  const valid = {
    sessions: {
      focus: { label: "Focus", count: 5, goal: 25, step: 1, lastGoalDate: "2026-12-01" },
    },
    settings: { theme: "dark", ambient: "medium" },
    dailyLog: { "2026-12-01": 5 },
  };
  assert.equal(validateBackupPayload(valid).ok, true);

  assert.equal(validateBackupPayload(null).ok, false);
  assert.equal(validateBackupPayload([]).ok, false);
  assert.equal(validateBackupPayload({ sessions: {} }).ok, false);
  assert.equal(
    validateBackupPayload({ sessions: { f: { label: "F", count: -1, goal: 10 } } }).ok,
    false
  );
  assert.equal(
    validateBackupPayload({ sessions: { f: { label: "F", count: 1, goal: 0 } } }).ok,
    false
  );
  assert.equal(
    validateBackupPayload({ sessions: { f: { label: "F", count: 1, goal: 10, lastGoalDate: "bad-date" } } }).ok,
    false
  );
  assert.equal(
    validateBackupPayload({ sessions: valid.sessions, settings: { theme: "neon" } }).ok,
    false
  );
  assert.equal(
    validateBackupPayload({ sessions: valid.sessions, dailyLog: { "bad": 5 } }).ok,
    false
  );

  const cleanLog = normalizeDailyLog({ "2026-12-01": 5, bad: 10, "2026-12-02": -3 });
  assert.deepEqual(cleanLog, { "2026-12-01": 5 });
});
