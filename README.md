# Tessera Studio — 6-Tile Photobooth & Cloud Archiver

Aplikasi photobooth berbasis web (**Next.js + React + Tailwind CSS**) dengan alur 3 langkah terpandu: pengambilan **6 foto otomatis**, **review & foto ulang per slot**, pemilihan **frame cetak 4R (`1200 × 1800 px`)**, serta arsip otomatis ke **Google Drive** lengkap dengan **1 QR Code Folder Sesi** untuk mengunduh seluruh foto (6 foto mentah + 1 foto ber-frame).

---

## Fitur Utama

1. **Ambil 6 Foto Otomatis (`CameraCaptureStep`)**
   - Preview kamera WebRTC *real-time* dengan fitur **Cermin (Mirror)** dan **Grid 3×3**.
   - Pemilih jeda timer (`2d`, `3d`, `5d`, `10d`) dan tombol shutter lingkaran.
   - Grid progres `0 / 6` secara *live* di samping viewfinder.
2. **Review & Foto Ulang Per Slot (`PhotoReviewStep`)**
   - Tinjau seluruh 6 hasil foto (`01`–`06`) beserta pratinjau layar penuh.
   - **Foto Ulang 1 Slot**: menjepret ulang 1 foto pengganti tanpa mengulang seluruh sesi, atau unggah file lokal.
3. **Pilih Frame, Kustomisasi & QR Code (`FrameSelectionStep`)**
   - 6 tema frame bawaan (`Classic`, `Retro`, `Playful`, `Minimal`, `Lilac`, `Noir`) + dukungan upload **PNG Transparan (`1200 × 1800 px`)**.
   - Kustomisasi teks header di bagian atas frame (maks. 50 karakter) dengan watermark studio permanen di bagian bawah.
   - Output cetak resolusi tinggi **4R (`1200 × 1800 px`)** format `.JPG`.
   - **Arsip Otomatis 7 Foto ke Google Drive** (6 foto mentah + 1 foto ber-frame) dalam 1 folder sesi yang dibagikan publik melalui **1 QR Code**.

---

## Prasyarat

- **Node.js** versi `18+` (disarankan `20+`)
- **npm**
- Akun Google (Gmail pribadi maupun Google Workspace) untuk **Google Drive** & **Google Apps Script**

---

## Cara Instalasi

### 1. Clone Repository & Install Dependensi

```bash
git clone <URL_REPOSITORY_ANDA>
cd "Tessera Project"
npm install
```

---

### 2. Setup Google Apps Script (Untuk Upload ke Google Drive)

Metode **Google Apps Script Web App** digunakan agar aplikasi dapat mengunggah foto langsung ke Google Drive pribadi tanpa kendala kuota Service Account.

1. Buka [script.google.com](https://script.google.com) dan login dengan akun Google pemilik folder Drive Anda.
2. Klik **New project**, hapus kode bawaan, lalu tempel kode berikut:

```javascript
function doPost(e) {
  try {
    var payload = JSON.parse(e.postData.contents);
    var sessionName = payload.sessionName || ('TesseraSession_' + Date.now());
    var parentFolderId = payload.parentFolderId;
    var existingFolderId = payload.folderId;

    var sessionFolder;
    if (existingFolderId) {
      sessionFolder = DriveApp.getFolderById(existingFolderId);
    } else if (parentFolderId) {
      var parentFolder = DriveApp.getFolderById(parentFolderId);
      sessionFolder = parentFolder.createFolder(sessionName);
      sessionFolder.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    } else {
      sessionFolder = DriveApp.createFolder(sessionName);
      sessionFolder.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    }

    function saveItem(item) {
      var bytes = Utilities.base64Decode(item.base64);
      var blob = Utilities.newBlob(bytes, item.mimeType || 'image/jpeg', item.name);
      var file = sessionFolder.createFile(blob);
      file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
      return {
        id: file.getId(),
        name: file.getName(),
        webViewLink: file.getUrl(),
        webContentLink: 'https://drive.google.com/uc?export=download&id=' + file.getId()
      };
    }

    var uploadedFiles = [];
    if (payload.files && payload.files.length) {
      for (var i = 0; i < payload.files.length; i++) {
        uploadedFiles.push(saveItem(payload.files[i]));
      }
    }

    var finalFrameResult = payload.finalFrame ? saveItem(payload.finalFrame) : null;

    return ContentService.createTextOutput(
      JSON.stringify({
        success: true,
        folderId: sessionFolder.getId(),
        folderLink: sessionFolder.getUrl(),
        files: uploadedFiles,
        finalFrameFile: finalFrameResult
      })
    ).setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(
      JSON.stringify({
        success: false,
        error: err.message || String(err)
      })
    ).setMimeType(ContentService.MimeType.JSON);
  }
}

function izinDrive() {
  Logger.log(DriveApp.getRootFolder().getName());
}
```

3. **Beri Izin Akses Drive (Wajib Sekali):**
   - Tekan `Ctrl + S` untuk menyimpan.
   - Di toolbar atas, pilih fungsi **`izinDrive`** lalu klik **Jalankan (Run)**.
   - Saat popup izin muncul, klik **Tinjau izin** → pilih akun Google Anda → **Lanjutan** → **Buka project (tidak aman)**.
   - **Pastikan mencentang kotak izin Google Drive** (*Lihat, edit, buat, dan hapus semua file Google Drive Anda*), lalu klik **Lanjutkan**.
4. **Deploy sebagai Web App:**
   - Klik **Terapkan (Deploy)** → **Deployment baru (New deployment)**.
   - Pilih jenis: **Aplikasi web (Web app)**.
   - **Jalankan sebagai (Execute as):** `Saya (email Anda)`
   - **Yang memiliki akses (Who has access):** `Siapa saja (Anyone)`
   - Klik **Terapkan**, lalu salin **URL Aplikasi web** yang berakhiran `/exec`.

---

### 3. Konfigurasi File `.env.local`

Buat file bernama `.env.local` di folder root proyek (sejajar dengan `package.json`), lalu isi dengan format berikut:

```env
GOOGLE_DRIVE_PARENT_FOLDER_ID="ID_FOLDER_GOOGLE_DRIVE_ANDA"
GOOGLE_SCRIPT_WEBHOOK_URL="https://script.google.com/macros/s/PASTE_URL_WEB_APP_ANDA_DI_SINI/exec"
```

#### Cara Mengisi Nilai `.env.local`:
- **`GOOGLE_DRIVE_PARENT_FOLDER_ID`**: Buka folder tujuan di Google Drive, lihat URL-nya:
  `https://drive.google.com/drive/folders/1NeiB0VnScsTAV05Xfupjukahh6sTO3J8`
  Salin **ID foldernya saja** (`1NeiB0VnScsTAV05Xfupjukahh6sTO3J8`), tanpa `?usp=sharing`.
- **`GOOGLE_SCRIPT_WEBHOOK_URL`**: Tempelkan URL Web App dari langkah Deploy Apps Script (`/exec`).

> **Keamanan:** File `.env.local` sudah diabaikan oleh `.gitignore` agar kredensial pribadi tidak ikut terunggah ke GitHub.

---

### 4. Menjalankan Aplikasi

```bash
npm run dev
```

Buka [http://localhost:3000](http://localhost:3000) di browser (Chrome/Edge disarankan agar izin kamera WebRTC berjalan lancar).
