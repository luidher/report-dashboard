import { getProjects, getProjectStats } from '../services/projectService.js';
import { getAllTotalHours, getUniqueWorkers } from '../services/timeService.js';
import { getTotalMaterialsCount } from '../services/materialService.js';
import { formatHours, formatNumber, formatPercent, formatDate } from '../utils/formatters.js';
import { renderSidebar, initSidebarEvents } from '../components/sidebar.js';
import { renderHeader, initHeaderEvents } from '../components/header.js';
import { showToast } from '../components/toast.js';

export async function renderDashboard(navigateFn) {
  const app = document.getElementById('app');
  app.innerHTML = `
    <div class="app-layout">
      ${renderSidebar('dashboard')}
      <main class="main-content">
        ${renderHeader('Dashboard')}
        <div class="page-content">
          <div class="loader" id="dashboard-loader"><div class="loader-spinner"></div></div>
          <div id="dashboard-content" style="display:none;"></div>
        </div>
      </main>
    </div>
  `;

  initSidebarEvents(navigateFn);
  initHeaderEvents();

  try {
    const [totalHours, stats, workers, materialsCount, projects] = await Promise.all([
      getAllTotalHours(),
      getProjectStats(),
      getUniqueWorkers(),
      getTotalMaterialsCount(),
      getProjects(),
    ]);

    const content = document.getElementById('dashboard-content');
    const recentProjects = projects.slice(0, 5);

    content.innerHTML = `
      <div class="dashboard-section stagger-children">
        <div class="grid-4">
          <div class="kpi-card">
            <div class="kpi-icon purple">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
            </div>
            <div class="kpi-value">${formatNumber(totalHours, 1)}</div>
            <div class="kpi-label">Horas Totales</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-icon cyan">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.93a2 2 0 0 1-1.66-.9l-.82-1.2A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13c0 1.1.9 2 2 2Z"/></svg>
            </div>
            <div class="kpi-value">${stats.activos}</div>
            <div class="kpi-label">Proyectos Activos</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-icon green">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/></svg>
            </div>
            <div class="kpi-value">${workers.length}</div>
            <div class="kpi-label">Trabajadores</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-icon amber">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m7.5 4.27 9 5.15"/><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/></svg>
            </div>
            <div class="kpi-value">${materialsCount}</div>
            <div class="kpi-label">Registros de Material</div>
          </div>
        </div>
      </div>

      <div class="grid-2" style="margin-top: var(--space-8);">
        <div class="chart-container">
          <div class="card-header">
            <h3 class="card-title">Estado de Proyectos</h3>
          </div>
          <canvas id="chart-status"></canvas>
        </div>
        <div class="chart-container">
          <div class="card-header">
            <h3 class="card-title">Proyectos Recientes</h3>
          </div>
          <div class="recent-projects-list">
            ${recentProjects.length === 0 ? `
              <div class="empty-state" style="padding: var(--space-8);">
                <p>No hay proyectos registrados</p>
              </div>
            ` : recentProjects.map(p => `
              <div class="project-item" data-id="${p.id}">
                <div class="project-item-info">
                  <div class="project-item-name">${p.nombre}</div>
                  <div class="project-item-client">${p.cliente || 'Sin cliente'}</div>
                </div>
                <div class="project-item-progress">
                  <div style="display: flex; justify-content: space-between; margin-bottom: 4px;">
                    <span class="badge ${p.estado === 'finalizado' ? 'badge-success' : 'badge-info'}" style="font-size:0.65rem;">
                      ${p.estado === 'finalizado' ? 'Finalizado' : 'Activo'}
                    </span>
                    <span style="font-size: 0.7rem; color: var(--text-tertiary);">${formatPercent(p.progress)}</span>
                  </div>
                  <div class="progress-bar">
                    <div class="progress-fill" style="width: ${p.progress}%;"></div>
                  </div>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    `;

    document.getElementById('dashboard-loader').style.display = 'none';
    content.style.display = 'block';

    // Chart
    if (stats.total > 0) {
      const { Chart, DoughnutController, ArcElement, Tooltip, Legend } = await import('chart.js');
      Chart.register(DoughnutController, ArcElement, Tooltip, Legend);

      new Chart(document.getElementById('chart-status'), {
        type: 'doughnut',
        data: {
          labels: ['Activos', 'Finalizados'],
          datasets: [{
            data: [stats.activos, stats.finalizados],
            backgroundColor: ['rgba(6, 182, 212, 0.7)', 'rgba(16, 185, 129, 0.7)'],
            borderColor: ['rgba(6, 182, 212, 1)', 'rgba(16, 185, 129, 1)'],
            borderWidth: 1,
          }],
        },
        options: {
          responsive: true,
          plugins: {
            legend: { position: 'bottom', labels: { color: '#94a3b8', padding: 16 } },
          },
          cutout: '65%',
        },
      });
    }

    // Click on project
    content.querySelectorAll('.project-item').forEach(el => {
      el.addEventListener('click', () => navigateFn('projects'));
    });

  } catch (err) {
    console.error(err);
    showToast('Error al cargar el dashboard', 'error');
    document.getElementById('dashboard-loader').innerHTML = '<p style="color:var(--text-tertiary)">Error al cargar datos</p>';
  }
}
