import { and, db, eq } from "@multiplayer-ai-chat/db";
import { room } from "@multiplayer-ai-chat/db/schema/room";
import { realtime } from "@/lib/realtime";
import {
	getColumns,
	getMessages,
	getNextColor,
	getPresence,
	setPresence,
} from "@/lib/room-store";

export async function POST(
	request: Request,
	{ params }: { params: Promise<{ roomId: string }> },
) {
	const { roomId } = await params;
	const body = await request.json();
	const { displayName, code } = body;

	if (!displayName || !code) {
		return Response.json(
			{ error: "Display name and room code are required" },
			{ status: 400 },
		);
	}

	// Verify room exists and code matches
	const result = await db.query.room.findFirst({
		where: and(
			eq(room.id, roomId),
			eq(room.code, code),
			eq(room.isActive, true),
		),
	});

	if (!result) {
		return Response.json(
			{ error: "Room not found or inactive" },
			{ status: 404 },
		);
	}

	const userId = crypto.randomUUID();
	const color = await getNextColor(roomId);

	// Set presence
	await setPresence(roomId, {
		userId,
		name: displayName,
		color,
		lastSeen: Date.now(),
	});

	// Emit presence join
	await realtime.channel(roomId).emit("presence.join", {
		userId,
		name: displayName,
		color,
	});

	// Get current room state
	const columns = await getColumns(roomId);
	const messages: Record<string, any[]> = {};
	for (const col of columns) {
		messages[col.id] = await getMessages(roomId, col.id);
	}
	const presence = await getPresence(roomId);

	return Response.json({
		userId,
		color,
		room: result,
		columns,
		messages,
		presence,
	});
}
