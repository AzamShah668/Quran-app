/**
 * MAIN.JS - Optimized Strict Engine
 */

window.toggleSidebar = function() {
    const drawer = document.getElementById('side-sidebar');
    const overlay = document.getElementById('sidebar-overlay');
    if (drawer && overlay) {
        drawer.classList.toggle('active');
        overlay.classList.toggle('active');
    }
};

window.loadPage = async function(pageName) {
    const target = (pageName || window.location.hash.replace('#', '') || 'welcome').toLowerCase();
    const viewport = document.getElementById('app-viewport');
    const hamburger = document.getElementById('main-hamburger');
    const drawer = document.getElementById('side-sidebar');
    const overlay = document.getElementById('sidebar-overlay');

    if (!viewport) return;

    // --- STRICT UI CLEANUP ---
    if (target === 'welcome' || target === 'login' || target === '') {
        // Remove 'active' state to close any open menus
        drawer?.classList.remove('active');
        overlay?.classList.remove('active');
        document.body.classList.remove('feature-mode');
        
        // Hard hide the hamburger
        if (hamburger) hamburger.style.display = 'none';
    } else {
        // Reveal UI for app features
        document.body.classList.add('feature-mode');
        if (hamburger) hamburger.style.display = 'flex';
    }

    if (viewport.dataset.currentPage === target) return;

    try {
        const response = await fetch(`/pages/${target}`);
        if (!response.ok) throw new Error('Page not found');
        const html = await response.text();

        viewport.innerHTML = html;
        viewport.dataset.currentPage = target;

        executeScripts(viewport);

        // Update URL
        if (window.location.hash !== `#${target}`) {
            const isRoot = ['welcome', 'dashboard'].includes(target);
            isRoot ? history.replaceState({page: target}, "", `#${target}`) 
                   : history.pushState({page: target}, "", `#${target}`);
        }
    } catch (err) {
        viewport.innerHTML = `<div style="padding:40px; text-align:center;"><h3>Error loading ${target}</h3></div>`;
    }
};

function executeScripts(container) {
    container.querySelectorAll("script").forEach(oldScript => {
        const newScript = document.createElement("script");
        Array.from(oldScript.attributes).forEach(attr => newScript.setAttribute(attr.name, attr.value));
        newScript.text = oldScript.text;
        oldScript.parentNode.replaceChild(newScript, oldScript);
    });
}

// Handle browser Back/Forward
window.onpopstate = (e) => window.loadPage(e.state?.page);

// App Start
window.addEventListener('DOMContentLoaded', () => {
    const hash = window.location.hash.replace('#', '') || 'welcome';
    window.loadPage(hash);
});
