import pg from 'pg';
const { Pool } = pg;

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  // Enable SSL only when explicitly configured for a hosted database.
  ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false
});
