/**
 * The poses a face holds and the gestures it plays, as data. The names, and
 * what a host may ask for, are in `performance.ts`.
 */
import type { FaceGestureName, FaceHoldName } from "./performance.js";

/**
 * A face's offsets from its authored pose. Distances are scene units, 48 to a
 * box, so a face moves in proportion to the size it is drawn at; angles are
 * radians.
 */
export type FacePose = {
  /** Head turned to one side. */
  turn: number;
  /** Head tipped forward (positive) or back. */
  nod: number;
  /** Head leaned to one side. */
  tilt: number;
  /** Head lifted. */
  rise: number;
  /** Taller and thinner (positive) or shorter and wider, from its foot. */
  stretch: number;
  /** Eyes moved sideways. */
  lookX: number;
  /** Eyes moved down (positive) or up. */
  lookY: number;
  /** Eyelids: 1 is closed, 0 open, and a little below 0 is wide awake. */
  lids: number;
  /** Cap, bun or ears leaned on their own. */
  crown: number;
  /** Mouth: open above one half. */
  mouth: number;
};

export type FaceGesture = Readonly<{
  /** `glide` arrives softly and never overshoots; `rock` swings evenly. */
  move: "glide" | "rock";
  /** Keyframes: the value to reach, and the milliseconds to take over it. */
  tracks: Readonly<
    Partial<
      Record<
        keyof FacePose,
        readonly (readonly [value: number, durationMs: number])[]
      >
    >
  >;
}>;

/**
 * Each gesture is planned pose to pose at a tiny size: a hair of the opposite
 * move first, then the move, with the cap a few frames behind the head. Each
 * ends where it began, so any one may follow any other.
 */
const gestures = {
  /** Both eyes, shut faster than they open; the face gives a hair. */
  blink: {
    move: "glide",
    tracks: {
      lids: [
        [1, 60],
        [1, 40],
        [0, 110],
      ],
      stretch: [
        [-0.015, 80],
        [0, 130],
      ],
    },
  },
  /**
   * A hair the other way, then the eyes go first, the head follows on a slight
   * dip, and the cap catches up last.
   */
  glance: {
    move: "glide",
    tracks: {
      lookX: [
        [-0.3, 70],
        [1.7, 150],
        [1.7, 760],
        [0, 300],
      ],
      lids: [
        [0, 60],
        [0.3, 90],
        [0, 160],
      ],
      turn: [
        [-0.03, 90],
        [0.11, 360],
        [0.11, 460],
        [0, 460],
      ],
      nod: [
        [0, 90],
        [0.05, 160],
        [0, 240],
        [0, 440],
        [0.03, 200],
        [0, 260],
      ],
      crown: [
        [0, 120],
        [-0.05, 200],
        [0.02, 260],
        [0, 240],
        [0, 90],
        [0.04, 200],
        [0, 280],
      ],
    },
  },
  /** Looks up to one corner, as if the answer is written there. */
  ponder: {
    move: "glide",
    tracks: {
      lookX: [
        [0, 90],
        [1.2, 240],
        [1.2, 1080],
        [0, 340],
      ],
      lookY: [
        [0.3, 90],
        [-1.6, 240],
        [-1.6, 1080],
        [0, 340],
      ],
      nod: [
        [0.03, 110],
        [-0.15, 420],
        [-0.15, 780],
        [0, 520],
      ],
      tilt: [
        [0, 110],
        [0.04, 420],
        [0.04, 780],
        [0, 520],
      ],
      crown: [
        [0, 160],
        [-0.04, 220],
        [0, 320],
      ],
    },
  },
  /** Leans the head over and back, the cap a little behind it both ways. */
  tilt: {
    move: "glide",
    tracks: {
      tilt: [
        [-0.025, 100],
        [0.12, 420],
        [0.12, 560],
        [0, 520],
      ],
      crown: [
        [0, 120],
        [-0.05, 220],
        [0.02, 260],
        [0, 220],
        [0, 260],
        [0.04, 220],
        [0, 320],
      ],
    },
  },
  /** One small nod, with a smaller one after it. */
  nod: {
    move: "rock",
    tracks: {
      nod: [
        [-0.035, 110],
        [0.13, 210],
        [0.01, 230],
        [0.055, 190],
        [0, 260],
      ],
      stretch: [
        [0.01, 110],
        [-0.02, 210],
        [0, 230],
      ],
    },
  },
  /** Only the cap, bun or ears move, less each time; the eyes look up at it. */
  wiggle: {
    move: "rock",
    tracks: {
      crown: [
        [-0.035, 90],
        [0.12, 170],
        [-0.08, 220],
        [0.04, 210],
        [0, 220],
      ],
      lookY: [
        [0, 120],
        [-1, 200],
        [-1, 420],
        [0, 260],
      ],
    },
  },
  /** A few soft, uneven openings of the mouth. */
  murmur: {
    move: "rock",
    tracks: {
      mouth: [
        [1, 60],
        [1, 110],
        [0, 60],
        [0, 210],
        [1, 60],
        [1, 160],
        [0, 60],
        [0, 330],
        [1, 60],
        [1, 90],
        [0, 60],
      ],
      nod: [
        [0.04, 420],
        [0, 480],
      ],
    },
  },
  /** Finished: a small lift, a soft landing, and the cap lands after. */
  settle: {
    move: "rock",
    tracks: {
      rise: [
        [0, 90],
        [1.3, 230],
        [0, 250],
      ],
      stretch: [
        [-0.02, 90],
        [0.025, 210],
        [-0.035, 270],
        [0.01, 220],
        [0, 220],
      ],
      crown: [
        [0, 420],
        [0.06, 180],
        [-0.035, 210],
        [0, 220],
      ],
    },
  },
  /** Gathers itself, then straightens up, wide-eyed: something needs you. */
  perk: {
    move: "glide",
    tracks: {
      stretch: [
        [-0.025, 130],
        [0.035, 280],
        [0.025, 520],
        [0, 480],
      ],
      lids: [
        [0.15, 130],
        [-0.1, 220],
        [-0.1, 560],
        [0, 400],
      ],
      tilt: [
        [0.02, 130],
        [-0.08, 300],
        [-0.08, 500],
        [0, 480],
      ],
      crown: [
        [0, 170],
        [0.06, 200],
        [-0.03, 240],
        [0, 240],
      ],
    },
  },
  /**
   * Something went wrong: sinks slowly, eyelids after, then most of the way
   * back.
   */
  droop: {
    move: "glide",
    tracks: {
      stretch: [
        [0.01, 120],
        [-0.035, 620],
        [-0.035, 420],
        [0, 700],
      ],
      nod: [
        [-0.02, 120],
        [0.1, 620],
        [0.1, 420],
        [0, 700],
      ],
      lids: [
        [0, 340],
        [0.5, 380],
        [0.5, 420],
        [0, 460],
      ],
      crown: [
        [0, 420],
        [0.05, 360],
        [0.05, 360],
        [0, 560],
      ],
    },
  },
  /** Notices the pointer: a small lift and lean. */
  hello: {
    move: "glide",
    tracks: {
      tilt: [
        [-0.02, 60],
        [0.1, 220],
        [0.1, 260],
        [0, 340],
      ],
      rise: [
        [-0.4, 60],
        [0.8, 220],
        [0.8, 200],
        [0, 340],
      ],
      crown: [
        [0, 90],
        [-0.05, 160],
        [0.025, 220],
        [0, 240],
      ],
    },
  },
  /** Pressed: gives a little, and springs back. */
  boop: {
    move: "rock",
    tracks: {
      stretch: [
        [-0.04, 90],
        [0.02, 170],
        [0, 220],
      ],
      lids: [
        [1, 80],
        [1, 60],
        [0, 140],
      ],
      crown: [
        [0, 110],
        [0.05, 130],
        [-0.025, 160],
        [0, 170],
      ],
    },
  },
} as const satisfies Readonly<Record<FaceGestureName, FaceGesture>>;

/** A slow breath that goes on for as long as the pose is held. */
export type FaceBreath = Readonly<{ stretch: number; periodMs: number }>;
export type FaceHold = Readonly<{
  pose: Readonly<Partial<FacePose>>;
  breath: FaceBreath | null;
}>;

/** One breath for all work, so it never starts over within a turn. */
const workBreath: FaceBreath = { stretch: 0.035, periodMs: 3_400 };

const holds = {
  /** Nothing to do. Draws no frames of its own. */
  rest: { pose: {}, breath: null },
  /** Working something out: head over, narrowed eyes up in one corner. */
  think: {
    pose: { tilt: -0.14, nod: -0.05, lookX: 1.5, lookY: -1.3, lids: 0.42 },
    breath: workBreath,
  },
  /** Busy with its hands: head over and down, narrowed eyes on the work. */
  work: {
    pose: { tilt: -0.14, nod: 0.1, lookY: 1.2, lids: 0.5 },
    breath: workBreath,
  },
  /** Talking: faces you, breathing. */
  talk: { pose: {}, breath: workBreath },
  /** Reading along while you type below. */
  attend: { pose: { tilt: 0.08, nod: 0.1, lookY: 1 }, breath: null },
  /** Waiting for you: upright and wide-eyed, head to one side. */
  need: { pose: { tilt: 0.09, stretch: 0.015, lids: -0.15 }, breath: null },
  /** It failed: a little lower. */
  low: { pose: { nod: 0.09, stretch: -0.03, lookY: 0.6 }, breath: null },
  /** Asleep: leaning, and still. */
  doze: { pose: { tilt: 0.14, nod: 0.1, stretch: -0.04 }, breath: null },
} as const satisfies Readonly<Record<FaceHoldName, FaceHold>>;

/** Every offset, in one order. */
export const faceOffsets = [
  "turn",
  "nod",
  "tilt",
  "rise",
  "stretch",
  "lookX",
  "lookY",
  "lids",
  "crown",
  "mouth",
] as const satisfies readonly (keyof FacePose)[];

/** The pose and breath of a hold. */
export const holdOf = (name: FaceHoldName): FaceHold => holds[name];

/** How a gesture moves, and its keyframes by the offset they move. */
export const gestureOf = (name: FaceGestureName): FaceGesture => gestures[name];
