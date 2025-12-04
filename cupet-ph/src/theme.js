// Theme toggle: supports light and dark modes and persists preference in localStorage
(function() {
    const THEME_KEY = 'cupet_theme';
    let btn = null;

    function isSystemDark() {
        try {
            return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
        } catch (e) { return false; }
    }

    function applyTheme(theme) {
        if (theme === 'dark') {
            document.documentElement.classList.add('dark');
            if (btn) btn.classList.add('is-dark');
            if (btn) btn.setAttribute('aria-pressed','true');
        } else {
            document.documentElement.classList.remove('dark');
            if (btn) btn.classList.remove('is-dark');
            if (btn) btn.setAttribute('aria-pressed','false');
        }
    }

    function getSavedTheme() {
        try { return localStorage.getItem(THEME_KEY); } catch (e) { return null; }
    }

    function saveTheme(t) {
        try { localStorage.setItem(THEME_KEY, t); } catch (e) {}
    }

    function toggleTheme() {
        const current = document.documentElement.classList.contains('dark') ? 'dark' : 'light';
        const next = current === 'dark' ? 'light' : 'dark';
        applyTheme(next);
        saveTheme(next);
    }

    // Init
    document.addEventListener('DOMContentLoaded', () => {
        // Query the button after DOM is ready
        btn = document.getElementById('themeToggle');

        const saved = getSavedTheme();
        if (saved) {
            applyTheme(saved);
        } else {
            applyTheme(isSystemDark() ? 'dark' : 'light');
        }

        if (btn) {
            // Make the whole button toggle on click and also allow keyboard activation
            btn.addEventListener('click', toggleTheme);
            btn.addEventListener('keydown', function(e){ if(e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggleTheme(); } });
        }
    });
})();
