# Progress

## Phase checklist
- [x] Create project root documentation and agent instructions
- [x] Create server package and API foundation
- [x] Create authentication and event data models/routes
- [x] Scaffold client with Vite React
- [x] Implement AI provider integration and event generation API
- [x] Add client authentication and event management screens
- [x] Complete frontend polish, validation, and deployment documentation
- [x] Implement public Guest RSVP and organizer guest summaries
- [x] Implement end-to-end occasion templates with AI prompt guidance
- [x] Implement planned-versus-actual budget tracking
- [x] Implement weather-aware forecasts and AI backup planning
- [x] Standardize AI generation on Gemini and document MongoDB Atlas setup
- [ ] Add automated tests and deployment configuration

## Current state
- Done: Root documentation, server API foundation, protected auth/event routes, Gemini JSON generation, Open-Meteo weather-aware planning, full React auth/event workflows, public RSVP links, organizer guest analytics, end-to-end occasion templates, and planned-versus-actual budget tracking are present. MongoDB Atlas connection setup is documented; configure Atlas credentials and Gemini API key in `server/.env`.
- Next: Add automated tests and finalize deployment configuration when hosting accounts are available.
- Files touched: `.gitignore`, `README.md`, `AGENTS.md`, `.github/copilot-instructions.md`, `CLAUDE.md`, `PROGRESS.md`, `LEARNING.md`, `server/`, `client/`.
- Weather planning: Open-Meteo provides daily forecasts through 16 days; farther dates use the same date one year earlier as an explicitly approximate seasonal estimate. Advice is cached on each event with its generation time and weather mode.
- Known bugs: Restart the server after changing `server/.env`; startup now overrides stale inherited environment values. Existing events now receive RSVP tokens on list/detail reads, and RSVP accepts one accidental extra hex character in legacy copied links. Gemini transient 429/5xx responses retry with backoff; persistent quota or capacity limits require waiting for the free-tier quota to reset.
