<a name="readme-top"></a>

<!-- PROJECT LOGO -->
<br />
<div align="center">
  <a href="https://github.com/KIRA2104/Faculty">
    <img src="https://via.placeholder.com/150x150.png?text=FPAS+Logo" alt="Logo" width="80" height="80">
  </a>

  <h3 align="center">Faculty Performance Appraisal System (FPAS) 🎓</h3>

  <p align="center">
    An enterprise-grade, hierarchical web application for digitizing, calculating, and auditing academic faculty performance records with zero-cost local AI insights.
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

The Faculty Performance Appraisal System (FPAS) is tailored for higher education institutions (specifically MIT-ADT University guidelines). Managing faculty evaluations used to be a long, paper-heavy process lacking centralization. FPAS solves this by bringing faculty self-assessments, Head-of-Department audits, and Dean verifications into one seamless standard pipeline.

Here's why FPAS is different:
* **Workflow Constraints:** Strict progression matrix. An appraisal goes `DRAFT` ➔ `SUBMITTED` ➔ `HOD_REVIEW` ➔ `DEAN_REVIEW` ➔ `LOCKED`.
* **Zero-Cost AI Audit:** Uses a pure-local instance of Ollama (`gemma3:1b`) to generate an intelligent, professional 800-word qualitative performance summary. Completely bypasses cloud LLM fees.
* **Auto-Calculated KPIs:** 20+ precise parameters spread across 5 Academic Sections (Teaching, Research, Outreach, Institutional Service, Competencies) calculated instantly via smart weighing algorithms.

<p align="right">(<a href="#readme-top">back to top</a>)</p>

### Built With

This project enforces a decoupled Client-Server architecture mapped internally through Prisma.

* [![React][React.js]][React-url]
* [![Node][Node.js]][Node-url]
* [![PostgreSQL][PostgreSQL.com]][PostgreSQL-url]
* [![TailwindCSS][TailwindCSS.com]][TailwindCSS-url]
* [![Ollama][Ollama.com]][Ollama-url] 

<p align="right">(<a href="#readme-top">back to top</a>)</p>

<!-- GETTING STARTED -->
## Getting Started

Follow these instructions to get a local copy up and running for development and testing.

### Prerequisites

Ensure you have the following installed on your machine:
* [Node.js](https://nodejs.org/) (v18+)
* [PostgreSQL](https://postgresql.org/) (Running on port `5432` locally)
* [Ollama](https://ollama.com/) (For local AI)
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
   cd Faculty/backend
   npm install
   ```
3. Initialize the `.env` file in the `backend/` directory
   ```env
   PORT=3000
   JWT_SECRET="super-secret-key-change-me"
   FRONTEND_URL="http://localhost:5173"
   DATABASE_URL="postgresql://username:password@localhost:5432/fpas_db?schema=public"

   OLLAMA_API_URL="http://127.0.0.1:11434/api/generate"
   OLLAMA_MODEL="gemma3:1b"
   ```
4. Push the schema and seed the database with testing accounts
   ```sh
   npx prisma db push
   npx prisma db seed
   ```
5. Install Frontend dependencies
   ```sh
   cd ../frontend
   npm install
   ```
6. Spin up the background AI engine in a new terminal tab
   ```sh
   ollama run gemma3:1b
   ```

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

Point your browser to `http://localhost:5173`. 

*Testing Credentials:* Refer to `backend/prisma/seed-users.ts` for dummy passwords linked to Dean, HoD, and Faculty test accounts.

_For a deep-dive into the codebase and routes, please refer to the [Architecture EXPLAIN Doc](https://github.com/KIRA2104/Faculty/blob/main/EXPLAIN.md)_

<p align="right">(<a href="#readme-top">back to top</a>)</p>

<!-- ROADMAP -->
## Roadmap

- [x] Establish Base Prisma Schema
- [x] Configure Stateless JWT Auth
- [x] Deploy 5-Section Academic Ledger Form
- [x] Establish HoD Audit Interface
- [x] Build Local Ollama Connectivity & Prompt Engineering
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
* [Ollama Runtime](https://github.com/ollama/ollama)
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
[Ollama.com]: https://img.shields.io/badge/Ollama-Black?style=for-the-badge&logo=ollama&logoColor=white
[Ollama-url]: https://ollama.com/
[Twitter.com]: https://img.shields.io/badge/Twitter-1DA1F2?style=for-the-badge&logo=twitter&logoColor=white
[Twitter-url]: https://twitter.com/
