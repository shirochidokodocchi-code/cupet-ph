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
    document.getElementById('messageModalOk').addEventListener('click', () => closeModal('messageModal'));

    // Verify session and admin status before loading admin UI
    verifyAdminSession().then(isAdmin => {
        if (isAdmin) {
            loadPets();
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
        });
    });
    window.addEventListener('click', function(event) {
        if (event.target.classList.contains('modal')) {
            event.target.classList.remove('active');
        }
    });
}

function showMessage(message, title = '') {
    const titleEl = document.getElementById('messageModalTitle');
    const textEl = document.getElementById('messageModalText');
    const okBtn = document.getElementById('messageModalOk');
    if (title) {
        titleEl.style.display = 'block';
        titleEl.textContent = title;
    } else {
        titleEl.style.display = 'none';
        titleEl.textContent = '';
    }
    textEl.textContent = message;
    document.getElementById('messageModal').classList.add('active');
    okBtn.focus();
}

async function loadPets() {
    const grid = document.getElementById('adminPetsGrid');
    grid.innerHTML = '<p>Loading...</p>';
    try {
        const res = await fetch('server/pets.php', { credentials: 'include' });
        const json = await res.json();
        if (!json.success) {
            grid.innerHTML = '<p>Failed to load pets.</p>';
            return;
        }
        const pets = json.pets || [];
        if (pets.length === 0) {
            grid.innerHTML = '<p>No pets found.</p>';
            return;
        }
        grid.innerHTML = '';
        pets.forEach(pet => {
            const card = document.createElement('div');
            card.className = 'pet-card';
            card.innerHTML = `
                <div class="pet-image-wrapper">
                    <img src="${escapeHtml(pet.image || '')}" alt="${escapeHtml(pet.name)}" class="pet-image">
                </div>
                <div class="pet-info">
                    <h3>${escapeHtml(pet.name)}</h3>
                    <p>${escapeHtml(pet.breed || '')}</p>
                    <span class="pet-badge">${escapeHtml(pet.age || '')} • ${escapeHtml(pet.gender || '')}</span>
                    <div style="margin-top:10px;text-align:right;display:flex;gap:8px;justify-content:flex-end;">
                        <button class="btn btn-edit" data-pet="${encodeURIComponent(JSON.stringify(pet))}">Edit</button>
                        <button class="btn btn-delete" data-id="${pet.id}">Delete</button>
                    </div>
                </div>
            `;
            grid.appendChild(card);
            // wire up buttons
            const editBtn = card.querySelector('.btn-edit');
            const delBtn = card.querySelector('.btn-delete');
            if (editBtn) editBtn.addEventListener('click', function() { openEditPet(this.getAttribute('data-pet')); });
            if (delBtn) delBtn.addEventListener('click', function() { deletePet(this.getAttribute('data-id')); });
        });
    } catch (e) {
        console.error(e);
        document.getElementById('adminPetsGrid').innerHTML = '<p>Error loading pets.</p>';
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
    if (!confirm('Delete this pet?')) return;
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
}

async function handleLogout() {
    try {
        await fetch('server/logout.php', { method: 'POST', credentials: 'include' });
    } catch (e) {}
    showMessage('Logged out');
    setTimeout(() => { window.location.href = 'index.html'; }, 800);
}

function openModal(id) { document.getElementById(id).classList.add('active'); }
function closeModal(id) { document.getElementById(id).classList.remove('active'); }
