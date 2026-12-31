# Nova Mart AuditTrail

**Beyond Auditing... Towards Accountability**

A role-based audit management system that tracks every issue from audit to finding, corrective action and approval.

## Roles
| Role | Main tasks |
|---|---|
| Admin | Manages branches, approves users, creates audits, views activity logs |
| Auditor | Runs checklists, records findings, assigns actions, reviews evidence |
| Branch Manager | Submits corrective actions with evidence, completes compliance checks |

## Features
- Email and Google sign-in with admin approval
- Forgot and change password
- Audits, findings, risks, corrective actions and compliance tracking
- Evidence upload
- Real-time updates and email notifications
- Search and sorting in tables, and policy search
- Dashboard charts and calendar
- PDF and CSV export
- Activity logs, light and dark themes

## Tech Stack
**Frontend:** React, Vite, Tailwind CSS, React Router, Axios, GSAP, jsPDF, React Hot Toast
**Backend:** Node.js, Express, MongoDB, Mongoose, Socket.IO
**Security and services:** JWT in HTTP-only cookies, bcrypt, Google OAuth, Cloudinary, Multer, Nodemailer

## Setup
Requirements: Node.js, MongoDB, and Google, Cloudinary and Gmail App Password credentials.

### Backend
```bash
cd backend
npm install
npm run dev
```
`backend/.env`:
```env
PORT=5000
MONGO_URI=
JWT_SECRET=
CLIENT_URL=http://localhost:5173
ADMIN_EMAIL=
ADMIN_PASSWORD=
GOOGLE_CLIENT_ID=
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
MAIL_USER=
MAIL_PASS=
```

### Frontend
```bash
cd frontend
npm install
npm run dev
```
`frontend/.env`:
```env
VITE_GOOGLE_CLIENT_ID=
```
Open http://localhost:5173

## Demo Logins
| Role | Email | Password |
|---|---|---|
| Admin | admin@novamart.com | NOVAmart123! |
| Auditor | auditor1@novamart.com | Auditor123 |
| Manager | karachi.manager@novamart.com | Manager123 |