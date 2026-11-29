(function () {
  'use strict';

  var CFG = window.APP_CONFIG;
  var EV = CFG.event;
  var LOCAL_KEY = 'undangan_rsvp_v1';
  var ADMIN_KEY = 'undangan_admin_v1';
  var ADMIN_PIN = 'pmoet18';

  var items = [];
  var filter = 'Semua';
  var isAdmin = false;
  var db = null; // Supabase client (null = mode localStorage)

  var $ = function (id) { return document.getElementById(id); };
  var start = new Date(EV.start);
  var end = new Date(EV.end);

  // ---------- Format tanggal ----------
  var tz = { timeZone: 'Asia/Jakarta' };
  var dateStr = new Intl.DateTimeFormat('id-ID', Object.assign(
    { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }, tz)).format(start);

  // ---------- Util ----------
  function toast(msg, type) {
    var e = document.createElement('div');
    e.className = 'toast ' + (type || '');
    e.textContent = msg;
    $('toasts').appendChild(e);
    setTimeout(function () { e.remove(); }, 3200);
  }

  function copy(text, msg) {
    var ok = function () { toast(msg); };
    var fail = function () {
      var t = document.createElement('textarea');
      t.value = text;
      document.body.appendChild(t);
      t.select();
      try { document.execCommand('copy'); ok(); } catch (e) { toast('Gagal menyalin.', 'error'); }
      t.remove();
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(ok, fail);
    } else {
      fail();
    }
  }

  function ago(iso) {
    var m = Math.floor((Date.now() - new Date(iso).getTime()) / 6e4);
    if (m < 1) return 'Baru saja';
    if (m < 60) return m + ' menit lalu';
    var h = Math.floor(m / 60);
    if (h < 24) return h + ' jam lalu';
    return Math.floor(h / 24) + ' hari lalu';
  }

  // ---------- Isi halaman dari config ----------
  function hydrate() {
    $('brandName').textContent = EV.brand;
    $('footName').textContent = EV.brand;
    $('badge').textContent = EV.badge;
    $('title').textContent = EV.title;
    $('subtitle').textContent = EV.subtitle;

    $('heroDate').textContent = dateStr;
    $('dDate').textContent = dateStr;
    $('heroTime').textContent = '';
    $('heroTime').style.display = 'none';
    $('dTime').textContent = '';
    $('dTime').style.display = 'none';

    $('heroVenue').textContent = EV.venue;
    $('dVenue').textContent = EV.venue;
    $('dAddr').textContent = EV.address || '';
    $('dAddr').hidden = !EV.address;

    ['heroMaps', 'dMapsLink', 'maps'].forEach(function (id) { $(id).href = EV.mapsUrl; });
    $('dMapsLink').textContent = 'Lihat rute di Google Maps ↗';

    $('mapFrame').src = 'https://maps.google.com/maps?q=' +
      encodeURIComponent(EV.mapsQuery || EV.venue) + '&z=16&output=embed';

    $('dDress').textContent = EV.dress;
    $('dNote').textContent = EV.note;
    $('dHtm').textContent = EV.htm || '-';
    document.title = 'Undangan ' + EV.title + ' • ' + EV.venue;
  }

  // ---------- Countdown ----------
  function tick() {
    var diff = Math.max(0, start - new Date());
    $('cd').style.display = '';
    $('cdDone').style.display = 'none';
    var p = function (n) { return String(n).padStart(2, '0'); };
    var s = Math.floor(diff / 1000);
    $('cdD').textContent = p(Math.floor(s / 86400));
    $('cdH').textContent = p(Math.floor(s % 86400 / 3600));
    $('cdM').textContent = p(Math.floor(s % 3600 / 60));
    $('cdS').textContent = p(s % 60);
  }

  // ---------- Kalender (.ics) ----------
  function downloadIcs() {
    var f = function (d) { return d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, ''); };
    var lines = [
      'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Undangan Silaturahmi//ID', 'BEGIN:VEVENT',
      'UID:' + start.getTime() + '@undangan',
      'DTSTAMP:' + f(new Date()),
      'DTSTART:' + f(start),
      'DTEND:' + f(end),
      'SUMMARY:' + EV.title + ' – ' + EV.brand,
      'LOCATION:' + EV.venue,
      'DESCRIPTION:Lokasi: ' + EV.mapsUrl,
      'END:VEVENT', 'END:VCALENDAR'
    ];
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([lines.join('\r\n')], { type: 'text/calendar' }));
    a.download = 'silaturahmi-angkatan.ics';
    document.body.appendChild(a);
    a.click();
    a.remove();
    toast('File kalender diunduh.');
  }

  // ---------- Data layer (Supabase / localStorage) ----------
  function initDb() {
    var s = CFG.supabase || {};
    if (s.url && s.anonKey && window.supabase) {
      db = window.supabase.createClient(s.url, s.anonKey);
    }
    $('storageNote').textContent = db
      ? 'Tersimpan online — semua teman bisa melihatnya'
      : 'Mode demo: tersimpan di browser perangkat ini';
  }

  function localSeed() {
    var h = 36e5;
    return [
      { id: 's1', name: 'Nadira Kusuma', cohort: 'Angkatan 2018 • XII IPA 2', guests: 2, attendance: 'Hadir',
        message: 'Sudah tidak sabar bertemu semuanya. Semoga acaranya lancar dan penuh tawa!',
        created_at: new Date(Date.now() - h * 5).toISOString() },
      { id: 's2', name: 'Raka Pratama', cohort: 'Angkatan 2018 • XII IPS 1', guests: 1, attendance: 'Masih Ragu',
        message: 'Usahakan hadir, tergantung jadwal kerja. Salam untuk semua!',
        created_at: new Date(Date.now() - h * 20).toISOString() },
      { id: 's3', name: 'Salsabila Putri', cohort: 'Angkatan 2018 • XII IPA 1', guests: 0, attendance: 'Tidak Hadir',
        message: 'Maaf belum bisa hadir, doa terbaik untuk kelancaran acara.',
        created_at: new Date(Date.now() - h * 30).toISOString() }
    ];
  }

  function loadLocal() {
    try {
      var r = localStorage.getItem(LOCAL_KEY);
      items = r ? JSON.parse(r) : localSeed();
    } catch (e) {
      items = localSeed();
    }
    if (!Array.isArray(items)) items = localSeed();
  }

  function saveLocal() {
    try { localStorage.setItem(LOCAL_KEY, JSON.stringify(items)); } catch (e) { /* abaikan */ }
  }

  function fetchItems() {
    if (!db) { loadLocal(); render(); return Promise.resolve(); }
    return db.from('rsvps')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(500)
      .then(function (res) {
        if (res.error) throw res.error;
        items = res.data || [];
        render();
      })
      .catch(function (err) {
        console.error(err);
        toast('Gagal memuat data dari server.', 'error');
        render();
      });
  }

  function addItem(row) {
    var tempRow = Object.assign({
      id: 'r' + Date.now(),
      created_at: new Date().toISOString()
    }, row);

    if (!db) {
      items.unshift(tempRow);
      saveLocal();
      render();
      return Promise.resolve();
    }

    return db.from('rsvps').insert(row).then(function (res) {
      if (res.error) throw res.error;
      items.unshift(tempRow);
      render();
      return fetchItems();
    });
  }

  function deleteItem(id, name) {
    if (!isAdmin) {
      toast('Hanya admin yang bisa menghapus data.', 'error');
      return;
    }
    var ok = window.confirm('Hapus permanen data milik "' + (name || 'tamu ini') + '"?');
    if (!ok) return;

    if (!db) {
      items = items.filter(function (i) { return i.id !== id; });
      saveLocal();
      render();
      toast('Data terhapus permanen.');
      return;
    }

    db.from('rsvps').delete().eq('id', id).select().then(function (res) {
      if (res.error) throw res.error;
      if (!res.data || res.data.length === 0) {
        throw new Error('Data tidak terhapus di database (cek RLS policy DELETE).');
      }
      items = items.filter(function (i) { return i.id !== id; });
      render();
      toast('Data terhapus permanen.');
      return fetchItems();
    }).catch(function (err) {
      console.error(err);
      toast('Gagal hapus: ' + (err && err.message ? err.message : 'cek policy DELETE.'), 'error');
      fetchItems();
    });
  }

  function subscribeRealtime() {
    if (!db) return;
    db.channel('rsvps-feed')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'rsvps' }, function (payload) {
        if (!items.some(function (i) { return i.id === payload.new.id; })) {
          items.unshift(payload.new);
          render();
        }
      })
      .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'rsvps' }, function (payload) {
        var oldId = payload.old && payload.old.id;
        if (oldId) {
          items = items.filter(function (i) { return i.id !== oldId; });
          render();
        }
      })
      .subscribe();
  }

  // ---------- Admin ----------
  function restoreAdmin() {
    try { isAdmin = sessionStorage.getItem(ADMIN_KEY) === '1'; } catch (e) { isAdmin = false; }
    syncAdminUi();
  }

  function setAdmin(val) {
    isAdmin = Boolean(val);
    try {
      if (isAdmin) sessionStorage.setItem(ADMIN_KEY, '1');
      else sessionStorage.removeItem(ADMIN_KEY);
    } catch (e) { /* abaikan */ }
    if (!isAdmin) filter = 'Semua';
    syncAdminUi();
    render();
  }

  function syncAdminUi() {
    $('adminPanel').style.display = isAdmin ? 'block' : 'none';
    $('filters').style.display = isAdmin ? '' : 'none';
    $('boardTitle').textContent = isAdmin ? 'Daftar Konfirmasi & Ucapan (Admin)' : 'Daftar Ucapan';
    $('adminBtn').textContent = isAdmin ? 'Kembali (Admin Aktif)' : 'Admin';
    if (isAdmin) {
      document.querySelectorAll('#filters button').forEach(function (b) {
        b.classList.toggle('on', b.dataset.f === filter);
      });
    }
  }

  function promptAdmin() {
    if (isAdmin) {
      setAdmin(false);
      toast('Kembali ke tampilan tamu.');
      return;
    }
    var pin = window.prompt('Masukkan PIN admin:');
    if (pin === null) return;
    if (pin === ADMIN_PIN) {
      setAdmin(true);
      toast('Mode admin aktif.');
    } else {
      toast('PIN salah.', 'error');
    }
  }

  // ---------- Render ----------
  function render() {
    var list = $('list');
    list.textContent = '';

    var hadir = 0, hadirOrang = 0, ragu = 0, tidak = 0;
    items.forEach(function (i) {
      if (i.attendance === 'Hadir') {
        hadir++;
        hadirOrang += (parseInt(i.guests, 10) || 0);
      } else if (i.attendance === 'Masih Ragu') {
        ragu++;
      } else {
        tidak++;
      }
    });

    if (isAdmin) {
      $('aHadir').textContent = hadir;
      $('aOrang').textContent = hadirOrang;
      $('aRagu').textContent = ragu;
      $('aTidak').textContent = tidak;
    }

    var activeFilter = isAdmin ? filter : 'Semua';
    var visible = items
      .filter(function (i) { return activeFilter === 'Semua' || i.attendance === activeFilter; })
      .sort(function (a, b) { return new Date(b.created_at) - new Date(a.created_at); });

    $('empty').style.display = visible.length ? 'none' : 'block';

    visible.forEach(function (i) {
      var card = document.createElement('div');
      card.className = 'item';

      var head = document.createElement('div');
      head.className = 'item-h';

      var left = document.createElement('div');
      var name = document.createElement('b');
      name.textContent = i.name;
      left.append(name);

      if (isAdmin) {
        var meta = document.createElement('small');
        meta.textContent = i.cohort + ' • ' + ago(i.created_at);
        left.append(meta);
      }
      head.append(left);

      if (isAdmin) {
        var right = document.createElement('div');
        right.style.display = 'flex';
        right.style.alignItems = 'center';
        right.style.gap = '6px';

        var tag = document.createElement('span');
        tag.className = 'tag ' + String(i.attendance || '').split(' ')[0];
        tag.textContent = i.attendance + (i.guests > 0 ? ' • ' + i.guests + ' orang' : '');
        right.append(tag);

        var delBtn = document.createElement('button');
        delBtn.type = 'button';
        delBtn.className = 'btn btn-sm';
        delBtn.textContent = 'Hapus';
        delBtn.style.padding = '3px 8px';
        delBtn.style.fontSize = '11.5px';
        delBtn.addEventListener('click', function () {
          deleteItem(i.id, i.name);
        });
        right.append(delBtn);

        head.append(right);
      }

      var msg = document.createElement('p');
      msg.textContent = i.message;

      card.append(head, msg);
      list.appendChild(card);
    });
  }

  function setFilter(f) {
    if (!isAdmin) return;
    filter = f;
    document.querySelectorAll('#filters button').forEach(function (b) {
      b.classList.toggle('on', b.dataset.f === f);
    });
    render();
  }

  // ---------- Form ----------
  function handleSubmit(e) {
    e.preventDefault();
    var form = e.currentTarget;
    var name = $('name').value.trim();
    var cohort = $('cohort').value.trim();
    var msg = $('msg').value.trim();
    var att = document.querySelector('input[name=att]:checked').value;
    var guests = att === 'Tidak Hadir' ? 0 : Math.max(1, parseInt($('guests').value, 10) || 1);

    var invalid = false;
    [['name', name, 'eName'], ['cohort', cohort, 'eCohort'], ['msg', msg, 'eMsg']].forEach(function (x) {
      var missing = !x[1];
      $(x[0]).classList.toggle('invalid', missing);
      $(x[2]).style.display = missing ? 'block' : 'none';
      if (missing) invalid = true;
    });
    if (invalid) { toast('Mohon lengkapi kolom yang wajib diisi.', 'error'); return; }

    var btn = $('submitBtn');
    btn.disabled = true;

    addItem({ name: name, cohort: cohort, guests: guests, attendance: att, message: msg })
      .then(function () {
        if (isAdmin) {
          filter = 'Semua';
          document.querySelectorAll('#filters button').forEach(function (b) {
            b.classList.toggle('on', b.dataset.f === 'Semua');
          });
          render();
        }
        form.reset();
        $('guests').value = '1';
        toast('Terima kasih! Konfirmasi dan ucapan tersimpan.');
      })
      .catch(function (err) {
        console.error(err);
        toast('Gagal mengirim: ' + (err && err.message ? err.message : 'coba lagi ya.'), 'error');
      })
      .then(function () { btn.disabled = false; });
  }

  // ---------- Event binding ----------
  function on(id, ev, fn) {
    var el = $(id);
    if (el) el.addEventListener(ev, fn);
  }

  function bind() {
    var link = function () { return location.href.split('#')[0]; };
    ['copyTop', 'copyFoot'].forEach(function (id) {
      on(id, 'click', function () { copy(link(), 'Tautan undangan disalin.'); });
    });
    on('copyAddr', 'click', function () {
      copy(EV.venue + ' — ' + EV.mapsUrl, 'Lokasi dan tautan Maps disalin.');
    });
    on('ics', 'click', downloadIcs);

    on('adminBtn', 'click', promptAdmin);
    on('adminLogout', 'click', function () {
      setAdmin(false);
      toast('Kembali ke tampilan tamu.');
    });

    on('filters', 'click', function (e) {
      var b = e.target.closest('button');
      if (b && isAdmin) setFilter(b.dataset.f);
    });

    document.querySelectorAll('input[name=att]').forEach(function (r) {
      r.addEventListener('change', function (e) {
        var g = $('guests');
        if (!g) return;
        if (e.target.value === 'Tidak Hadir') g.value = '0';
        else if (g.value === '0') g.value = '1';
      });
    });

    on('form', 'submit', handleSubmit);
  }

  // ---------- Start ----------
  hydrate();
  initDb();
  restoreAdmin();
  bind();
  tick();
  setInterval(tick, 1000);
  fetchItems().then(subscribeRealtime);
})();