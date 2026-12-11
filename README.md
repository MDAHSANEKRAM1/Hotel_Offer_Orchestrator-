# How to run Hotel Offer Orchestrator


## Option 1: Docker (easiest)

You need Docker Desktop, or Docker with Compose v2.


docker compose up --build -d


To stop it:


docker compose down


## Option 2: Without Docker

You need Node.js 20.12 or later, Redis and the [Temporal CLI](https://docs.temporal.io/cli). On Windows, Redis is easiest to run inside WSL.

Install once:


npm ci
cp .env.example .env


Then open four terminals in the project folder, one for each command:

redis-server                 # 1. Redis
temporal server start-dev    # 2. Temporal
npm run dev:api              # 3. API
npm run dev:worker           # 4. Worker (required for searches)
```

If Redis is already running, skip terminal 1.

## Check that it works

Open these in a browser:

- Health: http://localhost:3000/health
- Search: http://localhost:3000/api/hotels?city=delhi
- Price filter: http://localhost:3000/api/hotels?city=delhi&minPrice=5000&maxPrice=6000
- Temporal dashboard: http://localhost:8233

## Run the tests


npm test
npx newman@6 run postman/hotel-offer-orchestrator.postman_collection.json


The second command needs the app to be running.

## Common problems

| Problem | Fix |

| Search returns 503 | Check that Temporal and the worker are running |
| Port 3000 already in use | Docker: change `API_PORT` in `.env`. Without Docker: change `PORT` |
| Redis connection error | Start Redis, or check `REDIS_URL` |
| Docker errors | Run `docker compose logs api worker temporal` |

The Docker setup and a real Temporal server haven't been tested yet, so if either fails, send me the error message.
