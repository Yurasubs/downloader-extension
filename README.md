# Crunchyroll Subtitle Downloader (`downloader-extension`)

Browser extension (Chrome Manifest V3 + Firefox Manifest V2) untuk mengambil dan mengunduh subtitle (ASS/VTT) dari episode Crunchyroll.

## 🚀 Fitur

- 🎬 **Automatic Interception**: Secara otomatis mendeteksi track subtitle (ASS) dan closed captions (VTT) dari episode Crunchyroll yang sedang ditonton.
- 🌐 **Multi-language**: Mendukung semua bahasa subtitle yang tersedia (English, Indonesian, Japanese, Spanish, French, German, Portuguese, Arabic, Italian, Russian, Turkish, Hindi, Chinese, Korean, dll).
- 📦 **Bulk & Single Download**: Pilihan mengunduh per bahasa atau mengunduh semua bahasa sekaligus.
- 🎨 **Modern Dark UI**: Tampilan popup bergaya modern dengan Crunchyroll orange accent dan visual status indicator.
- ⚡ **Bun Powered**: Dibangun menggunakan runtime [Bun](https://bun.sh) untuk bundling yang super cepat dan ringan.

## 🛠️ Instalasi (Manual)

### Chrome / Brave / Edge (Manifest V3)
1. Download rilis `.zip` terbaru dari halaman [Releases](https://github.com/Yurasubs/downloader-extension/releases) atau build sendiri.
2. Ekstrak file zip.
3. Buka `chrome://extensions/` di browser.
4. Aktifkan **Developer mode** (pojok kanan atas).
5. Klik **Load unpacked** dan pilih folder `dist/`.

### Firefox (Manifest V2)
1. Buka `about:debugging#/setup` di Firefox.
2. Klik **This Firefox** → **Load Temporary Add-on...**
3. Pilih file `dist/manifest.json`.

## 💻 Pengembangan & Build

Project ini dikembangkan menggunakan [Bun](https://bun.sh).

```bash
# Install dependencies
bun install

# Format code
bun run format

# Run linter & typecheck
bun run lint
bun run typecheck

# Build Manifest V3 (Chrome)
bun run build:v3

# Build Manifest V2 (Firefox)
bun run build:v2
```

## 📜 Lisensi

MIT License
