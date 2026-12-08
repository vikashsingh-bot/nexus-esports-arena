/**
 * =============================================================================
 * PROJECT: Nexus Esports Arena - Full-Stack Node.js + SQLite Backend Server
 * COURSE:  Project-I (B308), BCA 3rd Semester, Session 2026-27
 * COLLEGE: MMICT&BM, Maharishi Markandeshwar (Deemed to be University)
 * AUTHORS: Avinash Kumar (13250241) & Vikash Singh Maharana (13250566)
 * GUIDE:   Dr. Poonam Singh
 *
 * CAPABILITIES:
 *  - Persistent SQLite Database (nexus_arena.db) via built-in node:sqlite
 *  - Public API: Tournaments, Registrations (RegisterServlet), Leaderboard, Player Passes
 *  - Feedback API: Submit & view community ratings/reviews
 *  - Admin Portal API: Scrypt-hashed Admin auth + HMAC signed sessions, full user &
 *    registration management, tournament controls, feedback moderation, CSV export
 * =============================================================================
 */

const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const querystring = require('querystring');
const { DatabaseSync } = require('node:sqlite');

const PORT = process.env.PORT || 3000;
const PUBLIC_DIR = __dirname;
const DB_PATH = path.join(__dirname, 'nexus_arena.db');
const ADMIN_SECRET = process.env.NEXUS_ADMIN_SECRET || 'nexus-esports-b308-admin-session-secret-2026';

const MIME_TYPES = {
  '.html': 'text/html; charset=UTF-8',
  '.css': 'text/css; charset=UTF-8',
  '.js': 'text/javascript; charset=UTF-8',
  '.json': 'application/json; charset=UTF-8',
  '.sql': 'text/plain; charset=UTF-8',
  '.java': 'text/plain; charset=UTF-8',
  '.md': 'text/markdown; charset=UTF-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.ico': 'image/x-icon'
};

const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
const VALID_FEEDBACK_CATEGORIES = ['Tournament', 'UI/UX', 'Bug Report', 'Suggestion'];

// -----------------------------------------------------------------------------
// 1. SECURITY & PASSWORD / TOKEN HELPERS
// -----------------------------------------------------------------------------
function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash };
}

function verifyPassword(password, salt, expectedHashHex) {
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHashHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function signAdminToken(payloadObj) {
  const payload = Buffer.from(JSON.stringify(payloadObj)).toString('base64url');
  const sig = crypto.createHmac('sha256', ADMIN_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyAdminToken(token) {
  if (!token || typeof token !== 'string' || !token.includes('.')) return null;
  const [payload, sig] = token.split('.');
  const expectedSig = crypto.createHmac('sha256', ADMIN_SECRET).update(payload).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }
  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!decoded.exp || Date.now() > decoded.exp) return null;
    return decoded;
  } catch {
    return null;
  }
}

function parseCookies(req) {
  const header = req.headers.cookie || '';
  const cookies = {};
  header.split(';').forEach(pair => {
    const idx = pair.indexOf('=');
    if (idx > -1) {
      const k = pair.slice(0, idx).trim();
      const v = pair.slice(idx + 1).trim();
      cookies[k] = decodeURIComponent(v);
    }
  });
  return cookies;
}

function getAuthenticatedAdmin(req) {
  const cookies = parseCookies(req);
  const authHeader = req.headers.authorization || '';
  const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const token = cookies.nexus_admin_token || req.headers['x-admin-token'] || bearer;
  return verifyAdminToken(token);
}

// -----------------------------------------------------------------------------
// 2. INITIALIZE SQLITE DATABASE & MIGRATIONS
// -----------------------------------------------------------------------------
const db = new DatabaseSync(DB_PATH);

function initDatabase() {
  // Single-file DELETE journal mode keeps nexus_arena.db clean for GitHub commits
  db.exec(`
    PRAGMA journal_mode = DELETE;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS tournaments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      game_key TEXT UNIQUE NOT NULL,
      display_title TEXT NOT NULL,
      subtitle TEXT NOT NULL,
      category TEXT NOT NULL,
      category_label TEXT NOT NULL,
      image_path TEXT NOT NULL,
      format TEXT NOT NULL,
      prize_pool INTEGER NOT NULL,
      event_date TEXT NOT NULL,
      time_label TEXT NOT NULL,
      viewers_label TEXT NOT NULL,
      max_slots INTEGER NOT NULL,
      registered_count INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'OPEN'
    );

    CREATE TABLE IF NOT EXISTS players (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT UNIQUE NOT NULL,
      player_name TEXT NOT NULL,
      account_status TEXT NOT NULL DEFAULT 'ACTIVE',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      last_login TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS registrations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      entry_code TEXT UNIQUE NOT NULL,
      player_name TEXT NOT NULL,
      email TEXT NOT NULL,
      team_name TEXT DEFAULT '',
      game TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'VERIFIED',
      registered_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(email, game)
    );

    CREATE TABLE IF NOT EXISTS leaderboard (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      team_or_player TEXT NOT NULL,
      game TEXT NOT NULL,
      matches_played INTEGER NOT NULL,
      wins INTEGER NOT NULL,
      points INTEGER NOT NULL,
      college TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS feedback (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'Suggestion',
      rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
      message TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'NEW',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS admins (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT UNIQUE NOT NULL,
      display_name TEXT NOT NULL,
      password_salt TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'SUPER_ADMIN',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);

  // Safe column migrations for existing nexus_arena.db files
  const playerCols = db.prepare('PRAGMA table_info(players)').all().map(c => c.name);
  if (!playerCols.includes('account_status')) {
    db.exec("ALTER TABLE players ADD COLUMN account_status TEXT NOT NULL DEFAULT 'ACTIVE'");
  }
  if (!playerCols.includes('created_at')) {
    db.exec("ALTER TABLE players ADD COLUMN created_at TEXT NOT NULL DEFAULT '2026-12-01 10:00:00'");
  }

  const regCols = db.prepare('PRAGMA table_info(registrations)').all().map(c => c.name);
  if (!regCols.includes('status')) {
    db.exec("ALTER TABLE registrations ADD COLUMN status TEXT NOT NULL DEFAULT 'VERIFIED'");
  }

  // Seed tournaments if empty
  if (db.prepare('SELECT COUNT(*) AS count FROM tournaments').get().count === 0) {
    const insertTourney = db.prepare(`
      INSERT INTO tournaments (
        game_key, display_title, subtitle, category, category_label,
        image_path, format, prize_pool, event_date, time_label, viewers_label,
        max_slots, registered_count, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const seedTournaments = [
      ['BGMI', 'BGMI', 'Erangel Clash Championship', 'battle-royale', 'Battle Royale', 'assets/card-bgmi.jpg', 'Squad (4v4)', 35000, 'Dec 15, 2026', '12 hours ago', '11k Now', 64, 48, 'LIVE'],
      ['Free Fire', 'Free Fire MAX', 'Bermuda Survivors Cup', 'battle-royale', 'Battle Royale', 'assets/card-freefire.jpg', 'Squad (4v4)', 25000, 'Dec 17, 2026', '12 hours ago', '2.5k Now', 48, 32, 'OPEN'],
      ['Valorant', 'Valorant: Zero', 'Radiant Spike 5v5 Showdown', 'fps', 'FPS', 'assets/card-valorant.jpg', '5v5 Standard', 40000, 'Dec 19, 2026', '13 hours ago', '11k Now', 32, 28, 'LIVE'],
      ['Counter-Strike 2', 'Counter-Strike 2', 'Major Collegiate Qualifiers', 'fps', 'FPS', 'assets/card-cs2.jpg', '5v5 MR12', 30000, 'Dec 22, 2026', '22 hours ago', '11k Now', 16, 14, 'OPEN'],
      ['Call of Duty Mobile', 'Call of Duty: Mobile', 'Search & Destroy Series', 'fps', 'FPS', 'assets/card-codm.jpg', '5v5 S&D', 20000, 'Dec 24, 2026', '25 hours ago', '11k Now', 32, 20, 'OPEN'],
      ['League of Legends', 'League of Legends', 'Summoner\'s Rift Invitational', 'moba', 'MOBA', 'assets/card-lol.jpg', '5v5 Draft', 30000, 'Dec 26, 2026', '18 hours ago', '16k Now', 16, 12, 'LIVE'],
      ['Dota 2', 'Dota 2: Aegis', 'Collegiate Captains Trials', 'moba', 'MOBA', 'assets/card-dota2.jpg', '5v5 Captains', 25000, 'Dec 28, 2026', '20 hours ago', '10k Now', 16, 10, 'OPEN'],
      ['Mobile Legends', 'Mobile Legends', 'Land of Dawn Campus Masters', 'moba', 'MOBA', 'assets/card-mlbb.jpg', '5v5 Draft', 15000, 'Jan 02, 2027', '16 hours ago', '9.5k Now', 32, 22, 'OPEN'],
      ['EA FC (FIFA)', 'EA Sports FC', 'Campus Derby 1v1 Knockout', 'sports-fighting', 'Sports', 'assets/card-eafc.jpg', '1v1 Solo', 15000, 'Jan 04, 2027', '21 hours ago', '1.6k Now', 64, 58, 'LIVE'],
      ['Tekken 8', 'Tekken 8', 'Iron Fist Double Elimination', 'sports-fighting', 'Fighting', 'assets/card-tekken.jpg', '1v1 Best of 3', 15000, 'Jan 06, 2027', '23 hours ago', '2.0k Now', 32, 26, 'OPEN']
    ];
    for (const t of seedTournaments) insertTourney.run(...t);
  }

  // Seed initial registrations & sync players table
  if (db.prepare('SELECT COUNT(*) AS count FROM registrations').get().count === 0) {
    const insertReg = db.prepare(`
      INSERT INTO registrations (entry_code, player_name, email, team_name, game, status, registered_at)
      VALUES (?, ?, ?, ?, ?, 'VERIFIED', datetime('now', ?))
    `);
    const upsertPlayer = db.prepare(`
      INSERT INTO players (email, player_name) VALUES (?, ?)
      ON CONFLICT(email) DO NOTHING
    `);
    const seedRegs = [
      ['NX-1001', 'Aman Sharma', 'aman.sharma@mmdu.edu', 'Shadow Five', 'Valorant', '-45 minutes'],
      ['NX-1002', 'Rohan Verma', 'rohan.v@mmdu.edu', 'Erangel Kings', 'BGMI', '-38 minutes'],
      ['NX-1003', 'Priya Nair', 'priya.nair@mmdu.edu', 'Arcane Pulse', 'League of Legends', '-29 minutes'],
      ['NX-1004', 'Sameer Khan', 'sameer.k@mmdu.edu', 'Dust2 Legends', 'Counter-Strike 2', '-21 minutes'],
      ['NX-1005', 'Ananya Gupta', 'ananya.g@mmdu.edu', 'Solo Bracket', 'Tekken 8', '-14 minutes'],
      ['NX-1006', 'Deepak Patel', 'deepak.p@mmdu.edu', 'FC Strikers', 'EA FC (FIFA)', '-6 minutes']
    ];
    for (const r of seedRegs) {
      insertReg.run(...r);
      upsertPlayer.run(r[2], r[1]);
    }
  } else {
    // Ensure players table has entries for any existing registrations
    const regs = db.prepare('SELECT DISTINCT email, player_name FROM registrations').all();
    const upsertPlayer = db.prepare('INSERT INTO players (email, player_name) VALUES (?, ?) ON CONFLICT(email) DO NOTHING');
    for (const r of regs) upsertPlayer.run(r.email, r.player_name);
  }

  // Seed leaderboard if empty
  if (db.prepare('SELECT COUNT(*) AS count FROM leaderboard').get().count === 0) {
    const insertLb = db.prepare(`
      INSERT INTO leaderboard (team_or_player, game, matches_played, wins, points, college)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    const seedLb = [
      ['Team Horizon', 'Valorant', 14, 12, 2840, 'MMICT&BM, MM(DU)'],
      ['Apex Predators', 'BGMI', 18, 14, 2690, 'MM Engineering, MM(DU)'],
      ['Nova Five', 'Counter-Strike 2', 12, 10, 2410, 'MMICT&BM, MM(DU)'],
      ['Aegis Vanguard', 'Dota 2', 11, 9, 2280, 'MM(DU) Mullana'],
      ['Rift Monarchs', 'League of Legends', 13, 10, 2195, 'MMICT&BM, MM(DU)'],
      ['Karan "Mishima" S.', 'Tekken 8', 16, 13, 2120, 'BCA 3rd Sem'],
      ['Valkyrie Squad', 'Free Fire', 15, 11, 1980, 'MM(DU) Campus'],
      ['Arjun Mehta', 'EA FC (FIFA)', 12, 9, 1850, 'MMICT&BM, MM(DU)']
    ];
    for (const row of seedLb) insertLb.run(...row);
  }

  // Seed feedback if empty
  if (db.prepare('SELECT COUNT(*) AS count FROM feedback').get().count === 0) {
    const insertFb = db.prepare(`
      INSERT INTO feedback (name, email, category, rating, message, status, created_at)
      VALUES (?, ?, ?, ?, ?, ?, datetime('now', ?))
    `);
    const seedFeedback = [
      ['Ritika Mehra', 'ritika.m@mmdu.edu', 'Tournament', 5, 'Super smooth registration! Clicking Register on Valorant automatically selected my game without hunting for Google Form links.', 'REVIEWED', '-3 hours'],
      ['Kunal Thakur', 'kunal.t@mmdu.edu', 'UI/UX', 5, 'Clean dark esports layout and instant genre filters. Being able to check my pass from the Login modal is very helpful.', 'REVIEWED', '-2 hours'],
      ['Saurav Joshi', 'saurav.j@mmdu.edu', 'Suggestion', 4, 'Love the live slots bar and leaderboard. Would be awesome to add live bracket match timings in the next semester update!', 'NEW', '-35 minutes']
    ];
    for (const f of seedFeedback) insertFb.run(...f);
  }

  // Seed default Admin account if empty
  if (db.prepare('SELECT COUNT(*) AS count FROM admins').get().count === 0) {
    const { salt, hash } = hashPassword('NexusAdmin@2026');
    db.prepare(`
      INSERT INTO admins (email, display_name, password_salt, password_hash, role)
      VALUES (?, ?, ?, ?, ?)
    `).run('admin@nexusarena.edu', 'Arena Administrator', salt, hash, 'SUPER_ADMIN');
  }
}

initDatabase();

// -----------------------------------------------------------------------------
// 3. REQUEST / RESPONSE HELPERS
// -----------------------------------------------------------------------------
function readBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', chunk => {
      body += chunk.toString();
      if (body.length > 1e6) {
        req.destroy();
        reject(new Error('Payload too large'));
      }
    });
    req.on('end', () => resolve(body));
    req.on('error', reject);
  });
}

function parseParams(body, contentType = '') {
  if (contentType.includes('application/json')) {
    try {
      return JSON.parse(body || '{}');
    } catch {
      return {};
    }
  }
  return querystring.parse(body || '');
}

function sendJson(res, statusCode, data, extraHeaders = {}) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=UTF-8',
    'Cache-Control': 'no-store',
    ...extraHeaders
  });
  res.end(JSON.stringify(data));
}

function sendError(res, isAjax, statusCode, message) {
  if (isAjax) {
    return sendJson(res, statusCode, { success: false, message });
  }
  res.writeHead(statusCode, { 'Content-Type': 'text/html; charset=UTF-8' });
  return res.end(`
    <!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><title>Registration Error</title></head>
    <body style="background:#0d111a;color:#f8fafc;font-family:Inter,sans-serif;display:flex;align-items:center;justify-content:center;min-height:100vh;">
      <div style="background:#151c2a;border:1px solid #ef4444;border-radius:10px;padding:28px;max-width:440px;text-align:center;">
        <h2 style="color:#ef4444;margin-bottom:10px;">Registration Error</h2>
        <p style="color:#94a3b8;margin-bottom:20px;">${escapeHtml(message)}</p>
        <a href="index.html#registration" style="background:#2563eb;color:#fff;padding:9px 20px;border-radius:6px;text-decoration:none;font-weight:600;">&larr; Back</a>
      </div>
    </body></html>
  `);
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function maskEmail(email) {
  const parts = String(email || '').split('@');
  if (parts.length !== 2) return '***';
  const local = parts[0];
  return `${local.slice(0, Math.min(2, local.length))}***@${parts[1]}`;
}

function csvEscape(val) {
  const s = String(val ?? '');
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

// -----------------------------------------------------------------------------
// 4. HTTP SERVER ROUTER
// -----------------------------------------------------------------------------
const server = http.createServer(async (req, res) => {
  const parsedUrl = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const pathname = parsedUrl.pathname;

  try {
    // =========================================================================
    // PUBLIC API: TOURNAMENTS
    // =========================================================================
    if (req.method === 'GET' && pathname === '/api/tournaments') {
      const category = parsedUrl.searchParams.get('category');
      const rows = (category && category !== 'all')
        ? db.prepare('SELECT * FROM tournaments WHERE category = ? ORDER BY id ASC').all(category)
        : db.prepare('SELECT * FROM tournaments ORDER BY id ASC').all();

      const stats = db.prepare(`
        SELECT
          COUNT(*) AS total_tournaments,
          COALESCE(SUM(prize_pool), 0) AS total_prize_pool,
          COALESCE(SUM(registered_count), 0) AS total_enrolled
        FROM tournaments
      `).get();

      return sendJson(res, 200, { success: true, tournaments: rows, stats });
    }

    // =========================================================================
    // PUBLIC API: REGISTRATIONS (GET / POST / DELETE)
    // =========================================================================
    if (req.method === 'GET' && pathname === '/api/registrations') {
      const lookupEmail = (parsedUrl.searchParams.get('email') || '').trim().toLowerCase();
      if (lookupEmail) {
        const userRegs = db.prepare(`
          SELECT id, entry_code, player_name, email, team_name, game, status, registered_at
          FROM registrations WHERE email = ? ORDER BY id DESC
        `).all(lookupEmail);
        return sendJson(res, 200, { success: true, email: lookupEmail, registrations: userRegs });
      }

      const recent = db.prepare(`
        SELECT id, entry_code, player_name, email, team_name, game, status, registered_at
        FROM registrations ORDER BY id DESC LIMIT 12
      `).all().map(r => ({
        id: r.id,
        entry_code: r.entry_code,
        player_name: r.player_name,
        masked_email: maskEmail(r.email),
        team_name: r.team_name,
        game: r.game,
        status: r.status,
        registered_at: r.registered_at
      }));

      return sendJson(res, 200, { success: true, registrations: recent });
    }

    if (
      req.method === 'POST' &&
      (pathname === '/RegisterServlet' || pathname === '/register' || pathname === '/api/registrations')
    ) {
      const body = await readBody(req);
      const params = parseParams(body, req.headers['content-type']);

      const playerName = String(params.player_name || '').trim();
      const email = String(params.email || '').trim().toLowerCase();
      const teamName = String(params.team_name || '').trim();
      const game = String(params.game || '').trim();

      const isAjax =
        req.headers['x-requested-with'] === 'XMLHttpRequest' ||
        (req.headers['accept'] && req.headers['accept'].includes('application/json')) ||
        pathname === '/api/registrations';

      if (!playerName || playerName.length < 2 || playerName.length > 100) {
        return sendError(res, isAjax, 400, 'Player Name must be between 2 and 100 characters.');
      }
      if (!email || !EMAIL_REGEX.test(email)) {
        return sendError(res, isAjax, 400, 'Please enter a valid email address.');
      }
      if (!game) {
        return sendError(res, isAjax, 400, 'Please select a tournament game.');
      }

      const playerRecord = db.prepare('SELECT account_status FROM players WHERE email = ?').get(email);
      if (playerRecord && playerRecord.account_status === 'SUSPENDED') {
        return sendError(res, isAjax, 403, 'This player account has been suspended by an administrator.');
      }

      const tournament = db.prepare('SELECT * FROM tournaments WHERE game_key = ?').get(game);
      if (!tournament) {
        return sendError(res, isAjax, 400, `Selected game "${game}" is not an active tournament.`);
      }
      if (tournament.status === 'CLOSED') {
        return sendError(res, isAjax, 400, `Registrations for ${tournament.display_title} are currently closed.`);
      }
      if (tournament.registered_count >= tournament.max_slots) {
        return sendError(res, isAjax, 409, `Sorry, ${tournament.display_title} has reached maximum slot capacity.`);
      }

      const existing = db.prepare('SELECT entry_code FROM registrations WHERE email = ? AND game = ?').get(email, game);
      if (existing) {
        return sendError(
          res,
          isAjax,
          409,
          `This email is already registered for ${tournament.display_title} (Entry #${existing.entry_code}).`
        );
      }

      let entryCode = '';
      let insertedId = 0;

      db.exec('BEGIN');
      try {
        const tempCode = `NX-${Math.floor(1000 + Math.random() * 9000)}-${Date.now()}`;
        const insertRes = db.prepare(`
          INSERT INTO registrations (entry_code, player_name, email, team_name, game, status)
          VALUES (?, ?, ?, ?, ?, 'VERIFIED')
        `).run(tempCode, playerName, email, teamName, game);

        insertedId = Number(insertRes.lastInsertRowid);
        entryCode = `NX-${1000 + insertedId}`;

        db.prepare('UPDATE registrations SET entry_code = ? WHERE id = ?').run(entryCode, insertedId);
        db.prepare('UPDATE tournaments SET registered_count = registered_count + 1 WHERE game_key = ?').run(game);
        db.prepare(`
          INSERT INTO players (email, player_name, last_login)
          VALUES (?, ?, datetime('now'))
          ON CONFLICT(email) DO UPDATE SET player_name = excluded.player_name, last_login = datetime('now')
        `).run(email, playerName);

        db.exec('COMMIT');
      } catch (txErr) {
        db.exec('ROLLBACK');
        throw txErr;
      }

      const updatedTourney = db.prepare('SELECT registered_count, max_slots FROM tournaments WHERE game_key = ?').get(game);
      console.log(`[Nexus Arena] Entry Saved: #${entryCode} | ${playerName} | ${game}`);

      if (isAjax) {
        return sendJson(res, 200, {
          success: true,
          message: 'Registration successful! Entry persisted to Nexus Arena database.',
          registrationId: entryCode,
          numericId: insertedId,
          playerName,
          email,
          teamName,
          game,
          tournamentSlots: updatedTourney
        });
      }

      res.writeHead(200, { 'Content-Type': 'text/html; charset=UTF-8' });
      return res.end(`
        <!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><title>Registration Confirmed</title></head>
        <body style="background:#0d111a;color:#f8fafc;font-family:Inter,sans-serif;display:flex;align-items:center;justify-content:center;min-height:100vh;">
          <div style="background:#151c2a;border:1px solid #2563eb;border-radius:12px;max-width:480px;width:100%;padding:30px;text-align:center;">
            <h1>Registration Confirmed</h1>
            <p style="color:#94a3b8;margin:8px 0 18px;">Entry ID: <strong>#${escapeHtml(entryCode)}</strong> — ${escapeHtml(playerName)} (${escapeHtml(game)})</p>
            <a href="index.html" style="display:inline-block;background:#2563eb;color:#fff;padding:10px 22px;border-radius:6px;text-decoration:none;font-weight:600;">Return to Arena Hub</a>
          </div>
        </body></html>
      `);
    }

    if (req.method === 'DELETE' && pathname.startsWith('/api/registrations/')) {
      const idParam = Number(pathname.split('/').pop());
      const emailParam = (parsedUrl.searchParams.get('email') || '').trim().toLowerCase();

      if (!idParam || !emailParam) {
        return sendJson(res, 400, { success: false, message: 'Registration ID and owner email are required.' });
      }

      const existing = db.prepare('SELECT * FROM registrations WHERE id = ? AND email = ?').get(idParam, emailParam);
      if (!existing) {
        return sendJson(res, 404, { success: false, message: 'Registration not found for this account.' });
      }

      db.exec('BEGIN');
      try {
        db.prepare('DELETE FROM registrations WHERE id = ?').run(idParam);
        db.prepare('UPDATE tournaments SET registered_count = MAX(0, registered_count - 1) WHERE game_key = ?').run(existing.game);
        db.exec('COMMIT');
      } catch (err) {
        db.exec('ROLLBACK');
        throw err;
      }

      return sendJson(res, 200, { success: true, message: `Cancelled entry #${existing.entry_code} for ${existing.game}.` });
    }

    // =========================================================================
    // PUBLIC API: LEADERBOARD & PLAYER LOGIN
    // =========================================================================
    if (req.method === 'GET' && pathname === '/api/leaderboard') {
      const gameFilter = parsedUrl.searchParams.get('game');
      const rows = (gameFilter && gameFilter !== 'all')
        ? db.prepare('SELECT * FROM leaderboard WHERE game = ? ORDER BY points DESC').all(gameFilter)
        : db.prepare('SELECT * FROM leaderboard ORDER BY points DESC').all();
      return sendJson(res, 200, { success: true, leaderboard: rows });
    }

    if (req.method === 'POST' && pathname === '/api/login') {
      const body = await readBody(req);
      const params = parseParams(body, req.headers['content-type']);
      const email = String(params.email || '').trim().toLowerCase();
      const playerName = String(params.player_name || '').trim();

      if (!email || !EMAIL_REGEX.test(email)) {
        return sendJson(res, 400, { success: false, message: 'Please enter a valid email address.' });
      }

      const player = db.prepare('SELECT * FROM players WHERE email = ?').get(email);
      if (player && player.account_status === 'SUSPENDED') {
        return sendJson(res, 403, { success: false, message: 'Your player account is suspended. Contact an arena administrator.' });
      }

      const userRegs = db.prepare(`
        SELECT id, entry_code, player_name, email, team_name, game, status, registered_at
        FROM registrations WHERE email = ? ORDER BY id DESC
      `).all(email);

      const resolvedName = playerName || (player && player.player_name) || (userRegs[0] && userRegs[0].player_name) || email.split('@')[0];

      db.prepare(`
        INSERT INTO players (email, player_name, last_login)
        VALUES (?, ?, datetime('now'))
        ON CONFLICT(email) DO UPDATE SET player_name = excluded.player_name, last_login = datetime('now')
      `).run(email, resolvedName);

      return sendJson(res, 200, {
        success: true,
        player: { email, playerName: resolvedName },
        registrations: userRegs
      });
    }

    // =========================================================================
    // PUBLIC API: FEEDBACK SYSTEM
    // =========================================================================
    if (req.method === 'GET' && pathname === '/api/feedback') {
      const rows = db.prepare(`
        SELECT id, name, category, rating, message, status, created_at
        FROM feedback
        ORDER BY id DESC
        LIMIT 20
      `).all();

      const stats = db.prepare(`
        SELECT
          COUNT(*) AS total_count,
          COALESCE(ROUND(AVG(rating), 1), 0) AS average_rating
        FROM feedback
      `).get();

      return sendJson(res, 200, { success: true, feedback: rows, stats });
    }

    if (req.method === 'POST' && pathname === '/api/feedback') {
      const body = await readBody(req);
      const params = parseParams(body, req.headers['content-type']);

      const name = String(params.name || '').trim();
      const email = String(params.email || '').trim().toLowerCase();
      const category = VALID_FEEDBACK_CATEGORIES.includes(params.category) ? params.category : 'Suggestion';
      const rating = Number(params.rating);
      const message = String(params.message || '').trim();

      if (!name || name.length < 2 || name.length > 100) {
        return sendJson(res, 400, { success: false, message: 'Name must be between 2 and 100 characters.' });
      }
      if (!email || !EMAIL_REGEX.test(email)) {
        return sendJson(res, 400, { success: false, message: 'Please provide a valid email address.' });
      }
      if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
        return sendJson(res, 400, { success: false, message: 'Please select a star rating between 1 and 5.' });
      }
      if (!message || message.length < 8 || message.length > 1000) {
        return sendJson(res, 400, { success: false, message: 'Feedback message must be between 8 and 1000 characters.' });
      }

      const info = db.prepare(`
        INSERT INTO feedback (name, email, category, rating, message, status)
        VALUES (?, ?, ?, ?, ?, 'NEW')
      `).run(name, email, category, rating, message);

      const created = db.prepare('SELECT id, name, category, rating, message, status, created_at FROM feedback WHERE id = ?').get(info.lastInsertRowid);
      console.log(`[Nexus Arena] Feedback Received from ${name} (${rating}/5 - ${category})`);

      return sendJson(res, 201, {
        success: true,
        message: 'Thank you! Your feedback has been recorded.',
        item: created
      });
    }

    // =========================================================================
    // ADMIN AUTHENTICATION API
    // =========================================================================
    if (req.method === 'POST' && pathname === '/api/admin/login') {
      const body = await readBody(req);
      const params = parseParams(body, req.headers['content-type']);
      const email = String(params.email || '').trim().toLowerCase();
      const password = String(params.password || '');

      const admin = db.prepare('SELECT * FROM admins WHERE email = ?').get(email);
      if (!admin || !verifyPassword(password, admin.password_salt, admin.password_hash)) {
        return sendJson(res, 401, { success: false, message: 'Invalid administrator email or password.' });
      }

      const token = signAdminToken({
        id: admin.id,
        email: admin.email,
        displayName: admin.display_name,
        role: admin.role,
        exp: Date.now() + 1000 * 60 * 60 * 8 // 8 hours
      });

      return sendJson(
        res,
        200,
        {
          success: true,
          admin: { email: admin.email, displayName: admin.display_name, role: admin.role }
        },
        {
          'Set-Cookie': `nexus_admin_token=${encodeURIComponent(token)}; HttpOnly; Path=/; SameSite=Lax; Max-Age=28800`
        }
      );
    }

    if (req.method === 'POST' && pathname === '/api/admin/logout') {
      return sendJson(
        res,
        200,
        { success: true },
        { 'Set-Cookie': 'nexus_admin_token=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0' }
      );
    }

    if (req.method === 'GET' && pathname === '/api/admin/session') {
      const admin = getAuthenticatedAdmin(req);
      if (!admin) return sendJson(res, 200, { authenticated: false });
      return sendJson(res, 200, {
        authenticated: true,
        admin: { email: admin.email, displayName: admin.displayName, role: admin.role }
      });
    }

    // =========================================================================
    // PROTECTED ADMIN MANAGEMENT ENDPOINTS
    // =========================================================================
    if (pathname.startsWith('/api/admin/')) {
      const admin = getAuthenticatedAdmin(req);
      if (!admin) {
        return sendJson(res, 401, { success: false, message: 'Administrator authentication required.' });
      }

      // GET /api/admin/overview
      if (req.method === 'GET' && pathname === '/api/admin/overview') {
        const registrations = db.prepare('SELECT * FROM registrations ORDER BY id DESC').all();
        const players = db.prepare(`
          SELECT p.*, COUNT(r.id) AS entry_count
          FROM players p
          LEFT JOIN registrations r ON LOWER(p.email) = LOWER(r.email)
          GROUP BY p.id
          ORDER BY p.id DESC
        `).all();
        const tournaments = db.prepare('SELECT * FROM tournaments ORDER BY id ASC').all();
        const feedback = db.prepare('SELECT * FROM feedback ORDER BY id DESC').all();

        return sendJson(res, 200, {
          success: true,
          summary: {
            total_registrations: registrations.length,
            total_players: players.length,
            total_tournaments: tournaments.length,
            total_feedback: feedback.length
          },
          registrations,
          players,
          tournaments,
          feedback
        });
      }

      // GET /api/admin/export (Download CSV of all registrations)
      if (req.method === 'GET' && pathname === '/api/admin/export') {
        const rows = db.prepare('SELECT entry_code, player_name, email, team_name, game, status, registered_at FROM registrations ORDER BY id DESC').all();
        const header = 'Entry Code,Player Name,Email,Team Name,Game,Status,Registered At\n';
        const csvBody = rows
          .map(r => [r.entry_code, r.player_name, r.email, r.team_name, r.game, r.status, r.registered_at].map(csvEscape).join(','))
          .join('\n');

        res.writeHead(200, {
          'Content-Type': 'text/csv; charset=UTF-8',
          'Content-Disposition': 'attachment; filename="nexus-esports-registrations.csv"'
        });
        return res.end(header + csvBody);
      }

      // PATCH /api/admin/registrations/:id
      if (req.method === 'PATCH' && pathname.startsWith('/api/admin/registrations/')) {
        const regId = Number(pathname.split('/').pop());
        const body = await readBody(req);
        const params = parseParams(body, req.headers['content-type']);
        const reg = db.prepare('SELECT * FROM registrations WHERE id = ?').get(regId);
        if (!reg) return sendJson(res, 404, { success: false, message: 'Registration not found.' });

        const allowedStatuses = ['VERIFIED', 'PENDING', 'DISQUALIFIED'];
        const nextStatus = allowedStatuses.includes(params.status) ? params.status : reg.status;
        const nextName = params.player_name ? String(params.player_name).trim() : reg.player_name;
        const nextTeam = params.team_name !== undefined ? String(params.team_name).trim() : reg.team_name;

        db.prepare('UPDATE registrations SET status = ?, player_name = ?, team_name = ? WHERE id = ?')
          .run(nextStatus, nextName, nextTeam, regId);

        return sendJson(res, 200, { success: true, message: `Updated registration #${reg.entry_code}.` });
      }

      // DELETE /api/admin/registrations/:id
      if (req.method === 'DELETE' && pathname.startsWith('/api/admin/registrations/')) {
        const regId = Number(pathname.split('/').pop());
        const reg = db.prepare('SELECT * FROM registrations WHERE id = ?').get(regId);
        if (!reg) return sendJson(res, 404, { success: false, message: 'Registration not found.' });

        db.exec('BEGIN');
        try {
          db.prepare('DELETE FROM registrations WHERE id = ?').run(regId);
          db.prepare('UPDATE tournaments SET registered_count = MAX(0, registered_count - 1) WHERE game_key = ?').run(reg.game);
          db.exec('COMMIT');
        } catch (err) {
          db.exec('ROLLBACK');
          throw err;
        }
        return sendJson(res, 200, { success: true, message: `Deleted registration #${reg.entry_code}.` });
      }

      // PATCH /api/admin/players/:id (ACTIVE / SUSPENDED)
      if (req.method === 'PATCH' && pathname.startsWith('/api/admin/players/')) {
        const playerId = Number(pathname.split('/').pop());
        const body = await readBody(req);
        const params = parseParams(body, req.headers['content-type']);
        const player = db.prepare('SELECT * FROM players WHERE id = ?').get(playerId);
        if (!player) return sendJson(res, 404, { success: false, message: 'User not found.' });

        const nextStatus = params.account_status === 'SUSPENDED' ? 'SUSPENDED' : 'ACTIVE';
        db.prepare('UPDATE players SET account_status = ? WHERE id = ?').run(nextStatus, playerId);
        return sendJson(res, 200, { success: true, message: `User ${player.email} marked as ${nextStatus}.` });
      }

      // DELETE /api/admin/players/:id (Removes user + all their registrations & frees slots)
      if (req.method === 'DELETE' && pathname.startsWith('/api/admin/players/')) {
        const playerId = Number(pathname.split('/').pop());
        const player = db.prepare('SELECT * FROM players WHERE id = ?').get(playerId);
        if (!player) return sendJson(res, 404, { success: false, message: 'User not found.' });

        db.exec('BEGIN');
        try {
          const userRegs = db.prepare('SELECT game FROM registrations WHERE LOWER(email) = LOWER(?)').all(player.email);
          for (const r of userRegs) {
            db.prepare('UPDATE tournaments SET registered_count = MAX(0, registered_count - 1) WHERE game_key = ?').run(r.game);
          }
          db.prepare('DELETE FROM registrations WHERE LOWER(email) = LOWER(?)').run(player.email);
          db.prepare('DELETE FROM players WHERE id = ?').run(playerId);
          db.exec('COMMIT');
        } catch (err) {
          db.exec('ROLLBACK');
          throw err;
        }
        return sendJson(res, 200, { success: true, message: `Deleted user ${player.email} and their tournament entries.` });
      }

      // PATCH /api/admin/tournaments/:id
      if (req.method === 'PATCH' && pathname.startsWith('/api/admin/tournaments/')) {
        const tId = Number(pathname.split('/').pop());
        const body = await readBody(req);
        const params = parseParams(body, req.headers['content-type']);
        const t = db.prepare('SELECT * FROM tournaments WHERE id = ?').get(tId);
        if (!t) return sendJson(res, 404, { success: false, message: 'Tournament not found.' });

        const allowed = ['OPEN', 'LIVE', 'CLOSED'];
        const nextStatus = allowed.includes(params.status) ? params.status : t.status;
        const nextMax = Number(params.max_slots) >= t.registered_count ? Number(params.max_slots) : t.max_slots;

        db.prepare('UPDATE tournaments SET status = ?, max_slots = ? WHERE id = ?').run(nextStatus, nextMax, tId);
        return sendJson(res, 200, { success: true, message: `Updated ${t.display_title} (${nextStatus}, ${nextMax} max slots).` });
      }

      // PATCH /api/admin/feedback/:id
      if (req.method === 'PATCH' && pathname.startsWith('/api/admin/feedback/')) {
        const fId = Number(pathname.split('/').pop());
        const body = await readBody(req);
        const params = parseParams(body, req.headers['content-type']);
        const fb = db.prepare('SELECT * FROM feedback WHERE id = ?').get(fId);
        if (!fb) return sendJson(res, 404, { success: false, message: 'Feedback item not found.' });

        const nextStatus = params.status === 'REVIEWED' ? 'REVIEWED' : 'NEW';
        db.prepare('UPDATE feedback SET status = ? WHERE id = ?').run(nextStatus, fId);
        return sendJson(res, 200, { success: true, message: `Feedback #${fId} marked ${nextStatus}.` });
      }

      // DELETE /api/admin/feedback/:id
      if (req.method === 'DELETE' && pathname.startsWith('/api/admin/feedback/')) {
        const fId = Number(pathname.split('/').pop());
        const info = db.prepare('DELETE FROM feedback WHERE id = ?').run(fId);
        if (info.changes === 0) return sendJson(res, 404, { success: false, message: 'Feedback item not found.' });
        return sendJson(res, 200, { success: true, message: `Deleted feedback #${fId}.` });
      }

      return sendJson(res, 404, { success: false, message: 'Admin endpoint not found.' });
    }

    // =========================================================================
    // STATIC FILE SERVER
    // =========================================================================
    const safeRelPath = pathname === '/' ? 'index.html' : decodeURIComponent(pathname).replace(/^\/+/, '');
    const filePath = path.resolve(PUBLIC_DIR, safeRelPath);

    if (
      !filePath.startsWith(path.resolve(PUBLIC_DIR)) ||
      filePath.endsWith('.db') ||
      filePath.endsWith('.db-wal') ||
      filePath.endsWith('.db-shm') ||
      filePath.endsWith('.db-journal')
    ) {
      res.writeHead(403, { 'Content-Type': 'text/plain; charset=UTF-8' });
      return res.end('Access Denied');
    }

    fs.stat(filePath, (err, stats) => {
      if (err || !stats.isFile()) {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=UTF-8' });
        return res.end('404 Not Found');
      }

      const ext = path.extname(filePath).toLowerCase();
      const contentType = MIME_TYPES[ext] || 'application/octet-stream';
      res.writeHead(200, { 'Content-Type': contentType });
      fs.createReadStream(filePath).pipe(res);
    });
  } catch (err) {
    console.error('[Nexus Arena] Server Error:', err);
    return sendJson(res, 500, { success: false, message: 'Internal server error occurred.' });
  }
});

server.listen(PORT, () => {
  console.log(`\n=============================================================`);
  console.log(`  NEXUS ESPORTS ARENA - FULL-STACK BACKEND SERVER`);
  console.log(`=============================================================`);
  console.log(`  Live URL:    http://localhost:${PORT}`);
  console.log(`  Database:    ${DB_PATH}`);
  console.log(`  Admin Login: admin@nexusarena.edu / NexusAdmin@2026`);
  console.log(`=============================================================\n`);
});
