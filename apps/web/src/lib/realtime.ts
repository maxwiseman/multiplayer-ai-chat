import { type InferRealtimeEvents, Realtime } from "@upstash/realtime";
import { realtimeSchema } from "./realtime-schema";
import { redis } from "./redis";

export const realtime = new Realtime({ schema: realtimeSchema, redis });
export type RealtimeEvents = InferRealtimeEvents<typeof realtime>;
