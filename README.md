# TimeSync SaaS — Aplikasi Timesheet Berbasis Web

Aplikasi Timesheet Multi-Client berbasis web yang dapat langsung dijalankan secara statis (buka `index.html` atau deploy ke GitHub Pages) maupun dihubungkan ke **Supabase** untuk arsitektur Multi-Tenant SaaS.

## Fitur Utama
1. **Dynamic Form Builder per Client:** Owner dapat mengaktifkan/menonaktifkan kolom bawaan maupun menambah kolom kustom baru sesuai kebutuhan masing-masing client.
2. **Format Tanggal & Kalkulasi Otomatis:** Format `dd-mm-yyyy`, deteksi nama hari otomatis, dan perhitungan `Jam Kerja` dari `Jam Masuk` & `Jam Keluar`.
3. **Penanda Hari Libur:** Otomatis menandai **Sabtu & Minggu** serta **Hari Besar Nasional** yang bisa dikelola oleh Owner.
4. **Validasi Kelengkapan Periode:** Sistem mencegah generate PDF jika masih ada hari kerja dalam periode terpilih yang belum diisi.
5. **Generate PDF + 3 Blok Tanda Tangan:** Export PDF landscape lengkap dengan tanda tangan digital/basah untuk **Signer Karyawan**, **TTD User 1**, dan **TTD User 2**.
