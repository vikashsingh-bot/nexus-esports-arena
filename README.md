# Nexus Esports Arena – Online Tournament Registration Platform
> **Project-I (B308) | BCA 3rd Semester | Academic Session 2026-27**  
> **Institute:** M.M. Institute of Computer Technology & Business Management (MMICT&BM), Maharishi Markandeshwar (Deemed to be University), Mullana-Ambala, Haryana  
> **Guide:** Dr. Poonam Singh  
> **Development Team:**  
> - **Avinash Kumar** (Roll No: `13250241`)  
> - **Vikash Singh Maharana** (Roll No: `13250566`)  

---

## 1. Project Overview

**Nexus Esports Arena** is a full-stack collegiate esports tournament registration platform featuring:
- **Custom Tactical Arena Hero** (`assets/hero-arena.svg`) — 100% original geometric vector artwork.
- **10 Active Tournaments across 4 Genres** (Battle Royale, FPS, MOBA, Sports/Fighting) with instant client-side genre filtering, live search, and real-time slot tracking.
- **1-Click Registration Pre-Fill & Validation** — Clicking **Register** on any card auto-selects the game and smoothly scrolls to the registration form.
- **Persistent Full-Stack Backend** — Zero-dependency Node.js + built-in SQLite (`node:sqlite`) server (`server.js`) alongside Java Servlet (`RegisterServlet.java`) and MySQL schema (`schema.sql` / `database/mysql_schema.sql`).
- **Player Login & Tournament Passes Portal** — Players can sign in by email to inspect or withdraw their tournament entries.
- **Admin Access & User Management Console** — Password-authenticated admin dashboard (`scrypt` + HMAC-SHA256 cookies) to manage registrations, suspend/delete user accounts, update tournament capacities/statuses, moderate feedback, and export CSV reports.
- **Community Feedback & Ratings System** — Interactive 5-star review form and live community feedback wall.

---

## 2. Repository Structure (GitHub-Ready)

```text
Nexus Esports Arena/
├── index.html                  # Single-page UI (Hero, Shelf, Leaderboard, Register, Feedback, Modals)
├── style.css                   # Clean dark esports styling & responsive media queries
├── script.js                   # Client logic (filtering, search, validation, feedback, admin UI)
├── server.js                   # Full-stack Node.js + SQLite backend & REST API
├── nexus_arena.db              # Pre-initialized single-file SQLite database
├── package.json                # Node.js project manifest (npm start)
├── .gitignore                  # GitHub ignore rules
├── RegisterServlet.java        # Java Servlet (HTTP GET/POST) for Apache Tomcat
├── schema.sql                  # Root MySQL database schema & seed data
├── README.md                   # Complete project & setup documentation
├── assets/
│   ├── hero-arena.svg          # Custom original vector arena backdrop
│   └── card-*.jpg              # Game card artwork thumbnails
├── database/
│   ├── mysql_schema.sql        # Full MySQL 8.0+ DDL + Views + Seed data
│   └── sqlite_schema.sql       # Portable SQLite DDL script
└── WEB-INF/
    └── web.xml                 # Tomcat Servlet deployment descriptor
```

---

## 3. Database Architecture

The database includes 6 relational tables (`tournaments`, `players`, `registrations`, `leaderboard`, `feedback`, `admins`):
- **MySQL Setup:** Run `database/mysql_schema.sql` (or `schema.sql`) in MySQL Workbench / CLI.
- **SQLite Setup:** `server.js` automatically initializes and persists `nexus_arena.db` on startup using `PRAGMA journal_mode = DELETE;` so the database stays a clean single file for GitHub commits.

---

## 4. Quick Start

### Option A: Run Node.js + SQLite Full-Stack Server (Recommended)
Requires **Node.js >= 22.5.0** (zero `npm install` needed):
```bash
npm start
# or
node server.js
```
Open **[http://localhost:3000](http://localhost:3000)** in your browser.

### Option B: Deploy Java Servlet on Apache Tomcat + MySQL
1. Execute `database/mysql_schema.sql` in MySQL.
2. Copy `mysql-connector-j-8.x.x.jar` into Tomcat's `lib/` directory.
3. Update `DB_USER` / `DB_PASSWORD` in `RegisterServlet.java` if needed.
4. Compile `RegisterServlet.java` into `WEB-INF/classes` and deploy to Tomcat `webapps/`.

---

## 5. Admin Console Access

Click **Admin** in the top-right navigation bar to open the Administrator Management Console:
- **Admin Email:** `admin@nexusarena.edu`
- **Password:** `NexusAdmin@2026`

Inside the console you can:
1. **Registrations:** Search entries, change status (`VERIFIED` / `PENDING` / `DISQUALIFIED`), delete entries, or **Export CSV**.
2. **Manage Users:** View all player accounts, **Suspend / Activate** users, or **Delete** a user account (automatically freeing their tournament slots).
3. **Tournaments:** Toggle tournament status (`OPEN` / `LIVE` / `CLOSED`) and update `max_slots`.
4. **Feedback:** Review user ratings/comments, toggle `NEW` / `REVIEWED`, or remove spam.
