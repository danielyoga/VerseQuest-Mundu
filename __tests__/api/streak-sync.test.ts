import type { NextRequest } from "next/server";
import { expect, it, vi } from "vitest";

const upsert = vi.hoisted(() => vi.fn());
vi.mock("@/lib/google-sheets/streak-sheet", () => ({
  readSubmissionDatesFromMonthlySheets: async () => [],
  upsertMergedMarksForPhone: upsert,
}));
vi.mock("@/lib/google-sheets/community-verse-sheet", () => ({ appendCommunityVerse: async () => {} }));

import { POST } from "@/app/api/streak-sync/route";

it("marks only the current year's dates, but returns the full history", async () => {
  const submission_dates = ["2026-03-05", "2026-12-31", "2027-01-01"];
  const req = new Request("http://localhost/api/streak-sync", {
    method: "POST",
    body: JSON.stringify({
      phone: "081200000001",
      name: "Test",
      submission_dates,
      verse_today: { book: "John", chapter: 3, verse: 16 },
    }),
  });
  const { merged } = await (await POST(req as NextRequest)).json();
  expect(upsert.mock.calls[0]![2]).toEqual(["2027-01-01"]);
  expect(merged).toMatchObject({ submission_dates, streak_count: 1 });
});
