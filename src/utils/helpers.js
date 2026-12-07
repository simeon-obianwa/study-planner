import { v4 as uuidv4 } from 'uuid';

// Recursively freezes nested objects and arrays to prevent accidental mutation
export function deepFreeze(object) {
    if (object === null || typeof object !== 'object') {
        return object;
    }

    const propNames = Object.getOwnPropertyNames(object);
    for (const name of propNames) {
        const value = object[name];
        if (value && typeof value === 'object') {
            deepFreeze(value);
        }
    }
    return Object.freeze(object);
}

export const VALID_STATUSES = deepFreeze(['PENDING', 'IN_PROGRESS', 'COMPLETED']);
export const VALID_PRIORITIES = deepFreeze(['LOW', 'MEDIUM', 'HIGH']);

const UUID_REGEX =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function parseDateValue(value) {
    if (!value) {
        return null;
    }

    if (value instanceof Date) {
        return Number.isNaN(value.getTime()) ? null : value;
    }

    const str = String(value).trim();
    if (DATE_REGEX.test(str)) {
        const [year, month, day] = str.split('-').map(Number);
        return new Date(year, month - 1, day);
    }

    const parsed = new Date(str);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
}

/**
 * Formats a Date object or date string into a human-readable string (e.g., "15 Nov 2026").
 * Returns a safe fallback if the provided date is empty or invalid.
 */
export function formatDate(date) {
    const parsedDate = parseDateValue(date);
    if (!parsedDate) {
        return 'No due date';
    }
    return new Intl.DateTimeFormat('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
    }).format(parsedDate);
}

/**
 * Formats a Date object or date string into YYYY-MM-DD for HTML date inputs and SQL comparisons.
 */
export function formatDateOnly(value) {
    const parsedDate = parseDateValue(value);
    if (!parsedDate) {
        return '';
    }
    const year = parsedDate.getFullYear();
    const month = String(parsedDate.getMonth() + 1).padStart(2, '0');
    const day = String(parsedDate.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

/**
 * Compares a due date against the current date at midnight (00:00:00)
 * and returns true if the deadline has already passed.
 */
export function isOverdue(dueDate) {
    const due = parseDateValue(dueDate);
    if (!due) {
        return false;
    }
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    due.setHours(0, 0, 0, 0);
    return due < today;
}

// Generates a UUID v4 identifier using the external uuid package
export function generateId() {
    return uuidv4();
}

export function isValidUuid(value) {
    return typeof value === 'string' && UUID_REGEX.test(value.trim());
}

export function mapNotificationLogRow(row) {
    return {
        id: row.id,
        taskId: row.task_id,
        taskCode: row.task_code || '',
        taskTitle: row.task_title || '',
        message: row.message,
        loggedAt: row.logged_at,
        sentAt: row.logged_at
    };
}

export function mapTaskRow(row, logs = undefined) {
    const task = {
        id: row.id,
        taskCode: row.task_code,
        title: row.title,
        description: row.description || '',
        status: row.status,
        priority: row.priority,
        dueDate: formatDateOnly(row.due_date),
        ownerName: row.owner_name || '',
        ownerEmail: row.owner_email || '',
        ownerPhone: row.owner_phone || '',
        createdAt: row.created_at,
        updatedAt: row.updated_at,
        logCount: row.log_count !== undefined ? Number(row.log_count) : undefined
    };

    if (logs !== undefined) {
        task.logs = logs;
        task.notifications = logs;
    }

    return task;
}

export function validateTaskInput(input = {}) {
    const errors = [];

    const taskCode = String(input.taskCode ?? input.task_code ?? '')
        .trim()
        .toUpperCase();
    const title = String(input.title ?? '').trim();
    const description = String(input.description ?? '').trim();
    const status = String(input.status ?? 'PENDING')
        .trim()
        .toUpperCase();
    const priority = String(input.priority ?? 'MEDIUM')
        .trim()
        .toUpperCase();
    const rawDueDate = String(input.dueDate ?? input.due_date ?? '').trim();
    const ownerName = String(input.ownerName ?? input.owner_name ?? '').trim();
    const ownerEmail = String(input.ownerEmail ?? input.owner_email ?? '').trim();
    const ownerPhone = String(input.ownerPhone ?? input.owner_phone ?? '').trim();

    if (!taskCode) {
        errors.push('Task code is required (e.g., SP-103).');
    } else if (taskCode.length > 20) {
        errors.push('Task code must be 20 characters or fewer.');
    }

    if (!title) {
        errors.push('Task title is required.');
    } else if (title.length > 150) {
        errors.push('Task title must be 150 characters or fewer.');
    }

    if (!VALID_STATUSES.includes(status)) {
        errors.push(`Status must be one of: ${VALID_STATUSES.join(', ')}.`);
    }

    if (!VALID_PRIORITIES.includes(priority)) {
        errors.push(`Priority must be one of: ${VALID_PRIORITIES.join(', ')}.`);
    }

    let dueDate = null;
    if (rawDueDate) {
        if (!DATE_REGEX.test(rawDueDate)) {
            errors.push('Due date must use the YYYY-MM-DD format.');
        } else {
            dueDate = rawDueDate;
        }
    }

    return {
        isValid: errors.length === 0,
        errors,
        data: {
            taskCode,
            title,
            description,
            status,
            priority,
            dueDate,
            ownerName,
            ownerEmail,
            ownerPhone
        }
    };
}

export function calculateAnalytics(tasks = []) {
    const total = tasks.length;
    const pending = tasks.filter((t) => t.status === 'PENDING').length;
    const inProgress = tasks.filter((t) => t.status === 'IN_PROGRESS').length;
    const completed = tasks.filter((t) => t.status === 'COMPLETED').length;
    const highPriority = tasks.filter((t) => t.priority === 'HIGH').length;
    const overdue = tasks.filter(
        (t) => t.status !== 'COMPLETED' && isOverdue(t.dueDate)
    ).length;
    const completionRate = total === 0 ? 0 : Math.round((completed / total) * 100);

    return {
        total,
        pending,
        inProgress,
        completed,
        highPriority,
        overdue,
        completionRate
    };
}