"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { UserInfo } from "@/hooks/use-room-state";

interface JoinPromptProps {
	roomId: string;
	roomCode: string;
	roomName: string | null;
	onJoined: (user: UserInfo) => void;
}

export function JoinPrompt({
	roomId,
	roomCode,
	roomName,
	onJoined,
}: JoinPromptProps) {
	const [displayName, setDisplayName] = useState("");
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState("");

	async function handleSubmit(e: React.FormEvent) {
		e.preventDefault();
		if (!displayName.trim()) return;
		setLoading(true);
		setError("");

		try {
			const res = await fetch(`/api/rooms/${roomId}/join`, {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					displayName: displayName.trim(),
					code: roomCode,
				}),
			});

			if (!res.ok) {
				const data = await res.json();
				throw new Error(data.error || "Failed to join room");
			}

			const data = await res.json();
			const userInfo: UserInfo = {
				userId: data.userId,
				name: displayName.trim(),
				color: data.color,
			};

			sessionStorage.setItem(`room-user-${roomId}`, JSON.stringify(userInfo));
			onJoined(userInfo);
		} catch (err: any) {
			setError(err.message);
		} finally {
			setLoading(false);
		}
	}

	return (
		<div className="flex flex-1 items-center justify-center">
			<Card className="w-full max-w-sm">
				<CardHeader>
					<CardTitle>{roomName || "Study Room"}</CardTitle>
					<CardDescription>Enter your name to join this room.</CardDescription>
				</CardHeader>
				<CardContent>
					<form onSubmit={handleSubmit} className="space-y-4">
						<div className="space-y-2">
							<Label htmlFor="name">Your Name</Label>
							<Input
								id="name"
								placeholder="e.g. Max"
								value={displayName}
								onChange={(e) => setDisplayName(e.target.value)}
								autoFocus
								required
							/>
						</div>
						{error && <p className="text-destructive text-sm">{error}</p>}
						<Button
							type="submit"
							className="w-full"
							disabled={loading || !displayName.trim()}
						>
							{loading ? "Joining..." : "Join Room"}
						</Button>
					</form>
				</CardContent>
			</Card>
		</div>
	);
}
