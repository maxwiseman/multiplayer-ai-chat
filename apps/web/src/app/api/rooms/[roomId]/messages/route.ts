import { streamText } from "ai";
import { realtime } from "@/lib/realtime";
import { addMessage, getMessages } from "@/lib/room-store";

export async function POST(
	request: Request,
	{ params }: { params: Promise<{ roomId: string }> },
) {
	const { roomId } = await params;
	const body = await request.json();
	const { columnId, content, senderName, senderColor, quotedText } = body;

	if (!columnId || !content) {
		return Response.json(
			{ error: "columnId and content required" },
			{ status: 400 },
		);
	}

	const messageId = crypto.randomUUID();
	const timestamp = Date.now();

	// Store and broadcast user message
	const userMessage = {
		id: messageId,
		columnId,
		role: "user" as const,
		content: quotedText ? `> ${quotedText}\n\n${content}` : content,
		senderName: senderName || "Anonymous",
		senderColor: senderColor || "#3b82f6",
		timestamp,
	};

	await addMessage(roomId, userMessage);

	await realtime.channel(roomId).emit("chat.message", {
		columnId,
		messageId,
		role: "user",
		content: userMessage.content,
		senderName: userMessage.senderName,
		senderColor: userMessage.senderColor,
		timestamp,
	});

	// Build message history for AI
	const history = await getMessages(roomId, columnId);
	const aiMessages = history.map((m) => ({
		role: m.role as "user" | "assistant",
		content: m.content,
	}));

	// Stream AI response
	const assistantMessageId = crypto.randomUUID();

	await realtime.channel(roomId).emit("chat.message", {
		columnId,
		messageId: assistantMessageId,
		role: "assistant",
		content: "",
		senderName: "AI",
		senderColor: "#6b7280",
		timestamp: Date.now(),
	});

	try {
		const result = streamText({
			model: "openai/gpt-5.2",
			system:
				"You are a helpful study assistant. Answer questions clearly and concisely to help students learn. Use markdown formatting when appropriate.",
			messages: aiMessages,
			onFinish: async (finalContent) => {
				console.log("\n--- Response complete ---");
				console.log(finalContent.providerMetadata);
			},
			providerOptions: {
				// gateway: {
				// 	order: ["cerebras"],
				// },
			},
		});

		let fullContent = "";

		console.log("--- Receiving response ---");
		for await (const chunk of result.textStream) {
			process.stdout.write(chunk);
			fullContent += chunk;
			await realtime.channel(roomId).emit("chat.chunk", {
				columnId,
				messageId: assistantMessageId,
				content: chunk,
				done: false,
			});
		}

		// Emit done signal
		await realtime.channel(roomId).emit("chat.chunk", {
			columnId,
			messageId: assistantMessageId,
			content: "",
			done: true,
		});

		// Store complete assistant message
		await addMessage(roomId, {
			id: assistantMessageId,
			columnId,
			role: "assistant",
			content: fullContent,
			senderName: "AI",
			senderColor: "#6b7280",
			timestamp: Date.now(),
		});

		return Response.json({ success: true, messageId: assistantMessageId });
	} catch (error: any) {
		await realtime.channel(roomId).emit("chat.chunk", {
			columnId,
			messageId: assistantMessageId,
			content: `Error: ${error.message || "Failed to generate response"}`,
			done: true,
		});

		return Response.json({ error: "AI generation failed" }, { status: 500 });
	}
}
