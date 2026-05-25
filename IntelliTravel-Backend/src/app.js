/**
 * src/app.js
 * Express application setup.
 */
const express  = require('express');
const cors     = require('cors');

const packageRoutes = require('./routes/packages');
const authRoutes    = require('./routes/auth');
const chatRoutes    = require('./routes/chat');

const app = express();

// ── Middleware ────────────────────────────────────────────────
app.use(cors({
    origin: '*', // Allow all origins (dev). In production, restrict to your domain.
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
}));
app.use(express.json());

// ── Routes ────────────────────────────────────────────────────
app.use('/api/packages', packageRoutes);
app.use('/api/auth',     authRoutes);
app.use('/api/chat',     chatRoutes);

// ── Health check ──────────────────────────────────────────────
app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// ── 404 fallback ──────────────────────────────────────────────
app.use((_req, res) => {
    res.status(404).json({ error: 'Route not found' });
});

// ── Global error handler ──────────────────────────────────────
app.use((err, _req, res, _next) => {
    console.error('[app] Unhandled error:', err);
    res.status(500).json({ error: 'Internal server error' });
});

module.exports = app;
