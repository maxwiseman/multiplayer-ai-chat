import { z } from "zod";

export const realtimeSchema = {
	chat: {
		message: z.object({
			columnId: z.string(),
			messageId: z.string(),
			role: z.enum(["user", "assistant"]),
			content: z.string(),
			senderName: z.string(),
			senderColor: z.string(),
			timestamp: z.number(),
		}),
		chunk: z.object({
			columnId: z.string(),
			messageId: z.string(),
			content: z.string(),
			done: z.boolean(),
		}),
		columnUpdate: z.object({
			columnId: z.string(),
			title: z.string(),
			action: z.enum(["create", "rename", "delete"]),
		}),
	},
	cursor: {
		update: z.object({
			userId: z.string(),
			name: z.string(),
			color: z.string(),
			columnId: z.string(),
			positions: z.array(
				z.object({ x: z.number(), y: z.number(), t: z.number() }),
			),
		}),
	},
	selection: {
		update: z.object({
			userId: z.string(),
			name: z.string(),
			color: z.string(),
			columnId: z.string(),
			messageId: z.string(),
			startOffset: z.number(),
			endOffset: z.number(),
			text: z.string(),
		}),
		clear: z.object({
			userId: z.string(),
		}),
	},
	presence: {
		join: z.object({
			userId: z.string(),
			name: z.string(),
			color: z.string(),
		}),
		leave: z.object({
			userId: z.string(),
		}),
		heartbeat: z.object({
			userId: z.string(),
		}),
	},
};
