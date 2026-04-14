# Village Geodata SaaS Platform

A production-grade Software-as-a-Service (SaaS) platform that provides a comprehensive REST API for India's complete village-level geographical data. Designed for B2B clients needing reliable, standardized address data for drop-down menus and form autocomplete functionality.

## Tech Stack

- **Backend Runtime**: Node.js + Express.js - High throughput for I/O-bound API operations
- **Database**: NeonDB (PostgreSQL) - Serverless PostgreSQL with automatic scaling
- **ORM**: Prisma - Type-safe database queries, schema migrations
- **Frontend Framework**: React.js + Vite - Fast development, excellent ecosystem
- **Charting Library**: Recharts - React-native, declarative, customizable
- **Caching Layer**: Redis (Upstash) - Global edge caching, low latency
- **Rate Limiting**: express-rate-limit + Redis - Distributed rate limiting across regions
- **Authentication**: JWT + bcrypt - Stateless, secure, scalable
- **Hosting Platform**: Vercel - Automatic deployments, edge network, serverless functions

## Features

- User authentication and authorization
- Hierarchical geographical data (State -> District -> Village)
- Search and autocomplete functionality
- Rate limiting and caching
- Dashboard with usage analytics
- RESTful API endpoints

## Setup

### Backend

1. Navigate to `backend` directory
2. Install dependencies: `npm install`
3. Set up environment variables in `.env`
4. Run Prisma migrations: `npm run prisma:migrate`
5. Generate Prisma client: `npm run prisma:generate`
6. Start development server: `npm run dev`

### Frontend

1. Navigate to `frontend` directory
2. Install dependencies: `npm install`
3. Start development server: `npm run dev`

## API Endpoints

- `POST /auth/register` - Register a new user
- `POST /auth/login` - Login user
- `GET /api/states` - Get all states
- `GET /api/districts/:stateId` - Get districts by state
- `GET /api/villages/:districtId` - Get villages by district
- `GET /api/search?q=query` - Search villages

## Deployment

Deploy backend and frontend separately on Vercel.

For database, use NeonDB connection string.

For Redis, use Upstash URL.