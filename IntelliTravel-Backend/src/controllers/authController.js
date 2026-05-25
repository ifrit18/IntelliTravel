/**
 * src/controllers/authController.js
 * Simple username/password auth stored in SQLite.
 * NOTE: Passwords are stored as-is for simplicity (demo).
 *       In production, use bcrypt hashing.
 */
const { getDb } = require('../db/index');

// ============================================================
// POST /api/auth/register
// Body: { name, email, password, type }
// ============================================================
function register(req, res) {
    try {
        const db = getDb();
        const { name, email, password, type = 'client' } = req.body;

        if (!name || !email || !password) {
            return res.status(400).json({ error: 'Missing required fields: name, email, password' });
        }
        if (!['client', 'agency'].includes(type)) {
            return res.status(400).json({ error: 'type must be "client" or "agency"' });
        }

        const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
        if (existing) {
            return res.status(409).json({ error: 'Email already registered' });
        }

        const result = db.prepare(`
            INSERT INTO users (name, email, password, type)
            VALUES (@name, @email, @password, @type)
        `).run({ name, email, password, type });

        const user = db.prepare('SELECT id, name, email, type, plan, created_at FROM users WHERE id = ?').get(result.lastInsertRowid);
        res.status(201).json({ user });
    } catch (err) {
        console.error('[auth] register error:', err);
        res.status(500).json({ error: 'Internal server error' });
    }
}

// ============================================================
// POST /api/auth/login
// Body: { email, password }
// ============================================================
function login(req, res) {
    try {
        const db = getDb();
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({ error: 'Missing required fields: email, password' });
        }

        const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
        if (!user || user.password !== password) {
            return res.status(401).json({ error: 'Invalid email or password' });
        }

        res.json({
            user: {
                id:    user.id,
                name:  user.name,
                email: user.email,
                type:  user.type,
                plan:  user.plan,
            }
        });
    } catch (err) {
        console.error('[auth] login error:', err);
        res.status(500).json({ error: 'Internal server error' });
    }
}

module.exports = { register, login };
