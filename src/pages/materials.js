import { getMaterials, addMaterial, deleteMaterial } from '../services/materialService.js';
import { getProjects } from '../services/projectService.js';
import { renderSidebar, initSidebarEvents } from '../components/sidebar.js';
import { renderHeader, initHeaderEvents } from '../components/header.js';
import { showToast } from '../components/toast.js';
import { formatDate, formatNumber } from '../utils/formatters.js';
import { validateRequired, validateQuantity } from '../utils/validators.js';
import { getCurrentProfile, isAdmin } from '../services/auth.js';
import { UNITS } from '../utils/constants.js';

export async function renderMaterials(navigateFn) {
  const app = document.getElementById('app');
  app.innerHTML = `
    <div class="app-layout">
      ${renderSidebar('materials')}
      <main class="main-content">
        ${renderHeader('Materiales')}
        <div class="page-content">
          <div class="grid-2" style="gap: var(--space-8);">
            <div class="card animate-fade-in-up">
              <div class="card-header"><h3 class="card-title">Registrar Material</h3></div>
              <form id="material-form" style="display:flex; flex-direction:column; gap:var(--space-4);">
                <div class="form-group">
                  <label class="form-label">Proyecto *</label>
                  <select class="form-select" id="mf-proyecto" required><option value="">Seleccionar proyecto...</option></select>
                </div>
                <div class="form-group">
                  <label class="form-label">Nombre del Material *</label>
                  <input class="form-input" id="mf-nombre" placeholder="Ej: Cemento Portland" required />
                </div>
                <div class="grid-form">
                  <div class="form-group">
                    <label class="form-label">Cantidad *</label>
                    <input class="form-input" type="number" id="mf-cantidad" min="0.01" step="0.01" placeholder="50" required />
                  </div>
                  <div class="form-group">
                    <label class="form-label">Unidad *</label>
                    <select class="form-select" id="mf-unidad" required>
                      <option value="">Seleccionar...</option>
                      ${UNITS.map(u => `<option value="${u}">${u}</option>`).join('')}
                    </select>
                  </div>
                </div>
                <div class="form-group">
                  <label class="form-label">Fecha</label>
                  <input class="form-input" type="date" id="mf-fecha" />
                </div>
                <button type="submit" class="btn btn-primary" style="margin-top:var(--space-2);">Registrar Material</button>
              </form>
            </div>
            <div>
              <div class="page-toolbar" style="margin-bottom: var(--space-4);">
                <h3 style="font-size: var(--font-size-lg); font-weight: var(--font-weight-semibold);">Materiales Registrados</h3>
                <select class="form-select" id="filter-mat-proyecto" style="min-width:180px;">
                  <option value="">Todos los proyectos</option>
                </select>
              </div>
              <div id="materials-container">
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

  document.getElementById('mf-fecha').value = new Date().toISOString().split('T')[0];

  const projects = await getProjects();
  const projSelect = document.getElementById('mf-proyecto');
  const filterSelect = document.getElementById('filter-mat-proyecto');
  projects.forEach(p => {
    projSelect.innerHTML += `<option value="${p.id}">${p.nombre}</option>`;
    filterSelect.innerHTML += `<option value="${p.id}">${p.nombre}</option>`;
  });

  const projMap = {};
  projects.forEach(p => { projMap[p.id] = p.nombre; });

  async function loadMaterials(proyectoId = null) {
    const container = document.getElementById('materials-container');
    container.innerHTML = '<div class="loader"><div class="loader-spinner"></div></div>';
    try {
      const materials = await getMaterials(proyectoId || null);
      if (materials.length === 0) {
        container.innerHTML = '<div class="empty-state"><p>No hay materiales registrados</p></div>';
        return;
      }
      container.innerHTML = `
        <div class="table-container animate-fade-in">
          <table class="data-table">
            <thead><tr><th>Fecha</th><th>Proyecto</th><th>Material</th><th>Cantidad</th><th>Unidad</th><th></th></tr></thead>
            <tbody>
              ${materials.slice(0, 20).map(m => `
                <tr>
                  <td>${formatDate(m.fecha)}</td>
                  <td>${projMap[m.proyectoId] || '—'}</td>
                  <td>${m.nombre}</td>
                  <td><strong>${formatNumber(m.cantidad, 2)}</strong></td>
                  <td>${m.unidad}</td>
                  <td>
                    ${isAdmin() ? `<button class="btn btn-ghost btn-icon btn-del-mat" data-id="${m.id}" style="color:var(--error);" title="Eliminar">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/></svg>
                    </button>` : ''}
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `;
      container.querySelectorAll('.btn-del-mat').forEach(btn => {
        btn.addEventListener('click', async () => {
          if (confirm('¿Eliminar este material?')) {
            await deleteMaterial(btn.dataset.id);
            showToast('Material eliminado', 'success');
            loadMaterials(filterSelect.value || null);
          }
        });
      });
    } catch (err) {
      container.innerHTML = '<p style="color:var(--text-tertiary)">Error al cargar materiales</p>';
    }
  }

  document.getElementById('material-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const proyectoId = document.getElementById('mf-proyecto').value;
    const nombre = document.getElementById('mf-nombre').value.trim();
    const cantidad = document.getElementById('mf-cantidad').value;
    const unidad = document.getElementById('mf-unidad').value;
    const fecha = document.getElementById('mf-fecha').value;

    const e1 = validateRequired(proyectoId, 'Proyecto');
    if (e1) { showToast(e1, 'error'); return; }
    const e2 = validateRequired(nombre, 'Nombre del material');
    if (e2) { showToast(e2, 'error'); return; }
    const e3 = validateQuantity(cantidad);
    if (e3) { showToast(e3, 'error'); return; }
    const e4 = validateRequired(unidad, 'Unidad');
    if (e4) { showToast(e4, 'error'); return; }

    try {
      await addMaterial({ proyectoId, nombre, cantidad, unidad, fecha, registradoPor: getCurrentProfile()?.id });
      showToast('Material registrado', 'success');
      document.getElementById('material-form').reset();
      document.getElementById('mf-fecha').value = new Date().toISOString().split('T')[0];
      loadMaterials(filterSelect.value || null);
    } catch (err) {
      showToast('Error al registrar material', 'error');
    }
  });

  filterSelect.addEventListener('change', () => loadMaterials(filterSelect.value || null));
  await loadMaterials();
}
