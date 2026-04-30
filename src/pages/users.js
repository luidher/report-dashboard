import { getUsers, updateUser, deleteUser } from '../services/userService.js';
import { registerUser } from '../services/auth.js';
import { renderSidebar, initSidebarEvents } from '../components/sidebar.js';
import { renderHeader, initHeaderEvents } from '../components/header.js';
import { openModal, closeModal } from '../components/modal.js';
import { showToast } from '../components/toast.js';
import { formatDateTime } from '../utils/formatters.js';
import { validateRequired, validateEmail, validatePassword } from '../utils/validators.js';
import { ROLES } from '../utils/constants.js';

export async function renderUsers(navigateFn) {
  const app = document.getElementById('app');
  app.innerHTML = `
    <div class="app-layout">
      ${renderSidebar('users')}
      <main class="main-content">
        ${renderHeader('Gestión de Usuarios')}
        <div class="page-content">
          <div class="page-toolbar">
            <h3 style="font-size:var(--font-size-lg);">Usuarios del Sistema</h3>
            <button class="btn btn-primary" id="btn-new-user">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="19" x2="19" y1="8" y2="14"/><line x1="22" x2="16" y1="11" y2="11"/></svg>
              Nuevo Usuario
            </button>
          </div>
          <div id="users-container"><div class="loader"><div class="loader-spinner"></div></div></div>
        </div>
      </main>
    </div>
  `;

  initSidebarEvents(navigateFn);
  initHeaderEvents();

  async function loadUsers() {
    const container = document.getElementById('users-container');
    try {
      const users = await getUsers();
      if (users.length === 0) {
        container.innerHTML = '<div class="empty-state"><p>No hay usuarios registrados</p></div>';
        return;
      }
      container.innerHTML = `
        <div class="table-container animate-fade-in">
          <table class="data-table">
            <thead><tr><th>Nombre</th><th>Email</th><th>Rol</th><th>Creado</th><th>Acciones</th></tr></thead>
            <tbody>
              ${users.map(u => `
                <tr>
                  <td><strong>${u.nombre || '—'}</strong></td>
                  <td>${u.email}</td>
                  <td><span class="badge ${u.rol === ROLES.ADMIN ? 'badge-primary' : 'badge-info'}">${u.rol === ROLES.ADMIN ? 'Admin' : 'Usuario'}</span></td>
                  <td>${formatDateTime(u.creadoEn?.toDate?.() || u.creadoEn)}</td>
                  <td>
                    <div class="table-actions">
                      <button class="btn btn-ghost btn-icon btn-edit-user" data-id="${u.id}" data-nombre="${u.nombre}" data-rol="${u.rol}" title="Editar rol">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg>
                      </button>
                    </div>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `;

      container.querySelectorAll('.btn-edit-user').forEach(btn => {
        btn.addEventListener('click', () => {
          openEditUserModal(btn.dataset.id, btn.dataset.nombre, btn.dataset.rol);
        });
      });
    } catch (err) {
      container.innerHTML = '<p style="color:var(--text-tertiary)">Error al cargar usuarios</p>';
    }
  }

  function openEditUserModal(id, nombre, rol) {
    const body = `
      <div style="display:flex; flex-direction:column; gap:var(--space-4);">
        <div class="form-group">
          <label class="form-label">Nombre</label>
          <input class="form-input" id="eu-nombre" value="${nombre || ''}" />
        </div>
        <div class="form-group">
          <label class="form-label">Rol</label>
          <select class="form-select" id="eu-rol">
            <option value="${ROLES.USUARIO}" ${rol === ROLES.USUARIO ? 'selected' : ''}>Usuario</option>
            <option value="${ROLES.ADMIN}" ${rol === ROLES.ADMIN ? 'selected' : ''}>Administrador</option>
          </select>
        </div>
      </div>
    `;
    const footer = `
      <button class="btn btn-secondary" onclick="document.getElementById('modal-container').innerHTML=''">Cancelar</button>
      <button class="btn btn-primary" id="save-user-btn">Guardar</button>
    `;
    openModal('Editar Usuario', body, footer);

    document.getElementById('save-user-btn').addEventListener('click', async () => {
      const newNombre = document.getElementById('eu-nombre').value.trim();
      const newRol = document.getElementById('eu-rol').value;
      try {
        await updateUser(id, { nombre: newNombre, rol: newRol });
        showToast('Usuario actualizado', 'success');
        closeModal();
        loadUsers();
      } catch (err) {
        showToast('Error al actualizar usuario', 'error');
      }
    });
  }

  document.getElementById('btn-new-user').addEventListener('click', () => {
    const body = `
      <div style="display:flex; flex-direction:column; gap:var(--space-4);">
        <div class="form-group">
          <label class="form-label">Nombre *</label>
          <input class="form-input" id="nu-nombre" placeholder="Nombre completo" />
        </div>
        <div class="form-group">
          <label class="form-label">Email *</label>
          <input class="form-input" type="email" id="nu-email" placeholder="correo@ejemplo.com" />
        </div>
        <div class="form-group">
          <label class="form-label">Contraseña *</label>
          <input class="form-input" type="password" id="nu-password" placeholder="Mínimo 6 caracteres" />
        </div>
        <div class="form-group">
          <label class="form-label">Rol</label>
          <select class="form-select" id="nu-rol">
            <option value="${ROLES.USUARIO}">Usuario</option>
            <option value="${ROLES.ADMIN}">Administrador</option>
          </select>
        </div>
      </div>
    `;
    const footer = `
      <button class="btn btn-secondary" onclick="document.getElementById('modal-container').innerHTML=''">Cancelar</button>
      <button class="btn btn-primary" id="create-user-btn">Crear Usuario</button>
    `;
    openModal('Nuevo Usuario', body, footer);

    document.getElementById('create-user-btn').addEventListener('click', async () => {
      const nombre = document.getElementById('nu-nombre').value.trim();
      const email = document.getElementById('nu-email').value.trim();
      const password = document.getElementById('nu-password').value;
      const rol = document.getElementById('nu-rol').value;

      const e1 = validateRequired(nombre, 'Nombre');
      if (e1) { showToast(e1, 'error'); return; }
      const e2 = validateEmail(email);
      if (e2) { showToast(e2, 'error'); return; }
      const e3 = validatePassword(password);
      if (e3) { showToast(e3, 'error'); return; }

      try {
        await registerUser(email, password, nombre, rol);
        showToast('Usuario creado exitosamente', 'success');
        closeModal();
        loadUsers();
      } catch (err) {
        let msg = 'Error al crear usuario';
        if (err.code === 'auth/email-already-in-use') msg = 'Este email ya está registrado';
        showToast(msg, 'error');
      }
    });
  });

  await loadUsers();
}
