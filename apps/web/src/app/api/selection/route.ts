import { realtime } from "@/lib/realtime";

export async function POST(request: Request) {
	const body = await request.json();
	const { roomId, type, ...data } = body;

	if (!roomId) {
		return Response.json({ error: "roomId required" }, { status: 400 });
	}

	if (type === "clear") {
		await realtime
			.channel(roomId)
			.emit("selection.clear", { userId: data.userId });
	} else {
		await realtime.channel(roomId).emit("selection.update", data);
	}

	return Response.json({ success: true });
}
