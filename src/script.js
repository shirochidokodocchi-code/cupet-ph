// Pet Data
// Default static list used as a fallback when the server is unavailable (file:// or fetch failure).
let availablePets = [
    {
        id: 1,
        name: "Max",
        type: "Dog",
        breed: "Golden Retriever",
        age: "2 years",
        gender: "Male",
        size: "Large",
        image: "https://images.unsplash.com/photo-1633722715463-d30f4f325e24?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxnb2xkZW4lMjByZXRyaWV2ZXJ8ZW58MXx8fHwxNzY0MjYyNzUwfDA&ixlib=rb-4.1.0&q=80&w=1080&utm_source=figma&utm_medium=referral",
        description: "Max is a friendly and energetic golden retriever who loves to play fetch and go on long walks. He's great with children and other pets.",
        vaccinated: "Yes",
        neutered: "Yes"
    },
    {
        id: 2,
        name: "Luna",
        type: "Cat",
        breed: "Persian",
        age: "1 year",
        gender: "Female",
        size: "Small",
        image: "https://images.unsplash.com/photo-1702914954859-f037fc75b760?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxjdXRlJTIwY2F0JTIwcG9ydHJhaXR8ZW58MXx8fHwxNzY0Mjg1NTU1fDA&ixlib=rb-4.1.0&q=80&w=1080&utm_source=figma&utm_medium=referral",
        description: "Luna is a calm and affectionate Persian cat who loves to cuddle. She's perfect for a quiet home and enjoys lounging in sunny spots.",
        vaccinated: "Yes",
        neutered: "Yes"
    },
    {
        id: 3,
        name: "Buddy",
        type: "Dog",
        breed: "Beagle Mix",
        age: "3 years",
        gender: "Male",
        size: "Medium",
        image: "https://images.unsplash.com/photo-1554235386-82e08c80c3ef?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxjdXRlJTIwZG9nJTIwcG9ydHJhaXR8ZW58MXx8fHwxNzY0MjUwNDQ0fDA&ixlib=rb-4.1.0&q=80&w=1080&utm_source=figma&utm_medium=referral",
        description: "Buddy is a playful beagle mix with lots of energy. He's trained, well-behaved, and would make a great companion for an active family.",
        vaccinated: "Yes",
        neutered: "Yes"
    },
    {
        id: 4,
        name: "Whiskers",
        type: "Cat",
        breed: "Tabby",
        age: "6 months",
        gender: "Male",
        size: "Small",
        image: "https://images.unsplash.com/photo-1706032557164-7fe983ba731e?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxraXR0ZW4lMjBmYWNlfGVufDF8fHx8MTc2NDI5OTI3MXww&ixlib=rb-4.1.0&q=80&w=1080&utm_source=figma&utm_medium=referral",
        description: "Whiskers is a curious and playful kitten who loves to explore. He's very social and gets along well with other cats.",
        vaccinated: "Yes",
        neutered: "No"
    },
    {
        id: 5,
        name: "Bella",
        type: "Dog",
        breed: "Labrador",
        age: "4 years",
        gender: "Female",
        size: "Large",
        image: "https://images.unsplash.com/photo-1655738969067-8ebcada60842?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxwdXBweSUyMGZhY2V8ZW58MXx8fHwxNzY0Mjk5MjcwfDA&ixlib=rb-4.1.0&q=80&w=1080&utm_source=figma&utm_medium=referral",
        description: "Bella is a gentle and loving labrador who is great with kids. She's well-trained and enjoys outdoor activities.",
        vaccinated: "Yes",
        neutered: "Yes"
    },
    {
        id: 6,
        name: "Snowball",
        type: "Rabbit",
        breed: "Holland Lop",
        age: "1 year",
        gender: "Female",
        size: "Small",
        image: "https://images.unsplash.com/photo-1695510864636-38ff5ba5a945?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxyYWJiaXQlMjBwZXR8ZW58MXx8fHwxNzY0MjQzMTkxfDA&ixlib=rb-4.1.0&q=80&w=1080&utm_source=figma&utm_medium=referral",
        description: "Snowball is a sweet and gentle rabbit who loves to be petted. She's litter-trained and very clean.",
        vaccinated: "Yes",
        neutered: "Yes"
    }
];

let rehomedPets = [];

// State Management
let isLoggedIn = false;
let currentUser = null;
const isFileProtocol = window.location.protocol === 'file:';

// Compute API root so fetch calls work whether the site is served from
// a subfolder (e.g. http://localhost/cupet-ph/) or from root.
const API_ROOT = (function() {
    if (isFileProtocol) return 'server/';
    const origin = window.location.origin;
    let dir = window.location.pathname.replace(/\/[^\/]*$/, '');
    if (!dir) dir = '/';
    if (!dir.endsWith('/')) dir += '/';
    return origin + dir + 'server/';
})();
let selectedPetForAdoption = null;

// Initialize
document.addEventListener('DOMContentLoaded', function() {
    loadPets();
    setupModalHandlers();
    setupAuthHandlers();
    // clear inline phone error when user types
    const phoneEl = document.getElementById('adopterPhone');
    if (phoneEl) {
        phoneEl.addEventListener('input', function() { clearFieldError('adopterPhone'); });
    }
    if (isFileProtocol) {
        // Inform the developer/user that PHP endpoints won't work over file://
        const banner = document.createElement('div');
        banner.style.cssText = 'position:fixed;left:0;right:0;top:0;background:#ffefc4;color:#5a3b00;padding:8px 12px;text-align:center;z-index:9999;font-size:14px;';
        banner.textContent = 'Warning: You opened the page via file:// — authentication requires a local server (e.g. XAMPP). Place the project in XAMPP htdocs and open via http://localhost/your-folder/';
        document.body.appendChild(banner);
        // Skip session check when served as file:// because PHP cannot be reached
        updateUIForAuth();
    } else {
        checkSession();
    }
    setupAdoptionForm();
});

// Load Available Pets
async function loadPets() {
    const petsGrid = document.getElementById('petsGrid');
    petsGrid.innerHTML = '';

    // Try to fetch available pets from server when running on HTTP.
    if (!isFileProtocol) {
        try {
            const res = await fetch(API_ROOT + 'pets.php', { credentials: 'include' });
                if (res.ok) {
                const json = await res.json().catch(() => null);
                if (json && json.success && Array.isArray(json.pets)) {
                    // Split into available vs rehomed based on status
                    const fetched = json.pets.map(p => ({
                        id: Number(p.id),
                        name: p.name,
                        type: p.type,
                        breed: p.breed,
                        age: p.age,
                        gender: p.gender,
                        size: p.size,
                        image: p.image || '',
                        description: p.description || '',
                        vaccinated: p.vaccinated || '',
                        neutered: p.neutered || '',
                        status: p.status || 'available',
                        adopted_date: p.adopted_date || null
                    }));
                    availablePets = fetched.filter(p => p.status !== 'rehomed');
                    rehomedPets = fetched.filter(p => p.status === 'rehomed');
                }
            }
        } catch (e) {
            // ignore and fall back to static data
            console.warn('Could not fetch pets from server, using fallback data.', e);
        }
    }

    // Render whatever is currently in availablePets (either fetched or fallback)
    availablePets.forEach(pet => {
        const petCard = document.createElement('div');
        petCard.className = 'pet-card';
        petCard.innerHTML = `
            <div class="pet-image-wrapper">
                <img src="${pet.image || ''}" alt="${pet.name}" class="pet-image">
            </div>
            <div class="pet-info">
                <h3>${pet.name}</h3>
                <p>${pet.breed || ''}</p>
                <span class="pet-badge">${pet.age || ''} • ${pet.gender || ''}</span>
            </div>
        `;
        petCard.addEventListener('click', () => showPetProfile(pet));
        petsGrid.appendChild(petCard);
    });
    // After rendering available pets, render rehomed pets that were populated from the fetch
    try { loadRehomedPets(); } catch (e) { /* ignore */ }
}

// Load Rehomed Pets
function loadRehomedPets() {
    const rehomedGrid = document.getElementById('rehomedGrid');
    rehomedGrid.innerHTML = '';
    
    rehomedPets.forEach(pet => {
        const petCard = document.createElement('div');
        petCard.className = 'pet-card rehomed-card';
        petCard.innerHTML = `
            <div class="pet-image-wrapper">
                <img src="${pet.image}" alt="${pet.name}" class="pet-image">
            </div>
            <div class="pet-info">
                <h3>${pet.name}</h3>
                <p>${pet.type}</p>
                <span class="pet-badge rehomed-badge">Rehomed${pet.adopted_date ? ' ' + pet.adopted_date : ''}</span>
            </div>
        `;
        rehomedGrid.appendChild(petCard);
    });
}

// Show Pet Profile
function showPetProfile(pet) {
    const modal = document.getElementById('petProfileModal');
    const content = document.getElementById('petProfileContent');
    
    content.innerHTML = `
        <div class="pet-profile">
            <div>
                <img src="${pet.image}" alt="${pet.name}" class="pet-profile-image">
            </div>
            <div class="pet-profile-details">
                <h2>${pet.name}</h2>
                <div class="pet-meta">
                    <span>${pet.type}</span>
                    <span>${pet.breed}</span>
                    <span>${pet.gender}</span>
                </div>
                <div style="margin-bottom:12px;">
                    <strong>Status:</strong> <span id="petStatusDisplay">${pet.status ? capitalize(pet.status) : 'Unknown'}</span>
                    ${pet.adopted_date ? `<div><small>Adopted on: ${pet.adopted_date}</small></div>` : ''}
                </div>
                <div class="pet-description">
                    <p>${pet.description}</p>
                </div>
                <ul class="pet-details-list">
                    <li><strong>Age:</strong> <span>${pet.age}</span></li>
                    <li><strong>Size:</strong> <span>${pet.size}</span></li>
                    <li><strong>Vaccinated:</strong> <span>${pet.vaccinated}</span></li>
                    <li><strong>Neutered/Spayed:</strong> <span>${pet.neutered}</span></li>
                </ul>
                <button class="btn btn-primary btn-full" onclick="openAdoptionForm(${pet.id})">
                    Adopt ${pet.name}
                </button>
            </div>
        </div>
    `;
    
    modal.classList.add('active');
}

// Open Adoption Form
function openAdoptionForm(petId) {
    if (!isLoggedIn) {
        closeAllModals();
        showMessage('Please log in to submit an adoption application.', 'Please Log In');
        openModal('loginModal');
        return;
    }
    
    const pet = availablePets.find(p => p.id === petId);
    selectedPetForAdoption = pet;
    document.getElementById('selectedPetId').value = petId;
    
    closeAllModals();
    // Prefill adoption form inputs from user profile when available
    try { applyUserProfileToAdoptionForm(); } catch(e){}
    openModal('adoptionFormModal');
}

// Modal Handlers
function setupModalHandlers() {
    // Close button handlers
    const closeButtons = document.querySelectorAll('.close');
    closeButtons.forEach(button => {
        button.addEventListener('click', function() {
            const modalId = this.getAttribute('data-modal');
            closeModal(modalId);
        });
    });
    
    // Click outside modal to close
    window.addEventListener('click', function(event) {
        if (event.target.classList.contains('modal')) {
            event.target.classList.remove('active');
        }
    });
}

// Message modal helper
function showMessage(message, title = '', autoCloseMs = 0) {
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
    openModal('messageModal');
    okBtn.focus();

    // hide cancel if present (single-OK message)
    const cancelBtn = document.getElementById('messageModalCancel');
    if (cancelBtn) cancelBtn.style.display = 'none';

    // OK button closes the modal
    okBtn.onclick = function() {
        closeModal('messageModal');
    };

    if (autoCloseMs && autoCloseMs > 0) {
        setTimeout(() => {
            closeModal('messageModal');
        }, autoCloseMs);
    }
}

function openModal(modalId) {
    const el = document.getElementById(modalId);
    if (!el) return;
    el.classList.add('active');
    trapFocus(el);
}

function closeModal(modalId) {
    const el = document.getElementById(modalId);
    if (!el) return;
    el.classList.remove('active');
    releaseFocus();
}

function closeAllModals() {
    const modals = document.querySelectorAll('.modal');
    modals.forEach(modal => modal.classList.remove('active'));
}

// Focus trap helpers (simple implementation)
let _lastFocusedEl = null;
let _trapHandler = null;
function trapFocus(modalEl) {
    releaseFocus();
    _lastFocusedEl = document.activeElement;
    const focusable = modalEl.querySelectorAll('a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])');
    const nodes = Array.prototype.slice.call(focusable);
    if (nodes.length === 0) return;
    const first = nodes[0];
    const last = nodes[nodes.length - 1];
    _trapHandler = function(e) {
        if (e.key === 'Tab') {
            if (e.shiftKey) {
                if (document.activeElement === first) { e.preventDefault(); last.focus(); }
            } else {
                if (document.activeElement === last) { e.preventDefault(); first.focus(); }
            }
        } else if (e.key === 'Escape') {
            modalEl.classList.remove('active');
            releaseFocus();
        }
    };
    document.addEventListener('keydown', _trapHandler);
}

function releaseFocus() {
    if (_trapHandler) { document.removeEventListener('keydown', _trapHandler); _trapHandler = null; }
    if (_lastFocusedEl) { try { _lastFocusedEl.focus(); } catch(e){} _lastFocusedEl = null; }
}

// Auth Handlers
function setupAuthHandlers() {
    const loginBtn = document.getElementById('loginBtn');
    const signupBtn = document.getElementById('signupBtn');
    const logoutBtn = document.getElementById('logoutBtn');
    const adminPanelBtn = document.getElementById('adminPanelBtn');
    const switchToSignup = document.getElementById('switchToSignup');
    const switchToLogin = document.getElementById('switchToLogin');
    
        loginBtn.addEventListener('click', () => {
            if (isFileProtocol) {
                showFormError('loginError', 'Login requires running the site through a local server (http://localhost/).');
                return;
            }
            openModal('loginModal');
        });
    signupBtn.addEventListener('click', () => openModal('signupModal'));
    logoutBtn.addEventListener('click', handleLogout);
    if (adminPanelBtn) adminPanelBtn.addEventListener('click', () => { window.location.href = 'admin.html'; });
    
    switchToSignup.addEventListener('click', (e) => {
        e.preventDefault();
        closeModal('loginModal');
        openModal('signupModal');
    });
    
    switchToLogin.addEventListener('click', (e) => {
        e.preventDefault();
        closeModal('signupModal');
        openModal('loginModal');
    });
    
    // Login Form
    document.getElementById('loginForm').addEventListener('submit', function(e) {
        e.preventDefault();
        clearFormError('loginError');
        const email = document.getElementById('loginEmail').value;
        const password = document.getElementById('loginPassword').value;

        if (!email || !password) {
            showFormError('loginError', 'Please enter both email and password.');
            return;
        }

        handleLogin(email, password);
    });
    
    // Signup Form
    document.getElementById('signupForm').addEventListener('submit', function(e) {
        e.preventDefault();
        clearFormError('signupError');
        const name = document.getElementById('signupName').value.trim();
        const email = document.getElementById('signupEmail').value.trim();
        const password = document.getElementById('signupPassword').value;
        const confirmPassword = document.getElementById('signupConfirmPassword').value;
        // phone/address removed from signup form
        const phone = '';
        const address = '';

        if (!name || !email || !password) {
            showFormError('signupError', 'Please fill required fields: name, email, password.');
            return;
        }

        if (password !== confirmPassword) {
            showFormError('signupError', 'Passwords do not match!');
            return;
        }

            if (isFileProtocol) {
                showFormError('signupError', 'Sign up requires running the site through a local server (http://localhost/).');
                return;
            }

        handleSignup(name, email, password);
    });
}

function showFormError(elementId, message) {
    const el = document.getElementById(elementId);
    if (!el) return;
    el.textContent = message;
    el.style.display = 'block';
}

function capitalize(s) {
    if (!s) return '';
    return String(s).charAt(0).toUpperCase() + String(s).slice(1);
}

function clearFormError(elementId) {
    const el = document.getElementById(elementId);
    if (!el) return;
    el.textContent = '';
    el.style.display = 'none';
}

// Helper: POST JSON with fetch including credentials (cookies)
async function postJSON(pathOrUrl, data) {
    if (isFileProtocol) {
        throw new Error('Client is running via file://; cannot reach server endpoints. Serve the site via http://localhost/');
    }

    // If pathOrUrl looks like a relative server path (starts with 'server/' or 'server'),
    // expand it using API_ROOT. If it already looks like an absolute URL, use it.
    let url = pathOrUrl;
    try {
        const parsed = new URL(pathOrUrl);
        url = parsed.href; // absolute URL provided
    } catch (e) {
        // not an absolute URL; join with API_ROOT when appropriate
        if (pathOrUrl.startsWith('server/') || pathOrUrl === 'server' || pathOrUrl.startsWith('/server/')) {
            url = API_ROOT + pathOrUrl.replace(/^\/?server\/?/, '');
        } else {
            // If caller passed a filename like 'login.php', treat it as API_ROOT + filename
            url = API_ROOT + pathOrUrl;
        }
    }

    const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(data)
    });
    const json = await res.json().catch(() => ({}));
    return { status: res.status, ok: res.ok, body: json };
}

async function handleLogin(email, password) {
    try {
        const { status, ok, body } = await postJSON('login.php', { email, password });
        if (ok && body.success) {
            // Refresh session/profile from server to get full profile fields
            try {
                await checkSession();
            } catch (e) {
                // fall back to minimal info if checkSession fails
                isLoggedIn = true;
                currentUser = { email: email, name: body.user.full_name || email.split('@')[0], id: body.user.id, role: body.user.role || 'member', phone: body.user.phone || '', address: body.user.address || '' };
            }
            closeAllModals();
            document.getElementById('loginForm').reset();
            // Welcome message (use modal instead of alert)
            showMessage(`Welcome, ${currentUser && currentUser.name ? currentUser.name : email.split('@')[0]}!`, 'Welcome');
            // If user is admin, redirect to admin UI
            if (currentUser && currentUser.role === 'admin') {
                // small delay so message is visible
                setTimeout(() => { window.location.href = 'admin.html'; }, 600);
            }
            if (typeof fetchNotifications === 'function') fetchNotifications();
            // Prefill adoption form inputs from returned profile when possible
            try { applyUserProfileToAdoptionForm(); } catch(e){}
        } else {
            showFormError('loginError', body.error || 'Login failed');
        }
    } catch (err) {
        console.error(err);
        showMessage('Login request failed', 'Error');
    }
}

async function handleLogout() {
    try {
        await fetch(API_ROOT + 'logout.php', { method: 'POST', credentials: 'include' });
    } catch (e) {
        // ignore
    }
    isLoggedIn = false;
    currentUser = null;
    updateUIForAuth();
    // Clear user notifications and hide notification UI
    try {
        window.__cupet_notifications = [];
        const btn = document.getElementById('notifBtn');
        const badge = document.getElementById('notifCount');
        if (badge) { badge.style.display = 'none'; badge.textContent = '' }
        if (btn) btn.style.display = 'none';
    } catch (e) { /* ignore */ }
    showMessage('You have been logged out successfully.', 'Logged Out');
}

function updateUIForAuth() {
    const loginBtn = document.getElementById('loginBtn');
    const signupBtn = document.getElementById('signupBtn');
    const logoutBtn = document.getElementById('logoutBtn');
    const adminBtn = document.getElementById('adminPanelBtn');
    const profileBtn = document.getElementById('profileBtn');
    const avatar = document.getElementById('avatarCircle');

    if (isLoggedIn) {
        if (loginBtn) loginBtn.style.display = 'none';
        if (signupBtn) signupBtn.style.display = 'none';
        if (logoutBtn) logoutBtn.style.display = 'block';

        if (profileBtn && avatar) {
            const name = currentUser && currentUser.name ? String(currentUser.name).trim() : '';
            const initial = name ? name.charAt(0).toUpperCase() : '';
            avatar.textContent = initial;
            profileBtn.style.display = 'inline-flex';
            // Make the top-nav profile avatar non-clickable by removing any click handler
            // and indicating disabled state for accessibility. Also add a defensive
            // click listener that prevents navigation in case other handlers exist.
            try { profileBtn.onclick = null; } catch (e) {}
            profileBtn.style.cursor = 'default';
            profileBtn.setAttribute('aria-disabled', 'true');
            // add one-time defensive click blocker
            if (!profileBtn.dataset.noClickHandler) {
                profileBtn.addEventListener('click', function(e) {
                    e.preventDefault();
                    e.stopImmediatePropagation();
                    return false;
                }, true);
                profileBtn.dataset.noClickHandler = '1';
            }
        }

        if (adminBtn) {
            if (currentUser && currentUser.role === 'admin') adminBtn.style.display = 'inline-block';
            else adminBtn.style.display = 'none';
        }
    } else {
        if (loginBtn) loginBtn.style.display = 'block';
        if (signupBtn) signupBtn.style.display = 'block';
        if (logoutBtn) logoutBtn.style.display = 'none';
        if (profileBtn) profileBtn.style.display = 'none';
        if (adminBtn) adminBtn.style.display = 'none';
    }
}

async function handleSignup(full_name, email, password, phone = '', address = '') {
    // Validate phone if provided
    try {
        const phoneDigits = (phone || '').replace(/\D/g, '');
        if (phoneDigits.length > 0 && (phoneDigits.length < 11 || phoneDigits.length > 12)) {
            showFormError('signupError', 'Phone number must contain between 11 and 12 digits');
            return;
        }
        phone = phoneDigits || '';
    } catch (e) {}

    try {
        const { ok, body } = await postJSON('signup.php', { full_name, email, password, phone, address });
        if (ok && body.success) {
            // Auto-login after signup
            await handleLogin(email, password);
        } else {
            showFormError('signupError', body.error || 'Signup failed');
        }
    } catch (err) {
        console.error(err);
        showMessage('Signup request failed', 'Error');
    }
}

// Check current session on load
async function checkSession() {
    try {
        const res = await fetch(API_ROOT + 'me.php', { credentials: 'include' });
        if (res.ok) {
            const body = await res.json();
            isLoggedIn = true;
            currentUser = { id: body.user.id, name: body.user.full_name, role: body.user.role || 'member', email: body.user.email || '', phone: body.user.phone || '', address: body.user.address || '' };
        } else {
            isLoggedIn = false;
            currentUser = null;
        }
    } catch (e) {
        isLoggedIn = false;
        currentUser = null;
    }
    updateUIForAuth();
    // If we have profile fields, apply them to the adoption form inputs so users see prefills
    if (isLoggedIn) try { applyUserProfileToAdoptionForm(); } catch(e){}
}

// Adoption Form Handler
function setupAdoptionForm() {
    document.getElementById('adoptionForm').addEventListener('submit', function(e) {
        e.preventDefault();
        
        const formData = {
            petId: document.getElementById('selectedPetId').value,
            petName: selectedPetForAdoption ? selectedPetForAdoption.name : '',
            name: document.getElementById('adopterName').value,
            email: document.getElementById('adopterEmail').value,
            phone: document.getElementById('adopterPhone').value,
            age: document.getElementById('adopterAge').value,
            address: document.getElementById('adopterAddress').value,
            housingType: document.getElementById('housingType').value,
            hasPets: document.getElementById('hasPets').value,
            experience: document.getElementById('experience').value,
            reason: document.getElementById('reason').value
        };
        // Validate phone if provided: digits-only length must be between 11 and 12
        try {
            const phoneDigits = (formData.phone || '').replace(/\D/g, '');
            if (phoneDigits.length > 0 && (phoneDigits.length < 11 || phoneDigits.length > 12)) {
                showFieldError('adopterPhone', 'Phone number must contain between 11 and 12 digits.');
                return;
            }
            // normalize phone to digits-only before sending
            formData.phone = phoneDigits || '';
            clearFieldError('adopterPhone');
        } catch (e) {
            // ignore and continue
        }
        
        // submit to server
        (async () => {
            try {
                const payload = {
                    action: 'create',
                    petId: formData.petId ? Number(formData.petId) : null,
                    petName: formData.petName || '',
                    name: formData.name || '',
                    email: formData.email || '',
                    phone: formData.phone || '',
                    age: formData.age ? Number(formData.age) : null,
                    address: formData.address || '',
                    housingType: formData.housingType || '',
                    hasPets: formData.hasPets || 'no',
                    experience: formData.experience || '',
                    reason: formData.reason || ''
                };
                const { ok, body } = await postJSON('applications.php', payload);
                if (ok && body.success) {
                    closeAllModals();
                    showMessage(`Thank you for your interest in adopting ${payload.petName}! Your application was submitted.`, 'Application Received');
                    // reset form
                    this.reset();
                    selectedPetForAdoption = null;
                    // optionally refresh notifications for the user
                    if (typeof fetchNotifications === 'function') fetchNotifications();
                } else {
                    showMessage(body.error || 'Failed to submit application', 'Error');
                }
            } catch (err) {
                console.error(err);
                showMessage('Failed to submit application (network error)', 'Error');
            }
        })();
    });
}

// Notifications: fetch and show badge
async function fetchNotifications() {
    if (!currentUser) {
        // ensure UI cleared when there is no current user
        try { window.__cupet_notifications = []; const btn = document.getElementById('notifBtn'); const badge = document.getElementById('notifCount'); if (badge) badge.style.display = 'none'; if (btn) btn.style.display = 'none'; } catch(e){}
        return;
    }
    try {
        const res = await fetch(API_ROOT + 'notifications.php', { credentials: 'include' });
        if (!res.ok) {
            // If session expired or user is unauthenticated, clear notifications UI
            if (res.status === 401) {
                window.__cupet_notifications = [];
                const btn = document.getElementById('notifBtn');
                const badge = document.getElementById('notifCount');
                if (badge) badge.style.display = 'none';
                if (btn) btn.style.display = 'none';
            }
            return;
        }
        const json = await res.json().catch(()=>null);
        if (!json || !json.success) return;
        const list = json.notifications || [];
        const btn = document.getElementById('notifBtn');
        const badge = document.getElementById('notifCount');
        if (list.length > 0) {
            if (btn) btn.style.display = '';
            if (badge) { badge.style.display = ''; badge.textContent = String(list.length); }
            // store the latest notifications in memory for modal rendering
            window.__cupet_notifications = list;
        } else {
            if (badge) badge.style.display = 'none';
            if (btn) btn.style.display = 'none';
            window.__cupet_notifications = [];
        }
    } catch (e) {
        console.error(e);
    }
}

// Prefill adoption form inputs from the currently-logged-in user's profile when available
function applyUserProfileToAdoptionForm() {
    try {
        if (!currentUser) return;
        const nameEl = document.getElementById('adopterName');
        const emailEl = document.getElementById('adopterEmail');
        const phoneEl = document.getElementById('adopterPhone');
        const addressEl = document.getElementById('adopterAddress');
        // Overwrite fields so logged-in user's profile always appears in the form
        if (nameEl) nameEl.value = currentUser.name || '';
        if (emailEl) emailEl.value = currentUser.email || '';
        if (phoneEl) phoneEl.value = currentUser.phone || '';
        if (addressEl) addressEl.value = currentUser.address || '';
    } catch (e) {
        // ignore any DOM issues
    }
}

// Show an inline field-specific error next to an input.
function showFieldError(fieldId, message) {
    const field = document.getElementById(fieldId);
    if (!field) return;
    const errId = fieldId + 'Error';
    let err = document.getElementById(errId);
    if (!err) {
        err = document.createElement('div');
        err.id = errId;
        err.className = 'field-error';
        err.style.color = '#c04646';
        err.style.fontSize = '13px';
        err.style.marginTop = '6px';
        // insert after the field
        if (field.parentNode) {
            if (field.nextSibling) field.parentNode.insertBefore(err, field.nextSibling);
            else field.parentNode.appendChild(err);
        }
    }
    err.textContent = message;
    field.classList.add('input-invalid');
}

function clearFieldError(fieldId) {
    const field = document.getElementById(fieldId);
    if (!field) return;
    const err = document.getElementById(fieldId + 'Error');
    if (err && err.parentNode) err.parentNode.removeChild(err);
    field.classList.remove('input-invalid');
}

function renderNotificationsModal() {
    const list = window.__cupet_notifications || [];
    const el = document.getElementById('notifList');
    if (!el) return;
    el.innerHTML = '';
    if (list.length === 0) {
        el.innerHTML = '<p>No new notifications.</p>';
        return;
    }
    list.forEach(n => {
        const item = document.createElement('div');
        item.style.padding = '10px';
        item.style.borderBottom = '1px solid rgba(0,0,0,0.06)';
        item.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;"><div><strong>${n.pet_name || 'Application'}</strong><div style="font-size:13px;color:#444;">Status: ${n.status}</div><div style="font-size:12px;color:#666;">${n.created_at}</div></div><div><button class="btn" data-app-id="${n.id}">Mark Read</button></div></div>`;
        el.appendChild(item);
        const btn = item.querySelector('button');
        if (btn) btn.addEventListener('click', async () => {
            try {
                const res = await postJSON('notifications.php', { action: 'mark_seen', application_id: Number(btn.getAttribute('data-app-id')) });
                if (res.ok && res.body.success) {
                    // remove from local list
                    window.__cupet_notifications = (window.__cupet_notifications || []).filter(x => x.id !== Number(btn.getAttribute('data-app-id')));
                    renderNotificationsModal();
                    fetchNotifications();
                } else {
                    showMessage(res.body.error || 'Failed to mark notification', 'Error');
                }
            } catch (e) { console.error(e); }
        });
    });
}

// hook notification button and mark all
document.addEventListener('DOMContentLoaded', () => {
    const notifBtn = document.getElementById('notifBtn');
    if (notifBtn) notifBtn.addEventListener('click', () => {
        renderNotificationsModal();
        openModal('notifModal');
    });
    const markAll = document.getElementById('notifMarkAll');
    if (markAll) markAll.addEventListener('click', async () => {
        try {
            const res = await postJSON('notifications.php', { action: 'mark_all' });
            if (res.ok && res.body.success) {
                window.__cupet_notifications = [];
                renderNotificationsModal();
                fetchNotifications();
            } else {
                showMessage(res.body.error || 'Failed to mark all', 'Error');
            }
        } catch (e) { console.error(e); }
    });
    // fetch notifications after session check completes (small delay)
    setTimeout(() => { if (currentUser) fetchNotifications(); }, 400);
});
