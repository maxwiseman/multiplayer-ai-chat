import { realtime } from "@/lib/realtime";
import { getPresence, removePresence, setPresence } from "@/lib/room-store";

export async function POST(
	request: Request,
	{ params }: { params: Promise<{ roomId: string }> },
) {
	const { roomId } = await params;
	const body = await request.json();
	const { userId, name, color } = body;

	if (!userId) {
		return Response.json({ error: "userId required" }, { status: 400 });
	}

	await setPresence(roomId, { userId, name, color, lastSeen: Date.now() });
	await realtime.channel(roomId).emit("presence.heartbeat", { userId });

	return Response.json({ success: true });
}

export async function DELETE(
	request: Request,
	{ params }: { params: Promise<{ roomId: string }> },
) {
	const { roomId } = await params;
	const body = await request.json();
	const { userId } = body;

	if (!userId) {
		return Response.json({ error: "userId required" }, { status: 400 });
	}

	await removePresence(roomId, userId);
	await realtime.channel(roomId).emit("presence.leave", { userId });

	// Check if room is now empty
	const presence = await getPresence(roomId);
	return Response.json({ success: true, empty: presence.length === 0 });
}
