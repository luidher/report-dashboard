import { getProjects } from '../services/projectService.js';
import { compileReportData, generateReportHTML, exportToPDF } from '../services/reportService.js';
import { renderSidebar, initSidebarEvents } from '../components/sidebar.js';
import { renderHeader, initHeaderEvents } from '../components/header.js';
import { showToast } from '../components/toast.js';

export async function renderReports(navigateFn) {
  const app = document.getElementById('app');
  app.innerHTML = `
    <div class="app-layout">
      ${renderSidebar('reports')}
      <main class="main-content">
        ${renderHeader('Reportes')}
        <div class="page-content">
          <div class="card animate-fade-in-up" style="margin-bottom: var(--space-6);">
            <div class="card-header">
              <h3 class="card-title">Generar Reporte</h3>
            </div>
            <div style="display:flex; gap:var(--space-4); align-items:flex-end; flex-wrap:wrap;">
              <div class="form-group" style="flex:1; min-width:250px;">
                <label class="form-label">Seleccionar Proyecto</label>
                <select class="form-select" id="report-project">
                  <option value="">Seleccionar proyecto...</option>
                </select>
              </div>
              <button class="btn btn-primary" id="btn-generate" disabled>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/></svg>
                Generar Reporte
              </button>
              <button class="btn btn-secondary" id="btn-export-pdf" disabled>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/></svg>
                Exportar PDF
              </button>
            </div>
          </div>
          <div id="report-preview-container" style="display:none;">
            <div class="report-preview" id="report-preview"></div>
          </div>
          <div id="report-empty" class="empty-state" style="margin-top:var(--space-8);">
            <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
              <path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/>
              <path d="M14 2v4a2 2 0 0 0 2 2h4"/>
              <path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/>
            </svg>
            <p style="margin-top:var(--space-4); font-size:var(--font-size-md);">Selecciona un proyecto y genera un reporte</p>
            <p style="font-size:var(--font-size-sm); color:var(--text-tertiary); margin-top:var(--space-2);">
              El reporte incluirá un resumen ejecutivo, horas por trabajador, materiales utilizados y más.
            </p>
          </div>
        </div>
      </main>
    </div>
  `;

  initSidebarEvents(navigateFn);
  initHeaderEvents();

  const projects = await getProjects();
  const projSelect = document.getElementById('report-project');
  projects.forEach(p => {
    projSelect.innerHTML += `<option value="${p.id}">${p.nombre} — ${p.cliente || 'Sin cliente'}</option>`;
  });

  const generateBtn = document.getElementById('btn-generate');
  const exportBtn = document.getElementById('btn-export-pdf');
  let currentReportData = null;

  projSelect.addEventListener('change', () => {
    generateBtn.disabled = !projSelect.value;
    exportBtn.disabled = true;
    document.getElementById('report-preview-container').style.display = 'none';
    document.getElementById('report-empty').style.display = 'flex';
    currentReportData = null;
  });

  generateBtn.addEventListener('click', async () => {
    if (!projSelect.value) return;
    generateBtn.disabled = true;
    generateBtn.textContent = 'Generando...';

    try {
      currentReportData = await compileReportData(projSelect.value);
      const html = generateReportHTML(currentReportData);
      document.getElementById('report-preview').innerHTML = html;
      document.getElementById('report-preview-container').style.display = 'block';
      document.getElementById('report-empty').style.display = 'none';
      exportBtn.disabled = false;
      showToast('Reporte generado exitosamente', 'success');
    } catch (err) {
      console.error(err);
      showToast('Error al generar el reporte', 'error');
    } finally {
      generateBtn.disabled = false;
      generateBtn.innerHTML = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/></svg> Generar Reporte`;
    }
  });

  exportBtn.addEventListener('click', async () => {
    if (!currentReportData) return;
    exportBtn.disabled = true;
    exportBtn.textContent = 'Exportando...';
    try {
      await exportToPDF(currentReportData);
      showToast('PDF exportado exitosamente', 'success');
    } catch (err) {
      console.error(err);
      showToast('Error al exportar PDF', 'error');
    } finally {
      exportBtn.disabled = false;
      exportBtn.innerHTML = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/></svg> Exportar PDF`;
    }
  });
}
