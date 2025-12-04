// Admin JS for managing pets
document.addEventListener('DOMContentLoaded', () => {
    setupModalHandlers();
    // initialize table sorting and search UI
    makeTableSortable('adminPetsTable');
    makeTableSortable('adminUsersTable');
    makeTableSortable('adminApplicationsTable');
    initTableSearch('petSearch', 'adminPetsTable');
    initTableSearch('usersSearch', 'adminUsersTable');
    initTableSearch('appsSearch', 'adminApplicationsTable');
    document.getElementById('openAddPet').addEventListener('click', () => openModal('addPetModal'));
    document.getElementById('cancelAddPet').addEventListener('click', () => {
        document.getElementById('addPetForm').reset();
        document.getElementById('editingPetId').value = '';
        closeModal('addPetModal');
    });
    document.getElementById('addPetForm').addEventListener('submit', handleAddPet);
    document.getElementById('adminLogout').addEventListener('click', handleLogout);
    // message modal actions
    const messageOk = document.getElementById('messageModalOk');
    const messageCancel = document.getElementById('messageModalCancel');
    messageOk.addEventListener('click', () => {
        closeModal('messageModal');
        if (typeof messageConfirmCallback === 'function') {
            const cb = messageConfirmCallback; messageConfirmCallback = null; messageCancelCallback = null; cb();
        }
    });
    messageCancel.addEventListener('click', () => {
        closeModal('messageModal');
        if (typeof messageCancelCallback === 'function') {
            const cb = messageCancelCallback; messageConfirmCallback = null; messageCancelCallback = null; cb();
        }
    });

    // setup view toggle (grid / table)
    const viewGridBtn = document.getElementById('viewGrid');
    const viewTableBtn = document.getElementById('viewTable');
    function setView(v) {
        const grid = document.getElementById('adminPetsGrid');
        const tableWrap = document.getElementById('adminPetsTable');
        if (v === 'grid') {
            if (grid) grid.style.display = '';
            if (tableWrap) tableWrap.closest('.table-wrap').style.display = 'none';
            viewGridBtn.classList.add('btn-primary'); viewTableBtn.classList.remove('btn-primary');
            localStorage.setItem('admin_pets_view', 'grid');
        } else {
            if (grid) grid.style.display = 'none';
            if (tableWrap) tableWrap.closest('.table-wrap').style.display = '';
            viewTableBtn.classList.add('btn-primary'); viewGridBtn.classList.remove('btn-primary');
            localStorage.setItem('admin_pets_view', 'table');
        }
    }
    if (viewGridBtn && viewTableBtn) {
        viewGridBtn.addEventListener('click', () => setView('grid'));
        viewTableBtn.addEventListener('click', () => setView('table'));
        const saved = localStorage.getItem('admin_pets_view') || 'table';
        setView(saved);
    }

    // Verify session and admin status before loading admin UI
    verifyAdminSession().then(isAdmin => {
        if (isAdmin) {
            loadPets();
            loadUsers();
            loadApplications();
            // setup admin notifications (pending apps)
            setupAdminNotifications();
        } else {
            showMessage('You must be an admin to access this page. Redirecting to the public site...','Access Denied');
            setTimeout(() => { window.location.href = 'index.html'; }, 1200);
        }
    });
});

// Load all applications for admin
async function loadApplications() {
    // loadApplications(optionalFilter) - if filter.user_id provided, will fetch applications for that user
    const filter = arguments[0] || null;
    const table = document.getElementById('adminApplicationsTable');
    const tbody = table ? table.querySelector('tbody') : null;
    if (tbody) tbody.innerHTML = '<tr><td colspan="6">Loading applications...</td></tr>';
    // update heading based on filter
    const heading = document.getElementById('applicationsHeading');
    if (heading) {
        if (filter && filter.userName) heading.textContent = 'Applications for ' + filter.userName;
        else heading.textContent = 'All Applications';
    }
    try {
        const res = await fetch('server/applications.php', { credentials: 'include' });
        if (!res.ok) {
            if (tbody) tbody.innerHTML = '<tr><td colspan="6">Failed to load applications.</td></tr>';
            return;
        }
        const json = await res.json();
        if (!json.success || !Array.isArray(json.applications)) {
            if (tbody) tbody.innerHTML = `<tr><td colspan="6">${json.error || 'Failed to load applications.'}</td></tr>`;
            return;
        }
        const apps = json.applications;
        if (apps.length === 0) {
            if (tbody) tbody.innerHTML = '<tr><td colspan="6">No applications found.</td></tr>';
            return;
        }
        if (tbody) tbody.innerHTML = '';
        apps.forEach(a => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${escapeHtml(a.created_at)}</td>
                <td>${escapeHtml(a.pet_name || '-')}</td>
                <td>${escapeHtml(a.adopter_name || a.adopter_name || '-')}</td>
                <td>${escapeHtml(a.adopter_email || '-')}</td>
                <td>${escapeHtml(a.status || 'pending')}</td>
                <td class="td-actions">
                    <button class="btn" data-app='${encodeURIComponent(JSON.stringify(a))}'>View</button>
                </td>
            `;
            tbody.appendChild(tr);
            const viewBtn = tr.querySelector('button[data-app]');
            if (viewBtn) viewBtn.addEventListener('click', () => {
                try {
                    const app = JSON.parse(decodeURIComponent(viewBtn.getAttribute('data-app')));
                    showApplicationDetails(app);
                } catch (e) {
                    createToast('Unable to parse application', 'error');
                }
            });
            // Accept/Reject buttons moved inside the application modal for verification
        });
        // if filtered, provide a small clear filter button near the heading
        if (filter && filter.user_id) {
            let clear = document.getElementById('applicationsClearBtn');
            if (!clear) {
                clear = document.createElement('button');
                clear.id = 'applicationsClearBtn';
                clear.className = 'btn';
                clear.style.marginLeft = '12px';
                const h = document.getElementById('applicationsHeading');
                if (h && h.parentNode) h.parentNode.insertBefore(clear, h.nextSibling);
            }
            clear.textContent = 'Clear filter';
            clear.onclick = function() { loadApplications(); };
        } else {
            const existing = document.getElementById('applicationsClearBtn');
            if (existing) existing.remove();
        }
    } catch (e) {
        console.error(e);
        if (tbody) tbody.innerHTML = '<tr><td colspan="6">Error loading applications.</td></tr>';
    }
}

function setupModalHandlers() {
    // Close controls: any element with class 'close' or a data-modal attribute will close that modal
    const closeButtons = document.querySelectorAll('.close');
    closeButtons.forEach(button => {
        button.addEventListener('click', function() {
            const modalId = this.getAttribute('data-modal');
            if (modalId) {
                const el = document.getElementById(modalId);
                if (el) el.classList.remove('active');
            }
            releaseFocus();
        });
    });
    const dataModalButtons = document.querySelectorAll('[data-modal]');
    dataModalButtons.forEach(btn => {
        // avoid double-binding the same element already handled above
        if (btn.classList.contains('close')) return;
        btn.addEventListener('click', function(e) {
            const modalId = this.getAttribute('data-modal');
            if (!modalId) return;
            const el = document.getElementById(modalId);
            if (el) el.classList.remove('active');
            releaseFocus();
        });
    });
    window.addEventListener('click', function(event) {
        if (event.target.classList.contains('modal')) {
            event.target.classList.remove('active');
            releaseFocus();
        }
    });
}

// message modal callbacks
let messageConfirmCallback = null;
let messageCancelCallback = null;

function showConfirm(message, title = '', onConfirm = null, onCancel = null, options = {}) {
    const titleEl = document.getElementById('messageModalTitle');
    const textEl = document.getElementById('messageModalText');
    const okBtn = document.getElementById('messageModalOk');
    const cancelBtn = document.getElementById('messageModalCancel');
    if (title) {
        titleEl.style.display = 'block';
        titleEl.textContent = title;
    } else {
        titleEl.style.display = 'none';
        titleEl.textContent = '';
    }
    textEl.textContent = message;
    cancelBtn.style.display = 'inline-block';
    messageConfirmCallback = onConfirm;
    messageCancelCallback = onCancel;
    // apply destructive styling if requested
    if (options && options.danger) {
        okBtn.classList.add('btn-danger');
    } else {
        okBtn.classList.remove('btn-danger');
    }
    document.getElementById('messageModal').classList.add('active');
    trapFocus(document.getElementById('messageModal'));
    okBtn.focus();
}


function showMessage(message, title = '') {
    const titleEl = document.getElementById('messageModalTitle');
    const textEl = document.getElementById('messageModalText');
    const okBtn = document.getElementById('messageModalOk');
    const cancelBtn = document.getElementById('messageModalCancel');
    if (title) {
        titleEl.style.display = 'block';
        titleEl.textContent = title;
    } else {
        titleEl.style.display = 'none';
        titleEl.textContent = '';
    }
    textEl.textContent = message;
    // hide cancel when showing simple message
    if (cancelBtn) cancelBtn.style.display = 'none';
    messageConfirmCallback = null; messageCancelCallback = null;
    document.getElementById('messageModal').classList.add('active');
    // ensure no destructive styling for plain messages
    okBtn.classList.remove('btn-danger');
    trapFocus(document.getElementById('messageModal'));
    okBtn.focus();
}

async function loadPets() {
    const table = document.getElementById('adminPetsTable');
    const tbody = table ? table.querySelector('tbody') : null;
    if (tbody) tbody.innerHTML = '<tr><td colspan="8">Loading...</td></tr>';
    try {
        const res = await fetch('server/pets.php', { credentials: 'include' });
        const json = await res.json();
        if (!json.success) {
            if (tbody) tbody.innerHTML = '<tr><td colspan="8">Failed to load pets.</td></tr>';
            return;
        }
        const pets = json.pets || [];
        if (pets.length === 0) {
            if (tbody) tbody.innerHTML = '<tr><td colspan="8">No pets found.</td></tr>';
            const gridElEmpty = document.getElementById('adminPetsGrid');
            if (gridElEmpty) gridElEmpty.innerHTML = '<p>No pets found.</p>';
            return;
        }
        // populate table
        if (tbody) tbody.innerHTML = '';
        pets.forEach(pet => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td class="td-img"><div class="pet-thumb"><img src="${escapeHtml(pet.image || '')}" alt="${escapeHtml(pet.name)}"></div></td>
                <td class="td-name">${escapeHtml(pet.name)}</td>
                <td>${escapeHtml(pet.breed || '')}</td>
                <td>${escapeHtml(pet.age || '')}</td>
                <td>${escapeHtml(pet.gender || '')}</td>
                <td>${escapeHtml(pet.status || '')}</td>
                <td>${pet.adopted_date ? escapeHtml(pet.adopted_date) : '-'}</td>
                <td class="td-actions">
                    <button class="btn btn-edit" data-pet="${encodeURIComponent(JSON.stringify(pet))}">Edit</button>
                    <button class="btn btn-delete" data-id="${pet.id}">Delete</button>
                </td>
            `;
            tbody.appendChild(tr);
            const editBtn = tr.querySelector('.btn-edit');
            const delBtn = tr.querySelector('.btn-delete');
            if (editBtn) editBtn.addEventListener('click', function() { openEditPet(this.getAttribute('data-pet')); });
            if (delBtn) delBtn.addEventListener('click', function() { deletePet(this.getAttribute('data-id')); });
        });

        // populate grid view for admins (cards)
        const gridEl = document.getElementById('adminPetsGrid');
        if (gridEl) {
            gridEl.classList.add('admin');
            gridEl.innerHTML = '';
            pets.forEach(pet => {
                const card = document.createElement('div');
                card.className = 'admin-pet-card pet-card';
                card.innerHTML = `
                    <div class="pet-image-wrapper"><img class="pet-image" src="${escapeHtml(pet.image || '')}" alt="${escapeHtml(pet.name)}"></div>
                    <div class="pet-info"><h3>${escapeHtml(pet.name)}</h3><p>${escapeHtml(pet.breed || '')} • ${escapeHtml(pet.age || '')}</p></div>
                    <div class="pet-controls">
                        <button class="btn btn-edit" data-pet="${encodeURIComponent(JSON.stringify(pet))}">Edit</button>
                        <button class="btn btn-delete" data-id="${pet.id}">Delete</button>
                    </div>
                `;
                gridEl.appendChild(card);
                const editBtn = card.querySelector('.btn-edit');
                const delBtn = card.querySelector('.btn-delete');
                if (editBtn) editBtn.addEventListener('click', function() { openEditPet(this.getAttribute('data-pet')); });
                if (delBtn) delBtn.addEventListener('click', function() { deletePet(this.getAttribute('data-id')); });
            });
        }
    } catch (e) {
        console.error(e);
        if (tbody) tbody.innerHTML = '<tr><td colspan="8">Error loading pets.</td></tr>';
    }
}

function openEditPet(petJson) {
    // petJson is passed as an encoded JSON string, decode and parse
    let pet = petJson;
    if (typeof pet === 'string') {
        try { pet = JSON.parse(decodeURIComponent(pet)); } catch (e) { pet = null; }
    }
    if (!pet) return;

    // populate form
    document.getElementById('editingPetId').value = pet.id || '';
    document.getElementById('petName').value = pet.name || '';
    document.getElementById('petType').value = pet.type || '';
    document.getElementById('petBreed').value = pet.breed || '';
    document.getElementById('petAge').value = pet.age || '';
    document.getElementById('petGender').value = pet.gender || '';
    document.getElementById('petSize').value = pet.size || '';
    document.getElementById('petImage').value = pet.image || '';
    document.getElementById('petDescription').value = pet.description || '';
    document.getElementById('petVaccinated').value = pet.vaccinated || '';
    document.getElementById('petNeutered').value = pet.neutered || '';
    document.getElementById('petStatus').value = pet.status || 'available';
    if (pet.adopted_date) document.getElementById('petAdoptedDate').value = pet.adopted_date;

    // open modal and change submit button text
    openModal('addPetModal');
}

function escapeHtml(s) {
    if (!s) return '';
    return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
}

async function verifyAdminSession() {
    try {
        const res = await fetch('server/me.php', { credentials: 'include' });
        if (!res.ok) return false;
        const json = await res.json().catch(() => null);
        return json && json.success && json.user && json.user.is_admin;
    } catch (e) {
        return false;
    }
}

async function handleAddPet(e) {
    e.preventDefault();
    const data = {
        name: document.getElementById('petName').value.trim(),
        type: document.getElementById('petType').value.trim(),
        breed: document.getElementById('petBreed').value.trim(),
        age: document.getElementById('petAge').value.trim(),
        gender: document.getElementById('petGender').value.trim(),
        size: document.getElementById('petSize').value.trim(),
        image: document.getElementById('petImage').value.trim(),
        description: document.getElementById('petDescription').value.trim(),
        vaccinated: document.getElementById('petVaccinated').value.trim(),
        neutered: document.getElementById('petNeutered').value.trim()
    };
    // include status and adopted_date
    data.status = document.getElementById('petStatus').value;
    data.adopted_date = document.getElementById('petAdoptedDate').value || null;

    const editingId = document.getElementById('editingPetId').value;
    try {
        let res;
        if (editingId) {
            // update
            data.action = 'update';
            data.id = Number(editingId);
            res = await fetch('server/pets.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify(data)
            });
        } else {
            res = await fetch('server/pets.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify(data)
            });
        }
        const json = await res.json();
        if (json.success) {
            closeModal('addPetModal');
            document.getElementById('addPetForm').reset();
            const wasEditing = Boolean(editingId);
            document.getElementById('editingPetId').value = '';
            showMessage(wasEditing ? 'Pet updated successfully' : 'Pet added successfully', 'Success');
            loadPets();
        } else {
            showMessage(json.error || 'Failed to add pet', 'Error');
        }
    } catch (err) {
        console.error(err);
        showMessage('Failed to add pet', 'Error');
    }
}

async function deletePet(id) {
    showConfirm('Delete this pet?', 'Confirm Delete', async () => {
        try {
            const res = await fetch('server/pets.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify({ action: 'delete', id })
            });
            const json = await res.json();
            if (json.success) {
                showMessage('Pet deleted', 'Deleted');
                loadPets();
            } else {
                showMessage(json.error || 'Failed to delete pet', 'Error');
            }
        } catch (e) {
            console.error(e);
            showMessage('Delete request failed', 'Error');
        }
    }, () => {
        // cancelled
    }, { danger: true });
}

// load users & their application counts (if server endpoint exists)
async function loadUsers() {
    const table = document.getElementById('adminUsersTable');
    const tbody = table ? table.querySelector('tbody') : null;
    if (tbody) tbody.innerHTML = '<tr><td colspan="3">Loading users...</td></tr>';
    try {
        const res = await fetch('server/users.php', { credentials: 'include' });
        if (!res.ok) {
            if (tbody) tbody.innerHTML = '<tr><td colspan="3">Users endpoint not available.</td></tr>';
            return;
        }
        const json = await res.json();
        if (!json.success || !Array.isArray(json.users)) {
            if (tbody) tbody.innerHTML = `<tr><td colspan="3">${json.error || 'Failed to load users.'}</td></tr>`;
            return;
        }
        const users = json.users;
        if (users.length === 0) {
            if (tbody) tbody.innerHTML = '<tr><td colspan="3">No users found.</td></tr>';
            return;
        }
        if (tbody) tbody.innerHTML = '';
        users.forEach(u => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${escapeHtml(u.name || u.full_name || '')}</td>
                <td>${escapeHtml(u.email || '')}</td>
                <td>${u.is_admin ? 'Admin' : 'User'}</td>
            `;
            tbody.appendChild(tr);
        });
    } catch (e) {
        console.error(e);
        if (tbody) tbody.innerHTML = '<tr><td colspan="3">Error loading users.</td></tr>';
    }
}

function showUserDetails(user) {
    if (!user) return;
    const modal = document.getElementById('userModal');
    const nameEl = document.getElementById('userName');
    const emailEl = document.getElementById('userEmail');
    const roleEl = document.getElementById('userRole');
    nameEl.textContent = user.name || user.full_name || '';
    nameEl.setAttribute('data-user-id', user.id || user.user_id || '');
    emailEl.textContent = user.email || '';
    roleEl.textContent = user.is_admin ? 'Admin' : 'User';
    // per-user applications removed from this modal; manage applications in "All Applications"
    openModal('userModal');
}

function showApplicationDetails(a) {
    if (!a) return;
    const container = document.getElementById('applicationDetails');
    if (!container) return;
    const submitted = escapeHtml(a.created_at || '');
    const petName = escapeHtml(a.pet_name || a.pet || '-');
    const adopterName = escapeHtml(a.adopter_name || a.name || '-');
    const adopterEmail = escapeHtml(a.adopter_email || a.email || '-');
    const adopterPhone = escapeHtml(a.adopter_phone || '-');
    const adopterAge = escapeHtml(a.adopter_age ? String(a.adopter_age) : '-');
    const adopterAddress = escapeHtml(a.adopter_address || '-');
    const housing = escapeHtml(a.housing_type || '-');
    const hasPets = (a.has_pets === 1 || a.has_pets === '1' || a.has_pets === true) ? 'Yes' : 'No';
    const experience = escapeHtml(a.experience || '-');
    const reason = escapeHtml(a.reason || '-');
    const message = escapeHtml(a.message || '-');
    const status = escapeHtml(a.status || 'pending');
    const notified = (a.notified === 1 || a.notified === '1') ? 'Yes' : 'No';

    container.innerHTML = `
        <div style="display:flex;gap:16px;flex-wrap:wrap;align-items:flex-start;">
            <div style="flex:1;min-width:260px;">
                <div style="font-size:13px;color:#666;margin-bottom:6px;">Submitted: <strong>${submitted}</strong></div>
                <h3 style="margin:6px 0 10px 0;">${petName}</h3>
                <p style="margin:6px 0;"><strong>Applicant:</strong> ${adopterName}</p>
                <p style="margin:6px 0;"><strong>Email:</strong> ${adopterEmail}</p>
                <p style="margin:6px 0;"><strong>Phone:</strong> ${adopterPhone}</p>
                <p style="margin:6px 0;"><strong>Age:</strong> ${adopterAge}</p>
                <p style="margin:6px 0;"><strong>Address:</strong> ${adopterAddress}</p>
                <p style="margin:6px 0;"><strong>Housing:</strong> ${housing} &nbsp;|&nbsp; <strong>Has other pets:</strong> ${hasPets}</p>
            </div>
            <div style="flex:1;min-width:260px;">
                <p style="margin:6px 0;"><strong>Experience:</strong><br>${experience}</p>
                <p style="margin:6px 0;"><strong>Reason for adoption:</strong><br>${reason}</p>
                <p style="margin:6px 0;"><strong>Message:</strong><br>${message}</p>
                <p style="margin:6px 0;color:#555;"><strong>Status:</strong> ${status} &nbsp;|&nbsp; <strong>Notified:</strong> ${notified}</p>
            </div>
        </div>
        <div style="text-align:right;margin-top:12px;">
            ${a.id ? `<button class="btn btn-primary" id="app_accept_${a.id}" data-app-id="${a.id}" data-action="accept">Accept</button>` : ''}
            ${a.id ? `<button class="btn" id="app_reject_${a.id}" data-app-id="${a.id}" data-action="reject">Reject</button>` : ''}
            ${a.id ? `<button class="btn" id="app_review_${a.id}" data-app-id="${a.id}" data-action="review">Mark Reviewed</button>` : ''}
        </div>
    `;

    // wire buttons
    if (a.id) {
        const acceptBtn = document.getElementById('app_accept_' + a.id);
        const rejectBtn = document.getElementById('app_reject_' + a.id);
        const reviewBtn = document.getElementById('app_review_' + a.id);
        if (acceptBtn) acceptBtn.addEventListener('click', async () => { await updateApplicationStatus(a.id, 'accepted'); closeModal('applicationModal'); loadApplications(); });
        if (rejectBtn) rejectBtn.addEventListener('click', async () => { await updateApplicationStatus(a.id, 'rejected'); closeModal('applicationModal'); loadApplications(); });
        if (reviewBtn) reviewBtn.addEventListener('click', async () => { await updateApplicationStatus(a.id, 'reviewed'); closeModal('applicationModal'); loadApplications(); });
    }

    openModal('applicationModal');
}

// ---------------- Admin notifications (pending applications) -----------------
async function fetchAdminNotifications() {
    try {
        const res = await fetch('server/applications.php?status=pending', { credentials: 'include' });
        if (!res.ok) return [];
        const json = await res.json().catch(()=>null);
        if (!json || !json.success || !Array.isArray(json.applications)) return [];
        const list = json.applications || [];
        // update badge
        const btn = document.getElementById('adminNotifBtn');
        const badge = document.getElementById('adminNotifCount');
        if (list.length > 0) {
            if (btn) btn.style.display = '';
            if (badge) { badge.style.display = ''; badge.textContent = String(list.length); }
        } else {
            if (badge) badge.style.display = 'none';
            if (btn) btn.style.display = 'none';
        }
        // store for rendering
        window.__admin_notifications = list;
        return list;
    } catch (e) {
        console.error('fetchAdminNotifications', e);
        return [];
    }
}

function renderAdminNotifModal() {
    const list = window.__admin_notifications || [];
    const el = document.getElementById('adminNotifList');
    if (!el) return;
    el.innerHTML = '';
    if (list.length === 0) { el.innerHTML = '<p>No pending applications.</p>'; return; }
    list.forEach(a => {
        const item = document.createElement('div');
        item.style.padding = '10px';
        item.style.borderBottom = '1px solid rgba(0,0,0,0.06)';
        item.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;gap:12px;"><div style="flex:1"><strong>${escapeHtml(a.pet_name || 'Application')}</strong><div style="font-size:13px;color:#444;">${escapeHtml(a.adopter_name || '-')}&nbsp;•&nbsp;${escapeHtml(a.adopter_email || '')}</div><div style="font-size:12px;color:#666;">${escapeHtml(a.created_at || '')}</div></div><div style="flex:0"><button class="btn" data-app-id="${a.id}">View</button></div></div>`;
        el.appendChild(item);
        const btn = item.querySelector('button');
        if (btn) btn.addEventListener('click', () => {
            try {
                showApplicationDetails(a);
                closeModal('adminNotifModal');
            } catch (e) { console.error(e); }
        });
    });
}

function setupAdminNotifications() {
    const btn = document.getElementById('adminNotifBtn');
    const modal = document.getElementById('adminNotifModal');
    if (!btn || !modal) return;
    btn.addEventListener('click', async () => {
        await fetchAdminNotifications();
        renderAdminNotifModal();
        openModal('adminNotifModal');
    });
    // initial fetch
    fetchAdminNotifications();
    // poll every 20 seconds
    setInterval(fetchAdminNotifications, 20000);
}

async function updateApplicationStatus(applicationId, status) {
    try {
        const res = await fetch('server/applications.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({ action: 'update_status', application_id: Number(applicationId), status })
        });
        const json = await res.json();
        if (json.success) {
            createToast('Application updated', 'success');
            // refresh users list and current user details
            await loadUsers();
            const uid = document.getElementById('userName') && document.getElementById('userName').getAttribute('data-user-id');
            if (uid) {
                const resp = await fetch('server/users.php?user_id=' + encodeURIComponent(uid), { credentials: 'include' });
                const d = await resp.json().catch(()=>null);
                if (d && d.success) showUserDetails(d.user);
            }
            // refresh admin notifications badge/list
            if (typeof fetchAdminNotifications === 'function') fetchAdminNotifications();
        } else {
            createToast(json.error || 'Failed to update application', 'error');
        }
    } catch (e) {
        console.error(e);
        createToast('Request failed', 'error');
    }
}

// Simple toast notifier (bottom-right)
function createToast(message, type = 'info', duration = 4000) {
    let container = document.getElementById('toastContainer');
    if (!container) {
        container = document.createElement('div');
        container.id = 'toastContainer';
        container.style.position = 'fixed';
        container.style.right = '16px';
        container.style.bottom = '16px';
        container.style.display = 'flex';
        container.style.flexDirection = 'column';
        container.style.gap = '8px';
        container.style.zIndex = '99999';
        document.body.appendChild(container);
    }
    const toast = document.createElement('div');
    toast.textContent = message;
    toast.style.minWidth = '200px';
    toast.style.maxWidth = '320px';
    toast.style.padding = '10px 14px';
    toast.style.borderRadius = '8px';
    toast.style.boxShadow = '0 6px 18px rgba(0,0,0,0.12)';
    toast.style.color = '#fff';
    toast.style.fontSize = '14px';
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(8px)';
    toast.style.transition = 'opacity 220ms ease, transform 220ms ease';
    if (type === 'success') toast.style.background = '#27ae60';
    else if (type === 'error') toast.style.background = '#e74c3c';
    else if (type === 'warning') toast.style.background = '#f39c12';
    else toast.style.background = '#34495e';

    container.appendChild(toast);
    // allow animation frame to trigger transition
    requestAnimationFrame(() => {
        toast.style.opacity = '1';
        toast.style.transform = 'translateY(0)';
    });
    const hide = () => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateY(8px)';
        setTimeout(() => { try { container.removeChild(toast); } catch(e){} }, 300);
    };
    const timeout = setTimeout(hide, duration);
    toast.addEventListener('click', () => { clearTimeout(timeout); hide(); });
    return { hide };
}

async function handleLogout() {
    try {
        await fetch('server/logout.php', { method: 'POST', credentials: 'include' });
    } catch (e) {}
    showMessage('Logged out');
    setTimeout(() => { window.location.href = 'index.html'; }, 800);
}

function openModal(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.add('active');
    trapFocus(el);
}

function closeModal(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.remove('active');
    releaseFocus();
    // remove destructive styling from message modal OK button when closing
    const ok = document.getElementById('messageModalOk');
    if (ok) ok.classList.remove('btn-danger');
    const cancelBtn = document.getElementById('messageModalCancel');
    if (cancelBtn) cancelBtn.style.display = 'none';
}

// Focus trap implementation for accessibility
let _lastFocusedBeforeModal = null;
let _focusTrapHandler = null;
function trapFocus(modalEl) {
    releaseFocus();
    _lastFocusedBeforeModal = document.activeElement;
    const focusable = modalEl.querySelectorAll('a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])');
    const nodes = Array.prototype.slice.call(focusable);
    if (nodes.length === 0) return;
    const first = nodes[0];
    const last = nodes[nodes.length - 1];
    _focusTrapHandler = function(e) {
        if (e.key === 'Tab') {
            if (e.shiftKey) {
                if (document.activeElement === first) {
                    e.preventDefault(); last.focus();
                }
            } else {
                if (document.activeElement === last) {
                    e.preventDefault(); first.focus();
                }
            }
        } else if (e.key === 'Escape') {
            // close the modal on Escape
            modalEl.classList.remove('active');
            releaseFocus();
        }
    };
    document.addEventListener('keydown', _focusTrapHandler);
}

function releaseFocus() {
    if (_focusTrapHandler) {
        document.removeEventListener('keydown', _focusTrapHandler);
        _focusTrapHandler = null;
    }
    if (_lastFocusedBeforeModal) {
        try { _lastFocusedBeforeModal.focus(); } catch (e) {}
        _lastFocusedBeforeModal = null;
    }
}

// ---------------------- Table sorting & searching helpers ----------------------
function sortTableByColumn(table, columnIndex, asc = true) {
    const tbody = table.tBodies[0];
    if (!tbody) return;
    const rows = Array.from(tbody.querySelectorAll('tr'));
    rows.sort((a, b) => {
        const aCell = a.children[columnIndex] ? a.children[columnIndex].textContent.trim() : '';
        const bCell = b.children[columnIndex] ? b.children[columnIndex].textContent.trim() : '';
        const aNum = parseFloat(aCell.replace(/[^0-9\.-]+/g, ''));
        const bNum = parseFloat(bCell.replace(/[^0-9\.-]+/g, ''));
        if (!isNaN(aNum) && !isNaN(bNum)) {
            return asc ? aNum - bNum : bNum - aNum;
        }
        return asc ? aCell.localeCompare(bCell, undefined, { numeric: true, sensitivity: 'base' }) : bCell.localeCompare(aCell, undefined, { numeric: true, sensitivity: 'base' });
    });
    rows.forEach(r => tbody.appendChild(r));
}

function makeTableSortable(tableId) {
    const table = document.getElementById(tableId);
    if (!table) return;
    const thead = table.querySelector('thead');
    if (!thead) return;
    const ths = thead.querySelectorAll('th');
    ths.forEach((th, idx) => {
        th.style.cursor = 'pointer';
        th.title = 'Click to sort';
        th.addEventListener('click', () => {
            // toggle sort direction
            const current = th.getAttribute('data-sort') || 'none';
            const asc = current !== 'asc';
            // clear other headers and remove existing indicators
            ths.forEach(h => {
                h.removeAttribute('data-sort');
                const old = h.querySelector('.sort-indicator');
                if (old) old.remove();
            });
            th.setAttribute('data-sort', asc ? 'asc' : 'desc');
            // perform sort
            sortTableByColumn(table, idx, asc);
            // add visual indicator
            const indicator = document.createElement('span');
            indicator.className = 'sort-indicator';
            indicator.textContent = asc ? ' ▲' : ' ▼';
            indicator.style.fontSize = '12px';
            indicator.style.marginLeft = '6px';
            indicator.style.color = '#666';
            th.appendChild(indicator);
        });
    });
}

function initTableSearch(inputId, tableId) {
    const input = document.getElementById(inputId);
    const table = document.getElementById(tableId);
    if (!input || !table) return;
    input.addEventListener('input', () => {
        const q = input.value.trim().toLowerCase();
        const rows = table.querySelectorAll('tbody tr');
        rows.forEach(r => {
            const text = r.textContent.toLowerCase();
            r.style.display = text.indexOf(q) !== -1 ? '' : 'none';
        });
    });
}
}}}
