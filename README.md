# Image Processing Web

Tech stack: **Hono, React, Typescript**

## Project Structure

```
backend/
  src/
    index.ts
    worker.ts
    database/
    routes/
    controllers/
    services/
    repositories/
    types/
    lib/

frontend/
  src/
    main.tsx
    App.tsx
    index.css
    routes.tsx
    pages/
    components/
    services/
    repositories/
    types/
    utils/
```

## How to start project using Docker

1. Run using **_docker-compose up --build_** or **_docker compose up --build_**

```bash
docker-compose up --build
```

![Start project using Docker](docker-compose.png)
or

```bash
docker compose up --build
```

2. **Wait until the project is started successfully.**

![Project is running](running.png)

3. I set the default port for the project is **8082 for the frontend** and **3002 for the backend**. In case your port is use, you can change the port in the `compose.yaml` file.

4. **Open browser and open the url :**

- [http://localhost:8082](http://localhost:8082)

## Tests

```bash
cd backend && npm test
```

## Architecture

1. Queue mechanism using polling Database
2. Background process (Worker) running on different docker service but share the same database and the same codebase (inside ([`backend/`](backend)) folder)
3. Handling worker crash and stale job using try catch and update the job status to pending.
4. Frontend polling strategy using exponential backoff.