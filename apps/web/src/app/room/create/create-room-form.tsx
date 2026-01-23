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

export function CreateRoomForm() {
	const router = useRouter();
	const [name, setName] = useState("");
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState("");

	async function handleSubmit(e: React.FormEvent) {
		e.preventDefault();
		setLoading(true);
		setError("");

		try {
			const res = await fetch("/api/rooms", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ name: name || undefined }),
			});

			if (!res.ok) {
				const data = await res.json();
				throw new Error(data.error || "Failed to create room");
			}

			const { roomId, code } = await res.json();
			// Store room code for display
			sessionStorage.setItem(`room-code-${roomId}`, code);
			router.push(`/room/${roomId}`);
		} catch (err: any) {
			setError(err.message);
		} finally {
			setLoading(false);
		}
	}

	return (
		<Card className="w-full max-w-sm">
			<CardHeader>
				<CardTitle>Create a Room</CardTitle>
				<CardDescription>
					Start a study session and share the code with friends.
				</CardDescription>
			</CardHeader>
			<CardContent>
				<form onSubmit={handleSubmit} className="space-y-4">
					<div className="space-y-2">
						<Label htmlFor="name">Room Name (optional)</Label>
						<Input
							id="name"
							placeholder="e.g. Biology Exam Prep"
							value={name}
							onChange={(e) => setName(e.target.value)}
						/>
					</div>
					{error && <p className="text-destructive text-sm">{error}</p>}
					<Button type="submit" className="w-full" disabled={loading}>
						{loading ? "Creating..." : "Create Room"}
					</Button>
				</form>
			</CardContent>
		</Card>
	);
}
