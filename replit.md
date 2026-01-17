# French Tennis Tracker

## Overview
An iOS app that tracks the performance, statistics, past results, live and future matches of active French tennis players in the ATP top 200. The app uses AI (GPT-5) with web search to collect real-time tennis data, which is persisted in PostgreSQL and served to clients via a REST API with WebSocket real-time updates.

## Current State
- **Status**: MVP Complete with Database-backed Architecture
- **Last Updated**: January 17, 2026

## Architecture

### Data Flow
1. **Background Sync Service** runs every 24 hours, fetching live data from AI web search
2. **All AI queries include current date** for accurate, time-aware data retrieval
3. **Data persisted to PostgreSQL** with upsert semantics (idempotent updates)
4. **WebSocket notifications** broadcast to connected clients when data updates
5. **Clients read from our backend only** - no direct third-party API calls from client

### Data Refresh Model
- **Live Data**: 24-hour automated refresh cycle
- **Player Images**: One-time ingestion, stored locally
- **Historical Stats**: One-time deep pull per player with version control (includes 2025 season stats)
- **Articles**: Sports news articles fetched with each match from reputable sources

### Database Schema
- `players` - Player profiles and basic info
- `player_statistics` - YTD (2025 season) and career statistics
- `matches` - Live, upcoming, and completed matches with articles
- `sync_metadata` - Sync status, version, timestamps
- `image_assets` - Downloaded player images metadata

### Frontend (Expo React Native)
- **Framework**: Expo with React Native
- **Navigation**: React Navigation with bottom tabs (Schedule [default], Players, Live, Profile)
- **Default Landing Tab**: Schedule (shows upcoming matches with articles)
- **Live Indicator**: Red dot only appears when actual matches are live
- **State Management**: TanStack Query for data fetching
- **Real-time Sync**: WebSocket connection for live updates
- **Design**: iOS 26 liquid glass inspired with French tricolor accents

### Backend (Express.js)
- **Framework**: Express.js with TypeScript
- **Database**: PostgreSQL with Drizzle ORM
- **Data Source**: OpenAI GPT-5 Responses API with web_search tool (date-aware queries)
- **Real-time**: WebSocket server for push notifications
- **Background Jobs**: 24-hour interval sync service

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
- Use ONLY real data from GPT-5 web search - no synthetic/mock data fallbacks
- French tricolor accent system with editorial sports magazine aesthetic
- Schedule tab should be default landing tab
- Live tab indicator only when actual matches happening
- 24-hour data refresh cycle

## Recent Changes
- Changed sync interval from 15 minutes to 24 hours
- Added date awareness to all AI queries (system knows current date: Jan 17, 2026)
- Added 2025 season statistics to historical stats pull
- Added sports news article feeds for scheduled matches from reputable sources (ESPN, ATP Tour, L'Equipe, etc.)
- Made Schedule tab the default landing tab
- Live tab red dot now only appears when actual live matches are happening
- Added Article type and articles field to Match schema
- Updated ScheduleScreen with expandable articles section per match
- Added social media fields (twitterHandle, instagramHandle) to player schema
- Added X (Twitter) and Instagram profile links to player detail pages
- Created `/api/refresh/deep` endpoint for comprehensive data refresh including historical stats
- Fixed historical stats ingestion to properly populate player statistics
- Improved JSON parsing with better error handling for AI responses
- Fixed player images - all 24 players now have ATP Tour profile photos
- Fixed social media display with proper @ handling (no double @@)
- Fixed article URLs - removed unreliable AI-generated URLs
- Added `/api/refresh/images` endpoint for image ingestion
- Updated all player social media handles with verified data
