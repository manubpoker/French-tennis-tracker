# French Tennis Tracker

## Overview
An iOS app that tracks the performance, statistics, past results, live and future matches of active French tennis players in the ATP top 200. The app uses AI (ChatGPT) to collect and parse tennis data which is stored and served by the backend.

## Current State
- **Status**: MVP Complete
- **Last Updated**: January 2025

## Architecture

### Frontend (Expo React Native)
- **Framework**: Expo with React Native
- **Navigation**: React Navigation with bottom tabs (Players, Live, Schedule, Profile)
- **State Management**: TanStack Query for data fetching
- **Design**: iOS 26 liquid glass inspired with French tricolor accents (blue/white/red)

### Backend (Express.js)
- **Framework**: Express.js with TypeScript
- **Data Source**: AI-powered data collection using OpenAI API
- **Caching**: In-memory cache with 5-minute TTL

### Key Files
- `client/` - React Native frontend
  - `screens/` - All screen components
  - `components/` - Reusable UI components
  - `navigation/` - Navigation configuration
  - `constants/theme.ts` - Design tokens and colors
- `server/` - Express backend
  - `routes.ts` - API endpoint definitions
  - `tennis-data.ts` - Data fetching and caching logic
- `shared/types/tennis.ts` - TypeScript types for tennis data

## API Endpoints
- `GET /api/players` - List all French players in ATP top 200
- `GET /api/players/:id` - Get player details
- `GET /api/matches/live` - Get live matches
- `GET /api/matches/upcoming` - Get upcoming matches
- `GET /api/matches/:id` - Get match details
- `POST /api/refresh` - Force refresh tennis data

## User Preferences
- None recorded yet

## Recent Changes
- Initial MVP build with all core screens
- French tricolor design theme
- AI-powered tennis data collection
