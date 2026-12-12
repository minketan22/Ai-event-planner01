# AI Event Organizer

AI Event Organizer turns a few event details into a practical event blueprint. Users can register, generate an AI-assisted plan, review the agenda and budget, save events, and manage checklist progress.

## Features

- Registration, login, and session restoration
- User-scoped event creation, viewing, editing, and deletion
- AI-generated title, description, agenda, checklist, and INR budget split
- Gemini AI event planning using Google's free API tier (subject to model availability and usage limits)
- Persistent checklist toggles, responsive UI, loading states, and useful errors
- Public RSVP links with organizer guest counts, headcount, and dietary summaries
- Weather-aware event forecasts and AI-generated backup plans using Open-Meteo
- Rate limiting for AI generation

## Tech Stack

- Backend: Node.js ES modules, Express, MongoDB/Mongoose, JWT, bcryptjs, CORS, dotenv, express-rate-limit
- Frontend: React, Vite, React Router v6, Axios, plain CSS
- AI: `@google/genai` (Gemini)

## Database Schema

The database uses three collections. References connect independently managed records; small data that is only meaningful inside an event is embedded in its event document.

```mermaid
erDiagram
	USER ||--o{ EVENT : owns
	EVENT ||--o{ GUEST : receives
	EVENT ||--o{ EXPENSE : contains
	USER {
		ObjectId _id
		string name
		string email
		string password
		date createdAt
		date updatedAt
	}
	EVENT {
		ObjectId _id
		ObjectId owner
		string publicToken
		string title
		string description
		date date
		string location
		number budget
		number guestCount
		array agenda
		array checklist
		array budgetSplit
		array expenses
		object weather
		object weatherAdvice
	}
	GUEST {
		ObjectId _id
		ObjectId event
		string name
		string email
		string phone
		string status
		string dietaryPreference
		number plusOnes
		date respondedAt
	}
```

`User` stores account identity and authentication data. Email is normalized and unique; the password field is excluded from normal query results. Never include it in API responses.

`Event` belongs to one user through `owner`. Its agenda, checklist, planned budget split, and actual expenses are embedded because they are event-scoped and are normally loaded or edited with the event. Embedded expenses have their own subdocument IDs so individual expenses can be updated or removed. `publicToken` is a unique, random RSVP link token; it is not an event database ID.

`Event.weather` embeds weather preferences and the latest forecast because they are specific to one event and do not need independent queries. It stores whether weather tracking is enabled, forecast units, venue coordinates and timezone, precipitation/wind/temperature alert thresholds, the latest provider snapshot (fetch time, current conditions, and daily forecasts), and an optional contingency plan. Temperatures and wind speeds use the units selected in `weather.units`; precipitation probability and humidity are percentages. Only the latest snapshot is retained, so refreshes replace it instead of growing forecast history.

`Event.weatherAdvice` caches the validated AI response, its generation timestamp, and its source mode (`forecast` or `seasonal-estimate`). Forecasts cover dates through 16 days ahead; later dates use the same date one year earlier as an approximate seasonal estimate, with rain probability unavailable.

`Guest` is a separate document referencing its event. Keeping RSVP records separate lets the organizer query the guest list without growing the event document as attendance changes. Each guest has a yes/no/maybe status and can be identified by email or phone.

### Indexes

The models define a unique user email, a unique event public token, and guest indexes for the event reference and for unique email or phone per event. The guest identity indexes are sparse so a guest can RSVP using only one contact method.

For the current query patterns, consider adding `{ owner: 1, createdAt: -1 }` to `Event` for the dashboard's owner-filtered, newest-first list, and `{ event: 1, createdAt: -1 }` to `Guest` for newest-first guest lists. Add indexes based on observed query volume and `explain()` results rather than indexing every field.

MongoDB does not cascade deletes across references. When deleting an event, also delete its `Guest` documents (or define a deliberate retention policy); embedded event data is removed with the event automatically.

Occasion templates currently live in server-side static data rather than a MongoDB collection. A separate collection would make sense if templates become user-managed or need database-backed editing.

## Structure

```text
server/  Express API, models, middleware, routes, and AI service
client/  Vite React application and API client
```

## Local Setup

Backend:

```powershell
cd server
npm install
Copy-Item .env.example .env
# Set MONGO_URI, JWT_SECRET, and GEMINI_API_KEY in .env
npm run dev
```

Frontend, in a second terminal:

```powershell
cd client
npm install
Copy-Item .env.example .env
npm run dev
```

The API runs at `http://localhost:5000`; the client runs at `http://localhost:5173`. The API waits for MongoDB to connect before it starts listening.

## MongoDB Atlas Setup

1. Create a MongoDB Atlas account and create a free shared (M0) cluster.
2. In **Database Access**, create a database user with read/write access to the `Ai Event planner` database. This database user is separate from your Atlas account login.
3. In **Network Access**, add your current IP address for local development. For a deployed API, allow its outbound IP addresses or follow the hosting provider's network-access guidance. Avoid allowing access from every IP unless the hosting provider requires it; if you must, use a strong, database-specific password and least-privilege database access.
4. In the cluster, choose **Connect** → **Drivers** → **Node.js**, copy the connection string, and replace the username, password, and cluster placeholders. Set the database name in the URI to `Ai%20Event%20planner` (`Ai Event planner` URL-encoded). URL-encode special characters in the database password.
5. Paste the completed URI into `MONGO_URI` in `server/.env`. Do not commit `.env` or put the URI in the React client.

Mongoose creates the database and collections when the application first writes data; no manual collection setup is required. Verify the connection by starting the API and opening `http://localhost:5000/api/health`; a successful response reports `"database": "connected"`.

## Environment Variables

Server `server/.env`: `PORT`, `MONGO_URI`, `JWT_SECRET`, `CLIENT_URL`, `AI_MODEL`, and `GEMINI_API_KEY`. `AI_MODEL` defaults to `gemini-3.8-flash`.

Client `client/.env`: `VITE_API_URL`, defaulting to `http://localhost:5000/api`.

Create a Gemini API key in [Google AI Studio](https://aistudio.google.com/app/apikey) and set it as `GEMINI_API_KEY` on the server. Gemini requests are made only by the backend; never expose this key in the client. The free tier has model and rate limits that can change; check Google's [Gemini API pricing](https://ai.google.dev/gemini-api/docs/pricing) before use.

## API Endpoints

Protected endpoints require `Authorization: Bearer <token>`.

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | API and MongoDB readiness |
| `POST` | `/api/auth/register` | Create account |
| `POST` | `/api/auth/login` | Sign in |
| `GET` | `/api/auth/me` | Current user |
| `GET` | `/api/events` | List owned events |
| `POST` | `/api/events` | Save event |
| `GET` | `/api/events/:id` | View owned event |
| `GET` | `/api/events/:id/weather` | Get the event-date forecast or seasonal estimate |
| `POST` | `/api/events/:id/weather-advice` | Generate and cache a weather-aware backup plan; 5 requests per 15 minutes |
| `PUT` | `/api/events/:id` | Update owned event |
| `DELETE` | `/api/events/:id` | Delete owned event |
| `POST` | `/api/ai/plan` | Generate a plan; 10 requests per 15 minutes |
| `GET` | `/api/events/:id/guests` | List guest RSVPs for an owned event |
| `POST` | `/api/rsvp/:token` | Submit or update a public RSVP |

## Deployment

### Render backend

Create a Render Web Service with root directory `server`, build command `npm install`, and start command `npm start`. Add `MONGO_URI`, `JWT_SECRET`, `GEMINI_API_KEY`, and `CLIENT_URL`; `AI_MODEL` is optional. Set `CLIENT_URL` to the Vercel URL, such as `https://your-app.vercel.app`, and allow the Render service in MongoDB Atlas network access.

### Vercel frontend

Import the repository into Vercel with root directory `client`, build command `npm run build`, and output directory `dist`. Add `VITE_API_URL` pointing to the Render API with `/api`, such as `https://your-api.onrender.com/api`. Redeploy after changing environment variables.

## Validation

```powershell
cd client
npm run build

cd ../server
node --check index.js
node --check routes/ai.js
node --check services/ai.js
```
