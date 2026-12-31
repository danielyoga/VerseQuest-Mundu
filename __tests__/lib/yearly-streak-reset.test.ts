// Every streak restarts on 1 January, device local time.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getFruitState, recordAmen, storageKey } from "@/lib/fruitStreak";
import { computeStreakAfterSubmit, getDisplayStreak } from "@/lib/streak/streak";
import { recomputeStreakStatsFromDates } from "@/lib/streak/sync-merge";

const nye = { streak_count: 50, last_submitted_at: "2026-12-31" };

describe("daily verse streak", () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  it("keeps the streak through 31 December, shows 0 from 1 January", () => {
    vi.setSystemTime(new Date(2026, 11, 31, 23, 59));
    expect(getDisplayStreak(nye)).toBe(50);
    vi.setSystemTime(new Date(2027, 0, 1, 0, 0));
    expect(getDisplayStreak(nye)).toBe(0);
  });

  it("counts the first submit of the year as 1, then continues", () => {
    expect(computeStreakAfterSubmit(nye, "2027-01-01", "2026-12-31")).toBe(1);
    const jan1 = { streak_count: 1, last_submitted_at: "2027-01-01" };
    expect(computeStreakAfterSubmit(jan1, "2027-01-02", "2027-01-01")).toBe(2);
  });

  it("does not count back past 1 January when rebuilding from dates", () => {
    const dec = ["2026-12-30", "2026-12-31"];
    expect(recomputeStreakStatsFromDates(dec).streak_count).toBe(2);
    expect(recomputeStreakStatsFromDates([...dec, "2027-01-01", "2027-01-02"])).toEqual({
      streak_count: 2,
      last_submitted_at: "2027-01-02",
    });
  });
});

describe("Buah Roh streak", () => {
  const phone = "081200000001";

  beforeEach(() => {
    const store = new Map([
      [storageKey(phone), JSON.stringify({ streak: 63, lastAmenDate: "2026-12-31", cyclesCompleted: 1 })],
    ]);
    vi.stubGlobal("localStorage", {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
    });
  });
  afterEach(() => void vi.unstubAllGlobals());

  it("shows a fresh start on 1 January, not before", () => {
    expect(getFruitState(phone, "2026-12-31").isBroken).toBe(false);
    expect(getFruitState(phone, "2027-01-01").isBroken).toBe(true);
  });

  it("restarts at 1, keeps completed cycles, then continues", () => {
    expect(recordAmen(phone, "2027-01-01").state).toMatchObject({ streak: 1, cyclesCompleted: 1 });
    expect(recordAmen(phone, "2027-01-02").state.streak).toBe(2);
  });
});
