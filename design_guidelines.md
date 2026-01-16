# French Tennis Tracker - Design Guidelines

## Brand Identity

**Purpose**: Dedicated iOS app for tracking elite French tennis players (ATP top 200), providing comprehensive stats, match results, and live updates.

**Aesthetic Direction**: Bold & Editorial hybrid
- Sports energy meets magazine sophistication
- High-contrast design with French-inspired accent colors
- Data-first presentation with breathing room
- Unmistakable Element: Tricolor accent system (blue/white/red) subtly woven throughout the interface

**Personality**: Authoritative yet passionate - like a knowledgeable sports journalist who loves the game.

## Navigation Architecture

**Root Navigation**: Tab Bar (4 tabs)
1. **Players** - Browse and search French ATP players
2. **Live** - Current matches in progress
3. **Schedule** - Upcoming matches
4. **Profile** - User preferences and favorites

**Screen Stack**:
- Players Tab: Players List → Player Detail → Match Detail
- Live Tab: Live Matches List → Match Detail
- Schedule Tab: Upcoming Matches List → Match Detail
- Profile Tab: Profile/Settings (single screen)

## Screen-by-Screen Specifications

### 1. Players List Screen
**Purpose**: Browse all tracked French players with search and filter
**Layout**:
- Header: Transparent with search bar, right button (filter icon)
- Content: ScrollView with player cards
- Safe Area: top: headerHeight + Spacing.xl, bottom: tabBarHeight + Spacing.xl

**Components**:
- Search bar (sticky in header)
- Player cards: Avatar, name, current ATP ranking, recent form indicator
- Empty state: "No players found" with illustration
- Pull-to-refresh

### 2. Player Detail Screen
**Purpose**: Deep dive into individual player statistics
**Layout**:
- Header: Non-transparent, back button left, favorite button right
- Content: ScrollView with sections
- Safe Area: top: Spacing.xl, bottom: Spacing.xl

**Sections**:
- Player header (photo, name, ranking, nationality)
- Quick stats cards (wins, losses, titles this year)
- Recent matches list (last 5)
- Career statistics grid
- "View All Matches" button

### 3. Live Matches List Screen
**Purpose**: View ongoing matches featuring tracked players
**Layout**:
- Header: Transparent, title "Live Now"
- Content: ScrollView with match cards
- Safe Area: top: headerHeight + Spacing.xl, bottom: tabBarHeight + Spacing.xl

**Components**:
- Live match cards: Players, current score, set progress, pulsing "LIVE" indicator
- Empty state: "No live matches" with illustration
- Auto-refresh every 30 seconds

### 4. Schedule Screen
**Purpose**: Upcoming matches with date filtering
**Layout**:
- Header: Transparent, segmented control (Today/Week/Month)
- Content: ScrollView grouped by date
- Safe Area: top: headerHeight + Spacing.xl, bottom: tabBarHeight + Spacing.xl

**Components**:
- Date section headers
- Match preview cards: Players, tournament, time, surface type
- Empty state: "No upcoming matches" with illustration

### 5. Match Detail Screen
**Purpose**: Comprehensive match information and statistics
**Layout**:
- Header: Non-transparent, back button left, share button right
- Content: ScrollView
- Safe Area: top: Spacing.xl, bottom: Spacing.xl

**Sections**:
- Match header (players, score/scheduled time, tournament)
- Live stats comparison (if live)
- Set-by-set breakdown
- Head-to-head history

### 6. Profile Screen
**Purpose**: User customization and app settings
**Layout**:
- Header: Transparent, title "Profile"
- Content: ScrollView form
- Safe Area: top: headerHeight + Spacing.xl, bottom: tabBarHeight + Spacing.xl

**Components**:
- User avatar (preset generated avatar)
- Display name field
- Favorite players section (quick access list)
- Settings: Notifications toggle, Theme (Light/Dark/System)
- About section: Version, privacy policy link

## Color Palette

**Primary**: #1E3A8A (Deep Blue) - French blue inspiration, dominant across headers and CTAs
**Secondary**: #DC2626 (Bold Red) - Accent for live indicators and important actions
**Tertiary**: #F8F9FA (Off-White) - Subtle background tint

**Background**:
- Light: #FFFFFF
- Dark: #0F172A

**Surface**:
- Light: #F1F5F9
- Dark: #1E293B

**Text**:
- Primary: #0F172A (Light) / #F8F9FA (Dark)
- Secondary: #64748B
- Tertiary: #94A3B8

**Semantic**:
- Success: #16A34A (Win indicator)
- Warning: #F59E0B
- Live: #DC2626 (pulsing)

## Typography

**Font**: SF Pro (System) - Optimal legibility for data-heavy content

**Type Scale**:
- Title Large: 34pt, Bold
- Title: 28pt, Bold
- Headline: 20pt, Semibold
- Body: 17pt, Regular
- Caption: 13pt, Regular
- Overline: 11pt, Medium, UPPERCASE, tracking: 1.2

**Data Numbers**: Use Tabular Number styling for rankings and scores

## Visual Design

- **Touchable Feedback**: 0.6 opacity on press
- **Cards**: Rounded corners (12pt), subtle border in light mode, no shadow
- **Icons**: SF Symbols (system icons) for navigation and actions
- **Live Indicator**: Pulsing red dot animation
- **Rankings**: Circular badges with gradient based on rank tier (Top 10: gold gradient, 11-50: silver, 51-200: bronze)

## Assets to Generate

1. **icon.png** - App icon featuring tennis ball with subtle tricolor accent
   WHERE USED: Device home screen

2. **splash-icon.png** - Simplified tennis racket icon
   WHERE USED: App launch screen

3. **empty-players.png** - Illustration of tennis court from above with single player
   WHERE USED: Players List empty state

4. **empty-live.png** - Illustration of empty stadium seats
   WHERE USED: Live Matches empty state

5. **empty-schedule.png** - Illustration of calendar with tennis ball
   WHERE USED: Schedule empty state

6. **avatar-preset.png** - Neutral user avatar (tennis player silhouette)
   WHERE USED: Profile screen default avatar

7. **onboarding-hero.png** - Illustration of French flag colors merging into tennis court lines
   WHERE USED: First-time launch welcome screen (optional)

All illustrations should use the app's color palette (deep blue, bold red, off-white) with minimal, editorial style.