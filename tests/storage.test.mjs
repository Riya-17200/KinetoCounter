import test from "node:test";
import assert from "node:assert/strict";
import {
  STORAGE_KEY,
  createSessionState,
  defaultSessions,
  loadPersistedState,
  normalizeSession,
  savePersistedState,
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
