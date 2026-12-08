# Study Planner

Live Web Application: https://study-planner-2qmo.onrender.com

# Overview
As a software engineer, my goal for this project is to build a production-ready, full-stack Study Planner application iteratively across three sprints—progressing from core JavaScript architecture to a live server-rendered web application and, ultimately, cloud database persistence.

## Sprint 1 — Core JavaScript Logic Module (Completed)
The foundation of the application is a modular backend engine built with Node.js and ES Modules. It features an encapsulated `TaskPlanner` class that manages study tasks, validates inputs, performs updates with native ES6 array methods, and enforces structural immutability through recursive freezing (`deepFreeze`). It integrates the `uuid` npm package for collision-proof system identifiers and implements defensive exception handling.

## Sprint 2 — Dynamic Express & EJS Web Application (Completed)
Sprint 2 connects the Sprint 1 `TaskPlanner` module to a full multi-page web application using Express and EJS templates, deployed as a live Web Service on Render. Key capabilities include:

**Dynamic Home Landing Page (`/`):** Server-rendered overview displaying live workspace metrics (Total, Active, Completed, and Overdue tasks) pulled directly from the active `TaskPlanner` session.
**Interactive Task Dashboard (`/dashboard`):** Create study tasks with custom or auto-generated Task IDs (e.g., `SP-103`), priority levels, due dates, and Task Owner contact details (Name, Email, Mobile); filter tasks by status; trigger real-time validation error banners; and flag overdue items automatically.
**Task Detail & Status Notification Audit Log (`/tasks/:id`):** Dedicated view for each task displaying full metadata, owner contact records, inline status updates, and a timestamped **Status Notification History** logged both in the UI and server console on every status change.
**Task Analytics (`/analytics`):** Live progress reporting featuring an overall completion bar, status distribution counters, and an **Overdue Attention Required** action list.
**Production Frontend Standards:** Mobile-first responsive CSS architected with centralized design tokens (`:root`), a cohesive green and earth-tone palette, custom brand-matched SVG header logo, WCAG 2.1 AA `:focus-visible` keyboard navigation, reduced-motion support, and a sticky footer with social links.

## Sprint 3 — Cloud Database Integration (PostgreSQL) (Completed)
Sprint 3 replaces the in-memory `TaskPlanner` session store with persistent cloud PostgreSQL storage hosted on Render, ensuring all study tasks and notification audit histories survive server restarts and Render free-tier spin-downs. Key capabilities include:

**Cloud Database Provisioning (Render PostgreSQL):** Provisioned a managed PostgreSQL database on Render in the same region (`Oregon — US West`) as the Web Service, connecting via Render's private **Internal Database URL** in production and the **External Database URL** during local development.
**Relational Schema, Seed & Smoke Test Scripts (`setup.sql`, `scripts/init-db.js`, `scripts/test-model.js`):** Defined normalized relational tables for `tasks` (UUID primary key, unique `task_code`, title, description, validated status and priority `CHECK` constraints, due date, owner contact details, and timestamps) and `notification_logs` (linked via foreign key with `ON DELETE CASCADE` and automatic timestamps). Automated database initialization through `scripts/init-db.js` and verified live CRUD and cascading deletes with `scripts/test-model.js`.
**Secure Database Connectivity & Transactions (`src/models/db.js`, `src/models/taskModel.js`):** Connected Express to PostgreSQL using a `pg` (`node-postgres`) connection pool with TLS/SSL support, managing `DATABASE_URL` via a Git-ignored `.env` file (`dotenv`) locally and Render Environment Variables in production. All queries use parameterized placeholders (`$1, $2, ...`) to prevent SQL injection, wrap multi-step task mutations and notification inserts in `BEGIN`/`COMMIT`/`ROLLBACK` transactions, and auto-generate sequential `SP-XXX` Task IDs directly from PostgreSQL.
**Full Persistent CRUD & MVC Architecture Refactor:** Separated routing, request handling, data access, and utility helpers out of `src/server.js` into dedicated `src/routes/taskRoutes.js`, `src/controllers/taskController.js`, `src/models/taskModel.js`, `src/models/db.js`, and `src/utils/helpers.js` modules. Upgraded all routes to asynchronous PostgreSQL operations and added full **Edit Task Details** (`POST /tasks/:id/edit`) and confirmed **Delete Study Task** (`POST /tasks/:id/delete`) controls to `views/task-detail.ejs`.
**Interactive Home Workspace Snapshot (`views/home.ejs`, `public/js/homeSnapshot.js`, `public/css/snapshot.css`):** Upgraded the Home page **Live Workspace Snapshot** metric cards (**Total Tasks**, **Active Tasks**, **Completed**, and **Overdue**) into accessible interactive buttons that expand inline without a page reload to display matching PostgreSQL tasks, priority/status badges, owner contact info, due dates, and direct links to each task detail view.

### Software Demo Videos
Sprint 1 Demo (Core JS Module): https://www.loom.com/share/3b1a4d2af66d48cabb34b448aeb853b6
Sprint 2 Demo (Live Web Application): https://www.loom.com/share/5cfccd6cec884b7e99669eea6331465d
Sprint 3 Demo (Cloud PostgreSQL & Full CRUD): https://www.loom.com/share/6b22aff553804c9abdd178ef915e6e7f

# Development Environment
**Runtime & Language:** Node.js (v18+ with ES Modules enabled via `"type": "module"` in `package.json`) and Vanilla JavaScript (ES2022+, featuring `async`/`await`, ES Modules, private class fields `#`, arrow functions, and `Intl` APIs)
**Backend Framework & Templating:** Express.js (MVC architecture: Routes, Controllers, Models) and EJS (Embedded JavaScript Templates)
**Database & Persistence:** Managed PostgreSQL on Render (`tasks` and `notification_logs` relational schema with `ON DELETE CASCADE`, parameterized SQL queries, and `pg` connection pooling)
**Frontend & Styling:** Semantic HTML5, CSS3 (centralized `:root` design tokens, CSS Grid, Flexbox, responsive breakpoints, WCAG 2.1 AA `:focus-visible` states, modular `styles.css` and `snapshot.css`), vanilla JavaScript ES Modules (`public/js/homeSnapshot.js`), and custom SVG graphics
**Packages & Libraries:** `express`, `ejs`, `pg` (`node-postgres`), `dotenv`, and `uuid` (collision-proof task identifiers)
**Cloud Hosting & Deployment:** Render Web Service (`npm install` / `npm start`) connected to Render PostgreSQL via private Internal Database URL, with continuous auto-deployment from the GitHub `main` branch
**IDE, Terminal & Version Control:** Visual Studio Code (Windows 11), integrated PowerShell terminal, Git, and GitHub

# Project Structure
study-planner/
├── public/
│   ├── css/
│   │   ├── styles.css
│   │   └── snapshot.css
│   ├── images/
│   │   └── study-icon.svg
│   └── js/
│       └── homeSnapshot.js
├── scripts/
│   ├── init-db.js
│   └── test-model.js
├── src/
│   ├── controllers/
│   │   └── taskController.js
│   ├── models/
│   │   ├── constants.js
│   │   ├── db.js
│   │   └── taskModel.js
│   ├── routes/
│   │   └── taskRoutes.js
│   ├── utils/
│   │   └── helpers.js
│   └── server.js
├── views/
│   ├── partials/
│   │   ├── footer.ejs
│   │   └── header.ejs
│   ├── analytics.ejs
│   ├── home.ejs
│   ├── index.ejs
│   └── task-detail.ejs
├── .gitignore
├── package.json
├── README.md
└── setup.sql

# Useful Websites
MDN Web Docs — JavaScript Classes, Modules & CSS (https://developer.mozilla.org/)
Node.js Documentation (https://nodejs.org/en/docs)
Express.js Documentation (https://expressjs.com/)
EJS — Embedded JavaScript Templating (https://ejs.co/)
npm Registry `uuid` package (https://www.npmjs.com/package/uuid)
npm Registry `dotenv` package (https://www.npmjs.com/package/dotenv)
Render Documentation — Web Services & PostgreSQL (https://render.com/docs)
PostgreSQL Official Documentation (https://www.postgresql.org/docs/)
node-postgres (`pg`) Documentation (https://node-postgres.com/)

# Future Work
**User Authentication & Role-Based Workspaces:** Add user registration, session-based login, and per-user study boards so multiple learners can manage isolated task lists securely.
**Live Email & SMS Dispatch:** Integrate a transactional messaging provider (such as SendGrid or Twilio) so owner notifications are delivered externally in addition to being stored in notification_logs.
**Search, Sorting & Export:** Add keyword search, due-date/priority sorting on `/dashboard`, and CSV export of study tasks and audit logs.
**Automated Integration Tests:** Expand scripts/test-model.js into a full automated test suite covering Express routes, validation rules, and PostgreSQL edge cases.