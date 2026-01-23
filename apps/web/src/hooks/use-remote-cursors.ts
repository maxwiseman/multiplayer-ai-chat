"use client";

import { useCallback, useEffect, useRef } from "react";
import type { CursorState } from "./use-room-state";

interface Position {
	x: number;
	y: number;
	t: number;
}

interface CursorBatch {
	userId: string;
	name: string;
	color: string;
	columnId: string;
	positions: Position[];
}

interface UseRemoteCursorsProps {
	myUserId: string;
	onCursorUpdate: (cursor: CursorState) => void;
	onCursorRemove: (userId: string) => void;
}

// Linear interpolation helper
function lerp(start: number, end: number, t: number): number {
	return start + (end - start) * Math.max(0, Math.min(1, t));
}

export function useRemoteCursors({
	myUserId,
	onCursorUpdate,
	onCursorRemove,
}: UseRemoteCursorsProps) {
	const animationFrames = useRef<Map<string, number>>(new Map());
	const lastSeen = useRef<Map<string, number>>(new Map());
	const cleanupInterval = useRef<ReturnType<typeof setInterval> | null>(null);
	const statsInterval = useRef<ReturnType<typeof setInterval> | null>(null);
	const frameCount = useRef<number>(0);
	const lastStatsTime = useRef<number>(Date.now());

	const handleCursorBatch = useCallback(
		(batch: CursorBatch) => {
			if (batch.userId === myUserId) return;

			lastSeen.current.set(batch.userId, Date.now());

			const { positions, userId, name, color, columnId } = batch;
			if (positions.length === 0) return;

			// Cancel any existing animation for this user
			const existingFrame = animationFrames.current.get(userId);
			if (existingFrame) {
				cancelAnimationFrame(existingFrame);
			}

			const startTime = performance.now();
			const totalDuration = positions[positions.length - 1].t;

			console.log(
				`[Cursor Batch] User: ${userId} | Positions: ${positions.length} | Duration: ${totalDuration}ms`,
			);

			const animate = (currentTime: number) => {
				const elapsed = currentTime - startTime;
				frameCount.current++;

				let x: number;
				let y: number;

				// Handle single position (no interpolation needed)
				if (positions.length === 1) {
					x = positions[0].x;
					y = positions[0].y;
				} else if (elapsed < 0) {
					// Before start
					x = positions[0].x;
					y = positions[0].y;
				} else if (elapsed >= totalDuration) {
					// Finished - use last position
					x = positions[positions.length - 1].x;
					y = positions[positions.length - 1].y;

					// Stop the animation here - don't continue requesting frames
					console.log(
						`[Cursor] Animation finished for ${userId} at ${elapsed.toFixed(0)}ms`,
					);
					onCursorUpdate({ userId, name, color, columnId, x, y });
					animationFrames.current.delete(userId);
					return;
				} else {
					// Find the two positions we're between for smooth interpolation
					let prevPos = positions[0];
					let nextPos = positions[1] || positions[0];

					for (let i = 0; i < positions.length - 1; i++) {
						if (positions[i].t <= elapsed && elapsed < positions[i + 1].t) {
							prevPos = positions[i];
							nextPos = positions[i + 1];
							break;
						}
					}

					// Calculate interpolation factor (0 to 1)
					const timeBetween = nextPos.t - prevPos.t;
					const timeElapsed = elapsed - prevPos.t;
					const t =
						timeBetween > 0
							? Math.max(0, Math.min(1, timeElapsed / timeBetween))
							: 1;

					// Smooth linear interpolation between positions
					x = lerp(prevPos.x, nextPos.x, t);
					y = lerp(prevPos.y, nextPos.y, t);
				}

				onCursorUpdate({ userId, name, color, columnId, x, y });

				// Continue animation
				animationFrames.current.set(userId, requestAnimationFrame(animate));
			};

			animationFrames.current.set(userId, requestAnimationFrame(animate));
		},
		[myUserId, onCursorUpdate],
	);

	// Cleanup stale cursors
	useEffect(() => {
		cleanupInterval.current = setInterval(() => {
			const now = Date.now();
			for (const [userId, time] of lastSeen.current) {
				if (now - time > 10000) {
					lastSeen.current.delete(userId);
					onCursorRemove(userId);
				}
			}
		}, 2000);

		return () => {
			if (cleanupInterval.current) clearInterval(cleanupInterval.current);
			for (const frame of animationFrames.current.values()) {
				cancelAnimationFrame(frame);
			}
		};
	}, [onCursorRemove]);

	// Performance statistics logging (every 5 seconds)
	useEffect(() => {
		statsInterval.current = setInterval(() => {
			const now = Date.now();
			const elapsed = (now - lastStatsTime.current) / 1000;
			const fps = frameCount.current / elapsed;
			const activeCursors = animationFrames.current.size;

			if (activeCursors > 0) {
				console.log(
					`[Cursor Performance] FPS: ${fps.toFixed(1)} | Active Cursors: ${activeCursors} | Total Frames: ${frameCount.current}`,
				);
			}

			frameCount.current = 0;
			lastStatsTime.current = now;
		}, 5000);

		return () => {
			if (statsInterval.current) clearInterval(statsInterval.current);
		};
	}, []);

	return { handleCursorBatch };
}
