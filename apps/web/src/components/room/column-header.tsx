"use client";

import { Loader2 } from "lucide-react";
import { useRef, useState } from "react";

interface ColumnHeaderProps {
	title: string;
	onRename: (title: string) => void;
	isStreaming: boolean;
}

export function ColumnHeader({
	title,
	onRename,
	isStreaming,
}: ColumnHeaderProps) {
	const [editing, setEditing] = useState(false);
	const [value, setValue] = useState(title);
	const inputRef = useRef<HTMLInputElement>(null);

	const handleDoubleClick = () => {
		setEditing(true);
		setValue(title);
		setTimeout(() => inputRef.current?.select(), 0);
	};

	const handleBlur = () => {
		setEditing(false);
		if (value.trim() && value.trim() !== title) {
			onRename(value.trim());
		}
	};

	const handleKeyDown = (e: React.KeyboardEvent) => {
		if (e.key === "Enter") {
			handleBlur();
		} else if (e.key === "Escape") {
			setEditing(false);
			setValue(title);
		}
	};

	return (
		<div className="flex items-center gap-2 border-b px-3 py-2">
			{editing ? (
				<input
					ref={inputRef}
					value={value}
					onChange={(e) => setValue(e.target.value)}
					onBlur={handleBlur}
					onKeyDown={handleKeyDown}
					className="flex-1 rounded border bg-background px-2 py-0.5 font-medium text-sm focus:outline-none focus:ring-1 focus:ring-ring"
					autoFocus
				/>
			) : (
				<span
					className="flex-1 cursor-pointer font-medium text-sm"
					onDoubleClick={handleDoubleClick}
					title="Double-click to rename"
				>
					{title}
				</span>
			)}
			{isStreaming && (
				<Loader2 className="size-3 animate-spin text-muted-foreground" />
			)}
		</div>
	);
}
