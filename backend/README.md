## Development and Production Instructions

### Development

- Frontend (Vite with React + Tailwind):
  - `cd frontend && npm run dev`
  - Serves at `http://localhost:8080`

- Backend (Django API):
  - `cd backend && source .venv/bin/activate && python manage.py runserver`
  - Serves at `http://localhost:8000`
  - API available at `http://localhost:8000/api/...`

### Production

1. Build frontend:
   - `cd frontend && npm run build`
   - Output goes to `../backend/static/frontend/`

2. Serve via Django:
   - `cd backend && source .venv/bin/activate && python manage.py collectstatic --noinput`
   - `python manage.py runserver` (for local) or deploy via WSGI/ASGI.

Root URL `/` serves `index.html` from `static/frontend/`. Static files are served by WhiteNoise in production.

