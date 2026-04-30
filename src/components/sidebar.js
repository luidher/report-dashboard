import { getCurrentProfile, isAdmin, logout } from '../services/auth.js';
import { NAV_ITEMS, ADMIN_NAV_ITEMS, APP_NAME } from '../utils/constants.js';
import { getInitials } from '../utils/formatters.js';

export function renderSidebar(currentRoute) {
  const profile = getCurrentProfile();
  const admin = isAdmin();
  const initials = getInitials(profile?.nombre || profile?.email || '?');

  return `
    <aside class="sidebar" id="sidebar">
      <div class="sidebar-header">
        <div class="sidebar-brand">
          <div class="sidebar-logo">SR</div>
          <div>
            <div class="sidebar-title">${APP_NAME}</div>
            <div class="sidebar-subtitle">Gestión de Proyectos</div>
          </div>
        </div>
      </div>

      <nav class="sidebar-nav">
        <div class="nav-section-title">Principal</div>
        ${NAV_ITEMS.map(item => `
          <a class="nav-item ${currentRoute === item.route ? 'active' : ''}" href="#/${item.route}" data-route="${item.route}">
            ${getIcon(item.icon)}
            <span>${item.label}</span>
          </a>
        `).join('')}

        ${admin ? `
          <div class="nav-section-title" style="margin-top: var(--space-4);">Administración</div>
          ${ADMIN_NAV_ITEMS.map(item => `
            <a class="nav-item ${currentRoute === item.route ? 'active' : ''}" href="#/${item.route}" data-route="${item.route}">
              ${getIcon(item.icon)}
              <span>${item.label}</span>
            </a>
          `).join('')}
        ` : ''}
      </nav>

      <div class="sidebar-footer">
        <div class="sidebar-user">
          <div class="sidebar-avatar">${initials}</div>
          <div class="sidebar-user-info">
            <div class="sidebar-user-name">${profile?.nombre || profile?.email || 'Usuario'}</div>
            <div class="sidebar-user-role">${admin ? 'Administrador' : 'Usuario'}</div>
          </div>
          <button class="btn-ghost btn-icon" id="logout-btn" title="Cerrar sesión">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
          </button>
        </div>
      </div>
    </aside>
    <div class="sidebar-overlay" id="sidebar-overlay"></div>
  `;
}

export function initSidebarEvents(navigateFn) {
  const logoutBtn = document.getElementById('logout-btn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', async () => {
      await logout();
      navigateFn('login');
    });
  }

  // Mobile menu
  const overlay = document.getElementById('sidebar-overlay');
  if (overlay) {
    overlay.addEventListener('click', () => {
      document.getElementById('sidebar')?.classList.remove('open');
      overlay.classList.remove('active');
    });
  }
}

function getIcon(name) {
  const icons = {
    'layout-dashboard': '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect width="7" height="9" x="3" y="3" rx="1"/><rect width="7" height="5" x="14" y="3" rx="1"/><rect width="7" height="5" x="3" y="16" rx="1"/><rect width="7" height="9" x="14" y="12" rx="1"/></svg>',
    'folder-kanban': '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.93a2 2 0 0 1-1.66-.9l-.82-1.2A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13c0 1.1.9 2 2 2Z"/><path d="M8 10v4"/><path d="M12 10v2"/><path d="M16 10v6"/></svg>',
    'clock': '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>',
    'package': '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m7.5 4.27 9 5.15"/><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/></svg>',
    'file-text': '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/></svg>',
    'users': '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
  };
  return icons[name] || '';
}
