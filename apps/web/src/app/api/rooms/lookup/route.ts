import { and, db, eq } from "@multiplayer-ai-chat/db";
import { room } from "@multiplayer-ai-chat/db/schema/room";

export async function GET(request: Request) {
	const { searchParams } = new URL(request.url);
	const code = searchParams.get("code");

	if (!code) {
		return Response.json({ error: "Code is required" }, { status: 400 });
	}

	const result = await db.query.room.findFirst({
		where: and(eq(room.code, code.toUpperCase()), eq(room.isActive, true)),
	});

	if (!result) {
		return Response.json({ error: "Room not found" }, { status: 404 });
	}

	return Response.json({ roomId: result.id, name: result.name });
}
