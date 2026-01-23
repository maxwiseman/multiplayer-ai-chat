"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { RoomColumn, RoomMessage, RoomPresence } from "@/lib/room-store";

export interface CursorState {
	userId: string;
	name: string;
	color: string;
	columnId: string;
	x: number;
	y: number;
}

export interface SelectionState {
	userId: string;
	name: string;
	color: string;
	columnId: string;
	messageId: string;
	startOffset: number;
	endOffset: number;
	text: string;
}

export interface UserInfo {
	userId: string;
	name: string;
	color: string;
}

interface UseRoomStateProps {
	roomId: string;
	initialColumns: RoomColumn[];
	initialMessages: Record<string, RoomMessage[]>;
	initialPresence: RoomPresence[];
}

export function useRoomState({
	roomId,
	initialColumns,
	initialMessages,
	initialPresence,
}: UseRoomStateProps) {
	const [columns, setColumns] = useState<RoomColumn[]>(initialColumns);
	const [messages, setMessages] =
		useState<Record<string, RoomMessage[]>>(initialMessages);
	const [presence, setPresence] = useState<RoomPresence[]>(initialPresence);
	const [cursors, setCursors] = useState<Map<string, CursorState>>(new Map());
	const [selections, setSelections] = useState<Map<string, SelectionState>>(
		new Map(),
	);
	const [streamingMessages, setStreamingMessages] = useState<
		Map<string, string>
	>(new Map());
	const [quotedText, setQuotedText] = useState<{
		columnId: string;
		text: string;
	} | null>(null);
	const [myUser, setMyUser] = useState<UserInfo | null>(null);

	// Initialize user from sessionStorage
	useEffect(() => {
		const stored = sessionStorage.getItem(`room-user-${roomId}`);
		if (stored) {
			setMyUser(JSON.parse(stored));
		}
	}, [roomId]);

	const addColumn = useCallback((column: RoomColumn) => {
		setColumns((prev) => [...prev, column]);
		setMessages((prev) => ({ ...prev, [column.id]: [] }));
	}, []);

	const renameColumnLocal = useCallback((columnId: string, title: string) => {
		setColumns((prev) =>
			prev.map((c) => (c.id === columnId ? { ...c, title } : c)),
		);
	}, []);

	const addMessage = useCallback((message: RoomMessage) => {
		setMessages((prev) => ({
			...prev,
			[message.columnId]: [...(prev[message.columnId] || []), message],
		}));
	}, []);

	const appendChunk = useCallback(
		(columnId: string, messageId: string, content: string, done: boolean) => {
			if (done) {
				// Move from streaming to messages
				setStreamingMessages((prev) => {
					const next = new Map(prev);
					const fullContent = (next.get(messageId) || "") + content;
					next.delete(messageId);
					return next;
				});
				setMessages((prev) => ({
					...prev,
					[columnId]:
						prev[columnId]?.map((m) =>
							m.id === messageId
								? {
										...m,
										content:
											(streamingMessages.get(messageId) || "") + content ||
											m.content,
									}
								: m,
						) || [],
				}));
			} else {
				setStreamingMessages((prev) => {
					const next = new Map(prev);
					next.set(messageId, (next.get(messageId) || "") + content);
					return next;
				});
			}
		},
		[streamingMessages],
	);

	const updateCursor = useCallback((cursor: CursorState) => {
		setCursors((prev) => {
			const next = new Map(prev);
			next.set(cursor.userId, cursor);
			return next;
		});
	}, []);

	const removeCursor = useCallback((userId: string) => {
		setCursors((prev) => {
			const next = new Map(prev);
			next.delete(userId);
			return next;
		});
	}, []);

	const updateSelection = useCallback((selection: SelectionState) => {
		setSelections((prev) => {
			const next = new Map(prev);
			next.set(selection.userId, selection);
			return next;
		});
	}, []);

	const clearSelection = useCallback((userId: string) => {
		setSelections((prev) => {
			const next = new Map(prev);
			next.delete(userId);
			return next;
		});
	}, []);

	const addPresence = useCallback((user: RoomPresence) => {
		setPresence((prev) => {
			if (prev.find((p) => p.userId === user.userId)) return prev;
			return [...prev, user];
		});
	}, []);

	const removePresence = useCallback((userId: string) => {
		setPresence((prev) => prev.filter((p) => p.userId !== userId));
		setCursors((prev) => {
			const next = new Map(prev);
			next.delete(userId);
			return next;
		});
		setSelections((prev) => {
			const next = new Map(prev);
			next.delete(userId);
			return next;
		});
	}, []);

	return {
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
	};
}
