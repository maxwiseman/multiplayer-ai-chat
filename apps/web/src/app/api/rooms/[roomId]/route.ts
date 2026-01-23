import { db, eq } from "@multiplayer-ai-chat/db";
import { room, roomSummary } from "@multiplayer-ai-chat/db/schema/room";
import { generateText } from "ai";
import { cleanupRoom, getAllRoomData, getPresence } from "@/lib/room-store";

export async function GET(
	_request: Request,
	{ params }: { params: Promise<{ roomId: string }> },
) {
	const { roomId } = await params;
	const result = await db.query.room.findFirst({
		where: eq(room.id, roomId),
	});

	if (!result) {
		return Response.json({ error: "Room not found" }, { status: 404 });
	}

	return Response.json(result);
}

export async function DELETE(
	_request: Request,
	{ params }: { params: Promise<{ roomId: string }> },
) {
	const { roomId } = await params;

	const roomData = await getAllRoomData(roomId);
	const presence = await getPresence(roomId);

	// Generate summary from all messages
	let summary = "No messages were sent in this session.";
	const allMessages = roomData.columns.flatMap((col) =>
		col.messages.map(
			(m) => `[${col.title}] ${m.senderName} (${m.role}): ${m.content}`,
		),
	);

	if (allMessages.length > 0) {
		try {
			const result = await generateText({
				model: "openai/gpt-4o-mini" as any,
				system:
					"Summarize this study session chat. Be concise but capture the key topics discussed and questions answered.",
				prompt: allMessages.join("\n"),
			});
			summary = result.text;
		} catch {
			summary = `Session had ${allMessages.length} messages across ${roomData.columns.length} chat(s).`;
		}
	}

	// Persist summary
	await db.insert(roomSummary).values({
		id: crypto.randomUUID(),
		roomId,
		summary,
		chatColumns: roomData.columns.map((c) => ({
			title: c.title,
			messageCount: c.messages.length,
		})),
		participantCount: presence.length,
	});

	// Mark room inactive
	await db
		.update(room)
		.set({ isActive: false, closedAt: new Date() })
		.where(eq(room.id, roomId));

	// Clean up Redis
	await cleanupRoom(roomId);

	return Response.json({ success: true });
}
