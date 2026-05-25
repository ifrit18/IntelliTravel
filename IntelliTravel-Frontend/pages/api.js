/**
 * api.js — Shared API helper for IntelliTravel Frontend
 * All HTTP calls to the backend go through this file.
 */

const API_BASE = 'http://localhost:3001/api';

/**
 * Generic fetch wrapper with error handling.
 * Returns parsed JSON on success, throws on error.
 */
async function apiFetch(path, options = {}) {
    const url = `${API_BASE}${path}`;
    const res = await fetch(url, {
        headers: { 'Content-Type': 'application/json', ...options.headers },
        ...options,
    });

    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
        const msg = data?.error || data?.details || `HTTP ${res.status}`;
        throw new Error(msg);
    }
    return data;
}

// ── Packages ─────────────────────────────────────────────────

/**
 * GET /api/packages
 * @param {Object} filters — { dest, type, minPrice, maxPrice, subscription, status, sort, limit, offset }
 */
async function getPackages(filters = {}) {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([k, v]) => { if (v !== undefined && v !== '') params.set(k, v); });
    const qs = params.toString();
    return apiFetch(`/packages${qs ? '?' + qs : ''}`);
}

/**
 * GET /api/packages/:id
 */
async function getPackageById(id) {
    return apiFetch(`/packages/${id}`);
}

/**
 * POST /api/packages
 */
async function createPackage(data) {
    return apiFetch('/packages', { method: 'POST', body: JSON.stringify(data) });
}

/**
 * PUT /api/packages/:id
 */
async function updatePackage(id, data) {
    return apiFetch(`/packages/${id}`, { method: 'PUT', body: JSON.stringify(data) });
}

/**
 * DELETE /api/packages/:id
 */
async function deletePackage(id) {
    return apiFetch(`/packages/${id}`, { method: 'DELETE' });
}

// ── Auth ─────────────────────────────────────────────────────

async function apiLogin(email, password) {
    return apiFetch('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) });
}

async function apiRegister(name, email, password, type) {
    return apiFetch('/auth/register', { method: 'POST', body: JSON.stringify({ name, email, password, type }) });
}

// ── Chat ─────────────────────────────────────────────────────

/**
 * POST /api/chat/message
 * @param {string} message
 * @param {number|null} sessionId
 * Returns { reply, sessionId }
 */
async function sendChatMessage(message, sessionId = null) {
    return apiFetch('/chat/message', {
        method: 'POST',
        body: JSON.stringify({ message, sessionId }),
    });
}

/**
 * GET /api/chat/sessions
 */
async function getChatSessions() {
    return apiFetch('/chat/sessions');
}

/**
 * GET /api/chat/sessions/:id/messages
 */
async function getSessionMessages(sessionId) {
    return apiFetch(`/chat/sessions/${sessionId}/messages`);
}

/**
 * POST /api/chat/sessions
 */
async function createChatSession(title = 'Conversație nouă') {
    return apiFetch('/chat/sessions', { method: 'POST', body: JSON.stringify({ title }) });
}
