# VERA - deployment settings (Railway backend + Vercel frontend)

Status: **deployed.** Frontend: https://vera-frontend-eta.vercel.app (Vercel, built from the `deploy-prep` branch). Backend API: https://vera-production-a7b1.up.railway.app (Railway), with a Railway MySQL database.

## Backend on Railway
Service settings: Root Directory = `backend`. Java 21 (set in pom.xml).
If Railway does not pick a start command by itself, use: `java -jar target/user-management-0.0.1-SNAPSHOT.jar`
and build command: `./mvnw -DskipTests package`.

Environment variables (you supply the values; never put them in Git):

| Name | Value / format |
|---|---|
| `DB_URL` | `jdbc:mysql://<MYSQLHOST>:<MYSQLPORT>/<MYSQLDATABASE>` using the values from your Railway MySQL service |
| `DB_USERNAME` | the MySQL user shown by Railway |
| `DB_PASSWORD` | the MySQL password shown by Railway |
| `JWT_SECRET` | NEW random string, at least 32 characters (`openssl rand -base64 48`) |
| `VERA_CORS_ORIGINS` | your exact Vercel address, e.g. `https://your-site.vercel.app` (no trailing slash; comma-separate several) |
| `VERA_UPLOAD_DIR` | `/data/uploads` (must be inside the Railway Volume mount path) |

`PORT` is set by Railway automatically. Railway's own `MYSQLHOST/MYSQLPORT/MYSQLDATABASE/MYSQLUSER/MYSQLPASSWORD`
are also understood if you reference them in the service variables, so `DB_*` can be left out in that case.

ID/selfie photos: add a Railway Volume to the backend service, mount path `/data`. Without a volume the photos
are lost on every redeploy. Photos are never public: they are only returned by the logged-in endpoint
`GET /api/users/{id}/verification/{id-document|selfie}`.

## Frontend on Vercel
Root Directory = `frontend`, Framework Preset = Other, no build command, no output directory.
Put the Railway backend address (https://..., no trailing slash) in `frontend/config.js` (`API_BASE_URL`), commit, redeploy.

## Local development (unchanged)
Backend: copy `application-local.properties.example` to `application-local.properties` and fill in your own values.
Frontend: open with Live Server (port 5500); `config.js` points at http://localhost:8080.
