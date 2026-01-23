import { auth } from "@multiplayer-ai-chat/auth";
import { db } from "@multiplayer-ai-chat/db";
import { room } from "@multiplayer-ai-chat/db/schema/room";
import { customAlphabet } from "nanoid";
import { headers } from "next/headers";
import { initRoom } from "@/lib/room-store";

const generateRoomCode = customAlphabet("ABCDEFGHJKMNPQRSTUVWXYZ23456789", 6);

export async function POST(request: Request) {
	const session = await auth.api.getSession({ headers: await headers() });
	if (!session?.user) {
		return Response.json({ error: "Unauthorized" }, { status: 401 });
	}

	const body = await request.json().catch(() => ({}));
	const roomId = crypto.randomUUID();
	const code = generateRoomCode();

	await db.insert(room).values({
		id: roomId,
		code,
		name: body.name || null,
		createdById: session.user.id,
	});

	const defaultColumn = await initRoom(roomId);

	return Response.json({ roomId, code, column: defaultColumn });
}
