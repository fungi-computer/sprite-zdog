import { createTimeline, type Timeline } from "animejs";
import {
  faceOffsets,
  gestureOf,
  holdOf,
  type FaceBreath,
  type FacePose,
} from "./gestures.js";
import type { FaceGestureName, FacePerformance } from "./performance.js";

/** Time to ease from one held pose to the next. */
const HOLD_MS = 520;
/** Time for an interrupted gesture's other offsets to let go. */
const RELEASE_MS = 340;
/** Time for the eyes to open on a changed expression. */
const REVEAL_MS = 150;
const restPose = (): FacePose => ({
  turn: 0,
  nod: 0,
  tilt: 0,
  rise: 0,
  stretch: 0,
  lookX: 0,
  lookY: 0,
  lids: 0,
  crown: 0,
  mouth: 0,
});
/** Offsets with a side, which a mirrored gesture plays the other way. */
const sided: ReadonlySet<keyof FacePose> = new Set([
  "turn",
  "tilt",
  "lookX",
  "crown",
]);

/** How far eyes may go before they leave the face. */
const LOOK = 2.2;
const onFace = (look: number) => Math.max(-LOOK, Math.min(LOOK, look));

const running = (timeline: Timeline | null) =>
  timeline !== null && !timeline.paused && !timeline.completed;

/**
 * Plays a face's performance: a held pose, its breath, and one gesture, each a
 * layer over the last. A new gesture takes over from wherever the last one had
 * got to, so nothing snaps. Paused, a face is exactly its held pose: whatever
 * was playing is dropped, never resumed half way.
 */
export class FacePerformer {
  private readonly held = restPose();
  private readonly gesture = restPose();
  private readonly breath = { stretch: 0 };
  private readonly reveal = { lids: 0 };
  private holdTimeline: Timeline | null = null;
  private gestureTimeline: Timeline | null = null;
  private breathTimeline: Timeline | null = null;
  private revealTimeline: Timeline | null = null;
  private breathing: FaceBreath | null = null;
  private current: FacePerformance | undefined;
  private paused = true;

  /** `onChange` runs each time an offset moves. */
  constructor(private readonly onChange: () => void) {}

  /** Whether the performance owns the face's motion. */
  get performing(): boolean {
    return this.current !== undefined;
  }

  /** Whether another frame is coming. */
  get active(): boolean {
    return this.gesturing || running(this.breathTimeline);
  }

  /** Whether more than the slow breath is moving. */
  get gesturing(): boolean {
    return (
      running(this.holdTimeline) ||
      running(this.gestureTimeline) ||
      running(this.revealTimeline)
    );
  }

  perform(next: FacePerformance | undefined): void {
    if (next === this.current) return;
    const first = this.current === undefined;
    const sameHold = next !== undefined && next.hold === this.current?.hold;
    this.current = next;
    if (first || this.paused || next === undefined) this.settle();
    if (this.paused || next === undefined) return;
    if (!sameHold && !first) this.easeHold();
    this.breathe(holdOf(next.hold).breath);
    if (next.gesture) this.play(next.gesture.name, next.gesture.mirror);
  }

  pause(paused: boolean): void {
    if (paused === this.paused) return;
    this.paused = paused;
    if (paused) this.settle();
    else if (this.current) this.breathe(holdOf(this.current.hold).breath);
  }

  /** The face changed its expression: a blink covers the swap. */
  changeExpression(): void {
    if (this.paused) return;
    this.revealTimeline?.cancel();
    this.reveal.lids = 1;
    this.revealTimeline = this.timeline().add(
      this.reveal,
      { lids: 0, duration: REVEAL_MS, ease: "outSine" },
      0,
    );
  }

  /** The offsets to draw now. */
  pose(): Readonly<FacePose> {
    const pose = restPose();
    for (const offset of faceOffsets)
      pose[offset] = this.held[offset] + this.gesture[offset];
    pose.stretch += this.breath.stretch;
    pose.lookX = onFace(pose.lookX);
    pose.lookY = onFace(pose.lookY);
    pose.lids = Math.min(1, pose.lids + this.reveal.lids);
    return pose;
  }

  /** Stop everything at the held pose. */
  settle(): void {
    this.holdTimeline?.cancel();
    this.gestureTimeline?.cancel();
    this.breathTimeline?.cancel();
    this.revealTimeline?.cancel();
    this.holdTimeline = null;
    this.gestureTimeline = null;
    this.breathTimeline = null;
    this.revealTimeline = null;
    this.breathing = null;
    Object.assign(this.held, restPose(), this.heldTarget());
    Object.assign(this.gesture, restPose());
    this.breath.stretch = 0;
    this.reveal.lids = 0;
  }

  private heldTarget(): Partial<FacePose> {
    return this.current ? holdOf(this.current.hold).pose : {};
  }

  private timeline(loop = false): Timeline {
    return createTimeline({
      loop,
      alternate: loop,
      onUpdate: this.onChange,
      onComplete: this.onChange,
    });
  }

  private easeHold(): void {
    this.holdTimeline?.cancel();
    this.holdTimeline = this.timeline().add(
      this.held,
      {
        ...restPose(),
        ...this.heldTarget(),
        duration: HOLD_MS,
        ease: "outCubic",
      },
      0,
    );
  }

  private breathe(next: FaceBreath | null): void {
    if (next === this.breathing) return;
    this.breathing = next;
    this.breathTimeline?.cancel();
    this.breathTimeline = this.timeline(next !== null).add(
      this.breath,
      {
        stretch: next?.stretch ?? 0,
        duration: next ? next.periodMs / 2 : HOLD_MS,
        ease: "inOutSine",
      },
      0,
    );
  }

  private play(name: FaceGestureName, mirror: boolean): void {
    this.gestureTimeline?.cancel();
    const { move, tracks } = gestureOf(name);
    const ease = move === "glide" ? "outCubic" : "inOutSine";
    const timeline = this.timeline();
    for (const offset of faceOffsets) {
      const side = mirror && sided.has(offset) ? -1 : 1;
      const track = tracks[offset] ?? [[0, RELEASE_MS]];
      timeline.add(
        this.gesture,
        {
          [offset]: track.map(([value, duration]) => ({
            to: value * side,
            duration,
            ease,
          })),
        },
        0,
      );
    }
    this.gestureTimeline = timeline;
  }
}
