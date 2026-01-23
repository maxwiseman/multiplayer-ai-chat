"use client";

import type {
	CursorState,
	SelectionState,
	UserInfo,
} from "@/hooks/use-room-state";
import type { RoomColumn, RoomMessage } from "@/lib/room-store";
import { ChatColumn } from "./chat-column";

interface ChatColumnsContainerProps {
	columns: RoomColumn[];
	messages: Record<string, RoomMessage[]>;
	streamingMessages: Map<string, string>;
	selections: Map<string, SelectionState>;
	cursors: Map<string, CursorState>;
	quotedText: { columnId: string; text: string } | null;
	myUser: UserInfo;
	onSendMessage: (columnId: string, content: string) => void;
	onRenameColumn: (columnId: string, title: string) => void;
	onQuote: (columnId: string, text: string) => void;
	onSelectionChange: (
		columnId: string,
		messageId: string,
		startOffset: number,
		endOffset: number,
		text: string,
	) => void;
	onSelectionClear: () => void;
	onClearQuote: () => void;
}

export function ChatColumnsContainer({
	columns,
	messages,
	streamingMessages,
	selections,
	cursors,
	quotedText,
	myUser,
	onSendMessage,
	onRenameColumn,
	onQuote,
	onSelectionChange,
	onSelectionClear,
	onClearQuote,
}: ChatColumnsContainerProps) {
	return (
		<div className="flex flex-1 overflow-x-auto">
			{columns.map((column) => {
				// Filter cursors for this column
				const columnCursors = Array.from(cursors.values()).filter(
					(c) => c.columnId === column.id && c.userId !== myUser.userId,
				);

				return (
					<ChatColumn
						key={column.id}
						column={column}
						messages={messages[column.id] || []}
						streamingMessages={streamingMessages}
						selections={selections}
						cursors={columnCursors}
						quotedText={
							quotedText?.columnId === column.id ? quotedText.text : null
						}
						myUser={myUser}
						onSendMessage={(content) => onSendMessage(column.id, content)}
						onRename={(title) => onRenameColumn(column.id, title)}
						onQuote={(text) => onQuote(column.id, text)}
						onSelectionChange={(messageId, start, end, text) =>
							onSelectionChange(column.id, messageId, start, end, text)
						}
						onSelectionClear={onSelectionClear}
						onClearQuote={onClearQuote}
					/>
				);
			})}
		</div>
	);
}
