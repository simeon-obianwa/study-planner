import pool, { query } from './db.js';
import {
    VALID_STATUSES,
    isValidUuid,
    mapNotificationLogRow,
    mapTaskRow
} from '../utils/helpers.js';

export async function getAllTasks(statusFilter = null) {
    const normalizedFilter =
        statusFilter && VALID_STATUSES.includes(statusFilter.toUpperCase())
            ? statusFilter.toUpperCase()
            : null;

    const { rows } = await query(
        `
        SELECT
            t.*,
            COUNT(n.id)::int AS log_count
        FROM tasks t
        LEFT JOIN notification_logs n ON n.task_id = t.id
        WHERE ($1::text IS NULL OR t.status = $1)
        GROUP BY t.id
        ORDER BY
            CASE WHEN t.due_date IS NULL THEN 1 ELSE 0 END,
            t.due_date ASC,
            t.created_at DESC;
        `,
        [normalizedFilter]
    );

    return rows.map((row) => mapTaskRow(row));
}

export async function getTaskById(id) {
    if (!isValidUuid(id)) {
        return null;
    }

    const taskResult = await query(
        'SELECT * FROM tasks WHERE id = $1;',
        [id]
    );

    if (taskResult.rowCount === 0) {
        return null;
    }

    const logsResult = await query(
        `
        SELECT id, task_id, message, logged_at
        FROM notification_logs
        WHERE task_id = $1
        ORDER BY logged_at DESC, id DESC;
        `,
        [id]
    );

    const logs = logsResult.rows.map(mapNotificationLogRow);
    return mapTaskRow(taskResult.rows[0], logs);
}

export async function getNextTaskCode() {
    const { rows } = await query(`
        SELECT COALESCE(
            MAX(CAST(SUBSTRING(task_code FROM '^SP-([0-9]+)$') AS INTEGER)),
            100
        ) + 1 AS next_number
        FROM tasks
        WHERE task_code ~ '^SP-[0-9]+$';
    `);

    return `SP-${rows[0].next_number}`;
}

export async function createTask(taskData) {
    const client = await pool.connect();

    try {
        await client.query('BEGIN');

        const insertResult = await client.query(
            `
            INSERT INTO tasks (
                task_code, title, description, status, priority, due_date,
                owner_name, owner_email, owner_phone
            )
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
            RETURNING *;
            `,
            [
                taskData.taskCode,
                taskData.title,
                taskData.description,
                taskData.status,
                taskData.priority,
                taskData.dueDate,
                taskData.ownerName,
                taskData.ownerEmail,
                taskData.ownerPhone
            ]
        );

        const createdRow = insertResult.rows[0];

        await client.query(
            `
            INSERT INTO notification_logs (task_id, message)
            VALUES ($1, $2);
            `,
            [
                createdRow.id,
                `Task ${createdRow.task_code} created with status ${createdRow.status}.`
            ]
        );

        await client.query('COMMIT');
        return mapTaskRow({ ...createdRow, log_count: 1 });
    } catch (error) {
        await client.query('ROLLBACK');
        throw error;
    } finally {
        client.release();
    }
}

export async function updateTask(id, taskData) {
    if (!isValidUuid(id)) {
        return null;
    }

    const client = await pool.connect();

    try {
        await client.query('BEGIN');

        const updateResult = await client.query(
            `
            UPDATE tasks
            SET
                task_code = $1,
                title = $2,
                description = $3,
                status = $4,
                priority = $5,
                due_date = $6,
                owner_name = $7,
                owner_email = $8,
                owner_phone = $9,
                updated_at = NOW()
            WHERE id = $10
            RETURNING *;
            `,
            [
                taskData.taskCode,
                taskData.title,
                taskData.description,
                taskData.status,
                taskData.priority,
                taskData.dueDate,
                taskData.ownerName,
                taskData.ownerEmail,
                taskData.ownerPhone,
                id
            ]
        );

        if (updateResult.rowCount === 0) {
            await client.query('ROLLBACK');
            return null;
        }

        const updatedRow = updateResult.rows[0];

        await client.query(
            `
            INSERT INTO notification_logs (task_id, message)
            VALUES ($1, $2);
            `,
            [
                updatedRow.id,
                `Task ${updatedRow.task_code} updated (status: ${updatedRow.status}, priority: ${updatedRow.priority}).`
            ]
        );

        await client.query('COMMIT');
        return mapTaskRow(updatedRow);
    } catch (error) {
        await client.query('ROLLBACK');
        throw error;
    } finally {
        client.release();
    }
}

export async function updateTaskStatus(id, status, customMessage = null) {
    const normalizedStatus = String(status || '').trim().toUpperCase();

    if (!isValidUuid(id) || !VALID_STATUSES.includes(normalizedStatus)) {
        return null;
    }

    const client = await pool.connect();

    try {
        await client.query('BEGIN');

        const updateResult = await client.query(
            `
            UPDATE tasks
            SET status = $1, updated_at = NOW()
            WHERE id = $2
            RETURNING *;
            `,
            [normalizedStatus, id]
        );

        if (updateResult.rowCount === 0) {
            await client.query('ROLLBACK');
            return null;
        }

        const updatedRow = updateResult.rows[0];
        const logMessage =
            customMessage ||
            `Status changed to ${updatedRow.status} for ${updatedRow.task_code}.`;

        await client.query(
            `
            INSERT INTO notification_logs (task_id, message)
            VALUES ($1, $2);
            `,
            [updatedRow.id, logMessage]
        );

        await client.query('COMMIT');
        return mapTaskRow(updatedRow);
    } catch (error) {
        await client.query('ROLLBACK');
        throw error;
    } finally {
        client.release();
    }
}

export async function deleteTask(id) {
    if (!isValidUuid(id)) {
        return null;
    }

    const result = await query(
        'DELETE FROM tasks WHERE id = $1 RETURNING id, task_code;',
        [id]
    );

    if (result.rowCount === 0) {
        return null;
    }

    return {
        id: result.rows[0].id,
        taskCode: result.rows[0].task_code
    };
}

export async function getRecentLogs(limit = 10) {
    const safeLimit = Number.isInteger(limit) && limit > 0 ? limit : 10;

    const { rows } = await query(
        `
        SELECT
            nl.id,
            nl.task_id,
            nl.message,
            nl.logged_at,
            t.task_code,
            t.title AS task_title
        FROM notification_logs nl
        INNER JOIN tasks t ON t.id = nl.task_id
        ORDER BY nl.logged_at DESC, nl.id DESC
        LIMIT $1;
        `,
        [safeLimit]
    );

    return rows.map(mapNotificationLogRow);
}