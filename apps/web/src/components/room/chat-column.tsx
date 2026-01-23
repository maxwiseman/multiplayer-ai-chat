"use client";

import { Quote, Send, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import type {
	CursorState,
	SelectionState,
	UserInfo,
} from "@/hooks/use-room-state";
import type { RoomColumn, RoomMessage } from "@/lib/room-store";
import { ChatMessage } from "./chat-message";
import { ColumnHeader } from "./column-header";

interface ChatColumnProps {
	column: RoomColumn;
	messages: RoomMessage[];
	streamingMessages: Map<string, string>;
	selections: Map<string, SelectionState>;
	cursors: CursorState[];
	quotedText: string | null;
	myUser: UserInfo;
	onSendMessage: (content: string) => void;
	onRename: (title: string) => void;
	onQuote: (text: string) => void;
	onSelectionChange: (
		messageId: string,
		start: number,
		end: number,
		text: string,
	) => void;
	onSelectionClear: () => void;
	onClearQuote: () => void;
}

export function ChatColumn({
	column,
	messages,
	streamingMessages,
	selections,
	cursors,
	quotedText,
	myUser,
	onSendMessage,
	onRename,
	onQuote,
	onSelectionChange,
	onSelectionClear,
	onClearQuote,
}: ChatColumnProps) {
	const [input, setInput] = useState("");
	const [sending, setSending] = useState(false);
	const [showQuoteButton, setShowQuoteButton] = useState(false);
	const [selectedText, setSelectedText] = useState("");
	const messageListRef = useRef<HTMLDivElement>(null);
	const quoteButtonRef = useRef<HTMLDivElement>(null);

	// Auto-scroll on new messages (use scrollTo on the container directly
	// to avoid scrollIntoView propagating to the horizontal ancestor scroller)
	useEffect(() => {
		if (messageListRef.current) {
			messageListRef.current.scrollTo({
				top: messageListRef.current.scrollHeight,
				behavior: "smooth",
			});
		}
	}, [messages, streamingMessages]);

	const handleSend = async () => {
		if (!input.trim() || sending) return;
		setSending(true);
		const content = input.trim();
		setInput("");
		try {
			await onSendMessage(content);
		} finally {
			setSending(false);
		}
	};

	const handleKeyDown = (e: React.KeyboardEvent) => {
		if (e.key === "Enter" && !e.shiftKey) {
			e.preventDefault();
			handleSend();
		}
	};

	// Text selection handling
	const handleMouseUp = useCallback(() => {
		const selection = window.getSelection();
		if (!selection || selection.isCollapsed) {
			setShowQuoteButton(false);
			setSelectedText("");
			onSelectionClear();
			return;
		}

		const text = selection.toString().trim();
		if (!text) {
			setShowQuoteButton(false);
			return;
		}

		// Check if selection is within this column's messages
		const range = selection.getRangeAt(0);
		const container = messageListRef.current;
		if (!container || !container.contains(range.commonAncestorContainer)) {
			return;
		}

		// Find the message element
		const messageEl =
			(range.startContainer as Element).closest?.("[data-message-id]") ||
			(range.startContainer.parentElement as Element)?.closest?.(
				"[data-message-id]",
			);

		if (messageEl) {
			const messageId = messageEl.getAttribute("data-message-id") || "";
			onSelectionChange(messageId, range.startOffset, range.endOffset, text);
		}

		setSelectedText(text);
		setShowQuoteButton(true);

		// Position quote button near selection
		if (quoteButtonRef.current) {
			const rect = range.getBoundingClientRect();
			const containerRect = container.getBoundingClientRect();
			quoteButtonRef.current.style.top = `${rect.top - containerRect.top - 36}px`;
			quoteButtonRef.current.style.left = `${rect.left - containerRect.left + rect.width / 2 - 40}px`;
		}
	}, [onSelectionChange, onSelectionClear]);

	const handleQuoteClick = () => {
		onQuote(selectedText);
		setShowQuoteButton(false);
		window.getSelection()?.removeAllRanges();
	};

	// Get column-specific selections from other users
	const columnSelections = Array.from(selections.values()).filter(
		(s) => s.columnId === column.id,
	);

	// Check if any message is currently streaming
	const isStreaming = messages.some((m) => streamingMessages.has(m.id));

	return (
		<div className="flex h-full min-w-[360px] max-w-[480px] flex-1 flex-col border-r last:border-r-0">
			<ColumnHeader
				title={column.title}
				onRename={onRename}
				isStreaming={isStreaming}
			/>

			<div
				ref={messageListRef}
				data-column-id={column.id}
				className="relative flex-1 overflow-y-auto px-3 py-2"
				onMouseUp={handleMouseUp}
			>
				{messages.length === 0 && (
					<div className="flex h-full items-center justify-center">
						<p className="text-muted-foreground text-sm">
							Start a conversation with AI
						</p>
					</div>
				)}

				{messages.map((message) => (
					<ChatMessage
						key={message.id}
						message={message}
						streamingContent={streamingMessages.get(message.id)}
						selections={columnSelections.filter(
							(s) => s.messageId === message.id,
						)}
					/>
				))}

				{/* Remote cursors positioned relative to content */}
				{cursors.map((cursor) => (
					<div
						key={cursor.userId}
						className="pointer-events-none absolute z-20"
						style={{
							left: 0,
							top: 0,
							transform: `translate3d(${cursor.x}px, ${cursor.y}px, 0)`,
							willChange: "transform",
						}}
					>
						<svg
							width="16"
							height="20"
							viewBox="0 0 16 20"
							fill="none"
							className="-translate-x-[2px] -translate-y-[2px]"
						>
							<path
								d="M0 0L16 12L8 12L5 19L0 0Z"
								fill={cursor.color}
								stroke="white"
								strokeWidth="1"
							/>
						</svg>
						<div
							className="-mt-1 ml-3 whitespace-nowrap rounded-full px-2 py-0.5 font-medium text-[10px] text-white shadow-sm"
							style={{ backgroundColor: cursor.color }}
						>
							{cursor.name}
						</div>
					</div>
				))}

				{/* Quote floating button */}
				{showQuoteButton && (
					<div ref={quoteButtonRef} className="absolute z-10">
						<Button
							size="sm"
							variant="secondary"
							className="gap-1 shadow-md"
							onClick={handleQuoteClick}
						>
							<Quote className="size-3" />
							Quote
						</Button>
					</div>
				)}
			</div>

			{/* Quote preview */}
			{quotedText && (
				<div className="mx-3 flex items-start gap-2 rounded-t-md border border-b-0 bg-muted/50 px-3 py-2">
					<div className="min-w-0 flex-1">
						<p className="font-medium text-muted-foreground text-xs">
							Quoting:
						</p>
						<p className="truncate text-sm">{quotedText}</p>
					</div>
					<button
						onClick={onClearQuote}
						className="text-muted-foreground hover:text-foreground"
					>
						<X className="size-3" />
					</button>
				</div>
			)}

			{/* Input area */}
			<div className="border-t p-3">
				<div className="flex gap-2">
					<textarea
						value={input}
						onChange={(e) => setInput(e.target.value)}
						onKeyDown={handleKeyDown}
						placeholder="Ask something..."
						className="flex-1 resize-none rounded-md border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
						rows={1}
					/>
					<Button
						size="icon"
						onClick={handleSend}
						disabled={!input.trim() || sending}
					>
						<Send className="size-4" />
					</Button>
				</div>
			</div>
		</div>
	);
}
