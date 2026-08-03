# FlowTrack PMS

FlowTrack is a full-stack project management system for coordinating projects, sprints, tasks, bugs, users, notifications, and reports through role-based dashboards.

## Main features

- Role-based dashboards for admins, project managers, developers, QA, and business users
- Project, sprint, task, and bug tracking
- User approval and role management
- Real-time and persisted notifications
- Task filters, overdue tracking, comments, imports, and exports
- Reports and audit visibility
- Microsoft authentication and Azure Blob Storage integration

## Technology

- Frontend: React, Vite, Tailwind CSS, Redux Toolkit, Axios, and Socket.IO
- Backend: Node.js, Express, MongoDB/Mongoose, JWT, and Socket.IO

## Getting started

1. Run `npm install` in the repository root.
2. Run `npm install` in `client`.
3. Configure the root `.env` file for your environment.
4. Start the API with `npm run server`.
5. Start the frontend from `client` with `npm run dev`.

## Commands

- Root: `npm run server`
- Client: `npm run dev`, `npm run build`, or `npm run lint`
