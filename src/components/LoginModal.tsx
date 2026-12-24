import { FormEvent, useState } from 'react';
import { Loader2, Lock, X } from 'lucide-react';
import { loginAdmin, ApiError } from '../services/linksService';

interface LoginModalProps {
  configured: boolean;
  onClose: () => void;
  onSuccess: () => void;
  onError: (title: string, desc?: string) => void;
}

export function LoginModal({ configured, onClose, onSuccess, onError }: LoginModalProps) {
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!password.trim()) {
      onError('Şifre gerekli', 'Lütfen yönetici şifrenizi girin.');
      return;
    }
    setSubmitting(true);
    try {
      await loginAdmin(password);
      onSuccess();
    } catch (err) {
      const apiErr = err as ApiError;
      onError('Giriş başarısız', apiErr.message || 'Şifre doğrulanamadı.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="login-modal-title"
      onClick={onClose}
    >
      <div className="modal-card" style={{ maxWidth: 420 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3 id="login-modal-title">Yönetici Girişi</h3>
          <button type="button" className="modal-close" onClick={onClose} aria-label="Kapat">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            {!configured && (
              <div
                style={{
                  padding: '11px 14px',
                  borderRadius: 10,
                  background: 'var(--orange-soft)',
                  border: '1px solid var(--orange-border)',
                  color: '#FED7AA',
                  fontSize: 12.5,
                  lineHeight: 1.5,
                }}
              >
                Henüz yönetici şifresi tanımlanmamış. Terminalden{' '}
                <code style={{ fontFamily: 'var(--font-mono)' }}>
                  npx wrangler secret put ADMIN_PASSWORD
                </code>{' '}
                komutunu çalıştırın.
              </div>
            )}

            <div className="field-group">
              <label htmlFor="admin-password-input" className="field-label">
                Yönetici Şifresi
              </label>
              <div className="input-shell">
                <span className="input-icon">
                  <Lock size={16} />
                </span>
                <input
                  id="admin-password-input"
                  type="password"
                  className="input-field"
                  placeholder="••••••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoFocus
                />
              </div>
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="secondary-btn" onClick={onClose}>
              Vazgeç
            </button>
            <button
              type="submit"
              className="primary-btn"
              style={{ padding: '10px 20px' }}
              disabled={submitting || !configured}
            >
              {submitting ? <Loader2 size={14} className="spin" /> : <Lock size={14} />}
              <span>Giriş Yap</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
