import { Lock, LogOut, ShieldCheck } from 'lucide-react';

interface NavbarProps {
  authenticated: boolean;
  authLoading: boolean;
  onOpenLogin: () => void;
  onSignOut: () => void;
}

export function Navbar({ authenticated, authLoading, onOpenLogin, onSignOut }: NavbarProps) {
  const host = typeof window !== 'undefined' ? window.location.host : '';

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <a href="/" className="brand" aria-label="ArtLink Ana Sayfa">
          <div className="brand-mark" aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
              <path d="M10 14L14 10" stroke="#06B6D4" strokeWidth="2.4" strokeLinecap="round" />
              <path
                d="M8.5 15.5L7 17a3.2 3.2 0 1 1-4.5-4.5L5 10a3.2 3.2 0 0 1 4.5 0"
                stroke="#FFFFFF"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
              <path
                d="M15.5 8.5L17 7a3.2 3.2 0 0 1 4.5 4.5L19 14a3.2 3.2 0 0 1-4.5 0"
                stroke="#06B6D4"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
            </svg>
          </div>
          <div className="brand-text">
            <span className="brand-name">
              Art<span>Link</span>
            </span>
            <span className="brand-sub">Kısa Link & Analitik</span>
          </div>
        </a>

        <div className="nav-actions">
          {host && (
            <div className="host-pill" title="Aktif kısa bağlantı alan adı">
              <span className="host-dot" />
              <span>{host}</span>
            </div>
          )}

          {authLoading ? null : authenticated ? (
            <div className="user-chip" style={{ paddingLeft: 12 }}>
              <ShieldCheck size={16} color="#22D3EE" />
              <div className="user-meta" style={{ display: 'flex' }}>
                <span className="user-name">Yönetici</span>
              </div>
              <button
                type="button"
                id="btn-sign-out"
                className="signout-btn"
                onClick={onSignOut}
                title="Çıkış Yap"
                aria-label="Çıkış Yap"
              >
                <LogOut size={15} />
              </button>
            </div>
          ) : (
            <button type="button" id="btn-sign-in" className="auth-btn" onClick={onOpenLogin}>
              <Lock size={14} />
              <span>Giriş Yap</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
