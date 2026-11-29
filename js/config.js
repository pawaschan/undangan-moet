// ==========================================================
// KONFIGURASI — edit di sini saja
// ==========================================================
window.APP_CONFIG = {
  event: {
    title: 'Silaturahmi',
    brand: 'Silaturahmi Angkatan',
    badge: 'Temu Kangen & Silaturahmi Keluarga Besar Angkatan',
    subtitle: 'Mari kembali menyambung cerita, bertukar kabar, dan merajut kehangatan persaudaraan lintas kelas dalam pertemuan santai penuh makna.',

    start: '2026-12-26T18:30:00+07:00',
    end:   '2026-12-26T21:30:00+07:00',

    venue: 'Rumah Chandra',
    address: '', // opsional, mis. 'Jl. Contoh No. 12, Banjar'

    // Link share Google Maps (dipakai untuk tombol & link yang bisa diklik)
    mapsUrl: 'https://maps.app.goo.gl/TEgyrCEpBSjiHZsd8?g_st=awb',

    // Untuk peta embed: link pendek maps.app.goo.gl TIDAK bisa di-embed.
    // Buka link di atas, lalu isi dengan koordinat "lat,lng" (mis. '-7.3700,108.5300')
    // atau alamat lengkap supaya pin-nya tepat.
    mapsQuery: 'Rumah Chandra',

    dress: 'senyaman nya asalkan rapih dan sopan',
    note: 'Terbuka untuk seluruh rekan satu angkatan dari semua kelas.',
    htm: 'Rp50.000'
  },

  // Isi dari Supabase → Project Settings → API.
  // Kalau dikosongkan, data disimpan di localStorage (mode demo).
  supabase: {
    url: 'https://gvdstzwklcicuqenehrn.supabase.co',
    anonKey: 'sb_publishable_e8YvJQ5REJ8EOTwDS3m-eg_oC5iX69P'
  }
};