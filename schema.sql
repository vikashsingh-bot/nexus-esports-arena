-- =============================================================================
-- Project: Nexus Esports Arena - Online Tournament Registration Platform
-- Course:  Project-I (B308), BCA 3rd Semester, Session 2026-27
-- College: M.M. Institute of Computer Technology & Business Management (MMICT&BM)
--          Maharishi Markandeshwar (Deemed to be University), Mullana-Ambala
-- Team:    Avinash Kumar (Roll No: 13250241) & Vikash Singh Maharana (Roll No: 13250566)
-- Guide:   Dr. Poonam Singh
-- File:    database/mysql_schema.sql (Complete MySQL 8.0+ Relational Database)
-- =============================================================================

CREATE DATABASE IF NOT EXISTS nexus_esports_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE nexus_esports_db;

-- -----------------------------------------------------------------------------
-- 1. TOURNAMENTS TABLE
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS TOURNAMENTS (
    id INT AUTO_INCREMENT PRIMARY KEY,
    game_key VARCHAR(100) NOT NULL UNIQUE,
    display_title VARCHAR(120) NOT NULL,
    subtitle VARCHAR(200) NOT NULL,
    category VARCHAR(50) NOT NULL,
    category_label VARCHAR(50) NOT NULL,
    image_path VARCHAR(255) NOT NULL,
    format VARCHAR(60) NOT NULL,
    prize_pool INT NOT NULL DEFAULT 0,
    event_date VARCHAR(50) NOT NULL,
    max_slots INT NOT NULL DEFAULT 32,
    registered_count INT NOT NULL DEFAULT 0,
    status ENUM('OPEN', 'LIVE', 'CLOSED') NOT NULL DEFAULT 'OPEN',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- -----------------------------------------------------------------------------
-- 2. PLAYERS TABLE
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS PLAYERS (
    id INT AUTO_INCREMENT PRIMARY KEY,
    email VARCHAR(150) NOT NULL UNIQUE,
    player_name VARCHAR(100) NOT NULL,
    account_status ENUM('ACTIVE', 'SUSPENDED') NOT NULL DEFAULT 'ACTIVE',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    last_login TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- -----------------------------------------------------------------------------
-- 3. REGISTRATIONS TABLE (Core Servlet Table)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS REGISTRATIONS (
    id INT AUTO_INCREMENT PRIMARY KEY,
    entry_code VARCHAR(20) NOT NULL UNIQUE,
    player_name VARCHAR(100) NOT NULL,
    email VARCHAR(150) NOT NULL,
    team_name VARCHAR(100) DEFAULT '',
    game VARCHAR(100) NOT NULL,
    status ENUM('VERIFIED', 'PENDING', 'DISQUALIFIED') NOT NULL DEFAULT 'VERIFIED',
    registered_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY unique_player_game (email, game),
    INDEX idx_reg_game (game),
    INDEX idx_reg_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- -----------------------------------------------------------------------------
-- 4. LEADERBOARD TABLE
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS LEADERBOARD (
    id INT AUTO_INCREMENT PRIMARY KEY,
    team_or_player VARCHAR(100) NOT NULL,
    game VARCHAR(100) NOT NULL,
    matches_played INT NOT NULL DEFAULT 0,
    wins INT NOT NULL DEFAULT 0,
    points INT NOT NULL DEFAULT 0,
    college VARCHAR(150) NOT NULL,
    INDEX idx_lb_game (game)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- -----------------------------------------------------------------------------
-- 5. FEEDBACK TABLE (Community Ratings & Reviews)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS FEEDBACK (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(150) NOT NULL,
    category ENUM('Tournament', 'UI/UX', 'Bug Report', 'Suggestion') NOT NULL DEFAULT 'Suggestion',
    rating TINYINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
    message TEXT NOT NULL,
    status ENUM('NEW', 'REVIEWED') NOT NULL DEFAULT 'NEW',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- -----------------------------------------------------------------------------
-- 6. ADMINS TABLE (Admin Portal Access)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS ADMINS (
    id INT AUTO_INCREMENT PRIMARY KEY,
    email VARCHAR(150) NOT NULL UNIQUE,
    display_name VARCHAR(100) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(50) NOT NULL DEFAULT 'ADMIN',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- -----------------------------------------------------------------------------
-- 7. REPORTING VIEW
-- -----------------------------------------------------------------------------
CREATE OR REPLACE VIEW V_TOURNAMENT_SUMMARY AS
SELECT
    t.game_key,
    t.display_title,
    t.category_label,
    t.prize_pool,
    t.registered_count,
    t.max_slots,
    t.status,
    COUNT(r.id) AS verified_db_entries
FROM TOURNAMENTS t
LEFT JOIN REGISTRATIONS r ON t.game_key = r.game AND r.status = 'VERIFIED'
GROUP BY t.id;

-- -----------------------------------------------------------------------------
-- 8. SEED DATA
-- -----------------------------------------------------------------------------
INSERT IGNORE INTO TOURNAMENTS (game_key, display_title, subtitle, category, category_label, image_path, format, prize_pool, event_date, max_slots, registered_count, status) VALUES
('BGMI', 'BGMI', 'Erangel Clash Championship', 'battle-royale', 'Battle Royale', 'assets/card-bgmi.jpg', 'Squad (4v4)', 35000, 'Dec 15, 2026', 64, 48, 'LIVE'),
('Free Fire', 'Free Fire MAX', 'Bermuda Survivors Cup', 'battle-royale', 'Battle Royale', 'assets/card-freefire.jpg', 'Squad (4v4)', 25000, 'Dec 17, 2026', 48, 32, 'OPEN'),
('Valorant', 'Valorant: Zero', 'Radiant Spike 5v5 Showdown', 'fps', 'FPS', 'assets/card-valorant.jpg', '5v5 Standard', 40000, 'Dec 19, 2026', 32, 28, 'LIVE'),
('Counter-Strike 2', 'Counter-Strike 2', 'Major Collegiate Qualifiers', 'fps', 'FPS', 'assets/card-cs2.jpg', '5v5 MR12', 30000, 'Dec 22, 2026', 16, 14, 'OPEN'),
('Call of Duty Mobile', 'Call of Duty: Mobile', 'Search & Destroy Series', 'fps', 'FPS', 'assets/card-codm.jpg', '5v5 S&D', 20000, 'Dec 24, 2026', 32, 20, 'OPEN'),
('League of Legends', 'League of Legends', 'Summoner''s Rift Invitational', 'moba', 'MOBA', 'assets/card-lol.jpg', '5v5 Draft', 30000, 'Dec 26, 2026', 16, 12, 'LIVE'),
('Dota 2', 'Dota 2: Aegis', 'Collegiate Captains Trials', 'moba', 'MOBA', 'assets/card-dota2.jpg', '5v5 Captains', 25000, 'Dec 28, 2026', 16, 10, 'OPEN'),
('Mobile Legends', 'Mobile Legends', 'Land of Dawn Campus Masters', 'moba', 'MOBA', 'assets/card-mlbb.jpg', '5v5 Draft', 15000, 'Jan 02, 2027', 32, 22, 'OPEN'),
('EA FC (FIFA)', 'EA Sports FC', 'Campus Derby 1v1 Knockout', 'sports-fighting', 'Sports', 'assets/card-eafc.jpg', '1v1 Solo', 15000, 'Jan 04, 2027', 64, 58, 'LIVE'),
('Tekken 8', 'Tekken 8', 'Iron Fist Double Elimination', 'sports-fighting', 'Fighting', 'assets/card-tekken.jpg', '1v1 Best of 3', 15000, 'Jan 06, 2027', 32, 26, 'OPEN');

INSERT IGNORE INTO PLAYERS (email, player_name) VALUES
('aman.sharma@mmdu.edu', 'Aman Sharma'),
('rohan.v@mmdu.edu', 'Rohan Verma'),
('priya.nair@mmdu.edu', 'Priya Nair'),
('sameer.k@mmdu.edu', 'Sameer Khan'),
('ananya.g@mmdu.edu', 'Ananya Gupta'),
('deepak.p@mmdu.edu', 'Deepak Patel');

INSERT IGNORE INTO REGISTRATIONS (entry_code, player_name, email, team_name, game, status) VALUES
('NX-1001', 'Aman Sharma', 'aman.sharma@mmdu.edu', 'Shadow Five', 'Valorant', 'VERIFIED'),
('NX-1002', 'Rohan Verma', 'rohan.v@mmdu.edu', 'Erangel Kings', 'BGMI', 'VERIFIED'),
('NX-1003', 'Priya Nair', 'priya.nair@mmdu.edu', 'Arcane Pulse', 'League of Legends', 'VERIFIED'),
('NX-1004', 'Sameer Khan', 'sameer.k@mmdu.edu', 'Dust2 Legends', 'Counter-Strike 2', 'VERIFIED'),
('NX-1005', 'Ananya Gupta', 'ananya.g@mmdu.edu', 'Solo Bracket', 'Tekken 8', 'VERIFIED'),
('NX-1006', 'Deepak Patel', 'deepak.p@mmdu.edu', 'FC Strikers', 'EA FC (FIFA)', 'VERIFIED');

INSERT INTO LEADERBOARD (team_or_player, game, matches_played, wins, points, college) VALUES
('Team Horizon', 'Valorant', 14, 12, 2840, 'MMICT&BM, MM(DU)'),
('Apex Predators', 'BGMI', 18, 14, 2690, 'MM Engineering, MM(DU)'),
('Nova Five', 'Counter-Strike 2', 12, 10, 2410, 'MMICT&BM, MM(DU)'),
('Aegis Vanguard', 'Dota 2', 11, 9, 2280, 'MM(DU) Mullana'),
('Rift Monarchs', 'League of Legends', 13, 10, 2195, 'MMICT&BM, MM(DU)'),
('Karan "Mishima" S.', 'Tekken 8', 16, 13, 2120, 'BCA 3rd Sem'),
('Valkyrie Squad', 'Free Fire', 15, 11, 1980, 'MM(DU) Campus'),
('Arjun Mehta', 'EA FC (FIFA)', 12, 9, 1850, 'MMICT&BM, MM(DU)');

INSERT INTO FEEDBACK (name, email, category, rating, message, status) VALUES
('Ritika Mehra', 'ritika.m@mmdu.edu', 'Tournament', 5, 'Super smooth registration! Clicking Register on Valorant automatically selected my game without hunting for Google Form links.', 'REVIEWED'),
('Kunal Thakur', 'kunal.t@mmdu.edu', 'UI/UX', 5, 'Clean dark esports layout and instant genre filters. Being able to check my pass from the Login modal is very helpful.', 'REVIEWED'),
('Saurav Joshi', 'saurav.j@mmdu.edu', 'Suggestion', 4, 'Love the live slots bar and leaderboard. Would be awesome to add live bracket match timings in the next semester update!', 'NEW');
