import { realtime } from "@/lib/realtime";

export async function POST(request: Request) {
	const body = await request.json();
	const { roomId, userId, name, color, columnId, positions } = body;

	if (!roomId || !userId || !positions || !columnId) {
		return Response.json({ error: "Missing required fields" }, { status: 400 });
	}

	await realtime.channel(roomId).emit("cursor.update", {
		userId,
		name,
		color,
		columnId,
		positions,
	});

	return Response.json({ success: true });
}
