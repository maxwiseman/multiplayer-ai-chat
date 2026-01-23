import { env } from "@multiplayer-ai-chat/env/server";
import { neon, neonConfig } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import ws from "ws";

import * as schema from "./schema";

neonConfig.webSocketConstructor = ws;

// To work in edge environments (Cloudflare Workers, Vercel Edge, etc.), enable querying over fetch
// neonConfig.poolQueryViaFetch = true

const sql = neon(env.DATABASE_URL);
export const db = drizzle(sql, { schema });

// Re-export commonly used drizzle utilities to avoid duplicate package issues in monorepo
export { and, asc, desc, eq, or, sql as sqlExpr } from "drizzle-orm";
