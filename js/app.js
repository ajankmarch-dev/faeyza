(function () {
  'use strict';
  var $ = function (s, el) { return (el || document).querySelector(s); }, app = $('#app');
  var C = window.FAEYZA || {}, sb = null, D = null, saya = null, urutMuat = 0;
  var K = { q: '', kel: 'Semua', saring: '', tampil: 60 };   // keadaan katalog
  var PERAN = { manager: 'Manager', salesman: 'Salesman', admin: 'Admin / gudang' };

  function e(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function rp(n) { return 'Rp ' + Math.round(n).toLocaleString('id-ID'); }
  function persen(n) { return n.toLocaleString('id-ID', { maximumFractionDigits: 1 }) + '%'; }
  function tgl(t) { return new Date(t).toLocaleString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }); }
  function mgr() { return saya && saya.peran === 'manager'; }
  function ikon(d, s) { return '<svg aria-hidden="true" width="' + (s || 22) + '" height="' + (s || 22) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="' + d + '"/></svg>'; }
  var I = { beranda: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z', katalog: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z', impor: 'M12 4v11M7 11l5 5 5-5M5 20h14', pengguna: 'M12 4a4 4 0 100 8 4 4 0 000-8zM4 21c0-4 4-6 8-6s8 2 8 6', lainnya: 'M4 7h16M4 12h16M4 17h16', kembali: 'M15 5l-7 7 7 7', cari: 'M11 4a7 7 0 100 14 7 7 0 000-14zM16 16l4 4', kanan: 'M9 5l7 7-7 7', logo: 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4' };
  var jam; function pesan(t, salah) { var p = $('#pesan'); p.textContent = t; p.className = 'ada' + (salah ? ' salah' : ''); clearTimeout(jam); jam = setTimeout(function () { p.className = ''; }, salah ? 6000 : 3000); }
  function terjemah(x) {
    var m = (x && x.message) || String(x);
    if (/invalid login/i.test(m)) return 'Email atau kata sandi salah.';
    if (/not confirmed/i.test(m)) return 'Email belum dikonfirmasi. Buka tautan di email Anda, atau minta Manager mematikan konfirmasi email.';
    if (/already registered/i.test(m)) return 'Email ini sudah terdaftar. Silakan masuk.';
    if (/password should|weak.?password/i.test(m)) return 'Kata sandi terlalu lemah. Pakai minimal 8 huruf dan angka.';
    if (/rate limit|too many/i.test(m)) return 'Terlalu banyak percobaan. Tunggu beberapa menit.';
    if (/fetch|network/i.test(m)) return 'Tidak bisa terhubung ke database. Periksa internet Anda.';
    if (/jwt|session/i.test(m)) return 'Sesi berakhir. Silakan masuk lagi.';
    return m;
  }
  async function rpc(f, a) { var r = await sb.rpc(f, a || {}); if (r.error) throw r.error; return r.data; }
  async function semua(tabel, kol, urut) {
    var out = [], n = 0; for (;;) { var r = await sb.from(tabel).select(kol).order(urut).range(n, n + 999); if (r.error) throw r.error; out = out.concat(r.data); if (r.data.length < 1000) return out; n += 1000; }
  }
  async function muatData() {
    var h = await Promise.all([semua('produk', 'id,brand,kode,nama,kategori,kelompok,harga,tanda,foto,urut,diubah', 'id'), semua('brand', '*', 'urut'), semua('pengaturan', '*', 'kunci'), mgr() ? semua('produk_modal', '*', 'produk_id') : []]);
    var m = {}; h[3].forEach(function (x) { m[x.produk_id] = Number(x.modal); });
    h[0].forEach(function (p) { p.harga = Number(p.harga); p.modal = m[p.id] || null; p.cari = (p.nama + ' ' + p.kode + ' ' + p.kategori).toLowerCase(); });
    h[0].sort(function (a, b) { return a.brand < b.brand ? -1 : a.brand > b.brand ? 1 : a.urut - b.urut; });
    D = { produk: h[0], brand: h[1], atur: {} }; h[2].forEach(function (x) { D.atur[x.kunci] = Number(x.nilai); });
  }
  function grosir(p) { return Math.round(p.harga * (100 - (D.atur.diskon_grosir || 0)) / 100); }
  function logoKS() { var b = D && D.brand.filter(function (x) { return x.kode === 'KS'; })[0]; return b && b.logo ? '<span class="logo"><img src="' + e(b.logo) + '" alt="K&amp;S"></span>' : ''; }

  // ---------- kerangka ----------
  function halaman(o) {
    var menu = [['beranda', 'Beranda'], ['katalog', 'Katalog']]; if (mgr()) menu.push(['impor', 'Impor harga'], ['pengguna', 'Pengguna']); menu.push(['lainnya', 'Lainnya']);
    app.innerHTML = '<div class="rangka"><header class="kepala"><div class="atas">' + (o.kembali ? '<a class="kembali" aria-label="Kembali" href="#/' + o.kembali + '">' + ikon(I.kembali) + '</a>' : '') +
      '<div><h1>' + e(o.judul) + '</h1>' + (o.sub ? '<div class="kecil">' + e(o.sub) + '</div>' : '') + '</div>' + (o.kanan || '') + '</div>' + (o.bawah || '') + '</header><main>' + o.isi + '</main>' +
      '<nav aria-label="Menu utama"><div class="merek">' + logoKS() + '<span>FAEYZA</span></div>' + menu.map(function (m) { return '<a href="#/' + m[0] + '"' + (m[0] === o.menu ? ' aria-current="page"' : '') + '>' + ikon(I[m[0]]) + m[1] + '</a>'; }).join('') + '</nav></div>';
    document.title = o.judul + ' - FAEYZA';
  }
  // Semua foto awal ada di satu file (foto.bin): jumlah, panjang tiap foto, lalu isi foto
  var FT = null;
  function isiFoto() { document.querySelectorAll('[data-f]').forEach(function (x) { var u = FT[x.dataset.f]; x.removeAttribute('data-f'); if (u) x.innerHTML = '<img src="' + u + '" alt="">'; else x.textContent = 'Belum ada foto'; }); }
  fetch('foto.bin').then(function (r) { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(function (b) { var v = new DataView(b), n = v.getUint32(0, true), o = 4 + n * 4, L = []; for (var i = 0; i < n; i++) { var p = v.getUint32(4 + i * 4, true); L.push(URL.createObjectURL(new Blob([new Uint8Array(b, o, p)], { type: 'image/jpeg' }))); o += p; } FT = L; }).catch(function () { FT = []; }).then(function () { isiFoto(); });
  function fotoProduk(p) { var m = /^foto\/(\d+)\.jpg$/.exec(p.foto || ''); if (m) return FT ? (FT[m[1]] ? '<img src="' + FT[m[1]] + '" alt="">' : 'Belum ada foto') : '<span data-f="' + m[1] + '" style="display:contents"></span>'; return /^https:\/\/\S+$/.test(p.foto || '') ? '<img src="' + e(p.foto) + '" alt="" loading="lazy">' : 'Belum ada foto'; }
  function tanda(p) { return p.tanda === 1 ? '<span class="ty">▲ Naik</span>' : p.tanda === -1 ? '<span class="tg">▼ Turun</span>' : ''; }

  // ---------- beranda ----------
  function kelompok() { var g = {}, u = []; D.produk.forEach(function (p) { if (!g[p.kelompok]) { g[p.kelompok] = []; u.push(p.kelompok); } g[p.kelompok].push(p); }); return u.map(function (k) { return { nama: k, isi: g[k] }; }); }
  function beranda() {
    var P = D.produk, naik = P.filter(function (p) { return p.tanda === 1; }).length, turun = P.filter(function (p) { return p.tanda === -1; }).length, kosong = P.filter(function (p) { return !p.modal; }).length;
    function u(w, a, b, s) { return '<a class="' + w + '" href="#/katalog" data-saring="' + s + '"><span class="kecil">' + a + '</span><b>' + b + '</b></a>'; }
    var kel = kelompok(), data, judul, ket;
    if (mgr()) { judul = 'Margin rata-rata per kelompok'; ket = 'Laba dibagi harga normal, hanya produk yang modalnya terisi';
      data = kel.map(function (k) { var a = k.isi.filter(function (p) { return p.modal; }); return { n: k.nama, v: a.length ? a.reduce(function (s, p) { return s + (p.harga - p.modal) / p.harga; }, 0) / a.length * 100 : 0 }; }).filter(function (x) { return x.v; }); }
    else { judul = 'Produk per kelompok'; ket = 'Jumlah produk di katalog'; data = kel.map(function (k) { return { n: k.nama, v: k.isi.length }; }); }
    data.sort(function (a, b) { return b.v - a.v; }); var mx = data.length ? data[0].v : 1;
    halaman({ menu: 'beranda', judul: 'Halo, ' + (saya.nama || PERAN[saya.peran]), sub: PERAN[saya.peran], kanan: '<span class="merek">' + logoKS() + '</span>',
      isi: '<div class="ubin">' + u('b', 'Produk', P.length, '') + u('y', 'Harga naik', naik, 'naik') + u('g', 'Harga turun', turun, 'turun') + (mgr() ? u(kosong ? 'r' : 'g', 'Modal kosong', kosong, 'modal') : u('kartu', 'Kelompok', kel.length, '')) + '</div>' +
        '<section class="kartu"><h2>' + judul + '</h2><p class="kecil" style="margin:2px 0 14px">' + ket + '</p><div class="batang">' + data.map(function (x) { return '<div><div class="kv"><span>' + e(x.n) + '</span><b>' + (mgr() ? persen(x.v) : x.v) + '</b></div><i style="--w:' + Math.max(1, x.v / mx * 100).toFixed(1) + '%"></i></div>'; }).join('') + '</div></section>' +
        '<p class="kecil">Omzet, laba, stok, dan order akan muncul di sini setelah fiturnya dipasang pada tahap berikutnya.</p>' });
    app.querySelectorAll('[data-saring]').forEach(function (a) { a.onclick = function () { K = { q: '', kel: 'Semua', saring: a.dataset.saring, tampil: 60 }; }; });
  }

  // ---------- katalog ----------
  function katalog() {
    var kel = ['Semua'].concat(kelompok().map(function (k) { return k.nama; })), S = [['', 'Semua harga'], ['naik', 'Naik'], ['turun', 'Turun']]; if (mgr()) S.push(['modal', 'Modal kosong']);
    halaman({ menu: 'katalog', judul: 'Katalog', sub: D.brand.filter(function (b) { return D.produk.some(function (p) { return p.brand === b.kode; }); }).map(function (b) { return b.nama; }).join(', '),
      bawah: '<label class="cari">' + ikon(I.cari, 20) + '<input id="q" type="search" autocomplete="off" aria-label="Cari nama atau kode" placeholder="Cari nama atau kode" value="' + e(K.q) + '"></label><div class="pil" id="kel">' + kel.map(function (k) { return '<button type="button" data-k="' + e(k) + '">' + e(k) + '</button>'; }).join('') + '</div>',
      isi: '<div style="display:flex;justify-content:space-between;align-items:center;gap:12px"><span id="jml" role="status"></span><select class="isi" id="saring" aria-label="Saring harga" style="width:auto;min-height:44px">' + S.map(function (s) { return '<option value="' + s[0] + '"' + (s[0] === K.saring ? ' selected' : '') + '>' + s[1] + '</option>'; }).join('') + '</select></div><div class="kisi" id="kisi"></div><button type="button" class="tbl dua" id="lagi">Tampilkan lebih banyak</button>' });
    function gambar() {
      var kata = K.q.toLowerCase().split(/\s+/).filter(Boolean);
      var L = D.produk.filter(function (p) { return (K.kel === 'Semua' || p.kelompok === K.kel) && (K.saring === '' || (K.saring === 'naik' ? p.tanda === 1 : K.saring === 'turun' ? p.tanda === -1 : !p.modal)) && kata.every(function (w) { return p.cari.indexOf(w) > -1; }); });
      $('#jml').textContent = L.length ? L.length + ' produk' : 'Produk tidak ditemukan. Coba kata lain atau pilih Semua.';
      $('#kisi').innerHTML = L.slice(0, K.tampil).map(function (p) { return '<a class="produk" href="#/produk/' + p.id + '"><span class="ft">' + fotoProduk(p) + '</span><span class="nm">' + e(p.nama) + '</span><span class="kecil">' + e(p.kode) + '</span><span class="hg">' + rp(p.harga) + '</span><span class="bw">' + tanda(p) + (mgr() && !p.modal ? '<span class="tr">Modal kosong</span>' : '') + '</span></a>'; }).join('');
      $('#lagi').hidden = L.length <= K.tampil; $('#lagi').style.display = L.length <= K.tampil ? 'none' : '';
      app.querySelectorAll('#kel button').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.k === K.kel); });
    }
    $('#q').oninput = function () { K.q = this.value; K.tampil = 60; gambar(); };
    $('#saring').onchange = function () { K.saring = this.value; K.tampil = 60; gambar(); };
    $('#kel').onclick = function (ev) { var b = ev.target.closest('button'); if (b) { K.kel = b.dataset.k; K.tampil = 60; gambar(); } };
    $('#lagi').onclick = function () { K.tampil += 60; gambar(); };
    gambar();
  }

  // ---------- detail ----------
  async function produk(id) {
    var p = D.produk.filter(function (x) { return x.id === Number(id); })[0]; if (!p) { location.hash = '#/katalog'; return; }
    var laba = p.modal ? p.harga - p.modal : null;
    function kv(a, b, t, w) { return '<div class="kv' + (t ? ' tebal' : '') + '"><span>' + a + '</span><span class="' + (w || '') + '">' + b + '</span></div>'; }
    halaman({ menu: 'katalog', kembali: 'katalog', judul: 'Detail produk', sub: p.kode,
      isi: '<div class="dua-kol"><div><div class="foto-besar">' + fotoProduk(p) + '</div><div><h2 style="font-size:20px;line-height:1.3">' + e(p.nama) + '</h2><p class="kecil" style="font-size:14px">' + e(p.kode) + ', ' + e(p.kategori) + '</p></div></div><div>' +
        '<section class="kartu" style="background:var(--sedang)">' + kv('Harga normal', rp(p.harga), 1) + kv('Grosir (diskon ' + persen(D.atur.diskon_grosir || 0) + ')', rp(grosir(p))) + (p.tanda ? kv('Perubahan terakhir', p.tanda === 1 ? '▲ Naik' : '▼ Turun') : '') + '</section>' +
        (mgr() ? '<section class="kartu">' + kv('Modal', p.modal ? rp(p.modal) : 'Belum diisi', 0, p.modal ? '' : 'tr') + (laba !== null ? kv('Laba per unit', rp(laba), 1, laba > 0 ? 'tg' : 'tr') + kv('Laba dari modal', persen(laba / p.modal * 100)) + kv('Laba bila grosir', rp(grosir(p) - p.modal)) : '') + '</section>' +
          '<section class="kartu"><h2 style="margin-bottom:12px">Ubah harga</h2><form id="fh"><label class="kol">Harga jual<input class="isi" name="harga" inputmode="numeric" required value="' + p.harga.toLocaleString('id-ID') + '"></label><label class="kol">Modal<input class="isi" name="modal" inputmode="decimal" placeholder="Belum diisi" value="' + (p.modal ? p.modal.toLocaleString('id-ID') : '') + '"></label><button class="tbl">Simpan harga</button></form></section><section class="kartu" id="rh"><h2>Riwayat harga</h2><p class="kecil">Memuat</p></section>' : '') + '</div></div>' });
    if (!mgr()) return;
    $('#fh').onsubmit = async function (ev) { ev.preventDefault(); var f = ev.target, h = Pricelist.angka(f.harga.value), m = Pricelist.angka(f.modal.value);
      if (!(h > 0)) return pesan('Harga jual harus angka lebih dari 0.', 1); if (m !== null && !(m > 0)) return pesan('Modal harus angka, atau kosongkan.', 1);
      if (m && m >= h && !f.dataset.yakin) { f.dataset.yakin = 1; return pesan('Modal lebih besar atau sama dengan harga jual. Tekan Simpan sekali lagi kalau memang benar.', 1); }
      var b = $('button', f); b.disabled = true;
      try { await rpc('ubah_harga', { p_id: p.id, p_harga: h, p_modal: m }); await muatData(); await produk(id); pesan('Harga tersimpan.'); } catch (x) { b.disabled = false; pesan(terjemah(x), 1); } };
    var r = await sb.from('riwayat_harga').select('*').eq('produk_id', p.id).order('waktu', { ascending: false }).limit(10), el = $('#rh'); if (!el) return;
    el.innerHTML = '<h2>Riwayat harga</h2>' + (r.error ? '<p class="tr">' + e(terjemah(r.error)) + '</p>' : r.data.length ? r.data.map(function (x) { return kv(tgl(x.waktu), rp(x.harga_lama) + ' → <b>' + rp(x.harga_baru) + '</b>'); }).join('') : '<p class="kecil">Belum ada perubahan sejak aplikasi dipasang.</p>');
  }

  // ---------- impor ----------
  var pustaka; function xlsx() { return pustaka || (pustaka = new Promise(function (ok, no) { var s = document.createElement('script'); s.src = 'js/xlsx.js'; s.onload = function () { ok(window.XLSX); }; s.onerror = function () { pustaka = null; no(new Error('Pembaca Excel gagal dimuat.')); }; document.head.appendChild(s); })); }
  async function impor() {
    var siap = null, br = D.brand.filter(function (b) { return b.kode !== 'KS'; });
    halaman({ menu: 'impor', judul: 'Impor harga', sub: 'Dari file Excel atau CSV', isi: '<div class="dua-kol"><div><section class="kartu"><form id="fi"><label class="kol">Brand<select class="isi" name="brand">' + br.map(function (b) { return '<option value="' + e(b.kode) + '">' + e(b.nama) + '</option>'; }).join('') + '</select></label><label class="kol">File pricelist<input class="isi" style="padding:10px 12px" type="file" name="file" accept=".xlsx,.csv" required></label><p class="kecil">Di Google Sheet: File, Download, Microsoft Excel (.xlsx). Yang dibaca: KODE, NAMA PRODUK, HARGA, dan HARGA MODAL. Modal kosong tidak menghapus modal lama.</p></form></section><div id="lama"></div></div><div id="hasil"></div></div>' });
    var f = $('#fi'), H = $('#hasil');
    async function periksa() {
      siap = null; var file = f.file.files[0]; if (!file) return; H.innerHTML = '<p class="kecil">Membaca ' + e(file.name) + '</p>';
      try { var rows;
        if (/\.csv$/i.test(file.name)) rows = Pricelist.csv(await file.text());
        else if (/\.xlsx$/i.test(file.name)) { var X = await xlsx(), wb = X.read(await file.arrayBuffer(), { cellStyles: false, cellHTML: false, cellFormula: false }); 
          var calon = wb.SheetNames.filter(function (n) { return /^pricelist/i.test(n); })[0] || wb.SheetNames[0]; rows = X.utils.sheet_to_json(wb.Sheets[calon], { header: 1, raw: true, blankrows: true, defval: '' }); }
        else throw new Error('Pakai file .xlsx atau .csv.');
        var b = Pricelist.baca(rows), lama = {}, brand = f.brand.value; D.produk.forEach(function (p) { if (p.brand === brand) lama[p.kode] = p; });
        var baru = [], ubah = [], ada = {}; b.baris.forEach(function (r) { ada[r.kode] = 1; var p = lama[r.kode]; if (!p) baru.push(r); else if (p.nama !== r.nama || p.harga !== r.harga || (r.modal && Math.abs(r.modal - (p.modal || 0)) > 0.011)) ubah.push([p, r]); });
        b.gagal.forEach(function (g) { var m = /\(([^()]*(?:\([^()]*\))?[^()]*)\)$/.exec(g.sebab); if (m) ada[m[1]] = 1; });
        var hilang = Object.keys(lama).filter(function (k) { return !ada[k]; }).length;
        siap = { brand: brand, file: file.name, rows: baru.concat(ubah.map(function (u) { return u[1]; })) };
        var daftar = ubah.slice(0, 30).map(function (u) { var h = u[0].harga !== u[1].harga; return '<div><span class="t"><b>' + e(u[1].nama) + '</b><span class="kecil">' + e(u[1].kode) + (h ? '' : u[0].nama !== u[1].nama ? ', nama berubah' : ', modal berubah') + '</span></span>' + (h ? '<span style="text-align:right"><span class="kecil">' + rp(u[0].harga) + '</span><br><b class="' + (u[1].harga > u[0].harga ? 'ty' : 'tg') + '">' + rp(u[1].harga) + '</b></span>' : '') + '</div>'; }).join('');
        H.innerHTML = '<div class="tiga"><div class="g"><b>' + baru.length + '</b>Baru</div><div class="b"><b>' + ubah.length + '</b>Berubah</div><div class="r"><b>' + b.gagal.length + '</b>Gagal</div></div>' +
          (hilang ? '<p class="kecil">' + hilang + ' produk di aplikasi tidak ada di file ini. Produk itu dibiarkan apa adanya.</p>' : '') + (daftar ? '<section><h2 style="margin-bottom:8px">Yang berubah</h2><div class="kartu baris">' + daftar + '</div>' + (ubah.length > 30 ? '<p class="kecil">dan ' + (ubah.length - 30) + ' lainnya</p>' : '') + '</section>' : '') +
          (b.gagal.length ? '<section><h2 style="margin-bottom:8px">Tidak diimpor</h2><div class="kartu baris">' + b.gagal.slice(0, 50).map(function (g) { return '<div><b>Baris ' + g.baris + '</b><span class="t kecil" style="text-align:right">' + e(g.sebab) + '</span></div>'; }).join('') + '</div></section>' : '') +
          (siap.rows.length ? '<button type="button" class="tbl" id="simpan">Simpan ' + siap.rows.length + ' produk</button>' : '<p>Tidak ada yang berubah. Harga di aplikasi sudah sama dengan file.</p>');
        if ($('#simpan')) $('#simpan').onclick = async function () { this.disabled = true; this.textContent = 'Menyimpan'; try { var h = await rpc('impor_produk', { p_brand: siap.brand, p_file: siap.file, p_rows: siap.rows }); await muatData(); await impor(); pesan(h.baru + ' produk baru, ' + h.berubah + ' berubah.'); } catch (x) { this.disabled = false; this.textContent = 'Coba simpan lagi'; pesan(terjemah(x), 1); } };
      } catch (x) { H.innerHTML = '<p class="galat">' + e(terjemah(x)) + '</p>'; }
    }
    f.file.onchange = periksa; f.brand.onchange = periksa; f.onsubmit = function (ev) { ev.preventDefault(); };
    var r = await sb.from('riwayat_impor').select('id,brand,file,baru,berubah,waktu,dibatalkan').order('id', { ascending: false }).limit(5), el = $('#lama'); if (!el || r.error || !r.data.length) return;
    el.innerHTML = '<section><h2 style="margin-bottom:8px">Riwayat impor</h2><div class="kartu baris">' + r.data.map(function (x, i) { return '<div><span class="t"><b>' + e(x.file) + '</b><span class="kecil">' + tgl(x.waktu) + ', ' + x.baru + ' baru, ' + x.berubah + ' berubah</span></span>' + (x.dibatalkan ? '<span class="cip">Dibatalkan</span>' : i === 0 ? '<button type="button" class="teks" id="batal">Batalkan</button>' : '') + '</div>'; }).join('') + '</div></section>';
    if ($('#batal')) $('#batal').onclick = async function () { if (!this.dataset.yakin) { this.dataset.yakin = 1; this.textContent = 'Yakin batalkan?'; return; } this.disabled = true; try { var h = await rpc('batalkan_impor'); await muatData(); await impor(); pesan(h.dikembalikan + ' produk dikembalikan' + (h.dilewati ? ', ' + h.dilewati + ' dilewati karena sudah diubah lagi.' : '.')); } catch (x) { this.disabled = false; pesan(terjemah(x), 1); } };
  }

  // ---------- pengguna ----------
  async function pengguna() {
    halaman({ menu: 'pengguna', judul: 'Pengguna', sub: 'Siapa yang boleh masuk dan perannya', isi: '<p class="kecil">Memuat</p>' });
    var r = await sb.from('pengguna').select('*').order('dibuat'); if (!/^#\/pengguna/.test(location.hash)) return;
    if (r.error) { $('main').innerHTML = '<p class="galat">' + e(terjemah(r.error)) + '</p>'; return; }
    var L = r.data.slice().sort(function (a, b) { return (a.peran ? 1 : 0) - (b.peran ? 1 : 0); });
    $('main').innerHTML = '<p>Orang baru membuka aplikasi ini dan menekan <b>Daftar akun baru</b>. Setelah itu namanya muncul di sini untuk Anda beri peran.</p><div class="dua-kol">' + [0, 1].map(function (s) { return '<div>' + L.filter(function (_, i) { return i % 2 === s; }).map(function (u) { return '<form class="kartu" data-id="' + u.id + '"><div style="display:flex;gap:10px;align-items:flex-start"><span class="t" style="flex:1;min-width:0;overflow-wrap:anywhere"><b>' + e(u.nama || 'Tanpa nama') + '</b><span class="kecil" style="display:block">' + e(u.email) + '</span></span><span class="cip ' + (u.aktif ? 'g">Aktif' : u.peran ? 'r">Nonaktif' : 'y">Menunggu') + '</span></div><label class="kol">Nama<input class="isi" name="nama" maxlength="80" value="' + e(u.nama) + '"></label><label class="kol">Peran<select class="isi" name="peran"><option value="">Pilih peran</option>' + Object.keys(PERAN).map(function (k) { return '<option value="' + k + '"' + (k === u.peran ? ' selected' : '') + '>' + PERAN[k] + '</option>'; }).join('') + '</select></label><div class="tombol"><button class="tbl" name="a" value="1">' + (u.aktif ? 'Simpan' : 'Aktifkan') + '</button>' + (u.aktif && u.id !== saya.id ? '<button class="tbl dua" name="a" value="0">Nonaktifkan</button>' : '') + '</div></form>'; }).join('') + '</div>'; }).join('') + '</div>';
    app.querySelectorAll('form[data-id]').forEach(function (f) { f.onsubmit = async function (ev) { ev.preventDefault(); var aktif = !ev.submitter || ev.submitter.value === '1'; if (aktif && !f.peran.value) return pesan('Pilih peran dulu.', 1);
      f.querySelectorAll('button').forEach(function (b) { b.disabled = true; });
      try { await rpc('atur_pengguna', { p_id: f.dataset.id, p_nama: f.nama.value, p_peran: f.peran.value || null, p_aktif: aktif }); pesan('Pengguna tersimpan.'); if (f.dataset.id === saya.id) return mulai(); await pengguna(); } catch (x) { f.querySelectorAll('button').forEach(function (b) { b.disabled = false; }); pesan(terjemah(x), 1); } }; });
  }

  // ---------- logo ----------
  function logo() {
    halaman({ menu: 'lainnya', kembali: 'lainnya', judul: 'Impor logo', sub: 'PNG, JPG, atau SVG, maksimal 500 KB', isi: '<div class="kisi" style="grid-template-columns:repeat(auto-fill,minmax(290px,1fr))">' + D.brand.map(function (b) { return '<form class="kartu" data-k="' + e(b.kode) + '"><div style="display:flex;gap:14px;align-items:center"><span class="wadah-logo">' + (b.logo ? '<img src="' + e(b.logo) + '" alt="Logo ' + e(b.nama) + '">' : e(b.nama)) + '</span><div><h2>' + e(b.nama) + '</h2><label class="kecil" style="display:flex;align-items:center;gap:8px;margin-top:6px"><input class="warna" type="color" name="warna" value="' + e(b.warna) + '">Warna brand</label></div></div><label class="kol">File logo<input class="isi" style="padding:10px 12px" type="file" name="file" accept="image/png,image/jpeg,image/svg+xml"></label><div class="tombol"><button class="tbl">Simpan</button>' + (b.logo ? '<button type="button" class="tbl dua" data-hapus>Hapus logo</button>' : '') + '</div></form>'; }).join('') + '</div><p class="kecil">Selama logo kosong, nama brand tampil sebagai teks.</p>' });
    app.querySelectorAll('form[data-k]').forEach(function (f) { var b = D.brand.filter(function (x) { return x.kode === f.dataset.k; })[0], isi = b.logo || '';
      f.file.onchange = function () { var x = f.file.files[0]; if (!x) return; if (!/^image\/(png|jpeg|svg\+xml)$/.test(x.type)) { f.file.value = ''; return pesan('Pakai file PNG, JPG, atau SVG.', 1); } if (x.size > 500 * 1024) { f.file.value = ''; return pesan('File logo lebih dari 500 KB. Kecilkan dulu.', 1); }
        var r = new FileReader(); r.onload = function () { isi = r.result; $('.wadah-logo', f).innerHTML = '<img alt="Pratinjau logo" src="' + e(isi) + '">'; }; r.readAsDataURL(x); };
      async function simpan() { try { await rpc('simpan_brand', { p_kode: b.kode, p_warna: f.warna.value, p_logo: isi }); await muatData(); logo(); pesan('Logo dan warna tersimpan.'); } catch (x) { pesan(terjemah(x), 1); } }
      f.onsubmit = function (ev) { ev.preventDefault(); simpan(); }; var h = $('[data-hapus]', f); if (h) h.onclick = function () { isi = ''; simpan(); }; });
  }
  function lainnya() {
    function m(h, ik, w, a, b) { return '<a href="#/' + h + '"><span class="' + w + '" style="width:40px;height:40px;border-radius:12px;display:flex;align-items:center;justify-content:center;flex:none">' + ikon(ik, 20) + '</span><span class="t"><b>' + a + '</b><span class="kecil">' + b + '</span></span>' + ikon(I.kanan, 18) + '</a>'; }
    halaman({ menu: 'lainnya', judul: 'Lainnya', isi: (mgr() ? '<div class="kartu baris">' + m('impor', I.impor, 'b', 'Impor harga', 'Perbarui harga dari Excel atau CSV') + m('pengguna', I.pengguna, 'g', 'Pengguna', 'Peran Manager, Salesman, Admin') + m('logo', I.logo, 'r', 'Impor logo', 'K&amp;S, KNS, MONZO') + '</div>' : '') +
      '<section class="kartu"><h2>Akun saya</h2><div class="kv"><span>Nama</span><span>' + e(saya.nama || '-') + '</span></div><div class="kv"><span>Email</span><span style="overflow-wrap:anywhere">' + e(saya.email) + '</span></div><div class="kv"><span>Peran</span><span>' + PERAN[saya.peran] + '</span></div><form id="fs" style="margin-top:12px"><label class="kol">Kata sandi baru<input class="isi" type="password" name="p" minlength="8" autocomplete="new-password" required placeholder="Minimal 8 karakter"></label><button class="tbl dua">Ganti kata sandi</button></form></section><button type="button" class="tbl dua" id="keluar">Keluar</button><p class="kecil">FAEYZA tahap 1: login, peran, katalog, dan harga.</p>' });
    $('#keluar').onclick = keluar;
    $('#fs').onsubmit = async function (ev) { ev.preventDefault(); var r = await sb.auth.updateUser({ password: ev.target.p.value }); if (r.error) return pesan(terjemah(r.error), 1); ev.target.reset(); pesan('Kata sandi diganti.'); };
  }

  // ---------- masuk ----------
  async function keluar() { await sb.auth.signOut({ scope: 'local' }); D = saya = null; K = { q: '', kel: 'Semua', saring: '', tampil: 60 }; history.replaceState(null, '', '#/beranda'); masuk(); }
  function masuk(daftar, galat) {
    document.title = 'FAEYZA';
    app.innerHTML = '<div class="masuk"><div><span id="lm"></span><div><h1>FAEYZA</h1><p>' + (daftar ? 'Buat akun. Manager akan memberi peran sebelum Anda bisa masuk.' : 'Katalog, stok, order, dan keuangan dalam satu tempat.') + '</p></div><form id="fm">' + (galat ? '<p class="galat" role="alert">' + e(galat) + '</p>' : '') + (daftar ? '<label class="kol">Nama<input class="isi" name="nama" autocomplete="name" maxlength="80" required></label>' : '') + '<label class="kol">Email<input class="isi" type="email" name="email" autocomplete="username" required placeholder="nama@perusahaan.com"></label><label class="kol">Kata sandi<input class="isi" type="password" name="sandi" ' + (daftar ? 'minlength="8" autocomplete="new-password"' : 'autocomplete="current-password"') + ' required></label><button class="tbl penuh">' + (daftar ? 'Daftar' : 'Masuk') + '</button></form><button type="button" class="teks" id="ganti">' + (daftar ? 'Sudah punya akun? Masuk' : 'Daftar akun baru') + '</button></div></div>';
    $('#ganti').onclick = function () { masuk(!daftar); };
    sb.rpc('brand_publik').then(function (r) { var l = $('#lm'); if (l && r.data && r.data.logo) l.innerHTML = '<span class="logo"><img style="max-width:140px;max-height:72px" src="' + e(r.data.logo) + '" alt="' + e(r.data.nama) + '"></span>'; });
    $('#fm').onsubmit = async function (ev) { ev.preventDefault(); var f = ev.target, b = $('button', f); b.disabled = true; var em = f.email.value.trim(), nama = daftar ? f.nama.value.trim() : '';
      try { var r = daftar ? await sb.auth.signUp({ email: em, password: f.sandi.value, options: { data: { nama: nama } } }) : await sb.auth.signInWithPassword({ email: em, password: f.sandi.value });
        if (r.error) throw r.error; if (!r.data.session) { masuk(false, 'Akun dibuat. Konfirmasi dulu lewat tautan di email Anda, lalu masuk.'); return; } await mulai(); }
      catch (x) { masuk(daftar, terjemah(x)); $('#fm').email.value = em; if (daftar) $('#fm').nama.value = nama; } };
  }
  function tunggu(email) {
    app.innerHTML = '<div class="masuk"><div><div><h1>FAEYZA</h1><p>Akun <b>' + e(email) + '</b> sudah terdaftar, tetapi belum aktif. Minta Manager memberi peran untuk akun ini.</p></div><button type="button" class="tbl" id="cek">Periksa lagi</button><button type="button" class="teks" id="keluar">Keluar</button></div></div>';
    $('#cek').onclick = mulai; $('#keluar').onclick = keluar;
  }
  async function mulai() {
    var no = ++urutMuat;
    try { var s = (await sb.auth.getSession()).data.session; if (!s) return masuk();
      var r = await sb.from('pengguna').select('*').eq('id', s.user.id).maybeSingle(); if (r.error) throw r.error;
      if (!r.data || !r.data.aktif || !r.data.peran) { saya = D = null; return tunggu(s.user.email); }
      saya = r.data; await muatData(); if (no === urutMuat) rute();
    } catch (x) { app.innerHTML = '<div class="masuk"><div><h1>FAEYZA</h1><p class="galat" role="alert">' + e(terjemah(x)) + '</p><button type="button" class="tbl" id="ulang">Coba lagi</button><button type="button" class="teks" id="keluar">Keluar</button></div></div>'; $('#ulang').onclick = mulai; $('#keluar').onclick = keluar; }
  }
  var posisi = 0, dari = '';
  function rute() {
    if (!D || !saya) return; var h = location.hash.replace(/^#\//, '').split('/'), a = h[0];
    if (dari === 'katalog') posisi = simpanY; var R = { beranda: beranda, katalog: katalog, produk: function () { return produk(h[1]); }, lainnya: lainnya };
    if (mgr()) { R.impor = impor; R.pengguna = pengguna; R.logo = logo; }
    var asal = dari; dari = R[a] ? a : 'beranda';
    Promise.resolve((R[a] || beranda)()).catch(function (x) { pesan(terjemah(x), 1); });
    window.scrollTo(0, a === 'katalog' && asal === 'produk' ? posisi : 0);
  }
  var simpanY = 0; window.addEventListener('scroll', function () { if (dari === 'katalog' && /^#\/katalog/.test(location.hash)) simpanY = window.scrollY; }, { passive: true });
  window.addEventListener('hashchange', rute);

  if (!C.url || !C.kunci) { app.innerHTML = '<div class="masuk"><div><h1>FAEYZA</h1><p>Aplikasi belum dihubungkan ke database. Isi url dan kunci di file js/config.js.</p></div></div>'; return; }
  var rahasia = /^sb_secret_/.test(C.kunci); try { rahasia = rahasia || JSON.parse(atob(C.kunci.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).role === 'service_role'; } catch (x) { }
  if (rahasia) { app.innerHTML = '<div class="masuk"><div><h1>FAEYZA</h1><p class="galat">Kunci di js/config.js adalah kunci rahasia. Ganti dengan kunci anon atau publishable, lalu buat ulang kunci rahasia itu di Supabase karena sudah terbuka.</p></div></div>'; return; }
  sb = window.supabase.createClient(C.url.replace(/\/+$/, ''), C.kunci, { auth: { storageKey: 'faeyza-sesi' } });
  sb.auth.onAuthStateChange(function (ev) { if (ev === 'SIGNED_OUT' && saya) { D = saya = null; masuk(false, 'Sesi berakhir. Silakan masuk lagi.'); } });
  mulai();
})();
