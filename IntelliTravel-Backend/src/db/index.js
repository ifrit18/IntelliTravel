/**
 * src/db/index.js
 * Singleton connection to the SQLite database.
 */
const Database = require('better-sqlite3');
const path = require('path');

const DB_PATH = path.join(__dirname, '..', '..', 'database.db');

let db;

function getDb() {
    if (!db) {
        db = new Database(DB_PATH);
        // Enable WAL mode for better concurrent performance
        db.pragma('journal_mode = WAL');
        db.pragma('foreign_keys = ON');
    }
    return db;
}

module.exports = { getDb };
