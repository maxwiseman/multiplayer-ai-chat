"use client";

import { useCallback, useEffect, useRef } from "react";

interface Position {
	x: number;
	y: number;
	t: number;
}

interface CursorBatch {
	columnId: string;
	positions: Position[];
}

interface UseCursorBatchProps {
	roomId: string;
	userId: string;
	name: string;
	color: string;
	enabled: boolean;
}

export function useCursorBatch({
	roomId,
	userId,
	name,
	color,
	enabled,
}: UseCursorBatchProps) {
	const pendingBatches = useRef<
		Map<string, { startTime: number; positions: Position[] }>
	>(new Map());
	const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

	const flush = useCallback(async () => {
		if (pendingBatches.current.size === 0) return;

		// Send one batch per column that has pending positions
		const flushPromises = [];
		for (const [columnId, batch] of pendingBatches.current) {
			if (batch.positions.length === 0) continue;

			const positionsToSend = [...batch.positions];
			console.log(
				`[Cursor Send] Column: ${columnId} | Positions: ${positionsToSend.length} | Duration: ${positionsToSend.length > 0 ? positionsToSend[positionsToSend.length - 1].t : 0}ms`,
			);

			flushPromises.push(
				fetch("/api/cursor", {
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify({
						roomId,
						userId,
						name,
						color,
						columnId,
						positions: positionsToSend,
					}),
				}).catch(() => {
					// Silently fail for cursor updates
				}),
			);
		}

		pendingBatches.current.clear();
		await Promise.all(flushPromises);
	}, [roomId, userId, name, color]);

	useEffect(() => {
		if (!enabled) return;

		const handleMouseMove = (e: MouseEvent) => {
			// Find the closest column's message list (scrollable area)
			const target = e.target as HTMLElement;
			const messageList = target.closest(
				"[data-column-id]",
			) as HTMLElement | null;
			if (!messageList) return;

			const columnId = messageList.getAttribute("data-column-id");
			if (!columnId) return;

			// Calculate position relative to the column's content
			// x: relative to column left edge
			// y: relative to top of scrollable content (so scroll-independent)
			const rect = messageList.getBoundingClientRect();
			const x = e.clientX - rect.left;
			const y = e.clientY - rect.top + messageList.scrollTop;

			if (!pendingBatches.current.has(columnId)) {
				pendingBatches.current.set(columnId, {
					startTime: Date.now(),
					positions: [],
				});
			}

			const batch = pendingBatches.current.get(columnId)!;
			batch.positions.push({
				x,
				y,
				t: Date.now() - batch.startTime,
			});
		};

		document.addEventListener("mousemove", handleMouseMove);
		intervalRef.current = setInterval(flush, 500);

		return () => {
			document.removeEventListener("mousemove", handleMouseMove);
			if (intervalRef.current) clearInterval(intervalRef.current);
			flush();
		};
	}, [enabled, flush]);
}
