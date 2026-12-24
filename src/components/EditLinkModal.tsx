import { FormEvent, useState } from 'react';
import { Loader2, Save, X } from 'lucide-react';
import { ShortLink } from '../types';
import { formatShortUrlDisplay, validateUrlInput } from '../utils/validation';

interface EditLinkModalProps {
  link: ShortLink;
  onClose: () => void;
  onSave: (
    slug: string,
    patch: { originalUrl: string; title: string; redirectCode: 301 | 302; isActive: boolean }
  ) => Promise<void>;
  onError: (title: string, desc?: string) => void;
}

export function EditLinkModal({ link, onClose, onSave, onError }: EditLinkModalProps) {
  const [originalUrl, setOriginalUrl] = useState(link.originalUrl);
  const [title, setTitle] = useState(link.title);
  const [redirectCode, setRedirectCode] = useState<301 | 302>(link.redirectCode);
  const [isActive, setIsActive] = useState(link.isActive);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const check = validateUrlInput(originalUrl);
    if (!check.valid || !check.normalized) {
      onError('Geçersiz hedef URL', check.error);
      return;
    }
    setSaving(true);
    try {
      await onSave(link.shortSlug, {
        originalUrl: check.normalized,
        title: title.trim().slice(0, 100),
        redirectCode,
        isActive,
      });
      onClose();
    } catch {
      onError('Güncelleme başarısız', 'Değişiklikler kaydedilirken bir hata oluştu.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="edit-modal-title" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3 id="edit-modal-title">Bağlantıyı Düzenle</h3>
          <button type="button" className="modal-close" onClick={onClose} aria-label="Kapat">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="field-group">
              <span className="field-label">Kısa Link (sabit)</span>
              <div
                style={{
                  padding: '11px 14px',
                  borderRadius: 10,
                  background: '#090d14',
                  border: '1px solid var(--border)',
                  fontFamily: 'var(--font-mono)',
                  fontSize: 13.5,
                  color: '#22D3EE',
                }}
              >
                {formatShortUrlDisplay(link.shortSlug)}
              </div>
            </div>

            <div className="field-group">
              <label htmlFor="edit-url" className="field-label">
                Hedef URL
              </label>
              <div className="input-shell">
                <input
                  id="edit-url"
                  type="url"
                  className="input-field"
                  value={originalUrl}
                  onChange={(e) => setOriginalUrl(e.target.value)}
                  maxLength={2048}
                  required
                />
              </div>
            </div>

            <div className="field-group">
              <label htmlFor="edit-title" className="field-label">
                Başlık / Not
              </label>
              <div className="input-shell">
                <input
                  id="edit-title"
                  type="text"
                  className="input-field"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Bağlantı için kısa bir başlık"
                  maxLength={100}
                />
              </div>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 18, alignItems: 'center' }}>
              <div className="field-group">
                <span className="field-label">Yönlendirme Kodu</span>
                <div className="code-toggle">
                  <button
                    type="button"
                    className={redirectCode === 302 ? 'active' : ''}
                    onClick={() => setRedirectCode(302)}
                  >
                    302 Geçici
                  </button>
                  <button
                    type="button"
                    className={redirectCode === 301 ? 'active' : ''}
                    onClick={() => setRedirectCode(301)}
                  >
                    301 Kalıcı
                  </button>
                </div>
              </div>

              <div className="field-group">
                <span className="field-label">Durum</span>
                <button
                  type="button"
                  className="switch-btn"
                  style={{ height: 46, padding: '0 14px' }}
                  onClick={() => setIsActive((v) => !v)}
                  role="switch"
                  aria-checked={isActive}
                >
                  <span className={`switch-track ${isActive ? 'on' : ''}`}>
                    <span className="switch-thumb" />
                  </span>
                  <span style={{ color: isActive ? '#22D3EE' : '#FCA5A5' }}>
                    {isActive ? 'Aktif' : 'Pasif'}
                  </span>
                </button>
              </div>
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="secondary-btn" onClick={onClose}>
              Vazgeç
            </button>
            <button type="submit" className="primary-btn" style={{ padding: '10px 20px' }} disabled={saving}>
              {saving ? <Loader2 size={14} className="spin" /> : <Save size={14} />}
              <span>Kaydet</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
