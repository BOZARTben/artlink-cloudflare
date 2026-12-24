import { useCallback, useEffect, useMemo, useState } from 'react';
import { BarChart3, Link2, QrCode, RefreshCw, Search, Zap } from 'lucide-react';
import {
  deleteShortLink,
  fetchLinks,
  getAuthStatus,
  logoutAdmin,
  updateShortLink,
} from './services/linksService';
import { LinkFilter, LinkSort, ShortLink, ToastMessage, ToastType } from './types';
import { formatShortUrlDisplay } from './utils/validation';
import { Navbar } from './components/Navbar';
import { ShortenerForm } from './components/ShortenerForm';
import { StatsStrip } from './components/StatsStrip';
import { LinkCard } from './components/LinkCard';
import { QrCodeModal } from './components/QrCodeModal';
import { EditLinkModal } from './components/EditLinkModal';
import { AnalyticsModal } from './components/AnalyticsModal';
import { LoginModal } from './components/LoginModal';
import { ToastContainer } from './components/ToastContainer';

export default function App() {
  const [authenticated, setAuthenticated] = useState(false);
  const [authConfigured, setAuthConfigured] = useState(true);
  const [authLoading, setAuthLoading] = useState(true);
  const [showLoginModal, setShowLoginModal] = useState(false);

  const [links, setLinks] = useState<ShortLink[]>([]);
  const [linksLoading, setLinksLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [filter, setFilter] = useState<LinkFilter>('all');
  const [sortBy, setSortBy] = useState<LinkSort>('newest');

  const [qrLink, setQrLink] = useState<ShortLink | null>(null);
  const [editLink, setEditLink] = useState<ShortLink | null>(null);
  const [analyticsLink, setAnalyticsLink] = useState<ShortLink | null>(null);

  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const addToast = useCallback((type: ToastType, title: string, description?: string) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { id, type, title, description }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4400);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const loadLinks = useCallback(
    async (silent = false) => {
      if (!silent) setLinksLoading(true);
      else setRefreshing(true);
      try {
        const data = await fetchLinks();
        setLinks(data);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Bağlantılar alınamadı.';
        if (!silent) addToast('error', 'Yükleme hatası', msg);
      } finally {
        setLinksLoading(false);
        setRefreshing(false);
      }
    },
    [addToast]
  );

  // Check session on load
  useEffect(() => {
    getAuthStatus()
      .then((status) => {
        setAuthConfigured(status.configured);
        setAuthenticated(status.authenticated);
        if (status.authenticated) {
          void loadLinks(false);
        }
      })
      .catch(() => {
        setAuthenticated(false);
      })
      .finally(() => {
        setAuthLoading(false);
      });
  }, [loadLinks]);

  // Periodic background refresh when logged in and tab is visible
  useEffect(() => {
    if (!authenticated) return;
    const interval = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void loadLinks(true);
      }
    }, 10000);
    return () => window.clearInterval(interval);
  }, [authenticated, loadLinks]);

  const handleLoginSuccess = useCallback(() => {
    setShowLoginModal(false);
    setAuthenticated(true);
    addToast('success', 'Giriş başarılı', 'ArtLink yönetim paneli açıldı.');
    void loadLinks(false);
  }, [addToast, loadLinks]);

  const handleSignOut = useCallback(async () => {
    await logoutAdmin();
    setAuthenticated(false);
    setLinks([]);
    setQrLink(null);
    setEditLink(null);
    setAnalyticsLink(null);
    addToast('info', 'Çıkış yapıldı');
  }, [addToast]);

  const activeQrLink = qrLink ? links.find((l) => l.shortSlug === qrLink.shortSlug) || qrLink : null;
  const activeAnalyticsLink = analyticsLink
    ? links.find((l) => l.shortSlug === analyticsLink.shortSlug) || analyticsLink
    : null;

  const filteredLinks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = links.filter((l) => {
      if (filter === 'active' && !l.isActive) return false;
      if (filter === 'inactive' && l.isActive) return false;
      if (!q) return true;
      return (
        l.shortSlug.toLowerCase().includes(q) ||
        l.originalUrl.toLowerCase().includes(q) ||
        l.title.toLowerCase().includes(q)
      );
    });

    list.sort((a, b) => {
      if (sortBy === 'clicks') return b.clicks - a.clicks;
      if (sortBy === 'lastClicked') {
        return (b.lastClickedAt || '').localeCompare(a.lastClickedAt || '');
      }
      return (b.createdAt || '').localeCompare(a.createdAt || '');
    });

    return list;
  }, [links, searchQuery, filter, sortBy]);

  async function handleCopyUrl(text: string, slug: string) {
    try {
      await navigator.clipboard.writeText(text);
      addToast('success', 'Kopyalandı', formatShortUrlDisplay(slug));
    } catch {
      addToast('error', 'Kopyalanamadı', 'Tarayıcınız pano erişimini engelledi.');
    }
  }

  async function handleToggleActive(link: ShortLink) {
    const next = !link.isActive;
    try {
      const updated = await updateShortLink(link.shortSlug, { isActive: next });
      setLinks((prev) => prev.map((item) => (item.shortSlug === updated.shortSlug ? updated : item)));
      addToast(
        next ? 'success' : 'warning',
        next ? 'Bağlantı aktif edildi' : 'Bağlantı pasif yapıldı',
        `/${link.shortSlug}`
      );
    } catch {
      addToast('error', 'Durum güncellenemedi');
    }
  }

  async function handleSaveEdit(
    slug: string,
    patch: { originalUrl: string; title: string; redirectCode: 301 | 302; isActive: boolean }
  ) {
    const updated = await updateShortLink(slug, patch);
    setLinks((prev) => prev.map((item) => (item.shortSlug === updated.shortSlug ? updated : item)));
    addToast('success', 'Bağlantı güncellendi', `/${slug}`);
  }

  async function handleSaveQrStyle(slug: string, qrColor: string, qrBg: string) {
    const updated = await updateShortLink(slug, { qrColor, qrBg });
    setLinks((prev) => prev.map((item) => (item.shortSlug === updated.shortSlug ? updated : item)));
  }

  async function handleDelete(link: ShortLink) {
    try {
      await deleteShortLink(link.shortSlug);
      setLinks((prev) => prev.filter((item) => item.shortSlug !== link.shortSlug));
      if (qrLink?.shortSlug === link.shortSlug) setQrLink(null);
      if (analyticsLink?.shortSlug === link.shortSlug) setAnalyticsLink(null);
      if (editLink?.shortSlug === link.shortSlug) setEditLink(null);
      addToast('info', 'Bağlantı silindi', `/${link.shortSlug}`);
    } catch {
      addToast('error', 'Silme işlemi başarısız');
    }
  }

  return (
    <div className="app-shell">
      <Navbar
        authenticated={authenticated}
        authLoading={authLoading}
        onOpenLogin={() => setShowLoginModal(true)}
        onSignOut={handleSignOut}
      />

      <main className="main-content">
        <div className="container">
          <section className="hero">
            <h1>
              Bağlantılarını kısalt, <em>anlık</em> takip et.
            </h1>
            <p>
              Özel takma adlarla kısa linkler oluştur, saniyeler içinde özelleştirilebilir QR
              kodlar üret ve her tıklamayı gerçek zamanlı analiz et.
            </p>
          </section>

          <ShortenerForm
            authenticated={authenticated}
            onRequireLogin={() => setShowLoginModal(true)}
            onToast={addToast}
            onCreated={(created) => setLinks((prev) => [created, ...prev])}
            onOpenQr={(link) => setQrLink(link)}
          />

          {authenticated ? (
            <>
              <StatsStrip links={links} />

              <section aria-label="Link Yönetim Listesi">
                <div className="dashboard-header">
                  <div className="section-title-group">
                    <h2>Bağlantılarım</h2>
                    <span className="count-pill">{filteredLinks.length}</span>
                    <button
                      type="button"
                      className="icon-action-btn"
                      style={{ padding: '5px 9px' }}
                      onClick={() => void loadLinks(true)}
                      disabled={refreshing}
                      title="Verileri yenile"
                    >
                      <RefreshCw size={13} className={refreshing ? 'spin' : ''} />
                    </button>
                  </div>

                  <div className="controls-bar">
                    <div className="search-box">
                      <Search size={14} color="#64748B" />
                      <input
                        id="input-search-links"
                        type="search"
                        placeholder="Slug, başlık veya URL ara..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                      />
                    </div>

                    <div className="filter-pills" role="group" aria-label="Durum Filtresi">
                      <button
                        type="button"
                        className={filter === 'all' ? 'active' : ''}
                        onClick={() => setFilter('all')}
                      >
                        Tümü
                      </button>
                      <button
                        type="button"
                        className={filter === 'active' ? 'active' : ''}
                        onClick={() => setFilter('active')}
                      >
                        Aktif
                      </button>
                      <button
                        type="button"
                        className={filter === 'inactive' ? 'active' : ''}
                        onClick={() => setFilter('inactive')}
                      >
                        Pasif
                      </button>
                    </div>

                    <select
                      id="select-sort-links"
                      className="sort-select"
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value as LinkSort)}
                      aria-label="Sıralama"
                    >
                      <option value="newest">En Yeni</option>
                      <option value="clicks">En Çok Tıklanan</option>
                      <option value="lastClicked">Son Tıklanan</option>
                    </select>
                  </div>
                </div>

                {linksLoading ? (
                  <div className="links-grid">
                    <div className="skeleton-card" />
                    <div className="skeleton-card" />
                  </div>
                ) : filteredLinks.length === 0 ? (
                  <div className="empty-state">
                    <div className="empty-icon">
                      <Link2 size={24} />
                    </div>
                    <h3>
                      {links.length === 0
                        ? 'Henüz kısa bağlantınız yok'
                        : 'Filtreyle eşleşen link bulunamadı'}
                    </h3>
                    <p>
                      {links.length === 0
                        ? 'Yukarıdaki kutuya uzun bir URL yapıştırarak ilk kısa linkinizi ve QR kodunuzu oluşturun.'
                        : 'Arama terimini temizleyin veya farklı bir durum filtresi deneyin.'}
                    </p>
                  </div>
                ) : (
                  <div className="links-grid">
                    {filteredLinks.map((link) => (
                      <LinkCard
                        key={link.shortSlug}
                        link={link}
                        onCopy={handleCopyUrl}
                        onOpenQr={(l) => setQrLink(l)}
                        onOpenAnalytics={(l) => setAnalyticsLink(l)}
                        onEdit={(l) => setEditLink(l)}
                        onToggleActive={handleToggleActive}
                        onDelete={handleDelete}
                      />
                    ))}
                  </div>
                )}
              </section>
            </>
          ) : (
            <section className="features-grid" aria-label="ArtLink Özellikleri">
              <div className="feature-card">
                <div className="feature-icon">
                  <Zap size={18} />
                </div>
                <h3>Gecikmesiz 301 / 302 Yönlendirme</h3>
                <p>
                  Özel takma ad veya 6 karakterli rastgele kodlarla anlık yönlendirme yapın,
                  her ziyaret otomatik sayılsın.
                </p>
              </div>
              <div className="feature-card">
                <div className="feature-icon orange">
                  <QrCode size={18} />
                </div>
                <h3>Özelleştirilebilir QR Kodlar</h3>
                <p>
                  Her kısa link için renk, kenar boşluğu ve hata düzeltme ayarlarıyla anında
                  yüksek çözünürlüklü PNG veya SVG indirin.
                </p>
              </div>
              <div className="feature-card">
                <div className="feature-icon white">
                  <BarChart3 size={18} />
                </div>
                <h3>Canlı Tıklanma Analitiği</h3>
                <p>
                  Toplam tıklanma sayısını, son tıklanma zamanını ve günlük zaman çizelgesi
                  grafiklerini panelinizde izleyin.
                </p>
              </div>
            </section>
          )}
        </div>
      </main>

      <footer className="footer">
        <div className="container footer-inner">
          <span>© {new Date().getFullYear()} ArtLink — Hızlı ve sade bağlantı yönetimi.</span>
          <span className="footer-mono">301 / 302 · PNG / SVG QR · Canlı Analitik</span>
        </div>
      </footer>

      {showLoginModal && (
        <LoginModal
          configured={authConfigured}
          onClose={() => setShowLoginModal(false)}
          onSuccess={handleLoginSuccess}
          onError={(t, d) => addToast('error', t, d)}
        />
      )}

      {activeQrLink && (
        <QrCodeModal
          link={activeQrLink}
          onClose={() => setQrLink(null)}
          onSaveStyle={handleSaveQrStyle}
          onNotify={addToast}
        />
      )}

      {editLink && (
        <EditLinkModal
          link={editLink}
          onClose={() => setEditLink(null)}
          onSave={handleSaveEdit}
          onError={(t, d) => addToast('error', t, d)}
        />
      )}

      {activeAnalyticsLink && (
        <AnalyticsModal link={activeAnalyticsLink} onClose={() => setAnalyticsLink(null)} />
      )}

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
