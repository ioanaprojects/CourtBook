import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";

import { env } from "@/env";
import * as schema from "./schema";

/**
 * HTTP driver: one round trip per query, ideal for serverless reads.
 * It doesn't support interactive transactions; IOA-35 (booking hold) adds a
 * pooled/websocket client for that.
 */
const sql = neon(env.DATABASE_URL);

export const db = drizzle({ client: sql, schema });
export type Db = typeof db;
