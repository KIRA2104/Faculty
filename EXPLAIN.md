# Architecture & Codebase Deep Dive 🧠

Welcome to the internal documentation of the **Faculty Performance Appraisal System (FPAS)**. This document serves to explain exactly how the internal organs of this application work together.

---

## 1. System Architecture

FPAS is built using a decoupled **Client-Server Architecture**. 
- **Frontend** (`/frontend`): A Single Page Application (SPA) built with React 18 and Vite. It consumes the REST API.
- **Backend** (`/backend`): A Node.js/Express.js server responsible for database operations, authentication, and offloading tasks to the local AI engine.
- **Database**: PostgreSQL (relational) acting as the single source of truth, mapped by the Prisma ORM.

### The Appraisal Lifecycle State Machine
At the absolute core of the codebase lies the `Appraisal` model's `status` field. The entire UI changes based on this single string. It moves strictly in this order:

1. `DRAFT`: Faculty is filling out properties. Unseen by admins.
2. `SUBMITTED`: Faculty clicks Submit. It is permanently locked for the faculty. Moves to HoD.
3. `HOD_REVIEW`: The Head of Department is actively augmenting/adjusting scores.
4. `DEAN_REVIEW`: HoD forwards the review to the Dean. 
5. `LOCKED`: The Dean hits Final Approve. Triggers the AI to generate the report. Completely finalized.

---

## 2. Directory Structure

### `backend/`
- **`prisma/`**: Contains `schema.prisma` (the SQL tables written in Prisma DSL) and the seed files which bootstrap the initial roles and KPIs.
- **`src/`**
  - `index.ts`: The main Express server entry point. Configures CORS and hooks up controllers.
  - `middleware/auth.ts`: Critical layer. Verifies the JSON Web Token (JWT) sent by the frontend on every request to ensure the user is who they claim to be.
  - `routes/`: The controllers. 
    - `auth.ts`: Login generation.
    - `faculty.ts`: Allows faculty to create, save, and submit their appraisals.
    - `hod.ts`: Protected routes that pull faculty in the HoD's department.
    - `dean.ts`: Pulls all data across the university.
  - `services/`
    - `aiReportService.ts`: **The AI Brain.** This file is responsible for taking the massive nested JSON of an appraisal, condensing the metrics, and sending it to a local Ollama HTTP endpoint with a strict system prompt to ensure professional tone.
    - `scoringEngine.ts`: The calculator. Calculates final points based on complex weightings (e.g. converting 10 teaching hours into 5 score points).

### `frontend/`
- **`src/`**
  - `App.tsx`: The router. Uses `react-router-dom` to govern who can go where based on their `Role`.
  - `context/AuthContext.tsx`: App-wide memory of "who is logged in". Stores the JWT in `localStorage` and exposes the `user` object to all child components.
  - `components/dashboard/`: Reusable UI widgets. The `AcademicLedger.tsx` is the primary table used by HoDs and Deans to view faculty statuses. Contains the SVG performance charts.
  - `pages/`
    - `Login.tsx`: Entry portal.
    - `faculty/`: Contains the dynamic step-by-step forms for KPIs.
    - `hod/`: Contains the `ReviewPortal.tsx` where the HoD overrides and grades the Section V parameters.
    - `dean/`: Contains the global overview and the final `AuditTrail.tsx` export.

---

## 3. How the Authentication Works
FPAS uses **Stateless JWT Authentication**.
1. User logs in at the frontend UI.
2. Backend checks the DB for email/password using `bcrypt` comparison.
3. If valid, the backend creates a signed token (a long string) encoding the user's `employeeId`, `role`, and `departmentId`.
4. Frontend saves this token. 
5. For every subsequent API call (like fetching an appraisal), the frontend attaches the token in the `Authorization: Bearer <token>` header.
6. The `auth.ts` middleware intercepts the request, decrypts the token, and attaches the user's details to the `req` object. If a Faculty tries to hit an HoD endpoint, the middleware immediately throws a `403 Forbidden`.

## 4. The Local AI Integration (Ollama)
Unlike typical apps that use heavily metered/paid cloud AI APIs (like OpenAI or AWS Bedrock), FPAS was engineered to run the AI matrix locally to protect extreme data privacy and cut costs to absolute zero.

**Flow:**
In `backend/src/services/aiReportService.ts`, when an appraisal hits the `LOCKED` state, the method `generateAppraisalReport()` is triggered. 
It formats the database output into an engineered prompt: `[SYSTEM: You are an objective university dean... Write a 3 paragraph qualitative summary...]` and fires an internal HTTP request to `localhost:11434` (the default Ollama port). Ollama computes the text using the lightweight `gemma3:1b` model, streams the response back to Express, and updates the `aiReport` column in Postgres. 

## 5. UI Philosophy & CSS
The frontend relies completely on **Tailwind CSS**. Custom colors are registered in `tailwind.config.cjs` (e.g., `academic-dark`, `academic-gold`, `academic-paper`) to maintain a strict, official aesthetic. SVG icons are pulled from the `lucide-react` library. Forms are entirely react-controlled components using native state arrays.

---
*Fin.*
