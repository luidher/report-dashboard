export function renderHeader(title) {
  return `
    <header class="main-header">
      <div class="header-left">
        <button class="btn-ghost btn-icon mobile-menu-btn" id="mobile-menu-btn">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="4" x2="20" y1="12" y2="12"/><line x1="4" x2="20" y1="6" y2="6"/><line x1="4" x2="20" y1="18" y2="18"/></svg>
        </button>
        <h1 class="page-title">${title}</h1>
      </div>
      <div class="header-right" id="header-actions"></div>
    </header>
  `;
}

export function initHeaderEvents() {
  const menuBtn = document.getElementById('mobile-menu-btn');
  if (menuBtn) {
    menuBtn.addEventListener('click', () => {
      const sidebar = document.getElementById('sidebar');
      const overlay = document.getElementById('sidebar-overlay');
      sidebar?.classList.toggle('open');
      overlay?.classList.toggle('active');
    });
  }
}
