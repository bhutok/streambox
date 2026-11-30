# StreamBox Web (Next.js App Router + Provider Sandbox)

Platform streaming film & serial berbasis **Next.js (App Router) + TypeScript + Tailwind CSS** yang mengadaptasi arsitektur plugin provider (`providers` & `poe`) dengan pembatasan ketat hanya untuk **6 provider terpilih**:
1. `4khdHub` (`4khdhub`)
2. `MovieBox Web` (`movieBoxWeb`)
3. `RogMovies` (`rogMovies`)
4. `Joya9tv` (`Joya9tv`)
5. `MoviezWap` (`moviezwap`)
6. `Torrentio` (`torrentio`)

## Cara Menjalankan

1. Ekstrak file ZIP ini dan masuk ke folder proyek:
   ```bash
   cd streambox-web
   npm install
   ```
2. Jalankan server development:
   ```bash
   npm run dev
   ```
3. Buka `http://localhost:3000` di browser.

> **Catatan:** Bundel skrip JS dari repositori `providers` untuk `4khdhub`, `movieBoxWeb`, `Joya9tv`, `moviezwap`, dan `torrentio` sudah disertakan di `public/providers/`. Untuk `rogMovies`, tersedia modul adaptor siap pakai di `public/providers/rogMovies/` yang dapat diganti kapan saja dengan hasil build `dist/rogMovies/` jika tersedia.


## Deploy Otomatis via GitHub ke Cloudflare Workers (Jalur 2 — Tanpa `npm install` di HP)

1. Buat repositori baru di **GitHub** (lewat browser atau aplikasi GitHub di HP) dan *upload* isi folder `streambox-web` ke cabang `main`.
2. Di **GitHub Repository**, buka **Settings → Secrets and variables → Actions → New repository secret**, lalu tambahkan:
   - `CLOUDFLARE_API_TOKEN`: token API Cloudflare dengan izin *Workers Scripts:Edit* dan *Account Settings:Read*.
   - `CLOUDFLARE_ACCOUNT_ID`: Account ID dari *dashboard* Cloudflare kamu.
3. Setiap kali ada *push* ke `main` (atau klik **Run workflow** di tab **Actions**), GitHub Actions akan menjalankan `npm ci`, `opennextjs-cloudflare build`, dan `wrangler deploy` secara otomatis di cloud.
4. Setelah *workflow* sukses, URL Worker akan tersedia di `*.workers.dev` (dan dapat dihubungkan ke *custom domain* berakhiran `workers.app` di *dashboard* Cloudflare).
