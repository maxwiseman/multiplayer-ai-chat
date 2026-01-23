"use client";

import { MessageSquare, Users } from "lucide-react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

export default function Home() {
	const router = useRouter();

	return (
		<div className="flex flex-1 items-center justify-center">
			<div className="mx-auto max-w-md space-y-8 px-4 text-center">
				<div className="space-y-2">
					<h1 className="font-bold text-4xl tracking-tight">Study Together</h1>
					<p className="text-muted-foreground">
						Collaborative AI chat rooms for studying with friends. Everyone can
						ask questions and see each other&apos;s conversations in real time.
					</p>
				</div>

				<div className="flex flex-col gap-3">
					<Button
						size="lg"
						className="w-full gap-2"
						onClick={() => router.push("/room/create")}
					>
						<MessageSquare className="size-4" />
						Create a Room
					</Button>
					<Button
						size="lg"
						variant="outline"
						className="w-full gap-2"
						onClick={() => router.push("/room/join")}
					>
						<Users className="size-4" />
						Join a Room
					</Button>
				</div>
			</div>
		</div>
	);
}
