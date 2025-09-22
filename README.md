## finalHeatMap Monorepo

### Structure

- `frontend/`: React + Vite + Tailwind app
- `backend/`: Django project serving API and built frontend

### Development

- Frontend dev server:
  - `cd frontend && npm run dev`
  - Opens at `http://localhost:8080`

- Backend API:
  - `cd backend && python -m venv .venv && source .venv/bin/activate && pip install -r requirements.txt`
  - `python manage.py migrate`
  - `python manage.py runserver`
  - API at `http://localhost:8000/api/...`

### Production

1. Build frontend:
   - `cd frontend && npm run build`
   - Built files go to `../backend/static/frontend/`

2. Serve via Django:
   - `cd backend && source .venv/bin/activate && python manage.py collectstatic --noinput`
   - `python manage.py runserver` (local) or deploy with a proper WSGI/ASGI server.

Root `/` serves `index.html` from `backend/static/frontend/`. Django also serves the API at `/api/hello/`.

