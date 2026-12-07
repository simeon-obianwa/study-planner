import { TaskStatus } from '../models/constants.js';
import {
    createTask,
    deleteTask,
    getAllTasks,
    getNextTaskCode,
    getTaskById,
    updateTask,
    updateTaskStatus
} from '../models/taskModel.js';
import {
    calculateAnalytics,
    isOverdue,
    validateTaskInput
} from '../utils/helpers.js';

function getSafeRedirect(target, fallback = '/dashboard') {
    if (typeof target === 'string' && target.startsWith('/') && !target.startsWith('//')) {
        return target;
    }
    return fallback;
}

// GET / — Dynamic Home Landing Page with Interactive Snapshot Data
export async function renderHomePage(req, res, next) {
    try {
        const allTasks = await getAllTasks();
        const activeTasks = allTasks.filter(
            (t) => t.status !== TaskStatus.COMPLETED
        );
        const completedTasks = allTasks.filter(
            (t) => t.status === TaskStatus.COMPLETED
        );
        const overdueTasks = activeTasks.filter((t) => isOverdue(t.dueDate));

        res.render('home', {
            pageTitle: 'Home | Study Planner',
            totalCount: allTasks.length,
            activeCount: activeTasks.length,
            completedCount: completedTasks.length,
            overdueCount: overdueTasks.length,
            allTasks,
            activeTasks,
            completedTasks,
            overdueTasks
        });
    } catch (error) {
        next(error);
    }
}

// GET /dashboard — Interactive Task Dashboard (supports ?status= filtering)
export async function renderDashboard(req, res, next) {
    try {
        const requestedStatus = String(req.query.status || 'ALL').toUpperCase();
        const validStatuses = Object.values(TaskStatus);
        const selectedStatus = validStatuses.includes(requestedStatus)
            ? requestedStatus
            : 'ALL';

        const noticeMessage = req.query.notice || null;
        const tasks =
            selectedStatus === 'ALL'
                ? await getAllTasks()
                : await getAllTasks(selectedStatus);

        res.render('index', {
            pageTitle: 'Task Dashboard | Study Planner',
            tasks,
            selectedStatus,
            noticeMessage
        });
    } catch (error) {
        next(error);
    }
}

// POST /tasks — Create a new study task in PostgreSQL
export async function handleCreateTask(req, res, next) {
    try {
        const assignedCode = req.body.taskCode?.trim() || (await getNextTaskCode());

        const validation = validateTaskInput({
            ...req.body,
            taskCode: assignedCode,
            description: req.body.description?.trim() || 'No description provided.',
            status: TaskStatus.PENDING,
            ownerName: req.body.ownerName?.trim() || 'Unassigned'
        });

        if (!validation.isValid) {
            const tasks = await getAllTasks();
            return res.status(400).render('index', {
                pageTitle: 'Task Dashboard | Study Planner',
                tasks,
                selectedStatus: 'ALL',
                errorMessage: validation.errors.join(' ')
            });
        }

        const created = await createTask(validation.data);
        const notice = `Task ${created.taskCode} created successfully.`;
        return res.redirect(`/dashboard?notice=${encodeURIComponent(notice)}`);
    } catch (error) {
        if (error.code === '23505') {
            const tasks = await getAllTasks();
            return res.status(400).render('index', {
                pageTitle: 'Task Dashboard | Study Planner',
                tasks,
                selectedStatus: 'ALL',
                errorMessage: `Task ID ${String(req.body.taskCode || '').trim().toUpperCase()} already exists. Please use a unique Task ID.`
            });
        }
        return next(error);
    }
}

// GET /tasks/:id — Single-Task Detail & Notification Log
export async function renderTaskDetail(req, res, next) {
    try {
        const task = await getTaskById(req.params.id);
        const noticeMessage = req.query.notice || null;

        if (!task) {
            return res.status(404).render('task-detail', {
                pageTitle: 'Task Not Found | Study Planner',
                task: null,
                noticeMessage: null
            });
        }

        return res.render('task-detail', {
            pageTitle: `${task.taskCode} - ${task.title} | Study Planner`,
            task,
            noticeMessage
        });
    } catch (error) {
        return next(error);
    }
}

// POST /tasks/:id/status — Update task status and log owner notification
export async function handleUpdateTaskStatus(req, res, next) {
    try {
        const { id } = req.params;
        const { status, redirectTo } = req.body;

        const existingTask = await getTaskById(id);
        let notice = '';

        if (existingTask && status) {
            const channels = [existingTask.ownerEmail, existingTask.ownerPhone]
                .filter(Boolean)
                .join(' | ');
            const formattedStatus = String(status).toUpperCase().replace('_', ' ');

            notice = channels
                ? `Status for ${existingTask.taskCode} updated to ${formattedStatus}. Notification dispatched to ${existingTask.ownerName || 'Unassigned'} (${channels}).`
                : `Status for ${existingTask.taskCode} updated to ${formattedStatus}. (No email/mobile on file for notification.)`;

            const updated = await updateTaskStatus(id, status, notice);
            if (updated) {
                console.log(`[STATUS NOTIFICATION] ${new Date().toISOString()} — ${notice}`);
            } else {
                notice = '';
            }
        }

        const target = getSafeRedirect(redirectTo, '/dashboard');
        const separator = target.includes('?') ? '&' : '?';
        return res.redirect(
            notice ? `${target}${separator}notice=${encodeURIComponent(notice)}` : target
        );
    } catch (error) {
        return next(error);
    }
}

// POST /tasks/:id/edit — Full task update
export async function handleUpdateTask(req, res, next) {
    try {
        const { id } = req.params;
        const existingTask = await getTaskById(id);

        if (!existingTask) {
            return res.status(404).render('task-detail', {
                pageTitle: 'Task Not Found | Study Planner',
                task: null,
                noticeMessage: null
            });
        }

        const validation = validateTaskInput({
            ...req.body,
            taskCode: req.body.taskCode?.trim() || existingTask.taskCode,
            status: req.body.status || existingTask.status,
            description: req.body.description?.trim() || 'No description provided.',
            ownerName: req.body.ownerName?.trim() || 'Unassigned'
        });

        if (!validation.isValid) {
            return res.status(400).render('task-detail', {
                pageTitle: `${existingTask.taskCode} - ${existingTask.title} | Study Planner`,
                task: existingTask,
                errorMessage: validation.errors.join(' '),
                noticeMessage: null
            });
        }

        const updated = await updateTask(id, validation.data);
        const notice = `Task ${updated.taskCode} details updated successfully.`;
        return res.redirect(`/tasks/${id}?notice=${encodeURIComponent(notice)}`);
    } catch (error) {
        if (error.code === '23505') {
            const existingTask = await getTaskById(req.params.id);
            return res.status(400).render('task-detail', {
                pageTitle: 'Edit Error | Study Planner',
                task: existingTask,
                errorMessage: 'That Task ID is already in use by another task.',
                noticeMessage: null
            });
        }
        return next(error);
    }
}

// POST /tasks/:id/delete — Delete task (cascades to notification_logs)
export async function handleDeleteTask(req, res, next) {
    try {
        const deleted = await deleteTask(req.params.id);

        if (!deleted) {
            return res.redirect(
                `/dashboard?notice=${encodeURIComponent('Task not found or already deleted.')}`
            );
        }

        const notice = `Task ${deleted.taskCode} and its notification history were deleted.`;
        return res.redirect(`/dashboard?notice=${encodeURIComponent(notice)}`);
    } catch (error) {
        return next(error);
    }
}

// GET /analytics — Dynamic Task Analytics & Overdue Report
export async function renderAnalytics(req, res, next) {
    try {
        const allTasks = await getAllTasks();
        const stats = calculateAnalytics(allTasks);
        const overdueTasks = allTasks.filter(
            (t) => t.status !== TaskStatus.COMPLETED && isOverdue(t.dueDate)
        );

        res.render('analytics', {
            pageTitle: 'Study Analytics | Study Planner',
            totalCount: stats.total,
            pendingCount: stats.pending,
            inProgressCount: stats.inProgress,
            completedCount: stats.completed,
            overdueTasks,
            completionRate: stats.completionRate
        });
    } catch (error) {
        next(error);
    }
}