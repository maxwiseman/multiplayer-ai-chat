"use client";

import { Check, Copy, Download, Plus } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import type { RoomPresence } from "@/lib/room-store";

interface RoomHeaderProps {
	roomCode: string;
	roomName: string | null;
	presence: RoomPresence[];
	roomId: string;
	onAddColumn: () => void;
}

export function RoomHeader({
	roomCode,
	roomName,
	presence,
	roomId,
	onAddColumn,
}: RoomHeaderProps) {
	const [copied, setCopied] = useState(false);

	const handleCopy = async () => {
		await navigator.clipboard.writeText(roomCode);
		setCopied(true);
		setTimeout(() => setCopied(false), 2000);
	};

	const handleExport = () => {
		window.open(`/api/rooms/${roomId}/export`, "_blank");
	};

	return (
		<div className="flex items-center gap-4 border-b px-4 py-2">
			<div className="flex items-center gap-2">
				<span className="font-medium text-sm">{roomName || "Study Room"}</span>
				<button
					onClick={handleCopy}
					className="inline-flex items-center gap-1 rounded-md bg-muted px-2 py-1 font-mono text-xs tracking-wider"
					title="Click to copy room code"
				>
					{roomCode}
					{copied ? <Check className="size-3" /> : <Copy className="size-3" />}
				</button>
			</div>

			<div className="flex items-center gap-1">
				{presence.map((p) => (
					<div
						key={p.userId}
						className="flex size-6 items-center justify-center rounded-full font-medium text-[10px] text-white"
						style={{ backgroundColor: p.color }}
						title={p.name || "Anonymous"}
					>
						{(p.name || "?").charAt(0).toUpperCase()}
					</div>
				))}
			</div>

			<div className="ml-auto flex items-center gap-2">
				<Button
					variant="outline"
					size="sm"
					onClick={onAddColumn}
					className="gap-1"
				>
					<Plus className="size-3" />
					New Chat
				</Button>
				<Button
					variant="ghost"
					size="sm"
					onClick={handleExport}
					title="Export chat"
				>
					<Download className="size-3" />
				</Button>
			</div>
		</div>
	);
}
