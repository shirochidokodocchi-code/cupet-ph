// Admin JS for managing pets
document.addEventListener('DOMContentLoaded', () => {
    setupModalHandlers();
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
        } else {
            showMessage('You must be an admin to access this page. Redirecting to the public site...','Access Denied');
            setTimeout(() => { window.location.href = 'index.html'; }, 1200);
        }
    });
});

function setupModalHandlers() {
    const closeButtons = document.querySelectorAll('.close');
    closeButtons.forEach(button => {
        button.addEventListener('click', function() {
            const modalId = this.getAttribute('data-modal');
            document.getElementById(modalId).classList.remove('active');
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
    if (tbody) tbody.innerHTML = '<tr><td colspan="5">Loading users...</td></tr>';
    try {
        const res = await fetch('server/users.php', { credentials: 'include' });
        if (!res.ok) {
            if (tbody) tbody.innerHTML = '<tr><td colspan="5">Users endpoint not available.</td></tr>';
            return;
        }
        const json = await res.json();
        if (!json.success || !Array.isArray(json.users)) {
            if (tbody) tbody.innerHTML = `<tr><td colspan="5">${json.error || 'Failed to load users.'}</td></tr>`;
            return;
        }
        const users = json.users;
        if (users.length === 0) {
            if (tbody) tbody.innerHTML = '<tr><td colspan="5">No users found.</td></tr>';
            return;
        }
        if (tbody) tbody.innerHTML = '';
        users.forEach(u => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${escapeHtml(u.name || u.full_name || '')}</td>
                <td>${escapeHtml(u.email || '')}</td>
                <td>${u.is_admin ? 'Admin' : 'User'}</td>
                <td>${u.application_count != null ? Number(u.application_count) : '-'}</td>
                <td><button class="btn" data-user="${encodeURIComponent(JSON.stringify(u))}">View</button></td>
            `;
            tbody.appendChild(tr);
            const viewBtn = tr.querySelector('button');
            if (viewBtn) viewBtn.addEventListener('click', async () => {
                try {
                    const userSummary = JSON.parse(decodeURIComponent(viewBtn.getAttribute('data-user')));
                    const uid = userSummary.id || userSummary.user_id || userSummary.id;
                    if (uid) {
                        // fetch full user details including applications
                        const res = await fetch('server/users.php?user_id=' + encodeURIComponent(uid), { credentials: 'include' });
                        if (!res.ok) {
                            const txt = await res.text().catch(()=>'');
                            showMessage('Failed to load user details: ' + (txt || res.statusText), 'Error');
                            return;
                        }
                        const data = await res.json().catch(()=>null);
                        if (!data || !data.success) {
                            showMessage((data && data.error) ? data.error : 'Failed to load user details', 'Error');
                            return;
                        }
                        showUserDetails(data.user);
                    } else {
                        showMessage('User id missing', 'Error');
                    }
                } catch (e) {
                    console.error(e);
                    showMessage('Unable to parse user data', 'Error');
                }
            });
        });
    } catch (e) {
        console.error(e);
        if (tbody) tbody.innerHTML = '<tr><td colspan="5">Error loading users.</td></tr>';
    }
}

function showUserDetails(user) {
    if (!user) return;
    const modal = document.getElementById('userModal');
    const nameEl = document.getElementById('userName');
    const emailEl = document.getElementById('userEmail');
    const roleEl = document.getElementById('userRole');
    const appsEl = document.getElementById('userApplications');
    nameEl.textContent = user.name || user.full_name || '';
    nameEl.setAttribute('data-user-id', user.id || user.user_id || '');
    emailEl.textContent = user.email || '';
    roleEl.textContent = user.is_admin ? 'Admin' : 'User';
    appsEl.innerHTML = '';
    const apps = user.applications || user.apps || [];
    if (!Array.isArray(apps) || apps.length === 0) {
        appsEl.innerHTML = '<p>No applications found.</p>';
    } else {
        const list = document.createElement('div');
        apps.forEach(a => {
            const card = document.createElement('div');
            card.style.padding = '10px';
            card.style.borderBottom = '1px solid rgba(0,0,0,0.06)';
            const petName = escapeHtml(a.pet_name || a.pet || 'Application');
            const message = escapeHtml(a.message || a.note || '');
            const status = escapeHtml(a.status || 'pending');
            card.innerHTML = `
                <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;">
                    <div>
                        <strong>${petName}</strong>
                        <div style="font-size:13px;color:#444;">${message}</div>
                        <div style="font-size:12px;color:#666;margin-top:6px;">Status: <strong>${status}</strong></div>
                    </div>
                    <div style="display:flex;flex-direction:column;gap:6px;align-items:flex-end;">
                        ${a.id ? `<button class="btn btn-primary" data-app-id="${a.id}" data-action="accept">Accept</button>` : ''}
                        ${a.id ? `<button class="btn" data-app-id="${a.id}" data-action="reject">Reject</button>` : ''}
                        ${a.id ? `<button class="btn" data-app-id="${a.id}" data-action="review">Mark Reviewed</button>` : ''}
                    </div>
                </div>
            `;
            list.appendChild(card);
            // wire up buttons
            const accept = card.querySelector('button[data-action="accept"]');
            const reject = card.querySelector('button[data-action="reject"]');
            const review = card.querySelector('button[data-action="review"]');
            if (accept) accept.addEventListener('click', () => updateApplicationStatus(accept.getAttribute('data-app-id'), 'accepted'));
            if (reject) reject.addEventListener('click', () => updateApplicationStatus(reject.getAttribute('data-app-id'), 'rejected'));
            if (review) review.addEventListener('click', () => updateApplicationStatus(review.getAttribute('data-app-id'), 'reviewed'));
        });
        appsEl.appendChild(list);
    }
    openModal('userModal');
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
            showMessage('Application updated', 'Success');
            // refresh users list and current user details
            await loadUsers();
            // if still viewing same user, refresh detail view
            // try to find user id from modal
            const uid = document.getElementById('userName') && document.getElementById('userName').getAttribute('data-user-id');
            if (uid) {
                const resp = await fetch('server/users.php?user_id=' + encodeURIComponent(uid), { credentials: 'include' });
                const d = await resp.json().catch(()=>null);
                if (d && d.success) showUserDetails(d.user);
            }
        } else {
            showMessage(json.error || 'Failed to update application', 'Error');
        }
    } catch (e) {
        console.error(e);
        showMessage('Request failed', 'Error');
    }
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
