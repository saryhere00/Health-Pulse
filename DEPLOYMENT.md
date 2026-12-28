# Deploy HealthPulse from GitHub

1. Extract the release ZIP. Upload the contents to a GitHub repository with netlify.toml and Dockerfile at its root. Include the two hidden ignore files. Keep your local environment file private.
2. Create a Docker web service from the same repository on a Python-capable host. Give the container a writable persistent volume, for example at /data. Set HEALTHPULSE_DB_PATH=/data/predictions.db and HEALTHPULSE_UPLOAD_DIR=/data/uploads. Use one service instance with this SQLite database.
3. Set SECRET_KEY to a long random private value on the backend. Set HEALTHPULSE_ENV=production and HEALTHPULSE_SECURE_COOKIES=1. For AI features configure your provider on the backend (for Gemini, GEMINI_API_KEY and an available GEMINI_MODEL). Deploy the backend. Check its /api/health response and loaded models.
4. Import the same GitHub repository into Netlify. Set BACKEND_URL to the HTTPS origin of the running Flask service. The checked-in Netlify config builds with Node and publishes dist. Set HEALTHPULSE_FRONTEND_ORIGIN on the backend to your exact public Netlify origin, including https://, and restart the backend. Update this setting when switching to a custom domain.
5. Open /login on the Netlify site. Register a new test account, run a screening, reload its history, and sign out. The release starts with an empty database. The dashboard entry and API use same-origin Netlify proxy routes to preserve Flask sessions.

## Local development

With Python 3.12, install requirements.txt in a virtual environment and run python app.py. Open http://127.0.0.1:5000. For a frontend build set BACKEND_URL before running node build-netlify.mjs. Use the same revision on both hosts.
## Assessment history and password recovery

Set HEALTHPULSE_ACCOUNT_HISTORY=1 on the backend to enable signed-in account history on a public deployment. Older browser history without an account identifier stays unassigned. The dashboard stores new browser entries under the signed-in account.

To enable emailed password reset codes, configure SMTP_HOST, SMTP_FROM, and a STARTTLS-capable SMTP port (default 587) on the backend. Set SMTP_USER and SMTP_PASSWORD if the mail server requires authentication. Without mail configuration, the reset form explains that email delivery is unavailable.
