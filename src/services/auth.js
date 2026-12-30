const SESSION_KEY = 'session';

const DEFAULT_USERS = [
  {
    email: 'admin@app.com',
    password: 'admin123',
    role: 'admin',
    name: 'Admin CinéStar',
  },
  {
    email: 'user@app.com',
    password: 'user123',
    role: 'user',
    name: 'Utilisateur CinéStar',
  },
];

/**
 * Matrice de permissions RBAC (Bonus : Système de permissions et de rôles).
 */
const PERMISSIONS = {
  admin: {
    films: ['read', 'create', 'update', 'delete'],
    salles: ['read', 'create', 'update', 'delete'],
    seances: ['read', 'create', 'update', 'delete'],
    clients: ['read', 'create', 'update', 'delete'],
    reservations: ['read', 'create', 'update', 'delete'],
    system: ['reset', 'export'],
  },
  user: {
    films: ['read'],
    salles: ['read'],
    seances: ['read'],
    clients: ['read'],
    reservations: ['read', 'create', 'update'],
    system: ['export'],
  },
};

export class AuthService {
  constructor() {
    this.listeners = new Set();
  }

  getSession() {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return parsed && parsed.email ? parsed : null;
    } catch {
      return null;
    }
  }

  isAuthenticated() {
    return Boolean(this.getSession());
  }

  getRole() {
    return this.getSession()?.role || 'guest';
  }

  can(entity, action = 'read') {
    const role = this.getRole();
    const rolePerms = PERMISSIONS[role];
    if (!rolePerms) return false;
    return Boolean(rolePerms[entity]?.includes(action));
  }

  login(email, password) {
    const cleanEmail = String(email ?? '').trim().toLowerCase();
    const cleanPass = String(password ?? '');
    const user = DEFAULT_USERS.find(
      (u) => u.email === cleanEmail && u.password === cleanPass
    );
    if (!user) return { ok: false, error: 'login.errCredentials' };

    const session = {
      email: user.email,
      role: user.role,
      name: user.name,
      loggedInAt: new Date().toISOString(),
    };

    try {
      localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    } catch {
      return { ok: false, error: 'login.errCredentials' };
    }

    this._notify(session);
    return { ok: true, session };
  }

  logout() {
    try {
      localStorage.removeItem(SESSION_KEY);
    } catch {
      // ignore
    }
    this._notify(null);
  }

  subscribe(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  _notify(session) {
    this.listeners.forEach((fn) => fn(session));
  }
}

export const auth = new AuthService();
export const DEMO_USERS = DEFAULT_USERS.map(({ email, password, role, name }) => ({
  email,
  password,
  role,
  name,
}));
export const login = (email, password) => auth.login(email, password).ok;
export const logout = () => auth.logout();
export const getSession = () => auth.getSession();
