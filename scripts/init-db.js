import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import pool, { query } from '../src/models/db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function initializeDatabase() {
    try {
        const sqlPath = path.join(__dirname, '..', 'setup.sql');
        const schemaSql = fs.readFileSync(sqlPath, 'utf8');

        console.log('Connecting to Render PostgreSQL and executing setup.sql...');
        await query(schemaSql);

        const { rows } = await query(`
            SELECT
                t.task_code,
                t.title,
                t.status,
                COUNT(n.id)::int AS log_count
            FROM tasks t
            LEFT JOIN notification_logs n ON n.task_id = t.id
            GROUP BY t.id
            ORDER BY t.task_code;
        `);

        console.log('\nDatabase initialized successfully. Current seeded tasks:');
        console.table(rows);
    } catch (error) {
        console.error('Database initialization failed:', error.message);
        process.exitCode = 1;
    } finally {
        await pool.end();
    }
}

initializeDatabase();