# VERA

Female-focused ride-hailing website - final-year BSc IT project.
Spring Boot + JWT + MySQL backend, plain HTML/CSS/JavaScript frontend (Leaflet / OpenStreetMap maps).

**Live site:** https://vera-frontend-eta.vercel.app (frontend on Vercel, API and MySQL on Railway - see `DEPLOYMENT.md`).

```
backend/    Spring Boot API         -> backend/README.md   (setup, secrets, rules, endpoints)
frontend/   HTML/CSS/JS pages       -> open with VS Code Live Server on port 5500
database/   MySQL schema + scripts  -> database/README.md  (which script to run, in what order; backup.bat / restore.bat)
components/ legacy shared HTML fragments (not used by the current pages)
```

Quick start: create the `vera` database (`database/README.md`) → create
`backend/src/main/resources/application-local.properties` from the `.example` file
(`backend/README.md`) → run `UserManagementApplication` → Go Live on `frontend/index.html`.

**No real secrets belong in this repository.** Local credentials live only in the git-ignored
`application-local.properties`; uploaded ID photos live only in the git-ignored `backend/uploads/`.
