import { db, eq } from "@multiplayer-ai-chat/db";
import { room } from "@multiplayer-ai-chat/db/schema/room";
import { notFound } from "next/navigation";
import { RoomView } from "@/components/room/room-view";
import type { RoomColumn, RoomMessage, RoomPresence } from "@/lib/room-store";
import { getColumns, getMessages, getPresence } from "@/lib/room-store";

export default async function RoomPage({
	params,
}: {
	params: Promise<{ roomId: string }>;
}) {
	const { roomId } = await params;

	const roomData = await db.query.room.findFirst({
		where: eq(room.id, roomId),
	});

	if (!roomData || !roomData.isActive) {
		notFound();
	}

	const columns = await getColumns(roomId);
	const messages: Record<string, RoomMessage[]> = {};
	for (const col of columns) {
		messages[col.id] = await getMessages(roomId, col.id);
	}
	const presence = await getPresence(roomId);

	return (
		<RoomView
			roomId={roomId}
			roomCode={roomData.code}
			roomName={roomData.name}
			initialColumns={columns}
			initialMessages={messages}
			initialPresence={presence}
		/>
	);
}
