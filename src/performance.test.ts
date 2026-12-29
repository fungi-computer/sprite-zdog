// @vitest-environment jsdom
import { expect, it, vi } from "vitest";

import { faceOffsets, gestureOf, holdOf, type FacePose } from "./gestures.js";
import {
  faceGestures,
  faceHolds,
  facePerformanceSchema,
  gestureDurationMs,
} from "./performance.js";
import { FacePerformer } from "./performer.js";

// The animation engine takes its clock when it loads, so the clock comes first.
vi.hoisted(() => {
  vi.useFakeTimers();
});

/** The most any offset may move: a couple of pixels at 32, a few degrees. */
const most = {
  turn: 0.13,
  nod: 0.15,
  tilt: 0.14,
  rise: 1.5,
  stretch: 0.041,
  lookX: 1.8,
  lookY: 1.7,
  lids: 1,
  crown: 0.13,
  mouth: 1,
} satisfies FacePose;

it.each(faceGestures)(
  "%s is small, starts gently and ends where it began",
  (name) => {
    const { tracks } = gestureOf(name);
    for (const offset of faceOffsets) {
      const track = tracks[offset] ?? [];
      expect(track.at(-1)?.[0] ?? 0, offset).toBe(0);
      for (const [value, durationMs] of track) {
        expect(Math.abs(value), offset).toBeLessThanOrEqual(most[offset]);
        // Two frames at least, so nothing jumps.
        expect(durationMs).toBeGreaterThanOrEqual(40);
      }
    }
    expect(gestureDurationMs(name)).toBeLessThanOrEqual(2_000);
  },
);

it.each(faceHolds)("%s is a small pose", (name) => {
  const { pose, breath } = holdOf(name);
  for (const offset of faceOffsets)
    expect(Math.abs(pose[offset] ?? 0)).toBeLessThanOrEqual(most[offset]);
  if (breath) expect(breath.periodMs).toBeGreaterThanOrEqual(3_000);
});

it("takes only the poses and gestures it knows", () => {
  expect(facePerformanceSchema.safeParse({ hold: "work" }).success).toBe(true);
  for (const wrong of [
    { hold: "bounce" },
    { hold: "work", gesture: { name: "backflip", mirror: false } },
    { hold: "work", speed: 9 },
  ])
    expect(facePerformanceSchema.safeParse(wrong).success).toBe(false);
});

const run = (ms: number) => vi.advanceTimersByTimeAsync(ms);
function near(pose: Readonly<FacePose>, target: Partial<FacePose>) {
  for (const offset of faceOffsets)
    expect(pose[offset], offset).toBeCloseTo(target[offset] ?? 0, 3);
}

it("plays a gesture once and then draws nothing", async () => {
  let changes = 0;
  const performer = new FacePerformer(() => (changes += 1));
  performer.pause(false);
  const glance = {
    hold: "rest",
    gesture: { name: "glance", mirror: false },
  } as const;
  performer.perform(glance);
  await run(500);
  expect(performer.pose().turn).toBeGreaterThan(0.08);
  await run(gestureDurationMs("glance"));
  near(performer.pose(), {});
  expect(performer.active).toBe(false);
  const settled = changes;
  performer.perform(glance);
  await run(1_000);
  expect(changes, "the same object is the same gesture").toBe(settled);
});

it("mirrors a gesture's sides and nothing else", async () => {
  const at = async (mirror: boolean) => {
    const performer = new FacePerformer(() => undefined);
    performer.pause(false);
    performer.perform({ hold: "rest", gesture: { name: "ponder", mirror } });
    await run(700);
    return performer.pose();
  };
  const [plain, mirrored] = [await at(false), await at(true)];
  expect(mirrored.lookX).toBeCloseTo(-plain.lookX, 1);
  expect(mirrored.lookY).toBeCloseTo(plain.lookY, 1);
  expect(plain.lookX).toBeGreaterThan(0.5);
});

it("takes over from a gesture half way without a jump", async () => {
  const performer = new FacePerformer(() => undefined);
  performer.pause(false);
  performer.perform({
    hold: "work",
    gesture: { name: "glance", mirror: true },
  });
  await run(500);
  let before = performer.pose();
  performer.perform({ hold: "need", gesture: { name: "perk", mirror: false } });
  for (let frame = 0; frame < 120; frame += 1) {
    const pose = performer.pose();
    for (const offset of ["turn", "tilt", "nod", "stretch"] as const)
      expect(Math.abs(pose[offset] - before[offset]), offset).toBeLessThan(
        0.05,
      );
    before = pose;
    await run(16);
  }
  await run(1_000);
  near(performer.pose(), holdOf("need").pose);
});

it("rests at exactly its pose when paused, and does not finish later", async () => {
  const performer = new FacePerformer(() => undefined);
  performer.pause(false);
  performer.perform({
    hold: "work",
    gesture: { name: "blink", mirror: false },
  });
  await run(90);
  expect(performer.pose().lids).toBeGreaterThan(0.5);
  performer.pause(true);
  near(performer.pose(), holdOf("work").pose);
  expect(performer.active).toBe(false);
  // A pose taken up while paused is there at once: reduced motion sees it.
  performer.perform({ hold: "low", gesture: { name: "droop", mirror: false } });
  near(performer.pose(), holdOf("low").pose);
  performer.perform({ hold: "work" });
  performer.pause(false);
  expect(performer.gesturing).toBe(false);
  await run(1_700);
  expect(performer.pose().stretch, "breathing again").toBeGreaterThan(0.03);
});
