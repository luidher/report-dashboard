import { getProjects, addProject, updateProject, deleteProject } from '../services/projectService.js';
import { renderSidebar, initSidebarEvents } from '../components/sidebar.js';
import { renderHeader, initHeaderEvents } from '../components/header.js';
import { openModal, closeModal } from '../components/modal.js';
import { showToast } from '../components/toast.js';
import { formatDate, formatPercent, toInputDate } from '../utils/formatters.js';
import { validateRequired, validateDates } from '../utils/validators.js';
import { isAdmin, getCurrentProfile } from '../services/auth.js';

export async function renderProjects(navigateFn) {
  const app = document.getElementById('app');
  app.innerHTML = `
    <div class="app-layout">
      ${renderSidebar('projects')}
      <main class="main-content">
        ${renderHeader('Proyectos')}
        <div class="page-content">
          <div class="page-toolbar">
            <div class="toolbar-left">
              <div class="search-input">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
                <input class="form-input" type="text" id="search-projects" placeholder="Buscar proyectos..." />
              </div>
              <button class="filter-chip active" data-filter="todos">Todos</button>
              <button class="filter-chip" data-filter="active">Activos</button>
              <button class="filter-chip" data-filter="completed">Finalizados</button>
            </div>
            <div class="toolbar-right">
              <button class="btn btn-primary" id="btn-new-project">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12h14"/><path d="M12 5v14"/></svg>
                Nuevo Proyecto
              </button>
            </div>
          </div>
          <div class="loader" id="projects-loader"><div class="loader-spinner"></div></div>
          <div id="projects-table-container" style="display:none;"></div>
        </div>
      </main>
    </div>
  `;

  initSidebarEvents(navigateFn);
  initHeaderEvents();

  let projects = [];
  let filter = 'todos';
  let search = '';

  async function loadProjects() {
    projects = await getProjects();
    renderTable();
  }

  function renderTable() {
    let filtered = projects;
    if (filter !== 'todos') filtered = filtered.filter(p => p.status === filter);
    if (search) filtered = filtered.filter(p =>
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      (p.client || '').toLowerCase().includes(search.toLowerCase())
    );

    const container = document.getElementById('projects-table-container');
    if (filtered.length === 0) {
      container.innerHTML = `<div class="empty-state"><svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.93"/><circle cx="12" cy="12" r="3"/></svg><p>No se encontraron proyectos</p></div>`;
      return;
    }

    container.innerHTML = `
      <div class="table-container animate-fade-in">
        <table class="data-table">
          <thead><tr>
            <th>Proyecto</th><th>Cliente</th><th>Inicio</th><th>Fin</th><th>Progreso</th><th>Estado</th><th>Acciones</th>
          </tr></thead>
          <tbody>
            ${filtered.map(p => `
              <tr>
                <td><strong>${p.name}</strong></td>
                <td>${p.client || '—'}</td>
                <td>${formatDate(p.startDate)}</td>
                <td>${formatDate(p.endDate)}</td>
                <td>
                  <div style="display:flex; align-items:center; gap:8px;">
                    <div class="progress-bar" style="width:80px;"><div class="progress-fill" style="width:${p.progress}%;"></div></div>
                    <span style="font-size:0.75rem; color:var(--text-secondary);">${formatPercent(p.progress)}</span>
                  </div>
                </td>
                <td><span class="badge ${p.status === 'completed' ? 'badge-success' : 'badge-info'}">${p.status === 'completed' ? 'Finalizado' : 'Activo'}</span></td>
                <td>
                  <div class="table-actions">
                    <button class="btn btn-ghost btn-icon btn-edit" data-id="${p.id}" title="Editar">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg>
                    </button>
                    ${isAdmin() ? `<button class="btn btn-ghost btn-icon btn-delete" data-id="${p.id}" title="Eliminar" style="color:var(--error);">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>
                    </button>` : ''}
                  </div>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;

    // Edit buttons
    container.querySelectorAll('.btn-edit').forEach(btn => {
      btn.addEventListener('click', () => {
        const proj = projects.find(p => p.id === btn.dataset.id);
        if (proj) openProjectModal(proj);
      });
    });

    // Delete buttons
    container.querySelectorAll('.btn-delete').forEach(btn => {
      btn.addEventListener('click', async () => {
        if (confirm('¿Estás seguro de eliminar este proyecto?')) {
          try {
            await deleteProject(btn.dataset.id);
            showToast('Proyecto eliminado', 'success');
            await loadProjects();
          } catch (err) {
            showToast('Error al eliminar', 'error');
          }
        }
      });
    });

    document.getElementById('projects-loader').style.display = 'none';
    container.style.display = 'block';
  }

  function openProjectModal(project = null) {
    const isEdit = !!project;
    const title = isEdit ? 'Editar Proyecto' : 'Nuevo Proyecto';

    const body = `
      <form id="project-form" class="grid-form" style="gap: var(--space-5);">
        <div class="form-group">
          <label class="form-label">Nombre del Proyecto *</label>
          <input class="form-input" id="pf-nombre" value="${project?.name || ''}" required />
        </div>
        <div class="form-group">
          <label class="form-label">Cliente</label>
          <input class="form-input" id="pf-cliente" value="${project?.client || ''}" />
        </div>
        <div class="form-group">
          <label class="form-label">Fecha de Inicio *</label>
          <input class="form-input" type="date" id="pf-inicio" value="${project ? toInputDate(project.startDate) : ''}" required />
        </div>
        <div class="form-group">
          <label class="form-label">Fecha de Fin *</label>
          <input class="form-input" type="date" id="pf-fin" value="${project ? toInputDate(project.endDate) : ''}" required />
        </div>
        <div class="form-group full-width">
          <label class="form-label">Secciones (separadas por coma)</label>
          <input class="form-input" id="pf-secciones" value="${project?.sections?.join(', ') || ''}" placeholder="Ej: Cimentación, Estructura, Acabados" />
        </div>
        ${isEdit ? `
        <div class="form-group full-width">
          <label class="form-label">Estado</label>
          <select class="form-select" id="pf-estado">
            <option value="active" ${project.status === 'active' ? 'selected' : ''}>Activo</option>
            <option value="completed" ${project.status === 'completed' ? 'selected' : ''}>Finalizado</option>
          </select>
        </div>` : ''}
      </form>
    `;

    const footer = `
      <button class="btn btn-secondary" onclick="document.getElementById('modal-container').innerHTML=''">Cancelar</button>
      <button class="btn btn-primary" id="project-save-btn">${isEdit ? 'Guardar Cambios' : 'Crear Proyecto'}</button>
    `;

    openModal(title, body, footer);

    document.getElementById('project-save-btn').addEventListener('click', async () => {
      const name = document.getElementById('pf-nombre').value.trim();
      const client = document.getElementById('pf-cliente').value.trim();
      const startDate = document.getElementById('pf-inicio').value;
      const endDate = document.getElementById('pf-fin').value;
      const sections = document.getElementById('pf-secciones').value.split(',').map(s => s.trim()).filter(Boolean);
      const status = isEdit ? document.getElementById('pf-estado')?.value : 'active';

      // Validations
      const nameErr = validateRequired(name, 'Nombre');
      if (nameErr) { showToast(nameErr, 'error'); return; }
      const dateErr = validateDates(startDate, endDate);
      if (dateErr) { showToast(dateErr, 'error'); return; }

      try {
        if (isEdit) {
          await updateProject(project.id, { name, client, startDate, endDate, sections, status });
          showToast('Proyecto actualizado', 'success');
        } else {
          await addProject({ name, client, startDate, endDate, sections, creadoPor: getCurrentProfile()?.id });
          showToast('Proyecto creado', 'success');
        }
        closeModal();
        await loadProjects();
      } catch (err) {
        showToast('Error al guardar proyecto', 'error');
      }
    });
  }

  // Events
  document.getElementById('btn-new-project').addEventListener('click', () => openProjectModal());

  document.getElementById('search-projects').addEventListener('input', (e) => {
    search = e.target.value;
    renderTable();
  });

  document.querySelectorAll('.filter-chip').forEach(chip => {
    chip.addEventListener('click', () => {
      document.querySelectorAll('.filter-chip').forEach(c => c.classList.remove('active'));
      chip.classList.add('active');
      filter = chip.dataset.filter;
      renderTable();
    });
  });

  await loadProjects();
}
