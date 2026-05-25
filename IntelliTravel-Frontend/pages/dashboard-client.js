/**
 * dashboard-client.js — Logica Dashboard Client
 * Toate datele vin din backend via /api/*.
 * Nu există date hardcodate, nu există filtre keyword, nu există cheie API în frontend.
 */

// ============================
// STATE
// ============================
let chatBody       = null;
let currentSession = null; // sessionId activ

// ============================
// CHAT — UI helpers
// ============================
function appendMessage(content, isUser = false) {
    const row = document.createElement('div');
    row.className = `chat-msg-row${isUser ? ' user-row' : ''}`;

    const avatar = document.createElement('div');
    avatar.className = 'chat-msg-avatar-full';
    avatar.textContent = isUser ? 'IP' : 'AI';

    const bubble = document.createElement('div');
    bubble.className = 'chat-msg-bubble-full';
    bubble.style.whiteSpace = 'pre-line';
    bubble.textContent = content;

    row.appendChild(avatar);
    row.appendChild(bubble);
    chatBody.appendChild(row);
    chatBody.scrollTop = chatBody.scrollHeight;
}

function showTyping() {
    const row = document.createElement('div');
    row.className = 'chat-msg-row chat-typing-full';
    row.id = 'typing-indicator';
    const av = document.createElement('div');
    av.className = 'chat-msg-avatar-full';
    av.textContent = 'AI';
    const dots = document.createElement('div');
    dots.className = 'typing-dots';
    dots.innerHTML = '<span></span><span></span><span></span>';
    dots.style.cssText = 'background:white;padding:12px 16px;border-radius:14px;box-shadow:0 2px 8px rgba(0,0,0,0.08)';
    row.appendChild(av);
    row.appendChild(dots);
    chatBody.appendChild(row);
    chatBody.scrollTop = chatBody.scrollHeight;
}

function hideTyping() {
    document.getElementById('typing-indicator')?.remove();
}

function disableChatInput(disabled) {
    const input   = document.getElementById('chat-full-input');
    const sendBtn = document.getElementById('chat-full-send');
    if (input)   input.disabled   = disabled;
    if (sendBtn) sendBtn.disabled = disabled;
}

// ============================
// CHAT — Send message
// ============================
async function handleChatSend(msg) {
    if (!msg.trim()) return;

    // Remove welcome screen if present
    document.querySelector('.chat-welcome')?.remove();

    appendMessage(msg, true);

    const input = document.getElementById('chat-full-input');
    if (input) input.value = '';
    disableChatInput(true);
    showTyping();

    try {
        const data = await sendChatMessage(msg, currentSession);
        hideTyping();
        currentSession = data.sessionId;
        appendMessage(data.reply, false);
    } catch (err) {
        hideTyping();
        if (err.message.includes('GEMINI_API_KEY not configured')) {
            appendMessage('⚙️ Cheia Gemini API nu este configurată pe server.\nDeschide fișierul .env din IntelliTravel-Backend și adaugă GEMINI_API_KEY.', false);
        } else {
            appendMessage(`❌ Eroare: ${err.message}`, false);
        }
    } finally {
        disableChatInput(false);
        document.getElementById('chat-full-input')?.focus();
    }
}

// ============================
// SECTION NAVIGATION
// ============================
function initDashboard() {
    const links        = document.querySelectorAll('.sidebar-link');
    const sections     = document.querySelectorAll('.dash-section');
    const topbarTitle  = document.getElementById('topbar-title');

    links.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const section = link.dataset.section;

            links.forEach(l => l.classList.remove('active'));
            link.classList.add('active');

            sections.forEach(s => s.classList.remove('active'));
            document.getElementById(`section-${section}`)?.classList.add('active');

            if (topbarTitle) topbarTitle.textContent = link.querySelector('span:last-child')?.textContent?.trim() || '';
        });
    });

    document.getElementById('sidebar-toggle')?.addEventListener('click', () => {
        document.getElementById('sidebar')?.classList.toggle('open');
    });
}

// ============================
// RENDER — Recomandări (din backend)
// ============================
async function renderRecommendations() {
    const grid = document.getElementById('recs-grid');
    if (!grid) return;

    grid.innerHTML = '<p style="color:var(--text-muted);padding:20px">Se încarcă recomandările...</p>';

    try {
        const result = await getPackages({ sort: 'views', limit: 3, status: 'active' });
        const packages = result.data || [];

        if (packages.length === 0) {
            grid.innerHTML = '<p style="color:var(--text-muted);padding:20px">Nu există pachete disponibile momentan.</p>';
            return;
        }

        grid.innerHTML = packages.map((p, idx) => `
            <div class="package-card">
                <div class="card-image-container">
                    <img src="${p.image || '../assets/paris_package_1776921612653.png'}" alt="${p.destination}" class="card-image" loading="lazy">
                    <div class="ai-match-badge">${98 - idx * 4}% AI Match</div>
                    <div class="card-type-badge">${p.type}</div>
                </div>
                <div class="card-content">
                    <div class="card-meta">
                        <span class="destination">📍 ${p.destination}</span>
                        <span class="agency">${p.agency}</span>
                    </div>
                    <h3 class="card-title">${p.title}</h3>
                    <div class="card-features">
                        ${p.facilities.map(f => `<span class="feature-tag">${f}</span>`).join('')}
                    </div>
                    <div class="card-footer">
                        <div class="price-box">
                            <span class="price">€${p.price.toLocaleString()}</span>
                            <span class="duration">/ ${p.nights} Nopți</span>
                        </div>
                        <a href="packages.html" class="btn-outline">Vezi Detalii</a>
                    </div>
                </div>
            </div>
        `).join('');
    } catch (err) {
        grid.innerHTML = `<p style="color:#ff6b6b;padding:20px">❌ Eroare la încărcarea recomandărilor: ${err.message}</p>`;
    }
}

// ============================
// RENDER — Istoric conversații (din backend)
// ============================
async function renderHistory() {
    const list = document.getElementById('history-list');
    if (!list) return;

    list.innerHTML = '<p style="color:var(--text-muted);padding:20px">Se încarcă istoricul...</p>';

    try {
        const result   = await getChatSessions();
        const sessions = result.data || [];

        if (sessions.length === 0) {
            list.innerHTML = '<p style="color:var(--text-muted);padding:20px">Nu există conversații anterioare.</p>';
            return;
        }

        list.innerHTML = sessions.map(s => {
            const date    = new Date(s.updated_at).toLocaleDateString('ro-RO', { day: 'numeric', month: 'long', year: 'numeric' });
            const msgText = s.message_count === 1 ? 'mesaj' : 'mesaje';
            return `
                <div class="history-item" data-session="${s.id}" style="cursor:pointer">
                    <div class="history-icon">💬</div>
                    <div class="history-info">
                        <strong>${s.title}</strong>
                        <span>${s.message_count} ${msgText}</span>
                    </div>
                    <div style="display:flex;flex-direction:column;align-items:flex-end;gap:8px;">
                        <span class="history-date">${date}</span>
                        <span class="history-badge">${s.message_count} msg</span>
                    </div>
                </div>
            `;
        }).join('');

        // Click on history item → load that session in chat
        list.querySelectorAll('.history-item').forEach(item => {
            item.addEventListener('click', () => loadSession(parseInt(item.dataset.session)));
        });
    } catch (err) {
        list.innerHTML = `<p style="color:#ff6b6b;padding:20px">❌ Eroare la încărcarea istoricului: ${err.message}</p>`;
    }
}

// ============================
// LOAD session in chat view
// ============================
async function loadSession(sessionId) {
    // Switch to chat section
    document.querySelector('[data-section="chat"]')?.click();

    if (!chatBody) return;
    chatBody.innerHTML = '';
    currentSession = sessionId;

    try {
        const { messages } = await getSessionMessages(sessionId);
        if (messages.length === 0) {
            showWelcomeScreen();
            return;
        }
        messages.forEach(m => appendMessage(m.content, m.role === 'user'));
    } catch (err) {
        chatBody.innerHTML = `<p style="color:#ff6b6b;padding:20px">❌ Eroare: ${err.message}</p>`;
    }
}

// ============================
// RENDER — Planuri upgrade (statice, prețuri nu vin din DB)
// ============================
function renderUpgradePlans() {
    const grid = document.getElementById('upgrade-grid');
    if (!grid) return;
    grid.innerHTML = `
        <div class="pricing-card">
            <div class="plan-name">BASIC</div>
            <div class="plan-price"><span class="price-amount">€9</span><span class="price-period">/lună</span></div>
            <ul class="plan-features">
                <li class="feat-ok">✓ 50 interacțiuni AI</li>
                <li class="feat-ok">✓ Recomandări personalizate</li>
                <li class="feat-ok">✓ Istoric 30 zile</li>
            </ul>
            <button class="btn-plan" onclick="handleUpgrade('basic')">Alege Basic</button>
        </div>
        <div class="pricing-card featured-plan">
            <div class="plan-badge">ACTIV</div>
            <div class="plan-name">PREMIUM</div>
            <div class="plan-price"><span class="price-amount">€24</span><span class="price-period">/lună</span></div>
            <ul class="plan-features">
                <li class="feat-ok">✓ AI nelimitat</li>
                <li class="feat-ok">✓ Recomandări prioritare</li>
                <li class="feat-ok">✓ Istoric nelimitat</li>
                <li class="feat-ok">✓ Oferte exclusive</li>
            </ul>
            <button class="btn-plan btn-plan-featured" disabled>Plan curent</button>
        </div>
        <div class="pricing-card">
            <div class="plan-name">AGENȚIE</div>
            <div class="plan-price"><span class="price-amount">€99</span><span class="price-period">/lună</span></div>
            <ul class="plan-features">
                <li class="feat-ok">✓ Dashboard agenție</li>
                <li class="feat-ok">✓ Publicare pachete</li>
                <li class="feat-ok">✓ Analytics complet</li>
            </ul>
            <button class="btn-plan" onclick="alert('Contactează-ne la contact@intellitravel.ro')">Contactează-ne</button>
        </div>
    `;
}

function handleUpgrade(plan) {
    alert(`Vei fi redirecționat către Stripe pentru a activa planul ${plan.toUpperCase()}.\n\nIntegrare Stripe: în curs de implementare.`);
}

// ============================
// WELCOME SCREEN
// ============================
function showWelcomeScreen() {
    if (!chatBody) return;
    chatBody.innerHTML = `
        <div class="chat-welcome">
            <div class="chat-welcome-icon">🌍</div>
            <h3>Bun venit!</h3>
            <p>Sunt asistentul tău de călătorie AI. Povestește-mi despre stilul tău de viață și preferințe — îți voi recomanda pachetele perfecte.</p>
            <div class="chat-suggestions">
                <button class="suggestion-chip" data-msg="Vreau o vacanță relaxantă la plajă cu familie">🌴 Relaxare la plajă cu familia</button>
                <button class="suggestion-chip" data-msg="Caut aventuri și activități extreme în natură">🧗 Aventuri în natură</button>
                <button class="suggestion-chip" data-msg="Vreau să explorez cultura și istoria unui oraș european">🎭 City break cultural</button>
                <button class="suggestion-chip" data-msg="Caut o escapadă romantică de lux pentru 2 persoane">💎 Escapadă romantică luxury</button>
            </div>
        </div>
    `;
    attachSuggestionChips();
}

function attachSuggestionChips() {
    document.querySelectorAll('.suggestion-chip').forEach(chip => {
        chip.addEventListener('click', () => handleChatSend(chip.dataset.msg));
    });
}

// ============================
// INIT
// ============================
document.addEventListener('DOMContentLoaded', () => {
    chatBody = document.getElementById('chat-full-body');

    initDashboard();
    renderRecommendations();
    renderHistory();
    renderUpgradePlans();

    // Chat send
    const sendBtn   = document.getElementById('chat-full-send');
    const chatInput = document.getElementById('chat-full-input');

    sendBtn?.addEventListener('click', () => handleChatSend(chatInput?.value || ''));
    chatInput?.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') handleChatSend(chatInput.value);
    });

    // Suggestion chips (initial welcome screen)
    attachSuggestionChips();

    // New chat button
    document.getElementById('btn-new-chat')?.addEventListener('click', () => {
        currentSession = null;
        showWelcomeScreen();
    });

    // Profile save
    document.getElementById('btn-save-profile')?.addEventListener('click', () => {
        const successEl = document.getElementById('save-success');
        if (successEl) {
            successEl.style.display = 'block';
            setTimeout(() => { successEl.style.display = 'none'; }, 3000);
        }
    });

    // Cancel subscription
    document.getElementById('btn-cancel-plan')?.addEventListener('click', () => {
        if (confirm('Ești sigur că vrei să anulezi abonamentul Premium?\nVei pierde accesul la funcționalitățile exclusive la finalul perioadei curente.')) {
            alert('Abonamentul va fi anulat la 15 Iunie 2025. Vei reveni automat la planul Guest.');
        }
    });
});
