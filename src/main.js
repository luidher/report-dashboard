// Styles
import './styles/index.css';
import './styles/components.css';
import './styles/layout.css';
import './styles/pages.css';

// Auth
import { waitForAuth, isLoggedIn, isAdmin, onAuthChange } from './services/auth.js';
import { ROUTES } from './utils/constants.js';

// Pages
import { renderLogin } from './pages/login.js';
import { renderDashboard } from './pages/dashboard.js';
import { renderProjects } from './pages/projects.js';
import { renderTimeEntry } from './pages/timeEntry.js';
import { renderMaterials } from './pages/materials.js';
import { renderReports } from './pages/reports.js';
import { renderUsers } from './pages/users.js';

// Router
function getRoute() {
  const hash = window.location.hash.replace('#/', '').replace('#', '');
  return hash || ROUTES.LOGIN;
}

function navigate(route) {
  window.location.hash = `#/${route}`;
}

async function renderPage() {
  const route = getRoute();

  // If not logged in, redirect to login
  if (!isLoggedIn() && route !== ROUTES.LOGIN) {
    navigate(ROUTES.LOGIN);
    return;
  }

  // If logged in and on login page, redirect to dashboard
  if (isLoggedIn() && route === ROUTES.LOGIN) {
    navigate(ROUTES.DASHBOARD);
    return;
  }

  // Admin-only routes
  if (route === ROUTES.USERS && !isAdmin()) {
    navigate(ROUTES.DASHBOARD);
    return;
  }

  switch (route) {
    case ROUTES.LOGIN:
      renderLogin(navigate);
      break;
    case ROUTES.DASHBOARD:
      await renderDashboard(navigate);
      break;
    case ROUTES.PROJECTS:
      await renderProjects(navigate);
      break;
    case ROUTES.TIME_ENTRY:
      await renderTimeEntry(navigate);
      break;
    case ROUTES.MATERIALS:
      await renderMaterials(navigate);
      break;
    case ROUTES.REPORTS:
      await renderReports(navigate);
      break;
    case ROUTES.USERS:
      await renderUsers(navigate);
      break;
    default:
      navigate(ROUTES.DASHBOARD);
  }
}

// Init
async function init() {
  // Show loading
  document.getElementById('app').innerHTML = `
    <div style="display:flex;align-items:center;justify-content:center;min-height:100vh;">
      <div class="loader-spinner"></div>
    </div>
  `;

  // Wait for Firebase Auth to resolve
  await waitForAuth();

  // Listen for route changes
  window.addEventListener('hashchange', renderPage);

  // Listen for auth changes
  onAuthChange(() => {
    renderPage();
  });

  // Initial render
  renderPage();
}

init();
