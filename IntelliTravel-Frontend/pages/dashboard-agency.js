/**
 * dashboard-agency.js — Logica Dashboard Agenție
 * CRUD pachete turistice via REST API backend.
 * Nu există date hardcodate sau localStorage pentru pachete.
 */

// ============================
// SECTION NAVIGATION
// ============================
function initSidebar() {
    const links       = document.querySelectorAll('.sidebar-link');
    const sections    = document.querySelectorAll('.dash-section');
    const topbarTitle = document.getElementById('topbar-title');

    links.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const section = link.dataset.section;

            links.forEach(l => l.classList.remove('active'));
            link.classList.add('active');

            sections.forEach(s => s.classList.remove('active'));
            document.getElementById(`section-${section}`)?.classList.add('active');

            if (topbarTitle) topbarTitle.textContent = link.querySelector('span:last-child')?.textContent?.trim() || '';

            if (section === 'packages') loadAndRenderPackages();
            if (section === 'overview') renderOverview();
            if (section === 'add-package') resetPackageForm();
        });
    });

    document.getElementById('sidebar-toggle')?.addEventListener('click', () => {
        document.getElementById('sidebar')?.classList.toggle('open');
    });
}

// ============================
// OVERVIEW
// ============================
async function renderOverview() {
    try {
        const result   = await getPackages({ limit: 100 });
        const packages = result.data || [];
        const active   = packages.filter(p => p.status === 'active').length;

        const statCards = document.querySelectorAll('.stat-card-value');
        if (statCards[0]) statCards[0].textContent = active;

        const topList = document.getElementById('top-pkg-list');
        if (!topList) return;

        const sorted   = [...packages].sort((a, b) => (b.views || 0) - (a.views || 0)).slice(0, 4);
        const maxViews = sorted[0]?.views || 1;

        topList.innerHTML = sorted.map(p => `
            <div class="top-pkg-item">
                <span class="top-pkg-name">${p.title}</span>
                <div class="top-pkg-bar">
                    <div class="top-pkg-bar-fill" style="width:${Math.round((p.views / maxViews) * 100)}%"></div>
                </div>
                <span class="top-pkg-views">${(p.views || 0).toLocaleString()} viz.</span>
            </div>
        `).join('');
    } catch (err) {
        console.error('[overview] error:', err);
    }
}

// ============================
// PACKAGE TABLE
// ============================
async function loadAndRenderPackages(searchQuery = '') {
    const tbody = document.getElementById('pkg-table-body');
    if (!tbody) return;
    tbody.innerHTML = `<tr><td colspan="7" style="text-align:center;padding:40px;color:var(--text-muted);">Se încarcă...</td></tr>`;

    try {
        const filters = { limit: 100 };
        if (searchQuery) filters.dest = searchQuery; // backend caută în title & destination
        const result   = await getPackages(filters);
        renderPackageTable(result.data || []);
    } catch (err) {
        tbody.innerHTML = `<tr><td colspan="7" style="text-align:center;padding:40px;color:#ff6b6b;">❌ Eroare: ${err.message}</td></tr>`;
    }
}

function renderPackageTable(packages) {
    const tbody = document.getElementById('pkg-table-body');
    if (!tbody) return;

    if (packages.length === 0) {
        tbody.innerHTML = `<tr><td colspan="7" style="text-align:center;padding:40px;color:var(--text-muted);">Niciun pachet găsit.</td></tr>`;
        return;
    }

    tbody.innerHTML = packages.map(p => `
        <tr>
            <td><strong>${p.title}</strong></td>
            <td>📍 ${p.destination}</td>
            <td><span class="card-type-badge" style="position:static;background:var(--primary);color:white;display:inline-block;padding:3px 10px;border-radius:999px;font-size:11px;font-weight:700;">${p.type}</span></td>
            <td><strong>€${p.price.toLocaleString()}</strong> / ${p.nights} nopți</td>
            <td>${p.nights} nopți</td>
            <td>
                <span class="${p.status === 'active' ? 'pkg-status-active' : 'pkg-status-inactive'}">
                    ${p.status === 'active' ? 'Activ' : 'Inactiv'}
                </span>
            </td>
            <td>
                <div class="table-actions">
                    <button class="btn-edit" data-id="${p.id}">✏️ Editează</button>
                    <button class="btn-delete" data-id="${p.id}">🗑 Șterge</button>
                </div>
            </td>
        </tr>
    `).join('');

    tbody.querySelectorAll('.btn-edit').forEach(btn => {
        btn.addEventListener('click', () => openEditForm(parseInt(btn.dataset.id)));
    });
    tbody.querySelectorAll('.btn-delete').forEach(btn => {
        btn.addEventListener('click', () => openDeleteModal(parseInt(btn.dataset.id)));
    });
}

// ============================
// PACKAGE SEARCH
// ============================
function initPackageSearch() {
    let debounceTimer;
    document.getElementById('pkg-search')?.addEventListener('input', (e) => {
        clearTimeout(debounceTimer);
        debounceTimer = setTimeout(() => loadAndRenderPackages(e.target.value.trim()), 300);
    });
}

// ============================
// ADD / EDIT PACKAGE FORM
// ============================
function resetPackageForm() {
    document.getElementById('edit-pkg-id').value     = '';
    document.getElementById('pkg-title').value       = '';
    document.getElementById('pkg-dest').value        = '';
    document.getElementById('pkg-type').value        = '';
    document.getElementById('pkg-price').value       = '';
    document.getElementById('pkg-nights').value      = '';
    document.getElementById('pkg-desc').value        = '';
    document.getElementById('pkg-img').value         = '';
    document.getElementById('pkg-sub').value         = 'Guest';
    document.querySelectorAll('input[name="facility"]').forEach(cb => cb.checked = false);
    document.getElementById('pkg-form-title').textContent     = 'Adaugă pachet nou';
    document.getElementById('btn-save-pkg').textContent       = 'Publică pachetul';
    document.getElementById('pkg-save-success').style.display = 'none';
}

async function openEditForm(id) {
    document.querySelector('[data-section="add-package"]')?.click();

    try {
        const pkg = await getPackageById(id);
        setTimeout(() => {
            document.getElementById('edit-pkg-id').value = pkg.id;
            document.getElementById('pkg-title').value   = pkg.title;
            document.getElementById('pkg-dest').value    = pkg.destination;
            document.getElementById('pkg-type').value    = pkg.type;
            document.getElementById('pkg-price').value   = pkg.price;
            document.getElementById('pkg-nights').value  = pkg.nights;
            document.getElementById('pkg-desc').value    = pkg.description || '';
            document.getElementById('pkg-sub').value     = pkg.subscription || 'Guest';
            document.getElementById('pkg-img').value     = pkg.image || '';
            document.getElementById('pkg-form-title').textContent = 'Editează pachet';
            document.getElementById('btn-save-pkg').textContent   = 'Salvează modificările';

            document.querySelectorAll('input[name="facility"]').forEach(cb => {
                cb.checked = (pkg.facilities || []).includes(cb.value);
            });
        }, 100);
    } catch (err) {
        alert(`Eroare la încărcarea pachetului: ${err.message}`);
    }
}

async function savePackageForm() {
    const title  = document.getElementById('pkg-title')?.value.trim();
    const dest   = document.getElementById('pkg-dest')?.value.trim();
    const type   = document.getElementById('pkg-type')?.value;
    const price  = parseFloat(document.getElementById('pkg-price')?.value);
    const nights = parseInt(document.getElementById('pkg-nights')?.value);

    if (!title || !dest || !type || !price || !nights) {
        alert('Te rugăm să completezi toate câmpurile obligatorii (*)');
        return;
    }

    const facilities = [...document.querySelectorAll('input[name="facility"]:checked')].map(cb => cb.value);
    const description = document.getElementById('pkg-desc')?.value.trim();
    const subscription = document.getElementById('pkg-sub')?.value || 'Guest';
    const image = document.getElementById('pkg-img')?.value.trim() || '';
    const editId = parseInt(document.getElementById('edit-pkg-id')?.value);

    const payload = { title, destination: dest, type, price, nights, facilities, description, subscription, image };

    try {
        if (editId) {
            await updatePackage(editId, payload);
        } else {
            await createPackage(payload);
        }

        const successEl = document.getElementById('pkg-save-success');
        if (successEl) {
            successEl.textContent = editId ? '✓ Pachetul a fost actualizat!' : '✓ Pachetul a fost publicat cu succes!';
            successEl.style.display = 'block';
            setTimeout(() => { successEl.style.display = 'none'; }, 3000);
        }

        if (!editId) resetPackageForm();
        renderOverview();
    } catch (err) {
        alert(`Eroare la salvarea pachetului: ${err.message}`);
    }
}

// ============================
// DELETE MODAL
// ============================
let pendingDeleteId = null;

function openDeleteModal(id) {
    pendingDeleteId = id;
    document.getElementById('delete-modal')?.classList.add('active');
}

function closeDeleteModal() {
    pendingDeleteId = null;
    document.getElementById('delete-modal')?.classList.remove('active');
}

async function confirmDelete() {
    if (!pendingDeleteId) return;
    try {
        await deletePackage(pendingDeleteId);
        closeDeleteModal();
        loadAndRenderPackages();
        renderOverview();
    } catch (err) {
        alert(`Eroare la ștergerea pachetului: ${err.message}`);
        closeDeleteModal();
    }
}

// ============================
// PROFILE & BILLING SAVES
// ============================
function initFormSaves() {
    document.getElementById('btn-save-agency')?.addEventListener('click', () => {
        const el = document.getElementById('agency-save-success');
        if (el) {
            el.style.display = 'block';
            setTimeout(() => { el.style.display = 'none'; }, 3000);
        }
    });

    document.querySelectorAll('.btn-dl').forEach(btn => {
        btn.addEventListener('click', () => alert('Descărcare factură PDF — funcționalitate în implementare.'));
    });
}

// ============================
// INIT
// ============================
document.addEventListener('DOMContentLoaded', () => {
    initSidebar();
    renderOverview();
    loadAndRenderPackages();
    initPackageSearch();
    initFormSaves();

    document.getElementById('btn-save-pkg')?.addEventListener('click', savePackageForm);

    document.getElementById('btn-cancel-form')?.addEventListener('click', () => {
        document.querySelector('[data-section="packages"]')?.click();
    });

    document.getElementById('btn-cancel-delete')?.addEventListener('click', closeDeleteModal);
    document.getElementById('btn-confirm-delete')?.addEventListener('click', confirmDelete);
    document.getElementById('delete-modal')?.addEventListener('click', (e) => {
        if (e.target === document.getElementById('delete-modal')) closeDeleteModal();
    });
});
