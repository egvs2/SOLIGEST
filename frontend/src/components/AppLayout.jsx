// frontend/src/components/AppLayout.jsx
import { useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutGrid,
  Users,
  HandCoins,
  Package,
  CalendarDays,
  BarChart3,
  ShieldCheck,
  LogOut,
  Bell,
  Menu,
  X,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import './AppLayout.css';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Visão geral', mobileLabel: 'Início', icon: LayoutGrid },
  { to: '/voluntarios', label: 'Voluntários', mobileLabel: 'Pessoas', icon: Users },
  { to: '/doacoes', label: 'Doações financeiras', icon: HandCoins },
  { to: '/suprimentos', label: 'Suprimentos', icon: Package },
  { to: '/atendimentos', label: 'Atendimentos sociais', mobileLabel: 'Agenda', icon: CalendarDays },
  { to: '/relatorios', label: 'Relatórios gerenciais', icon: BarChart3 },
];

export function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const nomeGestor = user?.nome || 'Gestor(a)';
  const iniciais = nomeGestor
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0].toUpperCase())
    .join('');

  const rotaAtual = NAV_ITEMS.find((item) => location.pathname.startsWith(item.to));

  function handleLogout() {
    logout();
    navigate('/login');
  }

  return (
    <div className="app-shell">
      {/* Sidebar Desktop */}
      <aside className="sidebar" data-testid="desktop-sidebar">
        <div>
          <div className="brand-block">
            <div className="brand-title">SoliGest</div>
            <div className="brand-subtitle">Sistema de Gestão Solidária</div>
          </div>

          <div className="org-box">
            <div className="org-name">Instituto Laços</div>
            <div className="org-meta">Maceió, AL · Operação</div>
          </div>

          <nav className="nav-list">
            {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
              >
                <Icon size={17} />
                <span>{label}</span>
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="sidebar-footer">
          <div className="env-label">Ambiente Institucional</div>
          <div className="env-role">
            <ShieldCheck size={15} color="var(--green-primary)" />
            <span>Perfil: Administrador(a)</span>
          </div>
          <button type="button" className="logout-btn" onClick={handleLogout} data-testid="btn-logout">
            <LogOut size={15} />
            <span>Sair do sistema</span>
          </button>
        </div>
      </aside>

      {/* Topbar Mobile */}
      <header className="mobile-topbar">
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-primary)' }}
          aria-label="Abrir menu"
        >
          <Menu size={22} />
        </button>
        <span className="mobile-brand">SoliGest</span>
        <div className="avatar-circle">{iniciais || 'SG'}</div>
      </header>

      {/* Gaveta Mobile ("Mais") */}
      {drawerOpen && (
        <div className="mobile-drawer-backdrop" onClick={() => setDrawerOpen(false)}>
          <div className="mobile-drawer" onClick={(e) => e.stopPropagation()}>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <div>
                  <div className="brand-title">SoliGest</div>
                  <div className="brand-subtitle">Sistema de Gestão Solidária</div>
                </div>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  style={{ background: 'none', border: 'none', cursor: 'pointer' }}
                >
                  <X size={20} />
                </button>
              </div>
              <nav className="nav-list">
                {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
                  <NavLink
                    key={to}
                    to={to}
                    onClick={() => setDrawerOpen(false)}
                    className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
                  >
                    <Icon size={17} />
                    <span>{label}</span>
                  </NavLink>
                ))}
              </nav>
            </div>
            <div className="sidebar-footer">
              <div className="env-role">
                <ShieldCheck size={15} color="var(--green-primary)" />
                <span>{nomeGestor}</span>
              </div>
              <button type="button" className="logout-btn" onClick={handleLogout}>
                <LogOut size={15} />
                <span>Sair do sistema</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Área Principal */}
      <div className="main-area">
        <header className="topbar">
          <div className="breadcrumb">
            Instituto Laços / <strong style={{ color: 'var(--text-primary)' }}>{rotaAtual?.label || 'Painel'}</strong>
          </div>
          <div className="topbar-right">
            <Bell size={17} color="var(--text-secondary)" />
            <div className="avatar-circle">{iniciais || 'SG'}</div>
            <span style={{ fontSize: 13, fontWeight: 500 }}>{nomeGestor}</span>
          </div>
        </header>

        <main className="page-content">
          <Outlet />
        </main>

        <footer className="page-footer">
          <span>SoliGest · Instituto Laços · Sistema de Gestão Solidária</span>
          <span>Acesso restrito à equipe autorizada</span>
        </footer>
      </div>

      {/* Bottom Navigation Mobile */}
      <nav className="mobile-bottom-nav" aria-label="Navegação rápida">
        {NAV_ITEMS.filter((i) => i.mobileLabel).map(({ to, mobileLabel, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) => `mobile-tab ${isActive ? 'active' : ''}`}
          >
            <Icon size={19} />
            <span>{mobileLabel}</span>
          </NavLink>
        ))}
        <button type="button" className="mobile-tab" onClick={() => setDrawerOpen(true)}>
          <Menu size={19} />
          <span>Mais</span>
        </button>
      </nav>
    </div>
  );
}