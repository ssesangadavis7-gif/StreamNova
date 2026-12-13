# Deploying StreamNova

Order: 1) database + backend, 2) website, 3) admin and streams, 4) Android app.

## 1. Backend + database (Render example)
1. Push this repo to GitHub.
2. On render.com: New → Blueprint → pick the repo. It reads `render.yaml` and creates the API and a PostgreSQL database.
3. When asked, leave `CORS_ORIGIN` empty for now (you fill it in step 2) and paste your `API_SPORTS_KEY` if you have one.
4. After it deploys, open `https://YOUR-API.onrender.com/api/health`. It should show `{"ok":true,"store":"postgres"}`.
5. In the service's Environment tab, copy the generated `ADMIN_KEY` (this is your admin password).
Railway, Fly.io or any Node host work too: root folder `backend`, start command `npm start`, and the variables in `backend/.env.example`.

## 2. Website (Netlify or Vercel)
1. New site from Git → pick the repo.
2. Base directory `web`, build command `npm run build`, publish directory `dist`.
3. Environment variables: `VITE_API=https://YOUR-API.onrender.com` and `VITE_CONTACT_EMAIL=your real email`.
4. Deploy. Then go back to the backend and set `CORS_ORIGIN` to your website address (for example `https://streamnova.netlify.app`) and redeploy the backend.

## 3. Admin and streams
Open `https://YOUR-API.onrender.com/admin.html`, enter the admin key, and add matches, paste licensed stream links, or import a playlist. Only use streams you have rights to.

## 4. Android app
    cd mobile
    flutter create . --platforms=android --org com.streamnova
    flutter build apk --release --dart-define=API=https://YOUR-API.onrender.com
The APK is in `build/app/outputs/flutter-apk/`. For Google Play you need a developer account and a signed app bundle (`flutter build appbundle`).

## Checklist before going public
- Strong `ADMIN_KEY` and `JWT_SECRET` (the server refuses to start in production without them).
- `CORS_ORIGIN` set to your website only.
- Real contact email, and Terms/Privacy reviewed by a lawyer.
- Free hosting plans sleep when idle and may limit or expire databases: check the host's current terms, and upgrade for real users.
- Back up the database.
