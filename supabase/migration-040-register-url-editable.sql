-- Link borang pendaftaran rasmi (halaman jemputan daftar.html -> "Daftar
-- Sekarang") kini admin-editable di Content Editor, tab Pendaftaran. Seed
-- dengan nilai sedia ada (hardcode di web-src/js/config.js) supaya tiada
-- perubahan sehingga admin sendiri ubah.
--
-- Selamat dijalankan berulang kali.

insert into public.settings (key, value) values
  ('register_url', 'https://daftarmindaoptima.com/f/referral')
on conflict (key) do update set value = excluded.value;
