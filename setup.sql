-- Study Planner — Sprint 3 PostgreSQL Schema & Seed Data (Render PostgreSQL)

CREATE TABLE IF NOT EXISTS tasks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    task_code VARCHAR(20) UNIQUE NOT NULL,
    title VARCHAR(150) NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING'
        CHECK (status IN ('PENDING', 'IN_PROGRESS', 'COMPLETED')),
    priority VARCHAR(10) NOT NULL DEFAULT 'MEDIUM'
        CHECK (priority IN ('LOW', 'MEDIUM', 'HIGH')),
    due_date DATE NULL,
    owner_name VARCHAR(100) NOT NULL DEFAULT '',
    owner_email VARCHAR(150) NOT NULL DEFAULT '',
    owner_phone VARCHAR(30) NOT NULL DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS notification_logs (
    id SERIAL PRIMARY KEY,
    task_id UUID NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
    message TEXT NOT NULL,
    logged_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_tasks_status ON tasks(status);
CREATE INDEX IF NOT EXISTS idx_tasks_due_date ON tasks(due_date);
CREATE INDEX IF NOT EXISTS idx_notification_logs_task_id ON notification_logs(task_id);

INSERT INTO tasks (
    task_code, title, description, status, priority, due_date,
    owner_name, owner_email, owner_phone
)
VALUES
    (
        'SP-101',
        'Design PostgreSQL Relational Schema',
        'Create tasks and notification_logs tables with foreign key constraints on Render PostgreSQL.',
        'IN_PROGRESS',
        'HIGH',
        CURRENT_DATE + INTERVAL '3 days',
        'Simeon Obianwa',
        'simeon@example.com',
        '+234-800-000-0101'
    ),
    (
        'SP-102',
        'Refactor Express App to MVC Architecture',
        'Separate database models, async controllers, and route definitions.',
        'PENDING',
        'MEDIUM',
        CURRENT_DATE + INTERVAL '7 days',
        'Simeon Obianwa',
        'simeon@example.com',
        '+234-800-000-0102'
    )
ON CONFLICT (task_code) DO NOTHING;

INSERT INTO notification_logs (task_id, message)
SELECT t.id, 'Task initialized in Render PostgreSQL database (' || t.task_code || ').'
FROM tasks t
WHERE t.task_code IN ('SP-101', 'SP-102')
  AND NOT EXISTS (
      SELECT 1 FROM notification_logs nl WHERE nl.task_id = t.id
  );