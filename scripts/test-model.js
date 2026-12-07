import pool from '../src/models/db.js';
import {
    createTask,
    deleteTask,
    getAllTasks,
    getTaskById,
    updateTask,
    updateTaskStatus
} from '../src/models/taskModel.js';
import { calculateAnalytics, validateTaskInput } from '../src/utils/helpers.js';

async function runModelCrudTest() {
    try {
        console.log('1. Validating & creating temporary task SP-999...');
        const validation = validateTaskInput({
            taskCode: 'SP-999',
            title: 'Verify Model Layer CRUD',
            description: 'Temporary smoke test record.',
            status: 'PENDING',
            priority: 'HIGH',
            dueDate: '2026-12-20',
            ownerName: 'Simeon Obianwa'
        });

        if (!validation.isValid) {
            throw new Error(`Validation failed: ${validation.errors.join(' ')}`);
        }

        const created = await createTask(validation.data);
        console.log('   Created:', created.taskCode, created.id);

        console.log('2. Updating task details & status...');
        await updateTask(created.id, {
            ...validation.data,
            title: 'Verify Model Layer CRUD (Updated)'
        });
        await updateTaskStatus(created.id, 'COMPLETED');

        console.log('3. Reading task with child notification_logs...');
        const fetched = await getTaskById(created.id);
        console.log(
            `   Fetched: ${fetched.taskCode} | Status: ${fetched.status} | Logs: ${fetched.logs.length}`
        );

        console.log('4. Computing analytics...');
        const allTasks = await getAllTasks();
        console.log('   Analytics:', calculateAnalytics(allTasks));

        console.log('5. Deleting temporary task (testing ON DELETE CASCADE)...');
        const deleted = await deleteTask(created.id);
        const afterDelete = await getTaskById(created.id);
        console.log('   Deleted:', deleted.taskCode, '| Exists after delete:', Boolean(afterDelete));

        console.log('\nCheckpoint 2 CRUD smoke test passed.');
    } catch (error) {
        console.error('Checkpoint 2 test failed:', error.message);
        process.exitCode = 1;
    } finally {
        await pool.end();
    }
}

runModelCrudTest();