"use client";

import { useEffect, useRef } from "react";

interface UsePresenceProps {
	roomId: string;
	userId: string;
	name: string;
	color: string;
	enabled: boolean;
}

export function usePresence({
	roomId,
	userId,
	name,
	color,
	enabled,
}: UsePresenceProps) {
	const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

	useEffect(() => {
		if (!enabled || !userId) return;

		const sendHeartbeat = async () => {
			try {
				await fetch(`/api/rooms/${roomId}/presence`, {
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify({ userId, name, color }),
				});
			} catch {
				// Silently fail
			}
		};

		// Send initial heartbeat
		sendHeartbeat();
		intervalRef.current = setInterval(sendHeartbeat, 30000);

		const handleBeforeUnload = async () => {
			try {
				navigator.sendBeacon(
					`/api/rooms/${roomId}/presence`,
					JSON.stringify({ userId, _method: "DELETE" }),
				);
			} catch {
				// Best effort
			}
		};

		window.addEventListener("beforeunload", handleBeforeUnload);

		return () => {
			if (intervalRef.current) clearInterval(intervalRef.current);
			window.removeEventListener("beforeunload", handleBeforeUnload);
			// Leave on unmount
			fetch(`/api/rooms/${roomId}/presence`, {
				method: "DELETE",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ userId }),
			}).catch(() => {});
		};
	}, [roomId, userId, name, color, enabled]);
}
