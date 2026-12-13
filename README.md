<<<<<<< HEAD
# Portal Usul Satyalancana Karya Satya 2026

The frontend is a modern React application powered by Vite, featuring live forms, real-time draft autosaving, official DRH DOCX document preview & generation, and an administrative review dashboard. The backend is an Express 5 API with server-side roles, validation, audit logging, rate limiting, DRH DOCX generation, and MongoDB persistence.

## Run locally

### 1. Start MongoDB & Backend API (port 3000)

Ensure your MongoDB instance is running (locally on `mongodb://127.0.0.1:27017` or via MongoDB Atlas). Uploaded attachments are stored in `backend/uploads/` and are excluded from Git.

```powershell
cd backend
npm.cmd install
npm.cmd start
```

Configure `backend/.env` with your custom connection string if needed:
```env
MONGODB_URI=mongodb://127.0.0.1:27017/satyalancana
MONGODB_DB_NAME=satyalancana
```

### 2. Start the React Frontend (port 8000)

In another terminal:

```powershell
cd frontend
npm.cmd install
npm.cmd run dev
```

Open `http://localhost:8000/`. The Vite dev server proxies `/api` directly to `http://localhost:3000`. The login screen allows selecting either the **Pengaju** (applicant) or **Admin** role. The server establishes the session via an HTTP-only JWT cookie and strictly enforces role-based access control. Set a long random `JWT_SECRET` and `FRONTEND_ORIGIN` to the exact HTTPS frontend origin in production.

## API

- `POST /api/auth/login`, `POST /api/auth/logout`
- `GET /api/me`
- `GET|PUT|DELETE /api/submissions/me`
- `POST /api/submissions/me/files/:field` (Pengaju uploads PDF/JPG/PNG, maximum 10 MB)
- `GET /api/submissions` (admin only; enforced by the server)
- `GET /api/submissions/:submissionId/files/:field` (admin or owning Pengaju views an uploaded file)
- `POST /api/documents/drh` (server-generated `.docx` document)
- `GET /healthz`

Submission data and file metadata are stored in the MongoDB `submissions` collection, with audit trails stored in `audit_log`, and user profiles in `users`. Binary attachments are stored on the backend filesystem in `backend/uploads/`. Polling runs every five seconds on the admin review panel.

Important behavior: a single pengaju may retain multiple distinct submission records in `submissions`, but the `GET /api/submissions/me` and `PUT /api/submissions/me` APIs operate on the latest submission for that user. Older records remain available in the admin list and can be reviewed without overwriting each other.

## Tests

```powershell
cd backend
npm.cmd test
```

The test suite validates:
- Pengaju sessions receive `403` from `GET /api/submissions`
- Admin can list submissions and Pengaju can save a valid draft
- One pengaju can create multiple submission records without overwriting earlier entries
- Complete DRH payload submission validation
- Binary `.docx` generation
- Healthcheck reporting MongoDB status

## Deployment

1. Run `backend/` on an approved Node environment with network access to the MongoDB instance.
2. Build `frontend/` (`npm.cmd run build`) and serve static production assets.
3. Set `NODE_ENV=production`, `JWT_SECRET`, `FRONTEND_ORIGIN`, and `MONGODB_URI`.
4. Configure backups for the MongoDB database and monitor `/healthz`.
=======
# WEB-PROTO-SKY-
>>>>>>> f6ba8ccfdc20adc5fdd6da0347066668e22268c9
