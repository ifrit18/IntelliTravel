/**
 * app.js — Logica principală IntelliTravel (index.html + pagini cu widget AI)
 */

document.addEventListener('DOMContentLoaded', () => {

    // ============================
    // 1. STICKY NAVBAR
    // ============================
    const navbar = document.getElementById('navbar');
    if (navbar && !navbar.classList.contains('scrolled')) {
        window.addEventListener('scroll', () => {
            navbar.classList.toggle('scrolled', window.scrollY > 50);
        });
    }

    // ============================
    // 2. SEARCH TABS
    // ============================
    const tabStandard = document.getElementById('tab-standard');
    const tabAi = document.getElementById('tab-ai');
    const searchStandard = document.getElementById('search-standard');
    const searchAI = document.getElementById('search-ai');

    if (tabStandard && tabAi) {
        tabStandard.addEventListener('click', () => {
            tabStandard.classList.add('active');
            tabAi.classList.remove('active');
            searchStandard?.classList.remove('hidden');
            searchAI?.classList.add('hidden');
        });
        tabAi.addEventListener('click', () => {
            tabAi.classList.add('active');
            tabStandard.classList.remove('active');
            searchAI?.classList.remove('hidden');
            searchStandard?.classList.add('hidden');
        });
    }

    // AI Search from hero
    const btnAiSearch = document.getElementById('btn-ai-search');
    const aiSearchInput = document.getElementById('search-ai-input');
    if (btnAiSearch && aiSearchInput) {
        btnAiSearch.addEventListener('click', () => {
            const query = aiSearchInput.value.trim();
            if (query) {
                sessionStorage.setItem('it_ai_query', query);
                window.location.href = 'pages/packages.html';
            } else {
                window.location.href = 'pages/packages.html';
            }
        });
        aiSearchInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') btnAiSearch.click();
        });
    }

    // ============================
    // 3. AUTH MODAL
    // ============================
    const authModal = document.getElementById('auth-modal');
    const formLogin = document.getElementById('form-login');
    const formRegister = document.getElementById('form-register');

    function openLoginModal() {
        authModal?.classList.add('active');
        formLogin?.classList.remove('hidden');
        formRegister?.classList.add('hidden');
    }
    function openRegisterModal() {
        authModal?.classList.add('active');
        formRegister?.classList.remove('hidden');
        formLogin?.classList.add('hidden');
    }
    function closeModal() {
        authModal?.classList.remove('active');
    }

    document.getElementById('btn-open-login')?.addEventListener('click', (e) => { e.preventDefault(); openLoginModal(); });
    document.getElementById('btn-open-register')?.addEventListener('click', (e) => { e.preventDefault(); openRegisterModal(); });
    document.getElementById('modal-close')?.addEventListener('click', closeModal);
    authModal?.addEventListener('click', (e) => { if (e.target === authModal) closeModal(); });
    document.getElementById('go-register')?.addEventListener('click', (e) => { e.preventDefault(); openRegisterModal(); });
    document.getElementById('go-login')?.addEventListener('click', (e) => { e.preventDefault(); openLoginModal(); });
    document.getElementById('footer-login')?.addEventListener('click', (e) => { e.preventDefault(); openLoginModal(); });
    document.getElementById('footer-register')?.addEventListener('click', (e) => { e.preventDefault(); openRegisterModal(); });

    // Plan buttons → open register
    document.querySelectorAll('.btn-plan').forEach(btn => {
        btn.addEventListener('click', (e) => {
            if (!btn.id.includes('agency')) openRegisterModal();
        });
    });
    document.getElementById('btn-plan-agency')?.addEventListener('click', () => {
        alert('Contactează-ne la contact@intellitravel.ro pentru a activa planul Agenție.');
    });

    // Login submit
    document.getElementById('btn-do-login')?.addEventListener('click', async () => {
        const email    = document.getElementById('login-email')?.value.trim();
        const pass     = document.getElementById('login-pass')?.value;
        if (!email || !pass) { alert('Completează email-ul și parola.'); return; }

        try {
            const res  = await fetch('http://localhost:3001/api/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password: pass }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || 'Eroare login');

            localStorage.setItem('it_user', JSON.stringify(data.user));
            closeModal();
            window.location.href = data.user.type === 'agency' ? 'pages/dashboard-agency.html' : 'pages/dashboard-client.html';
        } catch (err) {
            alert(`Eroare login: ${err.message}`);
        }
    });

    // Register submit
    document.getElementById('btn-do-register')?.addEventListener('click', async () => {
        const name  = document.getElementById('reg-name')?.value.trim();
        const email = document.getElementById('reg-email')?.value.trim();
        const pass  = document.getElementById('reg-pass')?.value;
        const type  = document.getElementById('reg-type')?.value || 'client';

        if (!name || !email || !pass) { alert('Completează toate câmpurile obligatorii.'); return; }
        if (pass.length < 6) { alert('Parola trebuie să aibă minim 6 caractere.'); return; }

        try {
            const res  = await fetch('http://localhost:3001/api/auth/register', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name, email, password: pass, type }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || 'Eroare înregistrare');

            localStorage.setItem('it_user', JSON.stringify(data.user));
            closeModal();
            window.location.href = type === 'agency' ? 'pages/dashboard-agency.html' : 'pages/dashboard-client.html';
        } catch (err) {
            alert(`Eroare înregistrare: ${err.message}`);
        }
    });

    // "Încearcă gratuit" button in How It Works
    document.getElementById('btn-start-chat')?.addEventListener('click', () => {
        const user = JSON.parse(localStorage.getItem('it_user') || 'null');
        if (user) {
            window.location.href = 'pages/dashboard-client.html';
        } else {
            openRegisterModal();
        }
    });

    // ============================
    // 4. FLOATING AI WIDGET
    // ============================
    const aiButton = document.getElementById('ai-button');
    const aiWindow = document.getElementById('ai-window');
    const closeAi = document.getElementById('close-ai');
    const aiInput = document.getElementById('ai-input');
    const aiSendBtn = document.getElementById('ai-send-btn');
    const aiChatBody = document.getElementById('ai-chat-body');
    const aiTyping = document.getElementById('ai-typing');

    if (aiButton && aiWindow) {
        aiButton.addEventListener('click', () => aiWindow.classList.toggle('active'));
        closeAi?.addEventListener('click', () => aiWindow.classList.remove('active'));
    }

    // ── AI Widget — session tracking
    let widgetSessionId = null;

    function addWidgetMessage(text, isUser = false) {
        if (!aiChatBody) return;

        if (isUser) {
            const el = document.createElement('div');
            el.className = 'user-message';
            el.innerHTML = `<div class="user-msg-bubble">${text}</div>`;
            aiChatBody.appendChild(el);
        } else {
            const wrap = document.createElement('div');
            wrap.className = 'ai-message';
            wrap.innerHTML = `<div class="ai-msg-avatar">AI</div><div class="ai-msg-bubble" style="white-space:pre-line">${text}</div>`;
            aiChatBody.appendChild(wrap);
        }
        aiChatBody.scrollTop = aiChatBody.scrollHeight;
    }

    async function sendWidgetMessage() {
        const msg = aiInput?.value.trim();
        if (!msg) return;
        aiInput.value    = '';
        aiInput.disabled = true;

        addWidgetMessage(msg, true);
        if (aiTyping) aiTyping.style.display = 'flex';

        try {
            const res  = await fetch('http://localhost:3001/api/chat/message', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ message: msg, sessionId: widgetSessionId }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);

            if (aiTyping) aiTyping.style.display = 'none';
            widgetSessionId = data.sessionId;
            addWidgetMessage(data.reply, false);

            // After a few exchanges, suggest dashboard
            const msgs = aiChatBody?.querySelectorAll('.ai-message, .user-message');
            if (msgs && msgs.length >= 6) {
                setTimeout(() => {
                    addWidgetMessage('💡 Pentru recomandări complete și personalizate, încearcă <strong><a href="pages/dashboard-client.html" style="color:var(--primary)">Dashboard-ul AI</a></strong>!', false);
                }, 500);
            }
        } catch (err) {
            if (aiTyping) aiTyping.style.display = 'none';
            addWidgetMessage(`❌ Eroare: ${err.message}\nAsigură-te că backend-ul rulează pe portul 3001.`, false);
        } finally {
            if (aiInput) aiInput.disabled = false;
            aiInput?.focus();
        }
    }

    aiSendBtn?.addEventListener('click', sendWidgetMessage);
    aiInput?.addEventListener('keypress', (e) => { if (e.key === 'Enter') sendWidgetMessage(); });

    // ============================
    // 5. SMOOTH SCROLL (anchor links)
    // ============================
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', (e) => {
            const target = document.querySelector(anchor.getAttribute('href'));
            if (target) {
                e.preventDefault();
                target.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
        });
    });

    // ============================
    // 6. SESSION: AI query from hero
    // ============================
    const savedQuery = sessionStorage.getItem('it_ai_query');
    if (savedQuery && window.location.pathname.includes('packages')) {
        sessionStorage.removeItem('it_ai_query');
        // Trigger AI search on packages page if available
        setTimeout(() => {
            const aiInput = document.getElementById('ai-catalog-input');
            const aiBtn = document.getElementById('ai-catalog-btn');
            if (aiInput && aiBtn) {
                aiInput.value = savedQuery;
                aiBtn.click();
            }
        }, 300);
    }

    // ============================
    // 7. NAVBAR USER STATE
    // ============================
    const user = JSON.parse(localStorage.getItem('it_user') || 'null');
    if (user) {
        const navActions = document.querySelector('.nav-actions');
        if (navActions) {
            const initials = user.name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || 'U';
            navActions.innerHTML = `
                <a href="pages/${user.type === 'agency' ? 'dashboard-agency' : 'dashboard-client'}.html" class="btn-dashboard">Dashboard</a>
                <div style="width:36px;height:36px;border-radius:50%;background:var(--accent);color:white;font-size:13px;font-weight:700;display:flex;align-items:center;justify-content:center;cursor:pointer;" title="${user.name}">${initials}</div>
            `;
        }
    }
});
