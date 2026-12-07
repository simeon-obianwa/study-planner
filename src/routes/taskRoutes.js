import { Router } from 'express';
import {
    handleCreateTask,
    handleDeleteTask,
    handleUpdateTask,
    handleUpdateTaskStatus,
    renderAnalytics,
    renderDashboard,
    renderHomePage,
    renderTaskDetail
} from '../controllers/taskController.js';

const router = Router();

router.get('/', renderHomePage);
router.get('/dashboard', renderDashboard);
router.post('/tasks', handleCreateTask);
router.get('/tasks/:id', renderTaskDetail);
router.post('/tasks/:id/status', handleUpdateTaskStatus);
router.post('/tasks/:id/edit', handleUpdateTask);
router.post('/tasks/:id/delete', handleDeleteTask);
router.get('/analytics', renderAnalytics);

export default router;