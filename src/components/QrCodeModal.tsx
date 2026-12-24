import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Download, Loader2, Save, X } from 'lucide-react';
import { ShortLink } from '../types';
import { formatShortUrlDisplay, getShortUrl } from '../utils/validation';

interface QrCodeModalProps {
  link: ShortLink;
  onClose: () => void;
  onSaveStyle: (slug: string, qrColor: string, qrBg: string) => Promise<void>;
  onNotify: (type: 'success' | 'error', title: string, desc?: string) => void;
}

const FG_PRESETS = ['#06B6D4', '#FFFFFF', '#0B0F17', '#F97316', '#EF4444'];
const BG_PRESETS = ['#FFFFFF', '#0B0F17', '#111827', 'transparent'];
const SIZES = [512, 1024, 2048] as const;
const LEVELS = ['L', 'M', 'Q', 'H'] as const;

export function QrCodeModal({ link, onClose, onSaveStyle, onNotify }: QrCodeModalProps) {
  const [fgColor, setFgColor] = useState(link.qrColor || '#06B6D4');
  const [bgColor, setBgColor] = useState(link.qrBg || '#FFFFFF');
  const [margin, setMargin] = useState(2);
  const [errorLevel, setErrorLevel] = useState<'L' | 'M' | 'Q' | 'H'>('M');
  const [exportSize, setExportSize] = useState<512 | 1024 | 2048>(1024);
  const [previewUrl, setPreviewUrl] = useState('');
  const [saving, setSaving] = useState(false);

  const shortUrl = getShortUrl(link.shortSlug);

  useEffect(() => {
    let cancelled = false;
    QRCode.toDataURL(shortUrl, {
      width: 480,
      margin,
      errorCorrectionLevel: errorLevel,
      color: {
        dark: fgColor,
        light: bgColor === 'transparent' ? '#00000000' : bgColor,
      },
    })
      .then((url) => {
        if (!cancelled) setPreviewUrl(url);
      })
      .catch(() => {
        if (!cancelled) onNotify('error', 'QR oluşturulamadı', 'Renk ayarlarını kontrol edin.');
      });
    return () => {
      cancelled = true;
    };
  }, [shortUrl, fgColor, bgColor, margin, errorLevel, onNotify]);

  async function handleDownloadPng() {
    try {
      const dataUrl = await QRCode.toDataURL(shortUrl, {
        width: exportSize,
        margin,
        errorCorrectionLevel: errorLevel,
        color: {
          dark: fgColor,
          light: bgColor === 'transparent' ? '#00000000' : bgColor,
        },
      });
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = `artlink-${link.shortSlug}-${exportSize}.png`;
      a.click();
      onNotify('success', 'PNG indirildi', `${exportSize}×${exportSize} px`);
    } catch {
      onNotify('error', 'PNG oluşturulamadı');
    }
  }

  async function handleDownloadSvg() {
    try {
      const svgString = await QRCode.toString(shortUrl, {
        type: 'svg',
        margin,
        errorCorrectionLevel: errorLevel,
        color: {
          dark: fgColor,
          light: bgColor === 'transparent' ? '#00000000' : bgColor,
        },
      });
      const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = `artlink-${link.shortSlug}.svg`;
      a.click();
      window.setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
      onNotify('success', 'SVG indirildi', `artlink-${link.shortSlug}.svg`);
    } catch {
      onNotify('error', 'SVG oluşturulamadı');
    }
  }

  async function handleSave() {
    setSaving(true);
    try {
      await onSaveStyle(link.shortSlug, fgColor, bgColor);
      onNotify('success', 'QR stili kaydedildi');
    } catch {
      onNotify('error', 'QR stili kaydedilemedi');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="qr-modal-title" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3 id="qr-modal-title">Dinamik QR Kod</h3>
          <button type="button" className="modal-close" onClick={onClose} aria-label="Kapat">
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          <div className="qr-layout">
            <div className="qr-preview-box">
              <div className="qr-canvas-frame">
                {previewUrl ? (
                  <img src={previewUrl} alt={`QR kod: ${link.shortSlug}`} />
                ) : (
                  <Loader2 size={24} className="spin" color="#06B6D4" />
                )}
              </div>
              <span className="qr-slug-caption">{formatShortUrlDisplay(link.shortSlug)}</span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div className="field-group">
                <span className="field-label">Ön Plan Rengi</span>
                <div className="swatch-row">
                  {FG_PRESETS.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      className={`swatch-btn ${fgColor.toLowerCase() === hex.toLowerCase() ? 'active' : ''}`}
                      style={{
                        backgroundColor: hex,
                        border:
                          hex === '#0B0F17' && fgColor.toLowerCase() !== hex.toLowerCase()
                            ? '1px solid rgba(255,255,255,0.22)'
                            : undefined,
                      }}
                      onClick={() => setFgColor(hex)}
                      title={hex}
                      aria-label={`Ön plan rengi ${hex}`}
                    />
                  ))}
                  <input
                    type="color"
                    className="color-input-native"
                    value={fgColor}
                    onChange={(e) => setFgColor(e.target.value)}
                    aria-label="Özel ön plan rengi seç"
                  />
                </div>
              </div>

              <div className="field-group">
                <span className="field-label">Arka Plan Rengi</span>
                <div className="swatch-row">
                  {BG_PRESETS.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      className={`swatch-btn ${hex === 'transparent' ? 'transparent' : ''} ${
                        bgColor.toLowerCase() === hex.toLowerCase() ? 'active' : ''
                      }`}
                      style={hex === 'transparent' ? undefined : { backgroundColor: hex }}
                      onClick={() => setBgColor(hex)}
                      title={hex === 'transparent' ? 'Şeffaf' : hex}
                      aria-label={hex === 'transparent' ? 'Şeffaf arka plan' : `Arka plan ${hex}`}
                    />
                  ))}
                  <input
                    type="color"
                    className="color-input-native"
                    value={bgColor === 'transparent' ? '#0B0F17' : bgColor}
                    onChange={(e) => setBgColor(e.target.value)}
                    aria-label="Özel arka plan rengi seç"
                  />
                </div>
              </div>

              <div className="field-group">
                <span className="field-label">Hata Düzeltme Seviyesi</span>
                <div className="segmented-row">
                  {LEVELS.map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      className={errorLevel === lvl ? 'active' : ''}
                      onClick={() => setErrorLevel(lvl)}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>
              </div>

              <div className="field-group">
                <div className="field-label-row">
                  <label htmlFor="qr-margin-range" className="field-label">
                    Kenar Boşluğu
                  </label>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: '#94A3B8' }}>
                    {margin}
                  </span>
                </div>
                <input
                  id="qr-margin-range"
                  type="range"
                  min={1}
                  max={4}
                  step={1}
                  value={margin}
                  onChange={(e) => setMargin(Number(e.target.value))}
                  style={{ accentColor: '#06B6D4', cursor: 'pointer' }}
                />
              </div>

              <div className="field-group">
                <span className="field-label">PNG Çözünürlüğü</span>
                <div className="segmented-row">
                  {SIZES.map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      className={exportSize === sz ? 'active' : ''}
                      onClick={() => setExportSize(sz)}
                    >
                      {sz}px
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="modal-footer" style={{ justifyContent: 'space-between' }}>
          <button type="button" className="secondary-btn" onClick={handleSave} disabled={saving}>
            {saving ? <Loader2 size={14} className="spin" /> : <Save size={14} />}
            <span>Stili Kaydet</span>
          </button>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            <button type="button" className="secondary-btn" onClick={handleDownloadSvg}>
              <Download size={14} />
              <span>SVG İndir</span>
            </button>
            <button type="button" className="primary-btn" style={{ padding: '10px 18px' }} onClick={handleDownloadPng}>
              <Download size={14} />
              <span>PNG İndir</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
