# Absensi Marching Band

Aplikasi absensi anggota berbasis Next.js, Prisma, PostgreSQL, dan passkey (WebAuthn).

## Menjalankan secara lokal

Persyaratan: Node.js 20 atau lebih baru dan server PostgreSQL.

1. Pasang dependensi:

   ```bash
   npm ci
   ```

2. Salin `.env.example` menjadi `.env`, lalu sesuaikan `DATABASE_URL` dengan database PostgreSQL lokal Anda. Ganti `NEXTAUTH_SECRET` dan `ADMIN_PASSWORD` dengan nilai rahasia milik Anda. Jangan commit `.env`.

   Buat secret acak dengan Node.js:

   ```bash
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```

3. Siapkan tabel dan akun admin:

   ```bash
   npx prisma db push
   node prisma/seed.js
   ```

   Seeder memakai `ADMIN_USERNAME` dan `ADMIN_PASSWORD` dari `.env`. Jika tidak diatur, nilai default ada di `prisma/seed.js`.

4. Jalankan aplikasi:

   ```bash
   npm run dev
   ```

   Buka `http://localhost:3000`.

## Passkey dan perangkat iOS

Pendaftaran serta absensi memakai WebAuthn. Pada perangkat yang mendukung, sistem operasi akan menawarkan verifikasi yang tersedia seperti Face ID, Touch ID, atau kode sandi perangkat; situs tidak dapat memilih atau membaca metode biometrik yang dipakai. Gunakan Safari terbaru di iOS. Untuk alamat selain `localhost`, browser mensyaratkan HTTPS agar passkey dapat digunakan. Gunakan hostname/domain yang sama ketika mendaftarkan dan memakai passkey.

## Rekap dan PDF

Admin dapat melihat rekap per hari, per minggu (Senin sampai Minggu), per bulan, rentang tanggal khusus, atau seluruh riwayat. Tombol **Cetak / Simpan PDF** membuka dialog cetak browser; pilih **Save as PDF** atau **Simpan ke File** pada iOS untuk menyimpan laporan sesuai periode dan seksi yang sedang dipilih.
