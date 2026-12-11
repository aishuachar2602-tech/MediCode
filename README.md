# MediCode - Full-Stack Medical Coding & Doctor Clarification Platform

MediCode is a complete, production-grade medical coding workflow application engineered to bridge the clinical communication gap between physicians and medical coders.

The application supports the full workflow:
1. **Report Creation & Upload**: Structured templates, free-text clinical documentation, file attachments, and uploader attribution (attending physician vs. hospital staff).
2. **Clinical Documentation Review & Abstraction**: Structured data abstraction and automated ambiguity detection without inventing diagnoses.
3. **ICD-10 Search & Assignment**: Legitimate standard ICD-10 catalogue lookup with mandatory clinical documentation justification excerpts.
4. **Doctor–Coder Clarification**: Non-leading queries with status transitions (`AWAITING_DOCTOR_RESPONSE` -> `RESPONSE_RECEIVED` -> `RESOLVED`), provider responses, and automatic report version addendums.
5. **Coding Compliance & Validation**: 8-point regulatory and procedural engine separating blocking errors from informational warnings.
6. **Quality Review (Where Required)**: Supervisor review queue with approval and return-for-correction workflows.
7. **Coding Finalization & Next-Stage Handoff**: Summary generation and explicit handoff to the *Internal Billing & Claims Staging Queue*.
8. **Immutable Audit History**: Full event log with timestamps and responsible user IDs.

---

## Strict Scope Boundary
The workflow stops once the coder finalizes the coded account and submits it to the next stage (`Internal Billing & Claims Staging Queue`). Downstream claims processing, insurer adjudication, and reimbursement modules are deliberately omitted.

---

## Technology Stack
- **Frontend**: React 19, TypeScript, Tailwind CSS v4, Lucide Icons, Vite
- **Backend**: Java 17+, Spring Boot 3.3.4 (Spring Data JPA, Hibernate, Jackson JSR-310)
- **Database**: MySQL 8.0 (MySQL Workbench compatible, `medicode_db`)
- **API**: RESTful APIs testable with Postman
- **Containerization**: Multi-stage Dockerfiles (`backend/Dockerfile`, `frontend/Dockerfile`) & `docker-compose.yml`

---

## Database Rules & Integrity
- **Zero Dummy / Demo Records**: The database initializes with empty business tables (no fake patients, doctors, coders, reports, or assigned codes).
- **Standard Reference Catalogue**: The `icd_codes` table is populated only with standard WHO ICD-10 reference definitions for lookup.
- **Persistent Unique Identifiers**:
  - Doctor ID: `DOC-XXXXX`
  - Medical Coder ID: `CDR-XXXXX`
  - Clinic Staff ID: `STF-XXXXX`
  - Supervisor ID: `SUP-XXXXX`
  - Administrator ID: `ADM-XXXXX`
  - Patient ID: `PAT-XXXXX`
  - Encounter ID: `ENC-XXXXX`
  - Report ID: `RPT-XXXXX`
  - Coding Record ID: `CR-XXXXX`
  - Clarification Query ID: `QRY-XXXXX`
  - Review ID: `REV-XXXXX`
  - Next-Stage Handoff ID: `HND-XXXXX`
  - Audit Event ID: `AUD-XXXXX`

---

## Local Development Setup

### 1. Database Configuration
Ensure MySQL 8.0 is running on port 3306. The database `medicode_db` will be created automatically if it does not exist:
```properties
# Local defaults in backend/src/main/resources/application.properties:
spring.datasource.url=jdbc:mysql://localhost:3306/medicode_db?useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC&useUnicode=true&characterEncoding=UTF-8&createDatabaseIfNotExist=true
spring.datasource.username=root
spring.datasource.password=password
spring.jpa.hibernate.ddl-auto=update
```

### 2. Run the Backend
From the project root:
```powershell
cd backend
.\mvnw.cmd spring-boot:run
```
*(On Linux/macOS: `./mvnw spring-boot:run` or `mvn spring-boot:run`)*  
Tomcat starts on port `8080`.

### 3. Run the Frontend
In a separate terminal:
```powershell
cd frontend
npm install
npm run dev
```
Open [http://localhost:5173](http://localhost:5173) in your browser. (API requests are automatically proxied to `http://localhost:8080/api`).

---

## User Roles & Login Navigation
Upon visiting the application, users are greeted by the **White & Blue Landing Page**:
1. **Medical Coder**: Dedicated sign in and sign up page (Full Name, Email, Password with show/hide password toggle). Permanent ID: `CDR-XXXXX`.
2. **Report Submitter**: Dedicated sign in and sign up page for Attending Doctors (`DOC-XXXXX`) and Hospital Staff (`STF-XXXXX`) (Full Name, Hospital affiliation, Email, Password with show/hide password toggle).

---

## Core Features & Workflow Architecture

### 1. White and Blue Healthcare UI Theme
Clean, modern, accessible medical SaaS interface featuring crisp white surfaces, soft blue cards, and bold blue primary actions.

### 2. Auto-Generated Unique Report Codes
Every time a report submitter creates a new report, an auto-generated unique identifier (`RPT-XXXXX`) is instantly generated and displayed prominently at the top of the form, permanently linked to that clinical document.

### 3. Dedicated Task Tabs for Medical Coders
The Coder Workspace is organized into 4 distinct, focused task tabs:
- **Tab 1: Reports Inbox**: View received reports (unsubmitted at top, submitted at bottom), read full clinical notes and attachments.
- **Tab 2: ICD Code Assignment**: Multi-code selection (1 or more codes), designate Principal vs. Secondary diagnoses, and attach clinical evidence excerpts.
- **Tab 3: Doctor Queries**: Highlight any sentence in the report to trigger the query action, drafting non-leading inquiries directly to the doctor.
- **Tab 4: Review & Submit**: 8-point automated compliance check, coder summary notes, and direct one-click submission.

### 4. Diagnostic Relevance Validation Engine
Coders cannot assign ICD codes that are unrelated to the clinical report findings. The relevance engine strictly detects and blocks unrelated codes on both frontend and backend.

### 5. Live Online Internet ICD-10 Search
Coders can search standard CDC/WHO ICD-10 codes live using the NIH / NLM Clinical Tables API across 70,000+ codes, and cache/save any code permanently in the MediCode database.

### 6. Interactive Sentence-Level Doctor Queries
When reading a report, coders can highlight any sentence with their mouse cursor to reveal a floating action button: **[Ask Doctor About This]**, automatically copying the sentence into the clarification query.

### 7. Direct Submission & Inbox Reordering
When the coder submits the coded report, its status transitions to `SUBMITTED`, and the report is automatically sorted to the bottom of the coder's inbox queue.

---

## Automated Verification Suites
- **All 13 Requirements Comprehensive Suite**:
  ```powershell
  powershell -ExecutionPolicy Bypass -File .\test_all_13_requirements.ps1
  ```
- **Draft Lifecycle Suite**:
  ```powershell
  powershell -ExecutionPolicy Bypass -File .\test_draft_workflow.ps1
  ```

---

## Deployment Strategy & Cloud Architecture

MediCode uses a decoupled modern web architecture:
- **Frontend**: Single-Page React application (Static assets served via CDN on **Vercel** or **Netlify**).
- **Backend**: Containerized Spring Boot REST API service (Hosted on **Render**, **Railway**, or **Fly.io**).
- **Database**: Managed MySQL 8.0 instance (Hosted on **Railway MySQL**, **Aiven for MySQL**, or **PlanetScale**).

```
[ User Browser ]
       │
       ▼ (HTTPS)
[ Frontend: Vercel / Netlify ]
       │
       ▼ REST API (HTTPS with CORS)
[ Backend: Render / Railway (Spring Boot) ]
       │
       ▼ JDBC (Encrypted SSL)
[ Database: Managed MySQL 8.0 (Railway / Aiven) ]
```

---

## Environment Variables Reference

Copy `.env.example` to `.env` or set these in your cloud provider's dashboard:

| Variable | Target | Purpose | Example |
| :--- | :--- | :--- | :--- |
| `PORT` | Backend | Port assigned by cloud host | `8080` (Render/Railway sets this automatically) |
| `SPRING_DATASOURCE_URL` | Backend | Cloud MySQL JDBC Connection URL | `jdbc:mysql://junction.proxy.rlwy.net:12345/railway?useSSL=true&allowPublicKeyRetrieval=true&serverTimezone=UTC` |
| `SPRING_DATASOURCE_USERNAME` | Backend | Cloud MySQL Username | `root` or generated user |
| `SPRING_DATASOURCE_PASSWORD` | Backend | Cloud MySQL Password | `<secret-password>` |
| `CORS_ALLOWED_ORIGINS` | Backend | Whitelisted frontend origins (comma-separated or `*`) | `https://medicode.vercel.app,http://localhost:5173` |
| `VITE_API_URL` | Frontend | Public Backend API base URL | `https://medicode-api.onrender.com` |

---

## Step-by-Step Deployment Instructions

### Step 1: Provision a Cloud MySQL Database
Do **not** use `localhost` for your deployed database. Use a managed MySQL service:
1. **Option A: Railway (Recommended - Fastest)**
   - Sign up at [railway.app](https://railway.app).
   - Create a new project and select **Provision MySQL**.
   - Under the MySQL service **Variables / Connect**, copy the `MYSQL_URL` or individual host, port, user, password, and database name.
   - Assemble the JDBC URL:
     ```
     jdbc:mysql://<MYSQLHOST>:<MYSQLPORT>/<MYSQLDATABASE>?useSSL=true&allowPublicKeyRetrieval=true&serverTimezone=UTC&createDatabaseIfNotExist=true
     ```
2. **Option B: Aiven for MySQL**
   - Sign up at [aiven.io](https://aiven.io) and create a free-tier MySQL service.
   - Copy the Service URI and create the corresponding JDBC URL with `useSSL=true`.

### Step 2: Deploy the Backend API (Render / Railway)
1. **Deploying on Render ([render.com](https://render.com))**:
   - Create a **New Web Service** and link your GitHub repository.
   - Set **Root Directory** to `backend`.
   - Choose **Docker** as the Runtime (uses the provided `backend/Dockerfile`), or choose **Java** with build command `./mvnw clean package -DskipTests` and start command `java -jar target/medicode-backend-1.0.0.jar`.
   - In the **Environment Variables** tab, add:
     - `SPRING_DATASOURCE_URL`: (your cloud JDBC URL from Step 1)
     - `SPRING_DATASOURCE_USERNAME`: (your database username)
     - `SPRING_DATASOURCE_PASSWORD`: (your database password)
     - `CORS_ALLOWED_ORIGINS`: `*` (or your Vercel frontend URL once deployed)
   - Click **Deploy Web Service**.
   - Note your public backend URL (e.g. `https://medicode-api.onrender.com`).
   - Test by visiting `https://medicode-api.onrender.com/api/auth/check-admin` in your browser: it will return `{"hasAdmin":false}` or `{"hasAdmin":true}`.

### Step 3: Deploy the Frontend (Vercel / Netlify)
1. **Deploying on Vercel ([vercel.com](https://vercel.com))**:
   - Click **Add New Project** and select your GitHub repository.
   - Set **Root Directory** to `frontend`.
   - Framework Preset will automatically detect **Vite**.
   - In the **Environment Variables** section, add:
     - `VITE_API_URL`: `https://medicode-api.onrender.com` (your backend URL from Step 2)
   - Click **Deploy**.
   - Once deployed, your site will be live on `https://<project-name>.vercel.app`.
   - The included `frontend/vercel.json` ensures all deep routes and page reloads are routed properly to `index.html`.

2. **Deploying on Netlify ([netlify.com](https://netlify.com))**:
   - Add new site from Git, set base directory to `frontend`, build command `npm run build`, publish directory `dist`.
   - Add environment variable `VITE_API_URL`.
   - The included `frontend/public/_redirects` ensures seamless SPA routing.

---

## Alternative: Single-Command Docker Compose

If you have Docker installed and want to run the full stack (MySQL + Backend + Frontend) locally or on a single VPS:
```bash
docker compose up --build
```
- Frontend: `http://localhost:3000`
- Backend API: `http://localhost:8080/api`
- MySQL Database: `localhost:3306`

---

## GitHub Repository Preparation & Push Guide

Follow these steps to safely initialize and push the repository to GitHub:

```bash
# 1. Initialize git (if not already done)
git init

# 2. Verify git status respects .gitignore (secrets, node_modules, and target are ignored)
git status

# 3. Stage all source files and configuration
git add .

# 4. Commit changes
git commit -m "chore: prepare MediCode for production deployment and GitHub"

# 5. Link to your GitHub repository
git remote add origin https://github.com/<your-username>/<your-repo-name>.git

# 6. Push to main branch
git branch -M main
git push -u origin main
```
