# Advanced-LP

## Running with Docker Compose

1. (Optional) Copy `.env.docker.example` to `.env` and customize values such as `SECRET_KEY` and `POSTGRES_PASSWORD`:

   ```bash
   cp .env.docker.example .env
   ```

2. Build and start PostgreSQL, the Django backend, and the Next.js frontend:

   ```bash
   docker compose up --build
   ```

   - Frontend: http://localhost:3000
   - Backend API & Swagger docs: http://localhost:8000/api/docs/

3. Create a superuser (in a separate terminal while containers are running):

   ```bash
   docker compose exec backend python manage.py createsuperuser
   ```

4. Stop services:

   ```bash
   docker compose down
   ```
