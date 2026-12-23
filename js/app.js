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
  var I = { beranda: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z', katalog: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z', impor: 'M12 4v11M7 11l5 5 5-5M5 20h14', pengguna: 'M12 4a4 4 0 100 8 4 4 0 000-8zM4 21c0-4 4-6 8-6s8 2 8 6', lainnya: 'M4 7h16M4 12h16M4 17h16', kembali: 'M15 5l-7 7 7 7', cari: 'M11 4a7 7 0 100 14 7 7 0 000-14zM16 16l4 4', kanan: 'M9 5l7 7-7 7', stok: 'M12 3l8 4.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9', gudang: 'M3 20V9l9-5 9 5v11M8 20v-7h8v7', logo: 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4' };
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
  async function semua(tabel, kol, urut, saring) {
    var out = [], n = 0; for (;;) { var q = sb.from(tabel).select(kol); if (saring) q = saring(q); urut.split(',').forEach(function (k) { q = q.order(k); }); var r = await q.range(n, n + 999); if (r.error) throw r.error; out = out.concat(r.data); if (r.data.length < 1000) return out; n += 1000; }
  }
  async function muatData() {
    var h = await Promise.all([semua('produk', 'id,brand,kode,nama,kategori,kelompok,harga,tanda,foto,urut,diubah', 'id'), semua('brand', '*', 'urut'), semua('pengaturan', '*', 'kunci'), mgr() ? semua('produk_modal', '*', 'produk_id') : []]);
    var m = {}; h[3].forEach(function (x) { m[x.produk_id] = Number(x.modal); });
    h[0].forEach(function (p) { p.harga = Number(p.harga); p.modal = m[p.id] || null; p.cari = (p.nama + ' ' + p.kode + ' ' + p.kategori).toLowerCase(); });
    h[0].sort(function (a, b) { return a.brand < b.brand ? -1 : a.brand > b.brand ? 1 : a.urut - b.urut; });
    D = { produk: h[0], brand: h[1], atur: {} }; h[2].forEach(function (x) { D.atur[x.kunci] = Number(x.nilai); });
    await muatStok();
  }
  function grosir(p) { return Math.round(p.harga * (100 - (D.atur.diskon_grosir || 0)) / 100); }
  function logoKS() { var b = D && D.brand.filter(function (x) { return x.kode === 'KS'; })[0]; return b && b.logo ? '<span class="logo"><img src="' + e(b.logo) + '" alt="K&amp;S"></span>' : ''; }

  // ---------- kerangka ----------
  function halaman(o) {
    var menu = [['beranda', 'Beranda'], ['katalog', 'Katalog'], ['stok', 'Stok']]; if (mgr()) menu.push(['impor', 'Impor harga'], ['gudang', 'Gudang', 1], ['pengguna', 'Pengguna', 1]); menu.push(['lainnya', 'Lainnya']);
    var hp = o.menu === 'gudang' || o.menu === 'pengguna' ? 'lainnya' : o.menu;
    app.innerHTML = '<div class="rangka"><header class="kepala"><div class="atas">' + (o.kembali ? '<a class="kembali" aria-label="Kembali" href="#/' + o.kembali + '">' + ikon(I.kembali) + '</a>' : '') +
      '<div><h1>' + e(o.judul) + '</h1>' + (o.sub ? '<div class="kecil">' + e(o.sub) + '</div>' : '') + '</div>' + (o.kanan || '') + '</div>' + (o.bawah || '') + '</header><main>' + o.isi + '</main>' +
      '<nav aria-label="Menu utama"><div class="merek">' + logoKS() + '<span>FAEYZA</span></div>' + menu.map(function (m) { return '<a href="#/' + m[0] + '" class="' + (m[2] ? 'lebar' : '') + (m[0] === hp ? ' hp' : '') + '"' + (m[0] === o.menu ? ' aria-current="page"' : '') + '>' + ikon(I[m[0]]) + m[1] + '</a>'; }).join('') + '</nav></div>';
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
    var kel = kelompok(), data, judul, ket, tipis = P.filter(function (p) { return menipis(p); }).length, belum = P.filter(function (p) { return !D.st[p.id]; }).length;
    if (mgr()) { judul = 'Margin rata-rata per kelompok'; ket = 'Laba dibagi harga normal, hanya produk yang modalnya terisi';
      data = kel.map(function (k) { var a = k.isi.filter(function (p) { return p.modal; }); return { n: k.nama, v: a.length ? a.reduce(function (s, p) { return s + (p.harga - p.modal) / p.harga; }, 0) / a.length * 100 : 0 }; }).filter(function (x) { return x.v; }); }
    else { judul = 'Produk per kelompok'; ket = 'Jumlah produk di katalog'; data = kel.map(function (k) { return { n: k.nama, v: k.isi.length }; }); }
    data.sort(function (a, b) { return b.v - a.v; }); var mx = data.length ? data[0].v : 1;
    halaman({ menu: 'beranda', judul: 'Halo, ' + (saya.nama || PERAN[saya.peran]), sub: PERAN[saya.peran], kanan: '<span class="merek">' + logoKS() + '</span>',
      isi: '<div class="ubin">' + u('b', 'Produk', P.length, '') + '<a class="' + (tipis ? 'r' : 'g') + '" href="#/stok" data-stok="menipis"><span class="kecil">Stok menipis</span><b>' + tipis + '</b></a>' + u('y', 'Harga naik', naik, 'naik') + u('g', 'Harga turun', turun, 'turun') + (mgr() ? u(kosong ? 'r' : 'g', 'Modal kosong', kosong, 'modal') + '<a class="kartu" href="#/stok" data-stok="kosong"><span class="kecil">Stok belum diisi</span><b>' + belum + '</b></a>' : '') + '</div>' +
        (D.tunda.length ? '<section><h2 style="margin-bottom:8px">Perlu diproses</h2><div class="kartu baris">' + D.tunda.slice(0, 5).map(barisTunda).join('') + '</div></section>' : '') +
        '<section class="kartu"><h2>' + judul + '</h2><p class="kecil" style="margin:2px 0 14px">' + ket + '</p><div class="batang">' + data.map(function (x) { return '<div><div class="kv"><span>' + e(x.n) + '</span><b>' + (mgr() ? persen(x.v) : x.v) + '</b></div><i style="--w:' + Math.max(1, x.v / mx * 100).toFixed(1) + '%"></i></div>'; }).join('') + '</div></section>' +
        '<p class="kecil">Omzet, laba, dan order akan muncul di sini setelah fiturnya dipasang pada tahap berikutnya.</p>' });
    app.querySelectorAll('[data-saring]').forEach(function (a) { a.onclick = function () { K = { q: '', kel: 'Semua', saring: a.dataset.saring, tampil: 60 }; }; });
    app.querySelectorAll('[data-stok]').forEach(function (a) { a.onclick = function () { KS = { q: '', g: 0, saring: a.dataset.stok, tampil: 60 }; }; });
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
      $('#kisi').innerHTML = L.slice(0, K.tampil).map(function (p) { return '<a class="produk" href="#/produk/' + p.id + '"><span class="ft">' + fotoProduk(p) + '</span><span class="nm">' + e(p.nama) + '</span><span class="kecil">' + e(p.kode) + '</span><span class="hg">' + rp(p.harga) + '</span><span class="bw">' + (D.st[p.id] ? '<span class="' + (statusStok(p)[1] === 'tg' ? '' : statusStok(p)[1]) + '">' + (jml(p) ? 'Stok ' + jml(p).toLocaleString('id-ID') : 'Habis') + '</span>' : '') + tanda(p) + (mgr() && !p.modal ? '<span class="tr">Modal kosong</span>' : '') + '</span></a>'; }).join('');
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
        '<section class="kartu" style="background:var(--sedang)">' + kv('Harga normal', rp(p.harga), 1) + kv('Grosir (diskon ' + persen(D.atur.diskon_grosir || 0) + ')', rp(grosir(p))) + (p.tanda ? kv('Perubahan terakhir', p.tanda === 1 ? '▲ Naik' : '▼ Turun') : '') + '</section><section class="kartu"><h2 style="margin-bottom:4px">Stok per gudang</h2>' + D.gudang.filter(function (g) { return g.aktif; }).map(function (g) { var x = (D.st[p.id] || {})[g.id], s = statusStok(p, g.id), t = D.tugas.some(function (y) { return y.id === g.id; }); return '<div class="sg"><span class="t"><b>' + e(g.nama) + '</b><span class="kecil ' + s[1] + '">' + s[0] + (!t && x && x.minimum ? ', minimum ' + x.minimum : '') + '</span></span>' + (t ? '<label class="kecil">Minimum <input class="isi" data-min="' + g.id + '" inputmode="numeric" value="' + (x ? x.minimum : 0) + '"></label>' : '') + '<b style="font-size:18px;min-width:44px;text-align:right">' + jml(p, g.id).toLocaleString('id-ID') + '</b></div>'; }).join('') + '</section>' +
        (mgr() ? '<section class="kartu">' + kv('Modal', p.modal ? rp(p.modal) : 'Belum diisi', 0, p.modal ? '' : 'tr') + (laba !== null ? kv('Laba per unit', rp(laba), 1, laba > 0 ? 'tg' : 'tr') + kv('Laba dari modal', persen(laba / p.modal * 100)) + kv('Laba bila grosir', rp(grosir(p) - p.modal)) : '') + '</section>' +
          '<section class="kartu"><h2 style="margin-bottom:12px">Ubah harga</h2><form id="fh"><label class="kol">Harga jual<input class="isi" name="harga" inputmode="numeric" required value="' + p.harga.toLocaleString('id-ID') + '"></label><label class="kol">Modal<input class="isi" name="modal" inputmode="decimal" placeholder="Belum diisi" value="' + (p.modal ? p.modal.toLocaleString('id-ID') : '') + '"></label><button class="tbl">Simpan harga</button></form></section><section class="kartu" id="rh"><h2>Riwayat harga</h2><p class="kecil">Memuat</p></section>' : '') + '</div></div>' });
    app.querySelectorAll('[data-min]').forEach(function (x) { x.onchange = async function () { var n = x.value.trim(); if (!/^\d{1,7}$/.test(n)) return pesan('Stok minimum harus angka 0 atau lebih.', 1); try { await rpc('atur_minimum', { p_produk: p.id, p_gudang: Number(x.dataset.min), p_minimum: Number(n) }); await muatStok(); pesan('Stok minimum tersimpan.'); if (location.hash === '#/produk/' + id) await produk(id); } catch (z) { pesan(terjemah(z), 1); } }; });
    if (saya.peran !== 'salesman') sb.from('stok_gerak').select('*').eq('produk_id', p.id).order('id', { ascending: false }).limit(10).then(function (r) { var k = $('.dua-kol>:last-child'); if (r.error || !r.data.length || !k || location.hash !== '#/produk/' + id) return; k.insertAdjacentHTML('beforeend', '<section class="kartu"><h2 style="margin-bottom:4px">Pergerakan stok</h2><div class="baris" style="padding:0">' + r.data.map(function (x) { return '<a href="#/dokumen/' + x.dokumen_id + '"><span class="t"><b>' + e(x.keterangan) + '</b><span class="kecil">' + e(gd(x.gudang_id).nama) + ', ' + tgl(x.waktu) + ', ' + e(x.oleh_nama) + '</span></span><span style="text-align:right"><b class="' + (x.jumlah > 0 ? 'tg' : 'tr') + '">' + (x.jumlah > 0 ? '+' : '') + x.jumlah + '</b><br><span class="kecil">sisa ' + x.sisa + '</span></span></a>'; }).join('') + '</div></section>'); });
    if (!mgr()) return;
    $('#fh').onsubmit = async function (ev) { ev.preventDefault(); var f = ev.target, h = Pricelist.angka(f.harga.value), m = Pricelist.angka(f.modal.value);
      if (!(h > 0)) return pesan('Harga jual harus angka lebih dari 0.', 1); if (m !== null && !(m > 0)) return pesan('Modal harus angka, atau kosongkan.', 1);
      if (m && m >= h && !f.dataset.yakin) { f.dataset.yakin = 1; return pesan('Modal lebih besar atau sama dengan harga jual. Tekan Simpan sekali lagi kalau memang benar.', 1); }
      var b = $('button', f); b.disabled = true;
      try { await rpc('ubah_harga', { p_id: p.id, p_harga: h, p_modal: m }); await muatData(); await produk(id); pesan('Harga tersimpan.'); } catch (x) { b.disabled = false; pesan(terjemah(x), 1); } };
    var r = await sb.from('riwayat_harga').select('*').eq('produk_id', p.id).order('waktu', { ascending: false }).limit(10), el = $('#rh'); if (!el) return;
    el.innerHTML = '<h2>Riwayat harga</h2>' + (r.error ? '<p class="tr">' + e(terjemah(r.error)) + '</p>' : r.data.length ? r.data.map(function (x) { return kv(tgl(x.waktu), rp(x.harga_lama) + ' → <b>' + rp(x.harga_baru) + '</b>'); }).join('') : '<p class="kecil">Belum ada perubahan sejak aplikasi dipasang.</p>');
  }

  // ---------- stok: data ----------
  var KS = { q: '', g: 0, saring: '', tampil: 60 }, F = {}, JD = { masuk: 'Stok masuk', transfer: 'Transfer', opname: 'Stok opname', impor: 'Impor stok' };
  var ST = { selesai: ['Selesai', 'g'], dikirim: ['Dalam kiriman', 'b'], menunggu: ['Menunggu persetujuan', 'y'], ditolak: ['Ditolak', 'r'], batal: ['Batal', 'r'] };
  var JG = { utama: 'Gudang utama', toko: 'Toko', transit: 'Transit', titipan: 'Titipan' };
  async function muatStok() {
    var kerja = saya.peran !== 'salesman';
    var h = await Promise.all([semua('gudang', '*', 'id'), semua('stok', '*', 'produk_id,gudang_id'), saya.peran === 'admin' ? sb.from('gudang_admin').select('gudang_id').eq('pengguna_id', saya.id) : { data: [] }, kerja ? sb.from('dokumen_stok').select('*').in('status', ['dikirim', 'menunggu']).order('id', { ascending: false }).limit(50) : { data: [] }]);
    if (h[2].error) throw h[2].error; if (h[3].error) throw h[3].error;
    D.gudang = h[0]; D.st = {}; h[1].forEach(function (x) { (D.st[x.produk_id] = D.st[x.produk_id] || {})[x.gudang_id] = x; });
    var t = h[2].data.map(function (x) { return x.gudang_id; }); D.tugas = h[0].filter(function (g) { return g.aktif && (mgr() || t.indexOf(g.id) > -1); });
    D.tunda = h[3].data.filter(function (d) { return d.status === 'menunggu' ? mgr() : D.tugas.some(function (g) { return g.id === d.tujuan_id || g.id === d.gudang_id; }); });
  }
  function gd(id) { return D.gudang.filter(function (g) { return g.id === Number(id); })[0] || { nama: '?' }; }
  function pr(id) { return D.produk.filter(function (p) { return p.id === Number(id); })[0]; }
  function jml(p, g) { var s = D.st[p.id]; if (!s) return 0; return g ? (s[g] ? s[g].jumlah : 0) : Object.keys(s).reduce(function (n, k) { return n + s[k].jumlah; }, 0); }
  function menipis(p, g) { var s = D.st[p.id]; return !!s && Object.keys(s).some(function (k) { return (!g || Number(k) === Number(g)) && s[k].jumlah < s[k].minimum; }); }
  function statusStok(p, g) { var n = jml(p, g); return !D.st[p.id] || (g && !D.st[p.id][g]) ? ['Belum diisi', ''] : n === 0 ? ['Habis', 'tr'] : menipis(p, g) ? ['Menipis', 'ty'] : ['Aman', 'tg']; }
  function uuid() { return crypto.randomUUID ? crypto.randomUUID() : '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, function (c) { return (c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> c / 4).toString(16); }); }
  function opsi(L, pilih) { return L.map(function (g) { return '<option value="' + g.id + '"' + (g.id === Number(pilih) ? ' selected' : '') + '>' + e(g.nama) + '</option>'; }).join(''); }
  function barisTunda(d) { var s = ST[d.status]; return '<a href="#/dokumen/' + d.id + '"><span class="t"><b>' + JD[d.jenis] + ' ' + e(d.nomor) + '</b><span class="kecil">' + e(gd(d.gudang_id).nama) + (d.tujuan_id ? ' ke ' + e(gd(d.tujuan_id).nama) : '') + ', ' + tgl(d.waktu) + '</span></span><span class="cip ' + s[1] + '">' + s[0] + '</span></a>'; }

  // ---------- stok: daftar ----------
  async function stok() {
    await muatStok(); if (!/^#\/stok$/.test(location.hash)) return;
    var aktif = D.gudang.filter(function (g) { return g.aktif; }), kerja = D.tugas.length > 0;
    halaman({ menu: 'stok', judul: 'Stok', sub: aktif.length + ' gudang aktif',
      bawah: '<label class="cari">' + ikon(I.cari, 20) + '<input id="q" type="search" autocomplete="off" aria-label="Cari nama atau kode" placeholder="Cari nama atau kode" value="' + e(KS.q) + '"></label><div class="pil" id="gd">' + [{ id: 0, nama: 'Semua gudang' }].concat(aktif).map(function (g) { return '<button type="button" data-g="' + g.id + '">' + e(g.nama) + '</button>'; }).join('') + '</div>',
      isi: (kerja ? '<div class="aksi"><a class="g" href="#/stok-masuk">Stok masuk</a><a class="b" href="#/transfer">Transfer</a><a class="y" href="#/opname">Opname</a><a class="sedang" href="#/impor-stok">Impor stok</a></div>' : saya.peran === 'admin' ? '<p class="galat">Anda belum ditugaskan di gudang mana pun. Minta Manager mengaturnya di menu Gudang.</p>' : '') +
        (D.tunda.length ? '<section><h2 style="margin-bottom:8px">Perlu diproses</h2><div class="kartu baris">' + D.tunda.map(barisTunda).join('') + '</div></section>' : '') +
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:12px"><span id="jml" role="status"></span><select class="isi" id="saring" aria-label="Saring stok" style="width:auto;min-height:44px">' + [['', 'Semua produk'], ['ada', 'Ada stok'], ['menipis', 'Menipis'], ['habis', 'Habis'], ['kosong', 'Belum diisi']].map(function (s) { return '<option value="' + s[0] + '"' + (s[0] === KS.saring ? ' selected' : '') + '>' + s[1] + '</option>'; }).join('') + '</select></div><div class="kartu baris" id="ls"></div><button type="button" class="tbl dua" id="lagi">Tampilkan lebih banyak</button>' + (saya.peran !== 'salesman' ? '<a class="tbl dua" href="#/dokumen">Riwayat dokumen stok</a>' : '') });
    function gambar() {
      var kata = KS.q.toLowerCase().split(/\s+/).filter(Boolean), g = KS.g;
      var L = D.produk.filter(function (p) { if (!kata.every(function (w) { return p.cari.indexOf(w) > -1; })) return false; var s = statusStok(p, g)[0]; return KS.saring === '' || (KS.saring === 'ada' ? jml(p, g) > 0 : KS.saring === 'menipis' ? menipis(p, g) : KS.saring === 'habis' ? s === 'Habis' : s === 'Belum diisi'); });
      $('#jml').textContent = L.length ? L.length + ' produk, ' + L.reduce(function (n, p) { return n + jml(p, g); }, 0).toLocaleString('id-ID') + ' unit' : 'Tidak ada produk yang cocok.';
      $('#ls').style.display = L.length ? '' : 'none';
      $('#ls').innerHTML = L.slice(0, KS.tampil).map(function (p) { var s = statusStok(p, g); return '<a href="#/produk/' + p.id + '"><span class="t"><b>' + e(p.nama) + '</b><span class="kecil">' + e(p.kode) + (g ? '' : D.st[p.id] ? ', ' + aktif.map(function (x) { return e(x.nama) + ' ' + jml(p, x.id); }).join(', ') : '') + '</span></span><span style="text-align:right;flex:none"><b style="font-size:17px;font-weight:700">' + jml(p, g).toLocaleString('id-ID') + '</b><br><span class="kecil ' + s[1] + '" style="font-weight:600">' + s[0] + '</span></span></a>'; }).join('');
      $('#lagi').style.display = L.length <= KS.tampil ? 'none' : '';
      app.querySelectorAll('#gd button').forEach(function (b) { b.setAttribute('aria-pressed', Number(b.dataset.g) === g); });
    }
    $('#q').oninput = function () { KS.q = this.value; KS.tampil = 60; gambar(); };
    $('#saring').onchange = function () { KS.saring = this.value; KS.tampil = 60; gambar(); };
    $('#gd').onclick = function (ev) { var b = ev.target.closest('button'); if (b) { KS.g = Number(b.dataset.g); KS.tampil = 60; gambar(); } };
    $('#lagi').onclick = function () { KS.tampil += 60; gambar(); };
    gambar();
  }

  // ---------- stok masuk, transfer, opname ----------
  async function formStok(j) {
    var H = '#/' + (j === 'masuk' ? 'stok-masuk' : j); await muatStok(); if (location.hash !== H) return;
    if (!D.tugas.length) { location.hash = '#/stok'; return; }
    var f = F[j] = F[j] || { g: D.tugas[0].id, ke: 0, baris: [], catatan: '', kunci: uuid() };
    if (!D.tugas.some(function (g) { return g.id === f.g; })) f.g = D.tugas[0].id;
    var tuju = D.gudang.filter(function (g) { return g.aktif; });
    if (j === 'transfer' && (!f.ke || f.ke === f.g)) f.ke = (tuju.filter(function (g) { return g.id !== f.g; })[0] || { id: 0 }).id;
    var ket = { masuk: 'Barang datang tanpa PO', transfer: 'Pindahkan barang antar gudang', opname: 'Cocokkan hitungan fisik dengan sistem' }[j];
    halaman({ menu: 'stok', kembali: 'stok', judul: JD[j], sub: ket,
      isi: '<div class="dua-kol"><div><section class="kartu" style="background:var(--' + (j === 'transfer' ? 'biru0' : j === 'opname' ? 'oker0' : 'hijau0') + ')"><div style="display:grid;gap:12px"><label class="kol">' + (j === 'transfer' ? 'Dari gudang' : j === 'opname' ? 'Gudang yang dihitung' : 'Masuk ke gudang') + '<select class="isi" id="g">' + opsi(D.tugas, f.g) + '</select></label>' + (j === 'transfer' ? '<label class="kol">Ke gudang<select class="isi" id="ke">' + opsi(tuju, f.ke) + '</select></label>' : '') + '</div></section>' +
        '<section class="kartu"><label class="kol">Tambah barang<input class="isi" id="tambah" type="search" autocomplete="off" placeholder="Ketik nama atau kode"></label><div class="baris" style="padding:0" id="usul"></div></section></div>' +
        '<div><section class="kartu" id="isian"></section><label class="kol">' + (j === 'masuk' ? 'Alasan atau sumber barang' : 'Catatan') + '<input class="isi" id="cat" maxlength="300" value="' + e(f.catatan) + '" placeholder="' + (j === 'masuk' ? 'Contoh: retur customer' : 'Boleh dikosongkan') + '"></label><div class="total"><span id="tk"></span><b id="tn"></b></div><button type="button" class="tbl" id="kirim">' + (j === 'masuk' ? 'Simpan stok masuk' : j === 'transfer' ? 'Kirim barang' : mgr() ? 'Simpan koreksi' : 'Ajukan koreksi') + '</button><p class="kecil">' + (j === 'transfer' ? 'Stok gudang asal berkurang sekarang. Stok gudang tujuan bertambah setelah barang ditandai diterima.' : j === 'opname' ? (mgr() ? 'Selisih langsung menjadi koreksi stok.' : 'Selisih menjadi koreksi stok setelah disetujui Manager.') : 'Stok langsung bertambah setelah disimpan.') + '</p></div></div>' });
    function hitung() {
      var n = f.baris.length; if (j === 'opname') { $('#tk').textContent = 'Barang yang selisih'; $('#tn').textContent = f.baris.filter(function (b) { return b.q !== '' && b.q !== jml(pr(b.id), f.g); }).length + ' dari ' + n; }
      else { $('#tk').textContent = n + ' barang'; $('#tn').textContent = f.baris.reduce(function (s, b) { return s + (b.q || 0); }, 0).toLocaleString('id-ID') + ' unit'; }
    }
    function info(b) { var a = jml(pr(b.id), f.g), q = b.q;
      if (j === 'opname') { var x = q - a; return q === '' ? 'Di sistem ' + a : x === 0 ? '<span class="tg">Cocok dengan sistem</span>' : '<span class="tr">Di sistem ' + a + ', selisih ' + (x > 0 ? '+' : '') + x + '</span>'; }
      if (j === 'transfer') return q > a ? '<span class="tr">Hanya tersedia ' + a + '</span>' : 'Tersedia ' + a + ', sisa ' + (a - (q || 0));
      return 'Stok ' + a + ' menjadi <b>' + (a + (q || 0)) + '</b>'; }
    function gambar() {
      $('#isian').innerHTML = f.baris.length ? '<div class="baris" style="padding:0">' + f.baris.map(function (b, i) { var p = pr(b.id); return '<div style="flex-wrap:wrap" data-i="' + i + '"><span class="t" style="flex-basis:100%"><b>' + e(p.nama) + '</b><span class="kecil">' + e(p.kode) + '</span></span><span class="jl"><button type="button" data-d="-1" aria-label="Kurangi ' + e(p.kode) + '">−</button><input inputmode="numeric" aria-label="Jumlah ' + e(p.kode) + '" value="' + b.q + '"><button type="button" data-d="1" aria-label="Tambah ' + e(p.kode) + '">+</button></span><span class="kecil inf" style="flex:1">' + info(b) + '</span><button type="button" class="teks tr" data-h aria-label="Hapus ' + e(p.kode) + '">Hapus</button></div>'; }).join('') + '</div>' : '<p class="kecil">Belum ada barang. Cari lalu ketuk barang di kotak Tambah barang.</p>'; hitung();
    }
    function ubah(el, b, q) { b.q = q; $('input', el).value = q; $('.inf', el).innerHTML = info(b); hitung(); }
    $('#isian').onclick = function (ev) { var t = ev.target.closest('button'); if (!t) return; var el = t.closest('[data-i]'), b = f.baris[el.dataset.i]; if ('h' in t.dataset) { f.baris.splice(el.dataset.i, 1); return gambar(); } ubah(el, b, Math.max(j === 'opname' ? 0 : 1, (b.q || 0) + Number(t.dataset.d))); };
    $('#isian').oninput = function (ev) { var el = ev.target.closest('[data-i]'), b = f.baris[el.dataset.i], v = ev.target.value.replace(/\D/g, '').slice(0, 7); ubah(el, b, v === '' ? '' : Number(v)); };
    var T = $('#tambah'), U = $('#usul');
    function usul() { var k = T.value.toLowerCase().split(/\s+/).filter(Boolean); if (!k.length) { U.innerHTML = ''; return; }
      var L = D.produk.filter(function (p) { return k.every(function (w) { return p.cari.indexOf(w) > -1; }) && !f.baris.some(function (b) { return b.id === p.id; }); }); L.sort(function (a, b) { return (b.kode.toLowerCase() === T.value.trim().toLowerCase()) - (a.kode.toLowerCase() === T.value.trim().toLowerCase()); });
      U.innerHTML = L.length ? L.slice(0, 8).map(function (p) { return '<button type="button" class="pilih" data-p="' + p.id + '"><span class="t"><b>' + e(p.nama) + '</b><span class="kecil">' + e(p.kode) + ', stok ' + jml(p, f.g) + '</span></span><span style="color:var(--tua);font-weight:700">Tambah</span></button>'; }).join('') + (L.length > 8 ? '<p class="kecil">' + (L.length - 8) + ' lainnya. Ketik lebih lengkap.</p>' : '') : '<p class="kecil">Tidak ditemukan, atau sudah ada di daftar.</p>'; }
    T.oninput = usul; U.onclick = function (ev) { var b = ev.target.closest('[data-p]'); if (!b) return; f.baris.push({ id: Number(b.dataset.p), q: j === 'opname' ? '' : 1 }); T.value = ''; usul(); gambar(); T.focus(); };
    $('#g').onchange = function () { f.g = Number(this.value); if (j === 'transfer' && f.ke === f.g) { f.ke = (tuju.filter(function (g) { return g.id !== f.g; })[0] || { id: 0 }).id; $('#ke').value = f.ke; } gambar(); };
    if ($('#ke')) $('#ke').onchange = function () { f.ke = Number(this.value); };
    $('#cat').oninput = function () { f.catatan = this.value; };
    $('#kirim').onclick = async function () {
      if (!f.baris.length) return pesan('Tambahkan minimal satu barang.', 1);
      var x = f.baris.filter(function (b) { return b.q === '' || (j !== 'opname' && b.q < 1); })[0]; if (x) return pesan('Isi jumlah untuk ' + pr(x.id).kode + '.', 1);
      if (j === 'transfer') { if (!f.ke || f.ke === f.g) return pesan('Pilih gudang tujuan yang berbeda.', 1); var k = f.baris.filter(function (b) { return b.q > jml(pr(b.id), f.g); })[0]; if (k) return pesan('Stok ' + pr(k.id).kode + ' tidak cukup.', 1); }
      var B = this; B.disabled = true; var r = f.baris.map(function (b) { return { produk_id: b.id, jumlah: b.q }; });
      try { var id = j === 'masuk' ? await rpc('stok_masuk', { p_gudang: f.g, p_catatan: f.catatan, p_baris: r, p_kunci: f.kunci }) : j === 'transfer' ? await rpc('kirim_transfer', { p_dari: f.g, p_ke: f.ke, p_catatan: f.catatan, p_baris: r, p_kunci: f.kunci }) : await rpc('ajukan_opname', { p_gudang: f.g, p_catatan: f.catatan, p_baris: r, p_kunci: f.kunci });
        delete F[j]; pesan(JD[j] + ' tersimpan.'); location.replace('#/dokumen/' + id);
      } catch (z) { B.disabled = false; if (z.code) f.kunci = uuid(); pesan(z.code ? terjemah(z) : 'Koneksi terputus. Tekan tombolnya sekali lagi tanpa mengubah isi. Data tidak akan tercatat dua kali.', 1); } };
    gambar();
  }

  // ---------- dokumen stok ----------
  async function dokumen(id) {
    await muatStok(); var r;
    if (!id) { r = await sb.from('dokumen_stok').select('*').order('id', { ascending: false }).limit(100); if (r.error) throw r.error; if (location.hash !== '#/dokumen') return;
      return halaman({ menu: 'stok', kembali: 'stok', judul: 'Dokumen stok', sub: '100 dokumen terakhir', isi: r.data.length ? '<div class="kartu baris">' + r.data.map(barisTunda).join('') + '</div>' : '<p>Belum ada dokumen stok.</p>' }); }
    var h = await Promise.all([sb.from('dokumen_stok').select('*').eq('id', id).maybeSingle(), semua('dokumen_baris', '*', 'produk_id', function (q) { return q.eq('dokumen_id', id); })]); if (h[0].error) throw h[0].error;
    if (location.hash !== '#/dokumen/' + id) return; var d = h[0].data; if (!d) { location.hash = '#/dokumen'; return; }
    var B = h[1], hit = d.jenis === 'opname' || d.jenis === 'impor', s = ST[d.status], bis = function (g) { return D.tugas.some(function (x) { return x.id === g; }); }, ak = [];
    if (d.status === 'dikirim') { if (bis(d.gudang_id)) ak.push(['batal', 'Batalkan kiriman', 'dua']); if (bis(d.tujuan_id)) ak.push(['terima', 'Tandai diterima', '']); }
    if (d.status === 'menunggu' && mgr()) ak.push(['tolak', 'Tolak', 'dua'], ['setuju', 'Setujui koreksi', '']);
    function kv(a, b) { return b ? '<div class="kv"><span>' + a + '</span><span style="text-align:right">' + e(b) + '</span></div>' : ''; }
    var beda = B.filter(function (b) { return b.jumlah !== b.sistem; }).length;
    halaman({ menu: 'stok', kembali: 'dokumen', judul: d.nomor, sub: JD[d.jenis], kanan: '<span class="cip ' + s[1] + '">' + s[0] + '</span>',
      isi: '<div class="dua-kol"><div><section class="kartu" style="background:var(--biru0)">' + kv(d.jenis === 'transfer' ? 'Dari' : 'Gudang', gd(d.gudang_id).nama) + (d.tujuan_id ? kv('Ke', gd(d.tujuan_id).nama) : '') + kv('Dibuat', d.oleh_nama + ', ' + tgl(d.waktu)) + (d.selesai_nama ? kv(d.status === 'selesai' ? (d.jenis === 'transfer' ? 'Diterima' : 'Disetujui') : s[0], d.selesai_nama + ', ' + tgl(d.selesai_waktu)) : '') + kv(d.jenis === 'impor' ? 'File' : 'Catatan', d.catatan) + '</section><div class="total"><span>' + B.length + ' barang</span><b>' + (hit ? beda + ' selisih' : B.reduce(function (n, b) { return n + b.jumlah; }, 0).toLocaleString('id-ID') + ' unit') + '</b></div>' + (ak.length ? '<div class="tombol">' + ak.map(function (a) { return '<button type="button" class="tbl ' + a[2] + '" data-a="' + a[0] + '">' + a[1] + '</button>'; }).join('') + '</div>' : '') + '</div>' +
        '<div><div class="kartu baris">' + B.slice(0, 300).map(function (b) { var p = pr(b.produk_id) || { nama: 'Produk', kode: b.produk_id }, x = b.jumlah - b.sistem; return '<div><span class="t"><b>' + e(p.nama) + '</b><span class="kecil">' + e(p.kode) + (hit ? ', sistem ' + b.sistem + ', hitung ' + b.jumlah : '') + '</span></span><b class="' + (hit ? (x === 0 ? 'tg' : 'tr') : '') + '" style="font-weight:700">' + (hit ? (x === 0 ? 'Cocok' : (x > 0 ? '+' : '') + x) : b.jumlah.toLocaleString('id-ID')) + '</b></div>'; }).join('') + '</div>' + (B.length > 300 ? '<p class="kecil">dan ' + (B.length - 300) + ' barang lainnya</p>' : '') + '</div></div>' });
    app.querySelectorAll('[data-a]').forEach(function (b) { b.onclick = async function () { if (/batal|tolak/.test(b.dataset.a) && !b.dataset.yakin) { b.dataset.yakin = 1; b.textContent = 'Yakin ' + (b.dataset.a === 'batal' ? 'batalkan' : 'tolak') + '?'; return; }
      app.querySelectorAll('[data-a]').forEach(function (x) { x.disabled = true; }); try { await rpc('proses_dokumen', { p_id: d.id, p_aksi: b.dataset.a }); pesan({ terima: 'Barang diterima, stok bertambah.', batal: 'Kiriman dibatalkan, stok kembali.', setuju: 'Koreksi disetujui.', tolak: 'Koreksi ditolak.' }[b.dataset.a]); } catch (x) { pesan(terjemah(x), 1); } await dokumen(id); }; });
  }

  // ---------- impor stok ----------
  async function imporStok() {
    await muatStok(); if (location.hash !== '#/impor-stok') return; if (!D.tugas.length) { location.hash = '#/stok'; return; }
    halaman({ menu: 'stok', kembali: 'stok', judul: 'Impor stok', sub: 'Dari file Excel atau CSV', isi: '<div class="dua-kol"><div><section class="kartu"><div style="display:grid;gap:14px"><label class="kol">Gudang<select class="isi" id="g">' + opsi(D.tugas) + '</select></label><button type="button" class="tbl dua" id="contoh">Unduh template Excel</button><label class="kol">File stok<input class="isi" style="padding:10px 12px" type="file" id="file" accept=".xlsx,.csv"></label><p class="kecil">Kolom yang dibaca: KODE dan JUMLAH. Angka di file menjadi jumlah stok gudang ini, bukan ditambahkan. Baris yang jumlahnya kosong dilewati.' + (mgr() ? '' : ' Barang yang sudah punya riwayat stok hanya bisa diubah lewat Opname.') + '</p></div></section></div><div id="hasil"></div></div>' });
    var H = $('#hasil'), kunci = uuid();
    $('#contoh').onclick = async function () { try { var X = await xlsx(), g = Number($('#g').value), a = [['KODE', 'NAMA PRODUK', 'JUMLAH']].concat(D.produk.map(function (p) { return [p.kode, p.nama, D.st[p.id] && D.st[p.id][g] ? jml(p, g) : '']; })), ws = X.utils.aoa_to_sheet(a), wb = X.utils.book_new(); ws['!cols'] = [{ wch: 16 }, { wch: 60 }, { wch: 10 }]; X.utils.book_append_sheet(wb, ws, 'STOK'); X.writeFile(wb, 'template-stok-' + gd(g).kode + '.xlsx'); } catch (x) { pesan(terjemah(x), 1); } };
    async function periksa() { var file = $('#file').files[0]; if (!file) return; H.innerHTML = '<p class="kecil">Membaca ' + e(file.name) + '</p>';
      try { var rows = await bacaFile(file, /^stok/i), g = Number($('#g').value), b = Pricelist.bacaStok(rows, D.produk), ubah = b.baris.filter(function (x) { return !(D.st[x.id] && D.st[x.id][g]) || jml(pr(x.id), g) !== x.jumlah; }); kunci = uuid();
        H.innerHTML = '<div class="tiga"><div class="b"><b>' + ubah.length + '</b>Berubah</div><div class="g"><b>' + (b.baris.length - ubah.length) + '</b>Sama</div><div class="r"><b>' + b.gagal.length + '</b>Gagal</div></div>' + (b.lewat ? '<p class="kecil">' + b.lewat + ' baris tanpa jumlah dilewati.</p>' : '') + (ubah.length ? '<div class="kartu baris">' + ubah.slice(0, 30).map(function (x) { var p = pr(x.id); return '<div><span class="t"><b>' + e(p.nama) + '</b><span class="kecil">' + e(p.kode) + '</span></span><span style="white-space:nowrap"><span class="kecil">' + jml(p, g) + ' → </span><b>' + x.jumlah.toLocaleString('id-ID') + '</b></span></div>'; }).join('') + '</div>' + (ubah.length > 30 ? '<p class="kecil">dan ' + (ubah.length - 30) + ' lainnya</p>' : '') : '') + (b.gagal.length ? '<section><h2 style="margin-bottom:8px">Tidak diimpor</h2><div class="kartu baris">' + b.gagal.slice(0, 50).map(function (x) { return '<div><b>Baris ' + x.baris + '</b><span class="t kecil" style="text-align:right">' + e(x.sebab) + '</span></div>'; }).join('') + '</div></section>' : '') + (ubah.length ? '<button type="button" class="tbl" id="simpan">Simpan stok ' + e(gd(g).nama) + ', ' + ubah.length + ' barang</button>' : '<p>Tidak ada stok yang berubah.</p>');
        if ($('#simpan')) $('#simpan').onclick = async function () { this.disabled = true; try { var id = await rpc('impor_stok', { p_gudang: g, p_file: file.name, p_baris: ubah.map(function (x) { return { produk_id: x.id, jumlah: x.jumlah }; }), p_kunci: kunci }); pesan('Stok tersimpan.'); location.replace('#/dokumen/' + id); } catch (x) { this.disabled = false; pesan(terjemah(x), 1); } };
      } catch (x) { H.innerHTML = '<p class="galat">' + e(terjemah(x)) + '</p>'; } }
    $('#file').onchange = periksa; $('#g').onchange = periksa;
  }

  // ---------- gudang ----------
  async function gudang(id) {
    await muatStok(); var h = await Promise.all([semua('gudang_admin', '*', 'gudang_id,pengguna_id'), sb.from('pengguna').select('id,nama,email').eq('peran', 'admin').eq('aktif', true).order('nama')]); if (h[1].error) throw h[1].error; if (!/^#\/gudang/.test(location.hash)) return;
    if (!id) return halaman({ menu: 'gudang', kembali: 'lainnya', judul: 'Gudang', sub: 'Buat dan atur gudang sendiri', kanan: '<a class="tbl muda" style="min-height:44px" href="#/gudang/baru">Tambah</a>',
      isi: '<div class="kisi" style="grid-template-columns:repeat(auto-fill,minmax(280px,1fr))">' + D.gudang.map(function (g) { var n = D.produk.reduce(function (s, p) { return s + jml(p, g.id); }, 0), a = h[0].filter(function (x) { return x.gudang_id === g.id; }).length; return '<a class="kartu" style="color:inherit" href="#/gudang/' + g.id + '"><div style="display:flex;gap:10px;align-items:center"><h2 style="flex:1">' + e(g.nama) + '</h2><span class="cip ' + (g.aktif ? 'g">Aktif' : '">Nonaktif') + '</span></div><p class="kecil">' + e(g.kode) + ', ' + JG[g.jenis] + '</p><div class="kv" style="margin-top:8px"><span>Stok</span><b>' + n.toLocaleString('id-ID') + ' unit</b></div><div class="kv"><span>Admin ditugaskan</span><b class="' + (a ? '' : 'ty') + '">' + (a || 'Belum ada') + '</b></div></a>'; }).join('') + '</div>' });
    var g = id === 'baru' ? { id: null, kode: '', nama: '', jenis: 'utama', alamat: '', penanggung: '', aktif: true } : D.gudang.filter(function (x) { return x.id === Number(id); })[0]; if (!g) { location.hash = '#/gudang'; return; }
    halaman({ menu: 'gudang', kembali: 'gudang', judul: g.id ? g.nama : 'Gudang baru', isi: '<form class="kartu" id="fg" style="max-width:560px"><label class="kol">Nama gudang<input class="isi" name="nama" required maxlength="60" value="' + e(g.nama) + '"></label><label class="kol">Kode singkat<input class="isi" name="kode" required maxlength="12" pattern="[A-Za-z0-9\\-]{2,12}" title="2 sampai 12 huruf, angka, atau tanda minus" value="' + e(g.kode) + '"></label><label class="kol">Jenis<select class="isi" name="jenis">' + Object.keys(JG).map(function (k) { return '<option value="' + k + '"' + (k === g.jenis ? ' selected' : '') + '>' + JG[k] + '</option>'; }).join('') + '</select></label><label class="kol">Alamat<input class="isi" name="alamat" maxlength="300" value="' + e(g.alamat) + '"></label><label class="kol">Penanggung jawab<input class="isi" name="penanggung" maxlength="80" value="' + e(g.penanggung) + '"></label><fieldset><legend>Admin yang boleh mengubah stok gudang ini</legend>' + (h[1].data.length ? h[1].data.map(function (a) { return '<label class="cek"><input type="checkbox" name="admin" value="' + a.id + '"' + (h[0].some(function (x) { return x.gudang_id === g.id && x.pengguna_id === a.id; }) ? ' checked' : '') + '>' + e(a.nama || a.email) + '</label>'; }).join('') : '<p class="kecil">Belum ada pengguna dengan peran Admin.</p>') + '</fieldset><label class="cek"><input type="checkbox" name="aktif"' + (g.aktif ? ' checked' : '') + '>Gudang aktif</label><button class="tbl">Simpan gudang</button></form>' });
    $('#fg').onsubmit = async function (ev) { ev.preventDefault(); var f = ev.target, b = $('.tbl', f); b.disabled = true; try { await rpc('simpan_gudang', { p_id: g.id, p_kode: f.kode.value, p_nama: f.nama.value, p_jenis: f.jenis.value, p_alamat: f.alamat.value, p_penanggung: f.penanggung.value, p_aktif: f.aktif.checked, p_admin: [].slice.call(f.querySelectorAll('[name=admin]:checked')).map(function (x) { return x.value; }) }); pesan('Gudang tersimpan.'); location.hash = '#/gudang'; } catch (x) { b.disabled = false; pesan(terjemah(x), 1); } };
  }

  // ---------- impor ----------
  var pustaka; function xlsx() { return pustaka || (pustaka = new Promise(function (ok, no) { var s = document.createElement('script'); s.src = 'js/xlsx.js'; s.onload = function () { ok(window.XLSX); }; s.onerror = function () { pustaka = null; no(new Error('Pembaca Excel gagal dimuat.')); }; document.head.appendChild(s); })); }
  async function bacaFile(file, nama) {
    if (/\.csv$/i.test(file.name)) return Pricelist.csv(await file.text());
    if (!/\.xlsx$/i.test(file.name)) throw new Error('Pakai file .xlsx atau .csv.');
    var X = await xlsx(), wb = X.read(await file.arrayBuffer(), { cellStyles: false, cellHTML: false, cellFormula: false }), calon = wb.SheetNames.filter(function (n) { return nama.test(n); })[0] || wb.SheetNames[0];
    return X.utils.sheet_to_json(wb.Sheets[calon], { header: 1, raw: true, blankrows: true, defval: '' });
  }
  async function impor() {
    var siap = null, br = D.brand.filter(function (b) { return b.kode !== 'KS'; });
    halaman({ menu: 'impor', judul: 'Impor harga', sub: 'Dari file Excel atau CSV', isi: '<div class="dua-kol"><div><section class="kartu"><form id="fi"><label class="kol">Brand<select class="isi" name="brand">' + br.map(function (b) { return '<option value="' + e(b.kode) + '">' + e(b.nama) + '</option>'; }).join('') + '</select></label><label class="kol">File pricelist<input class="isi" style="padding:10px 12px" type="file" name="file" accept=".xlsx,.csv" required></label><p class="kecil">Di Google Sheet: File, Download, Microsoft Excel (.xlsx). Yang dibaca: KODE, NAMA PRODUK, HARGA, dan HARGA MODAL. Modal kosong tidak menghapus modal lama.</p></form></section><div id="lama"></div></div><div id="hasil"></div></div>' });
    var f = $('#fi'), H = $('#hasil');
    async function periksa() {
      siap = null; var file = f.file.files[0]; if (!file) return; H.innerHTML = '<p class="kecil">Membaca ' + e(file.name) + '</p>';
      try { var rows = await bacaFile(file, /^pricelist/i);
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
    halaman({ menu: 'pengguna', kembali: 'lainnya', judul: 'Pengguna', sub: 'Siapa yang boleh masuk dan perannya', isi: '<p class="kecil">Memuat</p>' });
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
    halaman({ menu: 'lainnya', judul: 'Lainnya', isi: (mgr() ? '<div class="kartu baris">' + m('gudang', I.gudang, 'y', 'Gudang', D.gudang.filter(function (g) { return g.aktif; }).length + ' gudang aktif') + m('impor', I.impor, 'b', 'Impor harga', 'Perbarui harga dari Excel atau CSV') + m('pengguna', I.pengguna, 'g', 'Pengguna', 'Peran Manager, Salesman, Admin') + m('logo', I.logo, 'r', 'Impor logo', 'K&amp;S, KNS, MONZO') + '</div>' : '') +
      '<section class="kartu"><h2>Akun saya</h2><div class="kv"><span>Nama</span><span>' + e(saya.nama || '-') + '</span></div><div class="kv"><span>Email</span><span style="overflow-wrap:anywhere">' + e(saya.email) + '</span></div><div class="kv"><span>Peran</span><span>' + PERAN[saya.peran] + '</span></div><form id="fs" style="margin-top:12px"><label class="kol">Kata sandi baru<input class="isi" type="password" name="p" minlength="8" autocomplete="new-password" required placeholder="Minimal 8 karakter"></label><button class="tbl dua">Ganti kata sandi</button></form></section><button type="button" class="tbl dua" id="keluar">Keluar</button><p class="kecil">FAEYZA tahap 2: katalog, harga, gudang, dan stok.</p>' });
    $('#keluar').onclick = keluar;
    $('#fs').onsubmit = async function (ev) { ev.preventDefault(); var r = await sb.auth.updateUser({ password: ev.target.p.value }); if (r.error) return pesan(terjemah(r.error), 1); ev.target.reset(); pesan('Kata sandi diganti.'); };
  }

  // ---------- masuk ----------
  async function keluar() { await sb.auth.signOut({ scope: 'local' }); D = saya = null; F = {}; KS = { q: '', g: 0, saring: '', tampil: 60 }; K = { q: '', kel: 'Semua', saring: '', tampil: 60 }; history.replaceState(null, '', '#/beranda'); masuk(); }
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
    if (dari === 'katalog') posisi = simpanY; var R = { beranda: beranda, katalog: katalog, produk: function () { return produk(h[1]); }, lainnya: lainnya, stok: stok };
    if (saya.peran !== 'salesman') { R['stok-masuk'] = function () { return formStok('masuk'); }; R.transfer = function () { return formStok('transfer'); }; R.opname = function () { return formStok('opname'); }; R.dokumen = function () { return dokumen(h[1]); }; R['impor-stok'] = imporStok; }
    if (mgr()) { R.impor = impor; R.pengguna = pengguna; R.logo = logo; R.gudang = function () { return gudang(h[1]); }; }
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
