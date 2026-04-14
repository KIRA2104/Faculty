# Faculty Performance Appraisal System (FPAS)

An enterprise-grade, role-based web application for managing academic faculty performance audits, evaluations, and AI-driven appraisal reports. Designed for MIT-ADT University standard processes.

![Dashboard Preview](https://via.placeholder.com/1000x500.png?text=FPAS+Dashboard+Preview) <!-- Feel free to replace with an actual screenshot of the portal -->

## 🌟 Key Features
- **Hierarchical Role-Based Access:** Dedicated portals for Faculty (Submission), HoD (Department Audit), and Dean (School Finalization).
- **KPI-Driven Evaluations:** 20+ precise parameters spread across 5 Academic Sections (Teaching, Research, Outreach, Institutional Service, Competencies).
- **Local AI Report Generation:** Uses open-source local LLMs (via Ollama) to automatically generate written qualitative appraisal summaries entirely for free, bypassing API quotas.
- **Dynamic Ledger & Intelligence Hub:** Visual performance compasses, analytics, and printable PDF audit logs.
- **Evidence Management System:** Secure handling of PDF/Image proofs against claimed KPIs.

---

## 🛠 Tech Stack
- **Frontend:** React, TypeScript, Vite, Tailwind CSS, Lucide React (Icons)
- **Backend:** Node.js, Express, TypeScript, JSON Web Tokens (JWT)
- **Database:** PostgreSQL mapped internally using Prisma ORM
- **AI Infrastructure:** Local instance of Ollama (`gemma3:1b`)

---

## 🚀 Getting Started

Follow these instructions to clone, set up, and run the FPAS platform locally for development.

### Prerequisites
Ensure you have the following installed on your machine:
- [Node.js](https://nodejs.org/en/) (v18 or higher)
- [PostgreSQL](https://www.postgresql.org/download/) (Ensure a local instance is running, or have a cloud database URL ready)
- [Ollama](https://ollama.com/) (Required for the local AI Generator)

### 1. Clone the Repository
```bash
git clone https://github.com/KIRA2104/Faculty.git
cd Faculty
```

### 2. Set Up the Backend
Navigate to the backend directory, install dependencies, and configure your environment.

```bash
cd backend
npm install
```

**Environment Configuration**
Create a `.env` file in the `backend/` directory and structure it like below:

```env
# Server details
PORT=3000
JWT_SECRET="generate-a-strong-random-key-here"

# Application URL Configurations
FRONTEND_URL="http://localhost:5173"

# Prisma PostgreSQL Connection
# Change 'username', 'password', 'localhost:5432', and 'fpas_db' to match your PG setup.
DATABASE_URL="postgresql://username:password@localhost:5432/fpas_db?schema=public"

# AI Generator (Ollama)
OLLAMA_API_URL="http://127.0.0.1:11434/api/generate"
# You can change the model if you prefer (e.g., llama3)
OLLAMA_MODEL="gemma3:1b"
```

**Database Initialization & Seeding**
Push the Prisma schema to your PostgreSQL database and seed it with the default organizational tree (Faculty, HoD, and Dean roles).

```bash
npx prisma db push
npx prisma db seed
```
*(Check the `backend/prisma/seed-users.ts` file to see the default login credentials created for testing).*

### 3. Set Up Local AI (Ollama)
Before generating any AI logs through the backend, ensure the desired model is downloaded and actively running on your machine.
```bash
# Pull and initialize the NLP model
ollama run gemma3:1b
```
*(You can exit the prompt once it finishes downloading, Ollama runs automatically in the background).*

### 4. Set Up the Frontend
Open a new terminal window/tab to set up the client facing app.

```bash
cd frontend
npm install
```

---

## 🏃 Running the Application
The FPAS uses concurrent servers. You need to run both the frontend and backend simultaneously.

**Terminal 1 (Backend):**
```bash
cd backend
npm run dev
```

**Terminal 2 (Frontend):**
```bash
cd frontend
npm run dev
```

The application will now be running on `http://localhost:5173`. 

Access the system using the user credentials generated during the `npx prisma db seed` step.

---

## 🔒 Security Assumptions
As currently configured, this repository represents the codebase. **Zero configuration secrets or .env files are stored in git.** When deploying this application for production, assure all ENV variables are securely injected inside your cloud providers (Vercel/Render/AWS). 

## 📝 License
This project was developed for the MIT-ADT University conceptual framework. See the LICENSE file for details.
