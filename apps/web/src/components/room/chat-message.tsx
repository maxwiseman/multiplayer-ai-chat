"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { Streamdown } from "streamdown";
import type { SelectionState } from "@/hooks/use-room-state";
import type { RoomMessage } from "@/lib/room-store";

interface HighlightRect {
	top: number;
	left: number;
	width: number;
	height: number;
	color: string;
	name: string;
	userId: string;
}

function findTextInNode(root: HTMLElement, searchText: string): Range | null {
	const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
	let accumulated = "";
	const textNodes: { node: Text; start: number }[] = [];

	let node: Text | null;
	while ((node = walker.nextNode() as Text | null)) {
		textNodes.push({ node, start: accumulated.length });
		accumulated += node.textContent || "";
	}

	// Find the search text in the accumulated text
	const index = accumulated.indexOf(searchText);
	if (index === -1) return null;

	const endIndex = index + searchText.length;

	// Find the start node and offset
	let startNode: Text | null = null;
	let startOffset = 0;
	let endNode: Text | null = null;
	let endOffset = 0;

	for (let i = 0; i < textNodes.length; i++) {
		const { node: tn, start } = textNodes[i];
		const nodeEnd = start + (tn.textContent?.length || 0);

		if (!startNode && index >= start && index < nodeEnd) {
			startNode = tn;
			startOffset = index - start;
		}
		if (endIndex > start && endIndex <= nodeEnd) {
			endNode = tn;
			endOffset = endIndex - start;
			break;
		}
	}

	if (!startNode || !endNode) return null;

	const range = document.createRange();
	range.setStart(startNode, startOffset);
	range.setEnd(endNode, endOffset);
	return range;
}

interface ChatMessageProps {
	message: RoomMessage;
	streamingContent?: string;
	selections: SelectionState[];
}

export function ChatMessage({
	message,
	streamingContent,
	selections,
}: ChatMessageProps) {
	const isUser = message.role === "user";
	const displayContent =
		streamingContent !== undefined ? streamingContent : message.content;
	const contentRef = useRef<HTMLDivElement>(null);
	const [highlights, setHighlights] = useState<HighlightRect[]>([]);

	useLayoutEffect(() => {
		if (!contentRef.current || selections.length === 0) {
			setHighlights([]);
			return;
		}

		const containerRect = contentRef.current.getBoundingClientRect();
		const newHighlights: HighlightRect[] = [];

		for (const sel of selections) {
			if (!sel.text) continue;

			const range = findTextInNode(contentRef.current, sel.text);
			if (!range) continue;

			const rects = range.getClientRects();
			for (const rect of rects) {
				newHighlights.push({
					top: rect.top - containerRect.top,
					left: rect.left - containerRect.left,
					width: rect.width,
					height: rect.height,
					color: sel.color,
					name: sel.name,
					userId: sel.userId,
				});
			}
		}

		setHighlights(newHighlights);
	}, [selections, displayContent]);

	// Show name label on the first rect of each user's selection
	const shownNames = new Set<string>();

	return (
		<div
			className={`mb-3 ${isUser ? "flex justify-end" : ""}`}
			data-message-id={message.id}
		>
			<div
				className={`relative max-w-[85%] rounded-lg px-3 py-2 ${
					isUser ? "bg-primary text-primary-foreground" : "bg-muted"
				}`}
			>
				{!isUser && (
					<div className="mb-1 flex items-center gap-1">
						<span className="font-medium text-[10px] text-muted-foreground">
							{message.senderName}
						</span>
					</div>
				)}
				{isUser && message.senderName !== "AI" && (
					<div className="mb-1">
						<span
							className="font-medium text-[10px] opacity-70"
							style={{ color: message.senderColor }}
						>
							{message.senderName}
						</span>
					</div>
				)}
				<div
					ref={contentRef}
					className="wrap-break-word relative whitespace-pre-wrap text-sm"
				>
					<Streamdown
						isAnimating={streamingContent !== undefined}
						mode={streamingContent !== undefined ? "streaming" : "static"}
						caret="block"
					>
						{displayContent}
					</Streamdown>
					{/*{streamingContent !== undefined && (
						<span className="inline-block h-4 w-0.5 animate-pulse bg-current align-text-bottom" />
					)}*/}

					{/* Text-level highlight overlays */}
					{highlights.map((h, i) => {
						const showName = !shownNames.has(h.userId);
						if (showName) shownNames.add(h.userId);

						return (
							<div
								key={`${h.userId}-${i}`}
								className="pointer-events-none absolute"
								style={{
									top: h.top,
									left: h.left,
									width: h.width,
									height: h.height,
									backgroundColor: h.color,
									opacity: 0.25,
									borderRadius: 2,
								}}
							>
								{showName && (
									<div
										className="absolute -top-4 left-0 whitespace-nowrap rounded px-1 py-0.5 font-medium text-[9px] text-white"
										style={{ backgroundColor: h.color }}
									>
										{h.name}
									</div>
								)}
							</div>
						);
					})}
				</div>
			</div>
		</div>
	);
}
