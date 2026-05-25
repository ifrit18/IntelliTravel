/**
 * src/db/migrate.js
 * Creates all database tables if they don't exist.
 * Called automatically on server start.
 */
const { getDb } = require('./index');

function runMigrations() {
    const db = getDb();

    db.exec(`
        -- ============================================================
        -- TABLE: users
        -- ============================================================
        CREATE TABLE IF NOT EXISTS users (
            id          INTEGER PRIMARY KEY AUTOINCREMENT,
            name        TEXT    NOT NULL,
            email       TEXT    NOT NULL UNIQUE,
            password    TEXT    NOT NULL,
            type        TEXT    NOT NULL DEFAULT 'client' CHECK(type IN ('client', 'agency')),
            plan        TEXT    NOT NULL DEFAULT 'Guest'  CHECK(plan IN ('Guest', 'Basic', 'Premium', 'Agency')),
            created_at  TEXT    NOT NULL DEFAULT (datetime('now'))
        );

        -- ============================================================
        -- TABLE: packages
        -- ============================================================
        CREATE TABLE IF NOT EXISTS packages (
            id           INTEGER PRIMARY KEY AUTOINCREMENT,
            title        TEXT    NOT NULL,
            destination  TEXT    NOT NULL,
            agency       TEXT    NOT NULL DEFAULT '',
            type         TEXT    NOT NULL,
            price        REAL    NOT NULL,
            nights       INTEGER NOT NULL,
            status       TEXT    NOT NULL DEFAULT 'active' CHECK(status IN ('active', 'inactive')),
            subscription TEXT    NOT NULL DEFAULT 'Guest'  CHECK(subscription IN ('Guest', 'Basic', 'Premium')),
            views        INTEGER NOT NULL DEFAULT 0,
            image        TEXT    NOT NULL DEFAULT '',
            facilities   TEXT    NOT NULL DEFAULT '[]',
            description  TEXT    NOT NULL DEFAULT '',
            created_by   INTEGER REFERENCES users(id) ON DELETE SET NULL,
            created_at   TEXT    NOT NULL DEFAULT (datetime('now')),
            updated_at   TEXT    NOT NULL DEFAULT (datetime('now'))
        );

        -- ============================================================
        -- TABLE: chat_sessions
        -- Each row = one conversation thread
        -- ============================================================
        CREATE TABLE IF NOT EXISTS chat_sessions (
            id         INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id    INTEGER REFERENCES users(id) ON DELETE CASCADE,
            title      TEXT    NOT NULL DEFAULT 'Conversație nouă',
            created_at TEXT    NOT NULL DEFAULT (datetime('now')),
            updated_at TEXT    NOT NULL DEFAULT (datetime('now'))
        );

        -- ============================================================
        -- TABLE: chat_messages
        -- Each row = one message inside a session
        -- ============================================================
        CREATE TABLE IF NOT EXISTS chat_messages (
            id         INTEGER PRIMARY KEY AUTOINCREMENT,
            session_id INTEGER NOT NULL REFERENCES chat_sessions(id) ON DELETE CASCADE,
            role       TEXT    NOT NULL CHECK(role IN ('user', 'model')),
            content    TEXT    NOT NULL,
            created_at TEXT    NOT NULL DEFAULT (datetime('now'))
        );

        -- ============================================================
        -- TABLE: bookings (for future use)
        -- ============================================================
        CREATE TABLE IF NOT EXISTS bookings (
            id          INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id     INTEGER REFERENCES users(id) ON DELETE SET NULL,
            package_id  INTEGER REFERENCES packages(id) ON DELETE SET NULL,
            status      TEXT    NOT NULL DEFAULT 'pending' CHECK(status IN ('pending', 'confirmed', 'cancelled')),
            created_at  TEXT    NOT NULL DEFAULT (datetime('now'))
        );
    `);

    console.log('[DB] Migrations applied successfully.');
}

module.exports = { runMigrations };
