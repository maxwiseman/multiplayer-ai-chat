import { getAllRoomData } from "@/lib/room-store";

export async function GET(
	_request: Request,
	{ params }: { params: Promise<{ roomId: string }> },
) {
	const { roomId } = await params;
	const data = await getAllRoomData(roomId);

	return new Response(JSON.stringify(data, null, 2), {
		headers: {
			"Content-Type": "application/json",
			"Content-Disposition": `attachment; filename="room-${roomId}-export.json"`,
		},
	});
}
