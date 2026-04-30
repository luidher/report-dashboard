export const APP_NAME = 'Sistema de Reportes';

export const ROLES = {
  ADMIN: 'admin',
  WORKER: 'worker',
};

export const PROJECT_STATUS = {
  ACTIVE: 'active',
  COMPLETED: 'completed',
};

export const UNITS = [
  'piezas', 'kg', 'litros', 'metros', 'metros²', 'metros³',
  'sacos', 'bultos', 'galones', 'rollos', 'cajas', 'toneladas',
  'láminas', 'varillas', 'bolsas', 'cubetas',
];

export const ROUTES = {
  LOGIN: 'login',
  DASHBOARD: 'dashboard',
  PROJECTS: 'projects',
  TIME_ENTRY: 'time-entry',
  REPORTS: 'reports',
  USERS: 'users',
};

export const NAV_ITEMS = [
  { route: ROUTES.DASHBOARD, label: 'Dashboard', icon: 'layout-dashboard' },
  { route: ROUTES.PROJECTS, label: 'Proyectos', icon: 'folder-kanban' },
  { route: ROUTES.TIME_ENTRY, label: 'Bitácora (Horas y Mat.)', icon: 'clock' },
  { route: ROUTES.REPORTS, label: 'Reportes', icon: 'file-text' },
];

export const ADMIN_NAV_ITEMS = [
  { route: ROUTES.USERS, label: 'Usuarios', icon: 'users' },
];
