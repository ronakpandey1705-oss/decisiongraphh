# DecisionGraph

A weighted multi-criteria decision-making web app: define options, set weighted
criteria, score each option from 0-10, and get a ranked recommendation with
charts, sensitivity analysis, scenarios, history, and an AI explanation.

## Stack

- Frontend: React 19 + Vite, React Router 7, @supabase/supabase-js (`frontend/`)
- Backend: FastAPI, proxies the AI explanation to Groq (`backend/`)
- Database + Auth: Supabase Postgres with Row Level Security (`database/schema.sql`)

## Scoring method

Final score for each option = sum of (score x weight), where scores are 0-10
and weights are percentages that must total 100%. Result is out of 10.

## Local development

Frontend:

```powershell
cd frontend
npm install
npm run dev