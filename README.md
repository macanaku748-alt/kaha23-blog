# KAHA23 Personal Blog

Website statis awal untuk blog pribadi KAHA23.

## Deploy ke Cloudflare Pages
1. Cloudflare Dashboard → Workers & Pages → Create application → Pages.
2. Pilih Connect to Git dan hubungkan GitHub.
3. Pilih repository `macanaku748-alt/kaha23-blog`.
4. Framework preset: None.
5. Build command: kosongkan.
6. Build output directory: `/`.
7. Klik Save and Deploy.
8. Setelah berhasil, buka Custom domains dan tambahkan `kaha23.my.id`.

## Catatan penting
Editor artikel versi awal menyimpan data di localStorage browser. Artinya, data hanya tersedia di browser/perangkat yang dipakai untuk mengedit. Versi ini belum memiliki autentikasi admin server-side atau database bersama. Jangan menganggap menu admin sebagai sistem login aman. Untuk penggunaan publik, tahap berikutnya adalah menambahkan autentikasi dan database backend.
