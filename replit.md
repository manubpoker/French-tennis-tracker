# French Tennis Tracker

## Overview
An iOS app that tracks the performance, statistics, past results, live and future matches of active French tennis players in the ATP top 200. The app uses AI (GPT-5) with web search to collect real-time tennis data, which is persisted in PostgreSQL and served to clients via a REST API with WebSocket real-time updates.

## Current State
- **Status**: MVP Complete with Database-backed Architecture
- **Last Updated**: January 2026

## Architecture

### Data Flow
1. **Background Sync Service** runs every 15 minutes, fetching live data from AI web search
2. **Data persisted to PostgreSQL** with upsert semantics (idempotent updates)
3. **WebSocket notifications** broadcast to connected clients when data updates
4. **Clients read from our backend only** - no direct third-party API calls from client

### Data Refresh Model
- **Live Data**: 15-minute automated refresh cycle
- **Player Images**: One-time ingestion, stored locally
- **Historical Stats**: One-time deep pull per player with version control

### Database Schema
- `players` - Player profiles and basic info
- `player_statistics` - YTD and career statistics
- `matches` - Live, upcoming, and completed matches
- `sync_metadata` - Sync status, version, timestamps
- `image_assets` - Downloaded player images metadata

### Frontend (Expo React Native)
- **Framework**: Expo with React Native
- **Navigation**: React Navigation with bottom tabs (Players, Live, Schedule, Profile)
- **State Management**: TanStack Query for data fetching
- **Real-time Sync**: WebSocket connection for live updates
- **Design**: iOS 26 liquid glass inspired with French tricolor accents

### Backend (Express.js)
- **Framework**: Express.js with TypeScript
- **Database**: PostgreSQL with Drizzle ORM
- **Data Source**: OpenAI GPT-5 Responses API with web_search tool
- **Real-time**: WebSocket server for push notifications
- **Background Jobs**: 15-minute interval sync service

### Key Files
- `client/` - React Native frontend
  - `screens/` - All screen components
  - `components/` - Reusable UI components
  - `navigation/` - Navigation configuration
  - `hooks/useDataSync.ts` - WebSocket sync hook
  - `constants/theme.ts` - Design tokens and colors
- `server/` - Express backend
  - `routes.ts` - API endpoints + WebSocket setup
  - `sync-service.ts` - Background sync job
  - `data-service.ts` - Database operations
  - `image-service.ts` - Player image ingestion
  - `historical-stats-service.ts` - Deep stats fetching
  - `db.ts` - Database connection
- `shared/` - Shared code
  - `schema.ts` - Drizzle database schema
  - `types/tennis.ts` - TypeScript types

## API Endpoints
- `GET /api/players` - List all French players in ATP top 200
- `GET /api/players/:id` - Get player details
- `GET /api/matches/live` - Get live matches
- `GET /api/matches/upcoming` - Get upcoming matches
- `GET /api/matches/:id` - Get match details
- `POST /api/refresh` - Force data refresh
- `GET /api/status` - Sync status and version
- `GET /api/version` - Current data version
- `WS /ws` - WebSocket for real-time updates

## Environment Variables
- `DATABASE_URL` - PostgreSQL connection string
- `AI_INTEGRATIONS_OPENAI_API_KEY` - OpenAI API key (via Replit AI Integrations)
- `AI_INTEGRATIONS_OPENAI_BASE_URL` - OpenAI base URL

## User Preferences
- None recorded yet

## Recent Changes
- Refactored to database-backed architecture
- Added PostgreSQL persistence with Drizzle ORM
- Implemented 15-minute background sync service
- Added WebSocket for real-time client notifications
- Created player image ingestion pipeline
- Added historical stats one-time deep ingestion
- Updated client to use useDataSync hook for real-time updates
