import 'dotenv/config';
import pg from 'pg';

const { Pool } = pg;

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
    throw new Error('Missing DATABASE_URL environment variable. Check your .env file or Render environment settings.');
}

const isLocalDb =
    connectionString.includes('localhost') ||
    connectionString.includes('127.0.0.1');

const pool = new Pool({
    connectionString,
    ssl: isLocalDb ? false : { rejectUnauthorized: false }
});

pool.on('error', (err) => {
    console.error('Unexpected PostgreSQL pool error:', err);
});

export async function query(text, params = []) {
    return pool.query(text, params);
}

export default pool;