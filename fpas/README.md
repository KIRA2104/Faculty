<a name="readme-top"></a>

<!-- PROJECT LOGO -->
<br />
<div align="center">
  <a href="https://github.com/KIRA2104/Faculty">
    <img src="https://via.placeholder.com/150x150.png?text=FPAS+Logo" alt="Logo" width="80" height="80">
  </a>

  <h3 align="center">Faculty Performance Appraisal System (FPAS) 🎓</h3>

  <p align="center">
    A hierarchical web application for digitizing, calculating, and auditing academic faculty performance records with local AI insights.
    <br />
    <br />
    <a href="./EXPLAIN.md"><strong>Explore the architecture docs »</strong></a>
    <br />
    <br />
    <a href="https://github.com/KIRA2104/Faculty/issues">Report Bug</a>
    ·
    <a href="https://github.com/KIRA2104/Faculty/issues">Request Feature</a>
  </p>
</div>

<!-- ABOUT THE PROJECT -->
## About The Project

![Product Name Screen Shot](https://via.placeholder.com/1000x500.png?text=FPAS+Dashboard+Preview)

The Faculty Performance Appraisal System (FPAS) is tailored for higher education institutions. Managing faculty evaluations used to be a long, paper-heavy process lacking centralization. FPAS solves this by bringing faculty self-assessments, Head-of-Department audits, and Dean verifications into one seamless standard pipeline.

Here's why FPAS is different:
* **Workflow Constraints:** Strict progression matrix. An appraisal goes `DRAFT` ➔ `SUBMITTED` ➔ `HOD_REVIEW` ➔ `DEAN_REVIEW` ➔ `LOCKED`.
* **AI-Assisted Review:** Uses Google Gemini for appraisal summaries, growth insights, and evidence review. Configure `GEMINI_API_KEY` and `GEMINI_MODEL` on the backend.
* **Auto-Calculated KPIs:** 20+ precise parameters spread across 5 Academic Sections (Teaching, Research, Outreach, Institutional Service, Competencies) calculated instantly via smart weighing algorithms.

<p align="right">(<a href="#readme-top">back to top</a>)</p>

### Built With

This project enforces a decoupled Client-Server architecture mapped internally through Prisma.

* [![React][React.js]][React-url]
* [![Node][Node.js]][Node-url]
* [![PostgreSQL][PostgreSQL.com]][PostgreSQL-url]
* [![TailwindCSS][TailwindCSS.com]][TailwindCSS-url]
* [Google Gemini API](https://ai.google.dev/gemini-api/docs)

<p align="right">(<a href="#readme-top">back to top</a>)</p>

<!-- GETTING STARTED -->
## Getting Started

Follow these instructions to get a local copy up and running for development and testing.

### Prerequisites

Ensure you have the following installed on your machine:
* [Node.js](https://nodejs.org/) (v20+)
* [PostgreSQL](https://postgresql.org/) (Running on port `5432` locally)
* npm
  ```sh
  npm install npm@latest -g
  ```

### Installation

1. Clone the repo
   ```sh
   git clone https://github.com/KIRA2104/Faculty.git
   ```
2. Navigate to backend and install NPM packages
   ```sh
   cd Faculty/fpas/backend
   npm install
   ```
3. Initialize the `.env` file in the `backend/` directory
   ```env
   PORT=3000
   JWT_SECRET="<unique-random-secret-generated-for-this-deployment>"
   ADMIN_PASSWORD_HASH="<bcrypt-hash-for-initial-admin-password>"
   FRONTEND_URL="http://localhost:5180"
   DATABASE_URL="postgresql://username:password@localhost:5432/fpas_db?schema=public"

   GEMINI_API_KEY="your-gemini-api-key"
   GEMINI_MODEL="gemini-3.1-flash-lite"
   ```
4. Set `DIRECT_URL` to the direct/unpooled database URL, apply the tracked migrations, and seed the database with testing accounts
   ```sh
   npm run db:migrate
   npx prisma db seed
   ```
   The migration adds session revocation fields and the appraisal change-history table. Admins can set individual passwords from **Admin → Account Security**; retain `ADMIN_PASSWORD_HASH` until each admin has configured an individual password, then remove it from the backend environment.
5. Install Frontend dependencies
   ```sh
   cd ../frontend
   npm install
   ```
6. AI features use the configured Gemini API key. Without it, AI report generation and evidence review return a configuration error; appraisal review and approval remain available when report generation is unavailable.

The browser session uses an HttpOnly cookie. In production, set `FRONTEND_URL` to the exact frontend origin (multiple allowed origins may be comma-separated), use HTTPS for the API, and set `NODE_ENV=production` so the session cookie is Secure.

<p align="right">(<a href="#readme-top">back to top</a>)</p>

<!-- USAGE EXAMPLES -->
## Usage

Run the client and server concurrently across two terminals. 

**Backend**
```sh
cd backend
npm run dev
```

**Frontend**
```sh
cd frontend
npm run dev
```

Point your browser to `http://localhost:5180`.

### Evidence storage and hosted deployment

Evidence is stored in a **private Neon Object Storage bucket** named `fpas-evidence`. The production bucket is provisioned on the Neon production branch in `aws-us-east-2`. For local development, pull the storage variables into the ignored backend file with `neon env pull --project-id flat-bonus-53544473 --branch production --service object-storage --file .env.neon-storage`. The backend loads that file without overriding existing `.env` settings. Do not commit these values or print them in logs. `EVIDENCE_BUCKET` defaults to `fpas-evidence`.

Render's environment needs those four AWS variables, `EVIDENCE_BUCKET`, `DATABASE_URL` (pooled application connection), and `DIRECT_URL` (direct connection used for migrations). Also set `GEMINI_API_KEY` for hosted appraisal reports, growth insights, and evidence analysis; `GEMINI_MODEL` is supplied by the blueprint. Set `GMAIL_USER` and a Google App Password in `GMAIL_APP_PASSWORD` for email delivery, and set `FRONTEND_URL` to the exact deployed frontend origin. The Render blueprint runs `npm run db:migrate` after the build. It checks an existing FPAS schema without migration history, marks the original schema migration as applied, then applies pending migrations. It stops if core tables or columns are missing. The password-reset token migration clears previously issued links before switching to hashed token storage; anyone with an outstanding setup/reset link will need a new email.

The `.env.example` file documents the local variables. The production database currently has no evidence-file rows to migrate, so `npm run migrate:evidence` is not needed for the current dataset. If legacy evidence is added before rollout, run the migration while those source files are still accessible. The script keeps original local files in place and updates a database record only after each object upload succeeds. In production, evidence uploads intentionally return an error if object storage credentials are missing instead of writing to an ephemeral filesystem.

*Testing Credentials:* Seeded accounts and sample data are defined in `fpas/backend/prisma/seed.ts`.

_For a deep-dive into the codebase and routes, please refer to the [Architecture EXPLAIN Doc](https://github.com/KIRA2104/Faculty/blob/main/EXPLAIN.md)_

<p align="right">(<a href="#readme-top">back to top</a>)</p>

<!-- ROADMAP -->
## Roadmap

- [x] Establish Base Prisma Schema
- [x] Configure Stateless JWT Auth
- [x] Deploy 5-Section Academic Ledger Form
- [x] Establish HoD Audit Interface
- [x] Integrate Gemini for appraisal reports and growth insights
- [ ] Implement Automated Emailing (NodeMailer)
- [ ] Integrate Production Cloud Render Support

See the [open issues](https://github.com/KIRA2104/Faculty/issues) for a full list of proposed features (and known issues).

<p align="right">(<a href="#readme-top">back to top</a>)</p>

<!-- CONTRIBUTING -->
## Contributing

Contributions are what make the open source community such an amazing place to learn, inspire, and create. Any contributions you make are **greatly appreciated**.

If you have a suggestion that would make this better, please fork the repo and create a pull request. You can also simply open an issue with the tag "enhancement". 
Don't forget to give the project a star! Thanks again!

1. Fork the Project
2. Create your Feature Branch (`git checkout -b feature/AmazingFeature`)
3. Commit your Changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the Branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

<p align="right">(<a href="#readme-top">back to top</a>)</p>

<!-- LICENSE -->
## License

Distributed under the Unlicense License. See `LICENSE.txt` for more information.

<p align="right">(<a href="#readme-top">back to top</a>)</p>

<!-- CONTACT -->
## Contact

Gaurav Talele - [![Twitter][Twitter.com]][Twitter-url] 

Project Link: [https://github.com/KIRA2104/Faculty](https://github.com/KIRA2104/Faculty)

<p align="right">(<a href="#readme-top">back to top</a>)</p>

<!-- ACKNOWLEDGMENTS -->
## Acknowledgments

Helpful tools and components utilized during the engineering of FPAS.

* [Lucide React Icons](https://lucide.dev/)
* [TailwindCSS Components](https://tailwindcss.com/docs)
* [Recharts (For Radar Maps)](https://recharts.org/)
* [Google Gemini API](https://ai.google.dev/gemini-api/docs)
* [Prisma ORM Guide](https://www.prisma.io/docs/)

<p align="right">(<a href="#readme-top">back to top</a>)</p>

<!-- MARKDOWN LINKS & IMAGES -->
[React.js]: https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB
[React-url]: https://reactjs.org/
[Node.js]: https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white
[Node-url]: https://nodejs.org/
[PostgreSQL.com]: https://img.shields.io/badge/PostgreSQL-316192?style=for-the-badge&logo=postgresql&logoColor=white
[PostgreSQL-url]: https://www.postgresql.org/
[TailwindCSS.com]: https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white
[TailwindCSS-url]: https://tailwindcss.com/
[Twitter.com]: https://img.shields.io/badge/Twitter-1DA1F2?style=for-the-badge&logo=twitter&logoColor=white
[Twitter-url]: https://twitter.com/
