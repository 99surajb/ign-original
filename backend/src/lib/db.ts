import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgresql://ign_dev_user:change_me@localhost:5432/ign_original_dev',
});

export const db = drizzle(pool);

export { pool };
