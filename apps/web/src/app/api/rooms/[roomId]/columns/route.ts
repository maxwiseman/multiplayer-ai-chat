import { realtime } from "@/lib/realtime";
import { addColumn, renameColumn } from "@/lib/room-store";

export async function POST(
	request: Request,
	{ params }: { params: Promise<{ roomId: string }> },
) {
	const { roomId } = await params;
	const body = await request.json();
	const { title } = body;

	const columnId = crypto.randomUUID();
	const column = await addColumn(roomId, columnId, title || "New Chat");

	await realtime.channel(roomId).emit("chat.columnUpdate", {
		columnId: column.id,
		title: column.title,
		action: "create",
	});

	return Response.json(column);
}

export async function PATCH(
	request: Request,
	{ params }: { params: Promise<{ roomId: string }> },
) {
	const { roomId } = await params;
	const body = await request.json();
	const { columnId, title } = body;

	if (!columnId || !title) {
		return Response.json(
			{ error: "columnId and title required" },
			{ status: 400 },
		);
	}

	const column = await renameColumn(roomId, columnId, title);
	if (!column) {
		return Response.json({ error: "Column not found" }, { status: 404 });
	}

	await realtime.channel(roomId).emit("chat.columnUpdate", {
		columnId: column.id,
		title: column.title,
		action: "rename",
	});

	return Response.json(column);
}
