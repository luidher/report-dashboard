import { getTimeEntries, addTimeEntry, deleteTimeEntry } from '../services/timeService.js';
import { getProjects, getProject } from '../services/projectService.js';
import { renderSidebar, initSidebarEvents } from '../components/sidebar.js';
import { renderHeader, initHeaderEvents } from '../components/header.js';
import { showToast } from '../components/toast.js';
import { formatDate, formatNumber } from '../utils/formatters.js';
import { validateRequired, validateHours, validateQuantity } from '../utils/validators.js';
import { getCurrentProfile, isAdmin } from '../services/auth.js';
import { UNITS } from '../utils/constants.js';

export async function renderTimeEntry(navigateFn) {
  const app = document.getElementById('app');
  app.innerHTML = `
    <div class="app-layout">
      ${renderSidebar('time-entry')}
      <main class="main-content">
        ${renderHeader('Bitácora de Trabajo')}
        <div class="page-content">
          <div class="grid-2" style="gap: var(--space-8);">
            <div class="card animate-fade-in-up">
              <div class="card-header"><h3 class="card-title">Nuevo Registro</h3></div>
              <form id="time-form" style="display:flex; flex-direction:column; gap:var(--space-4);">
                <div class="form-group">
                  <label class="form-label">Proyecto *</label>
                  <select class="form-select" id="tf-proyecto" required><option value="">Seleccionar proyecto...</option></select>
                </div>
                <div class="form-group">
                  <label class="form-label">Trabajador *</label>
                  <input class="form-input" id="tf-trabajador" placeholder="Nombre del trabajador" required />
                </div>
                <div class="form-group">
                  <label class="form-label">Sección *</label>
                  <select class="form-select" id="tf-seccion" required><option value="">Seleccionar sección...</option></select>
                </div>
                <div class="grid-form">
                  <div class="form-group">
                    <label class="form-label">Fecha *</label>
                    <input class="form-input" type="date" id="tf-fecha" required />
                  </div>
                  <div class="form-group">
                    <label class="form-label">Horas *</label>
                    <input class="form-input" type="number" id="tf-horas" min="0.5" max="24" step="0.5" placeholder="8" required />
                  </div>
                </div>
                <div class="form-group">
                  <label class="form-label">Descripción</label>
                  <textarea class="form-textarea" id="tf-desc" placeholder="Actividades realizadas..." rows="2"></textarea>
                </div>

                <!-- Materiales Section -->
                <div style="margin-top: var(--space-4); border-top: 1px solid var(--border); padding-top: var(--space-4);">
                  <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:var(--space-2);">
                    <label class="form-label">Materiales Utilizados</label>
                    <button type="button" class="btn btn-sm btn-secondary" id="btn-add-material">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12h14"/><path d="M12 5v14"/></svg>
                      Añadir
                    </button>
                  </div>
                  <div id="materials-list" style="display:flex; flex-direction:column; gap:var(--space-2);"></div>
                </div>

                <button type="submit" class="btn btn-primary" style="margin-top:var(--space-4);">Guardar Registro</button>
              </form>
            </div>

            <div>
              <div class="page-toolbar" style="margin-bottom: var(--space-4);">
                <div class="toolbar-left">
                  <h3 style="font-size: var(--font-size-lg); font-weight: var(--font-weight-semibold);">Registros Recientes</h3>
                </div>
                <div class="toolbar-right">
                  <select class="form-select" id="filter-proyecto" style="min-width:180px;">
                    <option value="">Todos los proyectos</option>
                  </select>
                </div>
              </div>
              <div id="time-entries-container">
                <div class="loader"><div class="loader-spinner"></div></div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  `;

  initSidebarEvents(navigateFn);
  initHeaderEvents();

  let currentMaterials = [];

  // Set default date to today
  document.getElementById('tf-fecha').value = new Date().toISOString().split('T')[0];

  // Load projects into dropdowns
  const projects = await getProjects();
  const projSelect = document.getElementById('tf-proyecto');
  const filterSelect = document.getElementById('filter-proyecto');

  projects.forEach(p => {
    projSelect.innerHTML += `<option value="${p.id}">${p.name}</option>`;
    filterSelect.innerHTML += `<option value="${p.id}">${p.name}</option>`;
  });

  // Dynamic sections
  projSelect.addEventListener('change', async () => {
    const secSelect = document.getElementById('tf-seccion');
    secSelect.innerHTML = '<option value="">Seleccionar sección...</option>';
    if (projSelect.value) {
      const proj = await getProject(projSelect.value);
      if (proj?.sections) {
        proj.sections.forEach(s => {
          secSelect.innerHTML += `<option value="${s}">${s}</option>`;
        });
      }
    }
  });

  // Add material UI
  const materialsList = document.getElementById('materials-list');
  document.getElementById('btn-add-material').addEventListener('click', () => {
    const id = Date.now().toString();
    const div = document.createElement('div');
    div.className = 'grid-form animate-fade-in-down';
    div.id = `mat-${id}`;
    div.style.gap = '8px';
    div.style.alignItems = 'flex-start';
    div.innerHTML = `
      <div style="flex:2"><input class="form-input mat-name" placeholder="Nombre" required /></div>
      <div style="flex:1"><input class="form-input mat-qty" type="number" min="0.01" step="0.01" placeholder="Cant." required /></div>
      <div style="flex:1">
        <select class="form-select mat-unit" required>
          ${UNITS.map(u => `<option value="${u}">${u}</option>`).join('')}
        </select>
      </div>
      <button type="button" class="btn btn-icon btn-ghost btn-rem-material" style="color:var(--error);" data-id="${id}">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
      </button>
    `;
    materialsList.appendChild(div);

    div.querySelector('.btn-rem-material').addEventListener('click', () => {
      div.remove();
    });
  });

  async function loadEntries(projectId = null) {
    const container = document.getElementById('time-entries-container');
    container.innerHTML = '<div class="loader"><div class="loader-spinner"></div></div>';

    try {
      const entries = await getTimeEntries(projectId || null);
      if (entries.length === 0) {
        container.innerHTML = '<div class="empty-state"><p>No hay registros en la bitácora</p></div>';
        return;
      }

      // Get project names
      const projMap = {};
      projects.forEach(p => { projMap[p.id] = p.name; });

      container.innerHTML = `
        <div class="table-container animate-fade-in">
          <table class="data-table">
            <thead><tr><th>Fecha</th><th>Proyecto</th><th>Trabajador</th><th>Sección</th><th>Horas</th><th>Materiales</th><th></th></tr></thead>
            <tbody>
              ${entries.slice(0, 20).map(e => `
                <tr>
                  <td>${formatDate(e.date)}</td>
                  <td>${projMap[e.projectId] || '—'}</td>
                  <td>${e.worker}</td>
                  <td>${e.section || '—'}</td>
                  <td><strong>${formatNumber(e.hours, 1)}</strong></td>
                  <td><span class="badge badge-info">${e.materials ? e.materials.length : 0} items</span></td>
                  <td>
                    ${isAdmin() ? `<button class="btn btn-ghost btn-icon btn-del-time" data-id="${e.id}" style="color:var(--error);" title="Eliminar">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/></svg>
                    </button>` : ''}
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `;

      container.querySelectorAll('.btn-del-time').forEach(btn => {
        btn.addEventListener('click', async () => {
          if (confirm('¿Eliminar este registro?')) {
            await deleteTimeEntry(btn.dataset.id);
            showToast('Registro eliminado', 'success');
            loadEntries(filterSelect.value || null);
          }
        });
      });
    } catch (err) {
      container.innerHTML = '<p style="color:var(--text-tertiary)">Error al cargar registros</p>';
    }
  }

  // Form submit
  document.getElementById('time-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const projectId = document.getElementById('tf-proyecto').value;
    const worker = document.getElementById('tf-trabajador').value.trim();
    const section = document.getElementById('tf-seccion').value;
    const date = document.getElementById('tf-fecha').value;
    const hours = document.getElementById('tf-horas').value;
    const description = document.getElementById('tf-desc').value.trim();

    // Extract materials
    const materials = [];
    let matError = null;
    materialsList.querySelectorAll('.grid-form').forEach(row => {
      const mName = row.querySelector('.mat-name').value.trim();
      const mQty = row.querySelector('.mat-qty').value;
      const mUnit = row.querySelector('.mat-unit').value;
      if (!mName) matError = 'Falta el nombre del material';
      if (!mQty || Number(mQty) <= 0) matError = 'Cantidad de material inválida';
      if (!mUnit) matError = 'Falta la unidad del material';
      materials.push({ name: mName, quantity: Number(mQty), unit: mUnit });
    });

    if (matError) { showToast(matError, 'error'); return; }

    const err1 = validateRequired(projectId, 'Proyecto');
    if (err1) { showToast(err1, 'error'); return; }
    const err2 = validateRequired(worker, 'Trabajador');
    if (err2) { showToast(err2, 'error'); return; }
    const err3 = validateRequired(section, 'Sección');
    if (err3) { showToast(err3, 'error'); return; }
    const err4 = validateHours(hours);
    if (err4) { showToast(err4, 'error'); return; }

    try {
      await addTimeEntry({
        projectId, worker, section, date, hours,
        description, materials,
        createdBy: getCurrentProfile()?.id,
      });
      showToast('Registro guardado exitosamente', 'success');
      document.getElementById('time-form').reset();
      materialsList.innerHTML = '';
      document.getElementById('tf-fecha').value = new Date().toISOString().split('T')[0];
      loadEntries(filterSelect.value || null);
    } catch (err) {
      showToast('Error al guardar registro', 'error');
    }
  });

  // Filter
  filterSelect.addEventListener('change', () => loadEntries(filterSelect.value || null));

  await loadEntries();
}
