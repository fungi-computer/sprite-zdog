/**
 * What a host may ask a drawn face to do: hold a pose, and play one small
 * gesture over it. Data only: importing this never loads Zdog.
 *
 * @packageDocumentation
 */
import * as z from "zod";
import { gestureOf } from "./gestures.js";

/** Every gesture a face can play. */
export const faceGestures = [
  "blink",
  "glance",
  "ponder",
  "tilt",
  "nod",
  "wiggle",
  "murmur",
  "settle",
  "perk",
  "droop",
  "hello",
  "boop",
] as const;
/** The name of one small gesture. */
export type FaceGestureName = (typeof faceGestures)[number];

/** Every pose a face can hold. */
export const faceHolds = [
  "rest",
  "think",
  "work",
  "talk",
  "attend",
  "need",
  "low",
  "doze",
] as const;
/** The name of one held pose. */
export type FaceHoldName = (typeof faceHolds)[number];

/**
 * The `performance` a Zdog face takes. While it has one, the performance owns
 * the face's motion: the activity's loop and the expression's hop are off. The
 * gesture plays once for each new object; the player compares by identity.
 */
export const facePerformanceSchema = z.strictObject({
  hold: z.enum(faceHolds),
  gesture: z
    .strictObject({
      name: z.enum(faceGestures),
      /** Play it to the other side. */
      mirror: z.boolean(),
    })
    .exactOptional(),
});
/** A pose to hold, and perhaps one gesture to play over it. */
export type FacePerformance = Readonly<z.output<typeof facePerformanceSchema>>;

/** How long a gesture takes, in milliseconds. */
export function gestureDurationMs(name: FaceGestureName): number {
  return Math.max(
    ...Object.values(gestureOf(name).tracks).map((track) =>
      track.reduce((total, [, durationMs]) => total + durationMs, 0),
    ),
  );
}
