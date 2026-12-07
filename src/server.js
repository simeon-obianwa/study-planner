import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';

import { TaskStatus, PriorityLevel } from './models/constants.js';
import { formatDate, isOverdue } from './utils/helpers.js';
import taskRoutes from './routes/taskRoutes.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

// View engine and static asset configuration
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, '..', 'views'));
app.use(express.static(path.join(__dirname, '..', 'public')));
app.use(express.urlencoded({ extended: true }));

// Global template helpers to prevent missing-variable crashes in EJS views
app.use((req, res, next) => {
    res.locals.TaskStatus = TaskStatus;
    res.locals.PriorityLevel = PriorityLevel;
    res.locals.formatDate = formatDate;
    res.locals.isOverdue = isOverdue;
    res.locals.errorMessage = null;
    res.locals.noticeMessage = null;
    next();
});

// Mount MVC routes
app.use('/', taskRoutes);

// 404 catch-all handler for unmatched routes
app.use((req, res) => {
    res.status(404).send(
        '<h1>404 - Page Not Found</h1><p><a href="/">Return to Study Planner Home</a></p>'
    );
});

// Global error-handling middleware
app.use((err, req, res, next) => {
    console.error('Server Error:', err.stack);
    res.status(500).send('Something went wrong on the Study Planner server.');
});

app.listen(PORT, () => {
    console.log(`Study Planner server running at http://localhost:${PORT}`);
});