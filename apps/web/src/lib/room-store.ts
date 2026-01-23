import { redis } from "./redis";

export interface RoomColumn {
	id: string;
	title: string;
	createdAt: number;
}

export interface RoomMessage {
	id: string;
	columnId: string;
	role: "user" | "assistant";
	content: string;
	senderName: string;
	senderColor: string;
	timestamp: number;
}

export interface RoomPresence {
	userId: string;
	name: string;
	color: string;
	lastSeen: number;
}

const CURSOR_COLORS = [
	"#ef4444",
	"#f97316",
	"#eab308",
	"#22c55e",
	"#06b6d4",
	"#3b82f6",
	"#8b5cf6",
	"#ec4899",
	"#14b8a6",
	"#f59e0b",
	"#6366f1",
	"#d946ef",
];

export async function initRoom(roomId: string) {
	const defaultColumn: RoomColumn = {
		id: crypto.randomUUID(),
		title: "Chat 1",
		createdAt: Date.now(),
	};
	await redis.hset(`room:${roomId}:columns`, {
		[defaultColumn.id]: JSON.stringify(defaultColumn),
	});
	return defaultColumn;
}

export async function addColumn(
	roomId: string,
	columnId: string,
	title: string,
) {
	const column: RoomColumn = { id: columnId, title, createdAt: Date.now() };
	await redis.hset(`room:${roomId}:columns`, {
		[columnId]: JSON.stringify(column),
	});
	return column;
}

export async function renameColumn(
	roomId: string,
	columnId: string,
	title: string,
) {
	const raw = await redis.hget<string>(`room:${roomId}:columns`, columnId);
	if (!raw) return null;
	const column: RoomColumn = typeof raw === "string" ? JSON.parse(raw) : raw;
	column.title = title;
	await redis.hset(`room:${roomId}:columns`, {
		[columnId]: JSON.stringify(column),
	});
	return column;
}

export async function getColumns(roomId: string): Promise<RoomColumn[]> {
	const raw = await redis.hgetall<Record<string, string>>(
		`room:${roomId}:columns`,
	);
	if (!raw) return [];
	return Object.values(raw)
		.map((v) => (typeof v === "string" ? JSON.parse(v) : v) as RoomColumn)
		.sort((a, b) => a.createdAt - b.createdAt);
}

export async function addMessage(roomId: string, message: RoomMessage) {
	await redis.zadd(`room:${roomId}:col:${message.columnId}:messages`, {
		score: message.timestamp,
		member: JSON.stringify(message),
	});
}

export async function getMessages(
	roomId: string,
	columnId: string,
	limit = 100,
): Promise<RoomMessage[]> {
	const raw = await redis.zrange<string[]>(
		`room:${roomId}:col:${columnId}:messages`,
		0,
		limit - 1,
	);
	return raw.map(
		(v) => (typeof v === "string" ? JSON.parse(v) : v) as RoomMessage,
	);
}

export async function setPresence(roomId: string, presence: RoomPresence) {
	await redis.hset(`room:${roomId}:presence`, {
		[presence.userId]: JSON.stringify(presence),
	});
}

export async function removePresence(roomId: string, userId: string) {
	await redis.hdel(`room:${roomId}:presence`, userId);
}

export async function getPresence(roomId: string): Promise<RoomPresence[]> {
	const raw = await redis.hgetall<Record<string, string>>(
		`room:${roomId}:presence`,
	);
	if (!raw) return [];
	return Object.values(raw).map(
		(v) => (typeof v === "string" ? JSON.parse(v) : v) as RoomPresence,
	);
}

export async function getNextColor(roomId: string): Promise<string> {
	const presence = await getPresence(roomId);
	const usedColors = new Set(presence.map((p) => p.color));
	return CURSOR_COLORS.find((c) => !usedColors.has(c)) ?? CURSOR_COLORS[0];
}

export async function getAllRoomData(roomId: string) {
	const columns = await getColumns(roomId);
	const data: { columns: (RoomColumn & { messages: RoomMessage[] })[] } = {
		columns: [],
	};
	for (const col of columns) {
		const messages = await getMessages(roomId, col.id, 1000);
		data.columns.push({ ...col, messages });
	}
	return data;
}

export async function cleanupRoom(roomId: string) {
	const columns = await getColumns(roomId);
	const keys = [
		`room:${roomId}:columns`,
		`room:${roomId}:presence`,
		...columns.map((c) => `room:${roomId}:col:${c.id}:messages`),
	];
	if (keys.length > 0) {
		await redis.del(...keys);
	}
}
