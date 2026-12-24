# ArtLink — Cloudflare Workers + D1 Kurulum Rehberi

Bu klasör, **ArtLink** uygulamasının **%100 Cloudflare üzerinde** (Cloudflare Workers + Static Assets + D1 SQLite) çalışan ve **kendi özel alan adınızı** (`art.bozart.fun` veya istediğiniz başka bir domain) doğrudan bağlayabildiğiniz sürümüdür.

> Ücretsiz Cloudflare planı dahilindedir (günde 100.000 Worker isteği, 5 GB D1 depolama, sınırsız özel domain SSL).

---

## 1. Gereksinimler
- [Node.js 20+](https://nodejs.org/)
- Ücretsiz bir [Cloudflare](https://dash.cloudflare.com/) hesabı
- Alan adınızın (`bozart.fun` gibi) Cloudflare DNS üzerinde ekli olması

---

## 2. Kurulum Adımları

```bash
cd cloudflare

# 1) Paketleri kur
npm install

# 2) Cloudflare hesabına giriş yap
npx wrangler login

# 3) Ücretsiz D1 veritabanını oluştur
npx wrangler d1 create artlink-db
```

Terminal çıktısındaki `"database_id": "..."` değerini kopyalayın ve `wrangler.jsonc` dosyasındaki `"BURAYA_D1_DATABASE_ID_YAZIN"` alanına yapıştırın.

---

## 3. Veritabanı Tablolarını Oluştur

```bash
npm run db:init:remote
```

*(Yerel test için: `npm run db:init:local`)*

---

## 4. Yönetici Şifresi ve Oturum Anahtarı Tanımla

Link oluşturma, düzenleme ve silme paneli güvenli `HttpOnly` HMAC çerezi ile korunur. Şifrenizi **kod içine değil**, doğrudan Cloudflare Secret olarak kaydedin:

```bash
# Yönetim paneline giriş şifreniz
npx wrangler secret put ADMIN_PASSWORD

# Oturum imzalama anahtarı (rastgele uzun bir metin girin, opsiyonel ama önerilir)
npx wrangler secret put SESSION_SECRET
```

---

## 5. Kendi Alan Adınızı Bağlama (`art.bozart.fun` veya başka bir domain)

`wrangler.jsonc` dosyasında `routes` bölümünü kendi alan adınıza göre güncelleyin:

```jsonc
"routes": [
  {
    "pattern": "art.bozart.fun",
    "custom_domain": true
  }
]
```

> **Not:** `custom_domain: true` kullandığınızda Cloudflare otomatik olarak DNS kaydını ve ücretsiz SSL sertifikasını oluşturur. Ayrıca başka bir subdomain kullanmak isterseniz sadece `pattern` satırını değiştirmeniz yeterlidir — uygulama kısa linkleri otomatik olarak aktif alan adı üzerinden (`window.location.host`) üretir.

---

## 6. Yayınla (Deploy)

```bash
npm run deploy
```

Komut tamamlandığında uygulamanız **`https://art.bozart.fun`** adresinde canlıya geçer!

- **Kısa link yönlendirmesi:** `https://art.bozart.fun/portfolyo` (veya `/s/portfolyo`) adresine gelen her ziyaretçi gecikmesiz `301`/`302` yönlendirme alır ve tıklanma sayacı ile günlük `daily_clicks` tablosu D1'de atomik olarak 1 artar.
- **Kişisel yönetim paneli:** Ana sayfadaki **Giriş Yap** butonundan `ADMIN_PASSWORD` ile oturum açarak tüm linklerinizi yönetebilir, QR kod (PNG/SVG) indirebilir ve grafikleri izleyebilirsiniz.

---

## Yerel Geliştirme

1. `.dev.vars.example` dosyasını `.dev.vars` olarak kopyalayıp `ADMIN_PASSWORD` ve `SESSION_SECRET` değerlerini yazın.
2. `npm run db:init:local` çalıştırın.
3. `npm run dev` ile `http://localhost:8787` üzerinde test edin.
