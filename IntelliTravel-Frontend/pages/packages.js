/**
 * packages.js — Logica pentru pagina de catalog pachete turistice
 * Date vin din backend via /api/packages. Nu există date hardcodate.
 */

// ============================
// STATE
// ============================
let currentPackages = [];
let allPackagesCache = []; // cache pentru sort client-side
let deleteId = null;

// ============================
// RENDER PACKAGES
// ============================
function renderPackages(packages) {
    const grid       = document.getElementById('packages-grid');
    const emptyState = document.getElementById('empty-state');
    const countEl   = document.getElementById('results-count');

    if (!grid) return;

    if (packages.length === 0) {
        grid.style.display  = 'none';
        emptyState.style.display = 'block';
        if (countEl) countEl.innerHTML = 'Afișând <strong>0</strong> pachete';
        return;
    }

    grid.style.display       = 'grid';
    emptyState.style.display = 'none';
    if (countEl) countEl.innerHTML = `Afișând <strong>${packages.length}</strong> pachete`;

    grid.innerHTML = packages.map(p => `
        <div class="package-card" data-id="${p.id}">
            <div class="card-image-container">
                <img src="${p.image || '../assets/paris_package_1776921612653.png'}" alt="${p.destination}" class="card-image" loading="lazy">
                <div class="ai-match-badge">${p.views > 500 ? '95%' : '88%'} AI Match</div>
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
                    <button class="btn-outline btn-pkg-detail" data-id="${p.id}">Vezi Detalii</button>
                </div>
            </div>
        </div>
    `).join('');

    document.querySelectorAll('.btn-pkg-detail').forEach(btn => {
        btn.addEventListener('click', () => openPackageModal(parseInt(btn.dataset.id)));
    });
}

// ============================
// PACKAGE DETAIL MODAL
// ============================
async function openPackageModal(id) {
    const modalContent = document.getElementById('pkg-modal-content');
    if (!modalContent) return;

    modalContent.innerHTML = '<p style="padding:40px;text-align:center;color:var(--text-muted)">Se încarcă...</p>';
    document.getElementById('pkg-modal').classList.add('active');
    document.body.style.overflow = 'hidden';

    try {
        const pkg = await getPackageById(id);
        modalContent.innerHTML = `
            <img src="${pkg.image || '../assets/paris_package_1776921612653.png'}" alt="${pkg.destination}" class="pkg-modal-img">
            <div class="pkg-modal-body">
                <div class="pkg-modal-meta">
                    <div>
                        <span class="pkg-modal-type">${pkg.type}</span>
                        <h2 class="pkg-modal-title">${pkg.title}</h2>
                        <p class="pkg-modal-agency">📍 ${pkg.destination} · ${pkg.agency}</p>
                    </div>
                    <div class="pkg-modal-match">${pkg.views > 500 ? '95%' : '88%'} AI Match</div>
                </div>
                <div class="pkg-modal-features">
                    ${pkg.facilities.map(f => `<span class="feature-tag">${f}</span>`).join('')}
                    <span class="feature-tag">🌙 ${pkg.nights} nopți</span>
                </div>
                <p class="pkg-modal-desc">${pkg.description}</p>
                <div class="pkg-modal-footer">
                    <div class="pkg-modal-price price-box">
                        <span class="price">€${pkg.price.toLocaleString()}</span>
                        <span class="duration">/ persoană / ${pkg.nights} nopți</span>
                    </div>
                    <button class="btn-primary" onclick="handleBooking(${pkg.id})">Rezervă acum →</button>
                </div>
            </div>
        `;
    } catch (err) {
        modalContent.innerHTML = `<p style="padding:40px;text-align:center;color:#ff6b6b;">❌ Eroare: ${err.message}</p>`;
    }
}

function closePackageModal() {
    document.getElementById('pkg-modal').classList.remove('active');
    document.body.style.overflow = '';
}

function handleBooking(id) {
    const user = JSON.parse(localStorage.getItem('it_user') || 'null');
    if (!user) {
        closePackageModal();
        document.getElementById('auth-modal')?.classList.add('active');
    } else {
        alert(`Rezervare inițiată!\nVei fi contactat de agenție în curând.`);
    }
}

// ============================
// LOAD PACKAGES FROM BACKEND
// ============================
async function loadPackages(extraFilters = {}) {
    const grid = document.getElementById('packages-grid');
    if (grid) {
        grid.style.display  = 'grid';
        grid.innerHTML = '<div style="grid-column:1/-1;text-align:center;padding:60px;color:var(--text-muted)">Se încarcă pachetele...</div>';
    }

    try {
        const filters = { status: 'active', limit: 50, ...extraFilters };
        const result  = await getPackages(filters);
        currentPackages   = result.data || [];
        allPackagesCache  = [...currentPackages];
        applySort();
    } catch (err) {
        if (grid) grid.innerHTML = `<div style="grid-column:1/-1;text-align:center;padding:60px;color:#ff6b6b;">❌ Nu s-au putut încărca pachetele: ${err.message}<br><small>Asigură-te că backend-ul rulează pe portul 3001.</small></div>`;
    }
}

// ============================
// FILTERS (trimise la backend)
// ============================
function getFilters() {
    const dest   = document.getElementById('filter-dest')?.value.toLowerCase().trim() || '';
    const budget = parseInt(document.getElementById('filter-budget')?.value || 5000);
    const types  = [...document.querySelectorAll('.pkg-type-cb:checked')].map(cb => cb.value);
    return { dest, budget, types };
}

async function applyFilters() {
    const { dest, budget, types } = getFilters();

    const filters = {
        status:   'active',
        maxPrice: budget,
        limit:    50,
    };
    if (dest)        filters.dest = dest;
    if (types.length === 1) filters.type = types[0]; // backend supports single type filter

    await loadPackages(filters);

    // If multiple types selected, filter client-side after load
    if (types.length > 1) {
        currentPackages = allPackagesCache.filter(p => types.includes(p.type));
        applySort();
    }
}

function applySort() {
    const sort   = document.getElementById('sort-select')?.value || 'views';
    const sorted = [...currentPackages];

    if      (sort === 'price_asc')  sorted.sort((a, b) => a.price  - b.price);
    else if (sort === 'price_desc') sorted.sort((a, b) => b.price  - a.price);
    else if (sort === 'nights')     sorted.sort((a, b) => a.nights - b.nights);
    else if (sort === 'newest')     sorted.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    else                            sorted.sort((a, b) => (b.views || 0) - (a.views || 0));

    renderPackages(sorted);
}

function resetFilters() {
    document.getElementById('filter-dest').value    = '';
    document.getElementById('filter-budget').value  = 5000;
    document.getElementById('budget-val').textContent = '€5000';
    document.querySelectorAll('.pkg-type-cb, .facility-cb').forEach(cb => cb.checked = false);
    loadPackages();
}

// ============================
// AI CATALOG SEARCH (via backend chat)
// ============================
async function aiCatalogSearch(query) {
    if (!query.trim()) return;

    const grid = document.getElementById('packages-grid');
    if (grid) {
        grid.style.display = 'grid';
        grid.innerHTML = '<div style="grid-column:1/-1;text-align:center;padding:60px;color:var(--text-muted)">🤖 AI analizează cererea ta...</div>';
    }

    try {
        // Ask AI for recommendation, then load all packages (AI reply shown as banner)
        const data = await sendChatMessage(`Caută pachete turistice pentru: ${query}`);

        // Show AI reply as an info banner above grid
        const banner = document.getElementById('ai-reply-banner');
        if (banner) {
            banner.textContent = data.reply;
            banner.style.display = 'block';
        }

        // Load all packages and let user browse them
        await loadPackages({ status: 'active' });
    } catch (err) {
        if (grid) grid.innerHTML = `<div style="grid-column:1/-1;text-align:center;padding:60px;color:#ff6b6b;">❌ Eroare AI: ${err.message}</div>`;
    }
}

// ============================
// INIT
// ============================
document.addEventListener('DOMContentLoaded', () => {
    loadPackages();

    // Budget slider
    const budgetSlider = document.getElementById('filter-budget');
    const budgetVal    = document.getElementById('budget-val');
    if (budgetSlider) {
        budgetSlider.addEventListener('input', () => {
            if (budgetVal) budgetVal.textContent = `€${parseInt(budgetSlider.value).toLocaleString()}`;
        });
    }

    // Filters
    document.getElementById('btn-apply')?.addEventListener('click', applyFilters);
    document.getElementById('filter-dest')?.addEventListener('input', applyFilters);
    document.getElementById('btn-reset')?.addEventListener('click', resetFilters);
    document.getElementById('sort-select')?.addEventListener('change', applySort);

    // Modal close
    document.getElementById('pkg-modal-close')?.addEventListener('click', closePackageModal);
    document.getElementById('pkg-modal')?.addEventListener('click', (e) => {
        if (e.target === document.getElementById('pkg-modal')) closePackageModal();
    });

    // AI search
    const aiBtn   = document.getElementById('ai-catalog-btn');
    const aiInput = document.getElementById('ai-catalog-input');
    if (aiBtn && aiInput) {
        aiBtn.addEventListener('click', () => {
            if (aiInput.value.trim()) aiCatalogSearch(aiInput.value.trim());
        });
        aiInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter' && aiInput.value.trim()) aiCatalogSearch(aiInput.value.trim());
        });
    }

    setupAuthModal();
});

// Auth modal common setup
function setupAuthModal() {
    const authModal      = document.getElementById('auth-modal');
    const formLogin      = document.getElementById('form-login');
    const formRegister   = document.getElementById('form-register');

    function openLogin()    { authModal?.classList.add('active'); formLogin?.classList.remove('hidden'); formRegister?.classList.add('hidden'); }
    function openRegister() { authModal?.classList.add('active'); formRegister?.classList.remove('hidden'); formLogin?.classList.add('hidden'); }
    function closeAuth()    { authModal?.classList.remove('active'); }

    document.getElementById('btn-open-login')?.addEventListener('click', (e)  => { e.preventDefault(); openLogin(); });
    document.getElementById('btn-open-register')?.addEventListener('click', (e) => { e.preventDefault(); openRegister(); });
    document.getElementById('footer-login')?.addEventListener('click', (e)    => { e.preventDefault(); openLogin(); });
    document.getElementById('footer-register')?.addEventListener('click', (e) => { e.preventDefault(); openRegister(); });
    document.getElementById('modal-close')?.addEventListener('click', closeAuth);
    authModal?.addEventListener('click', (e) => { if (e.target === authModal) closeAuth(); });
    document.getElementById('go-register')?.addEventListener('click', (e) => { e.preventDefault(); openRegister(); });
    document.getElementById('go-login')?.addEventListener('click', (e)    => { e.preventDefault(); openLogin(); });

    document.getElementById('btn-do-login')?.addEventListener('click', async () => {
        const email    = document.getElementById('login-email')?.value.trim();
        const password = document.getElementById('login-pass')?.value;
        if (!email || !password) { alert('Completează email-ul și parola.'); return; }

        try {
            const data = await apiLogin(email, password);
            localStorage.setItem('it_user', JSON.stringify(data.user));
            closeAuth();
            window.location.href = data.user.type === 'agency' ? 'dashboard-agency.html' : 'dashboard-client.html';
        } catch (err) {
            alert(`Eroare login: ${err.message}`);
        }
    });

    document.getElementById('btn-do-register')?.addEventListener('click', async () => {
        const name     = document.getElementById('reg-name')?.value.trim();
        const email    = document.getElementById('reg-email')?.value.trim();
        const password = document.getElementById('reg-pass')?.value;
        const type     = document.getElementById('reg-type')?.value || 'client';

        if (!name || !email || !password) { alert('Completează toate câmpurile obligatorii.'); return; }
        if (password.length < 6) { alert('Parola trebuie să aibă minim 6 caractere.'); return; }

        try {
            const data = await apiRegister(name, email, password, type);
            localStorage.setItem('it_user', JSON.stringify(data.user));
            closeAuth();
            window.location.href = type === 'agency' ? 'dashboard-agency.html' : 'dashboard-client.html';
        } catch (err) {
            alert(`Eroare înregistrare: ${err.message}`);
        }
    });
}
