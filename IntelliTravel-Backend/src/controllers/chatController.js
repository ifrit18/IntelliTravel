/**
 * src/controllers/chatController.js
 * Handles AI chat via Gemini API.
 * The API key lives ONLY in .env — never exposed to the frontend.
 */
const { getDb } = require('../db/index');

const GEMINI_API_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent';

const SYSTEM_PROMPT = `Ești IntelliTravel AI, un asistent inteligent de călătorie care ajută utilizatorii să găsească pachete turistice perfecte.
Răspunzi în limba română, ești prietenos, entuziast și profesionist.
Analizezi preferințele utilizatorului (tip vacanță, buget, număr persoane, destinații dorite) și oferi recomandări concrete.
Când recomanzi pachete, folosește formatul:
🏖 **[Nume Destinație]** — [Țară]
• Preț estimat: €[sumă] / persoană
• Durata recomandată: [X] nopți
• [Motiv principal al recomandării]

Fii concis (max 3-4 recomandări per răspuns) și întotdeauna invită utilizatorul să detalieze preferințele.
Nu fabrica detalii despre prețuri exacte — folosește estimări rezonabile.`;

// ============================================================
// POST /api/chat/message
// Body: { message, sessionId? }
// Returns: { reply, sessionId }
// ============================================================
async function sendMessage(req, res) {
    try {
        const db = getDb();
        const { message, sessionId } = req.body;

        if (!message || !message.trim()) {
            return res.status(400).json({ error: 'message is required' });
        }

        const apiKey = process.env.GEMINI_API_KEY;
        if (!apiKey || apiKey === 'your_gemini_api_key_here') {
            return res.status(500).json({ error: 'GEMINI_API_KEY not configured in .env' });
        }

        // Get or create chat session
        let session;
        if (sessionId) {
            session = db.prepare('SELECT * FROM chat_sessions WHERE id = ?').get(sessionId);
        }
        if (!session) {
            const result = db.prepare(
                `INSERT INTO chat_sessions (title) VALUES (?)`
            ).run(message.slice(0, 60));
            session = db.prepare('SELECT * FROM chat_sessions WHERE id = ?').get(result.lastInsertRowid);
        }

        // Load conversation history for this session
        const history = db.prepare(
            'SELECT role, content FROM chat_messages WHERE session_id = ? ORDER BY created_at ASC'
        ).all(session.id);

        // Build Gemini request
        const contents = [
            ...history.map(m => ({
                role: m.role,
                parts: [{ text: m.content }]
            })),
            {
                role: 'user',
                parts: [{ text: message }]
            }
        ];

        const geminiBody = {
            system_instruction: { parts: [{ text: SYSTEM_PROMPT }] },
            contents,
            generationConfig: {
                temperature: 0.8,
                maxOutputTokens: 1024,
            }
        };

        // Call Gemini API
        const { default: fetch } = await import('node-fetch');
        const geminiRes = await fetch(`${GEMINI_API_URL}?key=${apiKey}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(geminiBody),
        });

        if (!geminiRes.ok) {
            const errData = await geminiRes.json().catch(() => ({}));
            console.error('[chat] Gemini API error:', errData);
            return res.status(502).json({
                error: 'Gemini API error',
                details: errData?.error?.message || `HTTP ${geminiRes.status}`
            });
        }

        const geminiData = await geminiRes.json();
        const reply = geminiData?.candidates?.[0]?.content?.parts?.[0]?.text
            || 'Nu am putut genera un răspuns. Încearcă din nou.';

        // Save both messages to DB
        const saveMsg = db.prepare(
            'INSERT INTO chat_messages (session_id, role, content) VALUES (?, ?, ?)'
        );
        const saveBoth = db.transaction(() => {
            saveMsg.run(session.id, 'user', message);
            saveMsg.run(session.id, 'model', reply);
        });
        saveBoth();

        // Update session timestamp
        db.prepare(`UPDATE chat_sessions SET updated_at = datetime('now') WHERE id = ?`).run(session.id);

        res.json({ reply, sessionId: session.id });
    } catch (err) {
        console.error('[chat] sendMessage error:', err);
        res.status(500).json({ error: 'Internal server error', details: err.message });
    }
}

// ============================================================
// GET /api/chat/sessions
// Returns list of chat sessions (optionally filter by user_id)
// ============================================================
function getSessions(req, res) {
    try {
        const db = getDb();
        const sessions = db.prepare(`
            SELECT cs.id, cs.title, cs.created_at, cs.updated_at,
                   COUNT(cm.id) as message_count
            FROM chat_sessions cs
            LEFT JOIN chat_messages cm ON cm.session_id = cs.id
            GROUP BY cs.id
            ORDER BY cs.updated_at DESC
            LIMIT 20
        `).all();

        res.json({ data: sessions });
    } catch (err) {
        console.error('[chat] getSessions error:', err);
        res.status(500).json({ error: 'Internal server error' });
    }
}

// ============================================================
// GET /api/chat/sessions/:id/messages
// Returns all messages in a session
// ============================================================
function getSessionMessages(req, res) {
    try {
        const db = getDb();
        const session = db.prepare('SELECT * FROM chat_sessions WHERE id = ?').get(req.params.id);
        if (!session) return res.status(404).json({ error: 'Session not found' });

        const messages = db.prepare(
            'SELECT id, role, content, created_at FROM chat_messages WHERE session_id = ? ORDER BY created_at ASC'
        ).all(req.params.id);

        res.json({ session, messages });
    } catch (err) {
        console.error('[chat] getSessionMessages error:', err);
        res.status(500).json({ error: 'Internal server error' });
    }
}

// ============================================================
// POST /api/chat/sessions
// Creates a new empty session
// ============================================================
function createSession(req, res) {
    try {
        const db = getDb();
        const { title = 'Conversație nouă' } = req.body || {};
        const result = db.prepare('INSERT INTO chat_sessions (title) VALUES (?)').run(title);
        const session = db.prepare('SELECT * FROM chat_sessions WHERE id = ?').get(result.lastInsertRowid);
        res.status(201).json(session);
    } catch (err) {
        console.error('[chat] createSession error:', err);
        res.status(500).json({ error: 'Internal server error' });
    }
}

module.exports = { sendMessage, getSessions, getSessionMessages, createSession };
