import { auth } from "@multiplayer-ai-chat/auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { CreateRoomForm } from "./create-room-form";

export default async function CreateRoomPage() {
	const session = await auth.api.getSession({ headers: await headers() });

	if (!session?.user) {
		redirect("/login");
	}

	return (
		<div className="flex flex-1 items-center justify-center">
			<CreateRoomForm />
		</div>
	);
}
