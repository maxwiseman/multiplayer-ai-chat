"use client";

import { useCursorBatch } from "@/hooks/use-cursor-batch";
import { usePresence } from "@/hooks/use-presence";
import { useRemoteCursors } from "@/hooks/use-remote-cursors";
import { type UserInfo, useRoomState } from "@/hooks/use-room-state";
import { useRealtime } from "@/lib/realtime-client";
import type { RoomColumn, RoomMessage, RoomPresence } from "@/lib/room-store";
import { ChatColumnsContainer } from "./chat-columns-container";
import { JoinPrompt } from "./join-prompt";
import { RoomHeader } from "./room-header";

interface RoomViewProps {
	roomId: string;
	roomCode: string;
	roomName: string | null;
	initialColumns: RoomColumn[];
	initialMessages: Record<string, RoomMessage[]>;
	initialPresence: RoomPresence[];
}

export function RoomView({
	roomId,
	roomCode,
	roomName,
	initialColumns,
	initialMessages,
	initialPresence,
}: RoomViewProps) {
	const state = useRoomState({
		roomId,
		initialColumns,
		initialMessages,
		initialPresence,
	});

	const {
		columns,
		messages,
		presence,
		cursors,
		selections,
		streamingMessages,
		quotedText,
		myUser,
		setMyUser,
		setQuotedText,
		addColumn,
		renameColumnLocal,
		addMessage,
		appendChunk,
		updateCursor,
		removeCursor,
		updateSelection,
		clearSelection,
		addPresence,
		removePresence,
	} = state;

	const { handleCursorBatch } = useRemoteCursors({
		myUserId: myUser?.userId || "",
		onCursorUpdate: updateCursor,
		onCursorRemove: removeCursor,
	});

	// Subscribe to realtime events for this room
	useRealtime({
		channels: [roomId],
		enabled: !!myUser,
		events: [
			"chat.message",
			"chat.chunk",
			"chat.columnUpdate",
			"cursor.update",
			"selection.update",
			"selection.clear",
			"presence.join",
			"presence.leave",
		],
		onData({ event, data }: { event: string; data: any }) {
			switch (event) {
				case "chat.message":
					addMessage({
						id: data.messageId,
						columnId: data.columnId,
						role: data.role,
						content: data.content,
						senderName: data.senderName,
						senderColor: data.senderColor,
						timestamp: data.timestamp,
					});
					break;
				case "chat.chunk":
					appendChunk(data.columnId, data.messageId, data.content, data.done);
					break;
				case "chat.columnUpdate":
					if (data.action === "create") {
						addColumn({
							id: data.columnId,
							title: data.title,
							createdAt: Date.now(),
						});
					} else if (data.action === "rename") {
						renameColumnLocal(data.columnId, data.title);
					}
					break;
				case "cursor.update":
					if (data.userId !== myUser?.userId) {
						handleCursorBatch(data);
					}
					break;
				case "selection.update":
					if (data.userId !== myUser?.userId) {
						updateSelection(data);
					}
					break;
				case "selection.clear":
					if (data.userId !== myUser?.userId) {
						clearSelection(data.userId);
					}
					break;
				case "presence.join":
					addPresence({ ...data, lastSeen: Date.now() });
					break;
				case "presence.leave":
					removePresence(data.userId);
					break;
			}
		},
	});

	useCursorBatch({
		roomId,
		userId: myUser?.userId || "",
		name: myUser?.name || "",
		color: myUser?.color || "",
		enabled: !!myUser,
	});

	usePresence({
		roomId,
		userId: myUser?.userId || "",
		name: myUser?.name || "",
		color: myUser?.color || "",
		enabled: !!myUser,
	});

	const handleCreateColumn = async () => {
		const title = `Chat ${columns.length + 1}`;
		try {
			await fetch(`/api/rooms/${roomId}/columns`, {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ title }),
			});
		} catch {
			// Error handled by realtime update
		}
	};

	const handleRenameColumn = async (columnId: string, title: string) => {
		try {
			await fetch(`/api/rooms/${roomId}/columns`, {
				method: "PATCH",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ columnId, title }),
			});
		} catch {
			// Error handled by realtime update
		}
	};

	const handleSendMessage = async (columnId: string, content: string) => {
		if (!myUser) return;
		try {
			await fetch(`/api/rooms/${roomId}/messages`, {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					columnId,
					content,
					senderName: myUser.name,
					senderColor: myUser.color,
					quotedText:
						quotedText?.columnId === columnId ? quotedText.text : undefined,
				}),
			});
			if (quotedText?.columnId === columnId) {
				setQuotedText(null);
			}
		} catch {
			// Error silently
		}
	};

	const handleQuote = (columnId: string, text: string) => {
		setQuotedText({ columnId, text });
	};

	const handleSelectionChange = async (
		columnId: string,
		messageId: string,
		startOffset: number,
		endOffset: number,
		text: string,
	) => {
		if (!myUser) return;
		try {
			await fetch("/api/selection", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					roomId,
					type: "update",
					userId: myUser.userId,
					name: myUser.name,
					color: myUser.color,
					columnId,
					messageId,
					startOffset,
					endOffset,
					text,
				}),
			});
		} catch {}
	};

	const handleSelectionClear = async () => {
		if (!myUser) return;
		try {
			await fetch("/api/selection", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ roomId, type: "clear", userId: myUser.userId }),
			});
		} catch {}
	};

	// If user hasn't joined yet, show join prompt
	if (!myUser) {
		return (
			<JoinPrompt
				roomId={roomId}
				roomCode={roomCode}
				roomName={roomName}
				onJoined={(userInfo) => setMyUser(userInfo)}
			/>
		);
	}

	return (
		<div className="relative flex flex-1 flex-col overflow-hidden">
			<RoomHeader
				roomCode={roomCode}
				roomName={roomName}
				presence={presence}
				roomId={roomId}
				onAddColumn={handleCreateColumn}
			/>
			<ChatColumnsContainer
				columns={columns}
				messages={messages}
				streamingMessages={streamingMessages}
				selections={selections}
				cursors={cursors}
				quotedText={quotedText}
				myUser={myUser}
				onSendMessage={handleSendMessage}
				onRenameColumn={handleRenameColumn}
				onQuote={handleQuote}
				onSelectionChange={handleSelectionChange}
				onSelectionClear={handleSelectionClear}
				onClearQuote={() => setQuotedText(null)}
			/>
		</div>
	);
}
