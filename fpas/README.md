# Faculty Performance Appraisal System (FPAS) 🎓

An enterprise web application tailored for higher education institutions (specifically MIT-ADT University guidelines) to digitize, calculate, and audit faculty academic performance records.

![React](https://img.shields.io/badge/react-%2320232a.svg?style=for-the-badge&logo=react&logoColor=%2361DAFB)
![NodeJS](https://img.shields.io/badge/node.js-6DA55F?style=for-the-badge&logo=node.js&logoColor=white)
![Postgres](https://img.shields.io/badge/postgres-%23316192.svg?style=for-the-badge&logo=postgresql&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-3982CE?style=for-the-badge&logo=Prisma&logoColor=white)
![TailwindCSS](https://img.shields.io/badge/tailwindcss-%2338B2AC.svg?style=for-the-badge&logo=tailwind-css&logoColor=white)
![Ollama](https://img.shields.io/badge/Ollama-Local_AI-black?style=for-the-badge)

## 🌟 Capabilities Overview
FPAS enforces a strict data pipeline to ensure complete academic integrity across a university. 
- **Hierarchical Workflow Constraints:** A linear approval pipeline starting from the **Faculty** (self-assessment), pushed to the **Head of Department (HoD)** for auditing/modification, and finally to the **Dean** for locking and final verification.
- **Auto-Calculated KPIs:** 20+ precise parameters spread across 5 Academic Sections (Teaching, Research, Outreach, Institutional Service, Competencies).
- **Zero-Cost Audit AI:** Uses a local instance of Ollama (`gemma3:1b`) to generate an intelligent, professional 800-word qualitative performance summary based on the raw metrics without incurring cloud API costs.
- **Evidence Ledger:** Built-in PDF conversion and radar-chart visualization of faculty performance output vs institutional directives.

> 📘 **Want to know how the code works under the hood?**
> Read the [EXPLAIN.md](./EXPLAIN.md) file for a complete architectural breakdown, database map, and routing structure.

---

## 🚀 Development Setup Instructions

Follow these instructions to clone, set up, and run the FPAS platform locally.

### Prerequisites (What you need installed)
- [Node.js](https://nodejs.org/en/) (v18+)
- [PostgreSQL](https://www.postgresql.org/download/) (Ensure PG is mapped to port 5432)
- [Ollama](https://ollama.com/) (Required for AI generation feature)

### 1. Database & Environment Configuration
```bash
git clone https://github.com/KIRA2104/Faculty.git
cd Faculty/backend
npm install
```

Create a `.env` file in the `backend/` directory:
```env
PORT=3000
JWT_SECRET="super-secret-key-change-me"
FRONTEND_URL="http://localhost:5173"
DATABASE_URL="postgresql://username:password@localhost:5432/fpas_db?schema=public"

# AI Generator settings
OLLAMA_API_URL="http://127.0.0.1:11434/api/generate"
OLLAMA_MODEL="gemma3:1b"
```
*(Replace `username`, `password`, and `fpas_db` with your Postgres shell credentials).*

### 2. Seeding the SQL Database
FPAS ships with an automated seeding script that populates standard KPI definitions and dummy login accounts so you can test the 3-tier hierarchy instantly.

```bash
npx prisma db push
npx prisma db seed
```

### 3. Firing up the AI Matrix (Ollama)
The server sends appraisal data to Ollama to write the Dean's final review. Pre-load the AI model:
```bash
ollama run gemma3:1b
```
*(It downloads ~1GB the first time. Once you see the prompt, you can shut it down; Ollama serves it in the background dynamically).*

### 4. Running the Portals
The architecture relies on running the React frontend and Express backend concurrently.

**Terminal 1:**
```bash
cd backend
npm run dev
```

**Terminal 2:**
```bash
cd frontend
npm install
npm run dev
```

Point your browser to `http://localhost:5173`. 
*Login credentials (Dean, HoD, Faculty) are stored in plain text inside the `backend/prisma/seed-users.ts` file for easy demo-ing.*

---

## 🔒 Security Posture
Never push `.env` files. Ensure you have properly run `npm audit` and that SSL/TLS certificates and encrypted database volumes are utilized when hosting on AWS or Azure. Database passwords in PostgreSQL must be properly hashed and salt encrypted.

---
**License:** Enterprise / Restricted Use. Designed for the MIT-ADT framework.
