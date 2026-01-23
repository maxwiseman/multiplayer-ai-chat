import { relations } from "drizzle-orm";
import {
	boolean,
	index,
	integer,
	jsonb,
	pgTable,
	text,
	timestamp,
} from "drizzle-orm/pg-core";
import { user } from "./auth";

export const room = pgTable(
	"room",
	{
		id: text("id").primaryKey(),
		code: text("code").notNull().unique(),
		name: text("name"),
		createdById: text("created_by_id")
			.notNull()
			.references(() => user.id, { onDelete: "cascade" }),
		isActive: boolean("is_active").default(true).notNull(),
		createdAt: timestamp("created_at").defaultNow().notNull(),
		closedAt: timestamp("closed_at"),
	},
	(table) => [
		index("room_code_idx").on(table.code),
		index("room_createdById_idx").on(table.createdById),
	],
);

export const roomSummary = pgTable(
	"room_summary",
	{
		id: text("id").primaryKey(),
		roomId: text("room_id")
			.notNull()
			.references(() => room.id, { onDelete: "cascade" }),
		summary: text("summary").notNull(),
		chatColumns:
			jsonb("chat_columns").$type<{ title: string; messageCount: number }[]>(),
		participantCount: integer("participant_count"),
		createdAt: timestamp("created_at").defaultNow().notNull(),
	},
	(table) => [index("roomSummary_roomId_idx").on(table.roomId)],
);

export const roomRelations = relations(room, ({ one, many }) => ({
	createdBy: one(user, {
		fields: [room.createdById],
		references: [user.id],
	}),
	summaries: many(roomSummary),
}));

export const roomSummaryRelations = relations(roomSummary, ({ one }) => ({
	room: one(room, {
		fields: [roomSummary.roomId],
		references: [room.id],
	}),
}));
