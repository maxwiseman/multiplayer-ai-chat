"use client";

import { useRouter } from "next/navigation";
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

export default function JoinRoomPage() {
	const router = useRouter();
	const [code, setCode] = useState("");
	const [displayName, setDisplayName] = useState("");
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState("");

	async function handleSubmit(e: React.FormEvent) {
		e.preventDefault();
		if (!code.trim() || !displayName.trim()) return;
		setLoading(true);
		setError("");

		try {
			// First, find the room by code
			const lookupRes = await fetch(
				`/api/rooms/lookup?code=${code.trim().toUpperCase()}`,
			);
			if (!lookupRes.ok) {
				throw new Error("Room not found. Check the code and try again.");
			}
			const { roomId } = await lookupRes.json();

			// Join the room
			const joinRes = await fetch(`/api/rooms/${roomId}/join`, {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					displayName: displayName.trim(),
					code: code.trim().toUpperCase(),
				}),
			});

			if (!joinRes.ok) {
				const data = await joinRes.json();
				throw new Error(data.error || "Failed to join room");
			}

			const joinData = await joinRes.json();
			// Store user info in sessionStorage
			sessionStorage.setItem(
				`room-user-${roomId}`,
				JSON.stringify({
					userId: joinData.userId,
					name: displayName.trim(),
					color: joinData.color,
				}),
			);

			router.push(`/room/${roomId}`);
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
					<CardTitle>Join a Room</CardTitle>
					<CardDescription>
						Enter the room code shared by your study group.
					</CardDescription>
				</CardHeader>
				<CardContent>
					<form onSubmit={handleSubmit} className="space-y-4">
						<div className="space-y-2">
							<Label htmlFor="displayName">Your Name</Label>
							<Input
								id="displayName"
								placeholder="e.g. Max"
								value={displayName}
								onChange={(e) => setDisplayName(e.target.value)}
								required
							/>
						</div>
						<div className="space-y-2">
							<Label htmlFor="code">Room Code</Label>
							<Input
								id="code"
								placeholder="e.g. ABC123"
								value={code}
								onChange={(e) => setCode(e.target.value.toUpperCase())}
								maxLength={6}
								className="font-mono text-lg uppercase tracking-widest"
								required
							/>
						</div>
						{error && <p className="text-destructive text-sm">{error}</p>}
						<Button
							type="submit"
							className="w-full"
							disabled={loading || !code || !displayName}
						>
							{loading ? "Joining..." : "Join Room"}
						</Button>
					</form>
				</CardContent>
			</Card>
		</div>
	);
}
