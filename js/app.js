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
  var I = { beranda: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z', katalog: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z', impor: 'M12 4v11M7 11l5 5 5-5M5 20h14', pengguna: 'M12 4a4 4 0 100 8 4 4 0 000-8zM4 21c0-4 4-6 8-6s8 2 8 6', lainnya: 'M4 7h16M4 12h16M4 17h16', kembali: 'M15 5l-7 7 7 7', cari: 'M11 4a7 7 0 100 14 7 7 0 000-14zM16 16l4 4', kanan: 'M9 5l7 7-7 7', order: 'M7 5h10M6 3h12a1 1 0 011 1v16a1 1 0 01-1 1H6a1 1 0 01-1-1V4a1 1 0 011-1zM9 10h6M9 14h6', invoice: 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6', 'surat-jalan': 'M3 6h11v10H3zM14 10h4l3 3v3h-7M7 19h.01M17 19h.01', kop: 'M5 3h14v18H5zM8 7h8M8 11h8M8 15h5', customer: 'M4 10l1.5-6h13L20 10M4 10v10h16V10M4 10h16M9 20v-6h6v6', diskon: 'M5 19L19 5M7.5 5a2.5 2.5 0 100 5 2.5 2.5 0 000-5zM16.5 14a2.5 2.5 0 100 5 2.5 2.5 0 000-5z', stok: 'M12 3l8 4.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9', gudang: 'M3 20V9l9-5 9 5v11M8 20v-7h8v7', logo: 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4' };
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
    var B = { produk: h[0], brand: h[1], atur: {}, cust: (D && D.cust) || [] }; h[2].forEach(function (x) { B.atur[x.kunci] = Number(x.nilai); });
    await muatStok(B); D = B;
  }
  function grosir(p) { return Math.round(p.harga * (100 - (D.atur.diskon_grosir || 0)) / 100); }
  function logoKS() { var b = D && D.brand.filter(function (x) { return x.kode === 'KS'; })[0]; return b && b.logo ? '<span class="logo"><img src="' + e(b.logo) + '" alt="K&amp;S"></span>' : ''; }

  // ---------- kerangka ----------
  function halaman(o) {
    var menu = [['beranda', 'Beranda'], ['katalog', 'Katalog'], ['order', 'Order'], ['invoice', 'Invoice', 1], ['surat-jalan', 'Surat jalan', 1], ['stok', 'Stok'], ['customer', 'Customer', 1]]; if (mgr()) menu.push(['impor', 'Impor harga', 1], ['gudang', 'Gudang', 1], ['pengguna', 'Pengguna', 1]); menu.push(['lainnya', 'Lainnya']);
    var hp = o.menu === 'invoice' || o.menu === 'surat-jalan' ? 'order' : ['gudang', 'pengguna', 'impor', 'customer'].indexOf(o.menu) > -1 ? 'lainnya' : o.menu;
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
  async function beranda() {
    var H = location.hash, sejak = new Date(); sejak.setHours(0, 0, 0, 0); sejak.setDate(sejak.getDate() - 13);
    var h = await Promise.all([sb.from('pesanan').select('id,nomor,status,customer_nama,salesman_nama,total,waktu', { count: 'exact' }).eq('status', 'menunggu').order('id').limit(5), semua('pesanan', 'id,waktu,total', 'id', function (q) { return q.gte('waktu', sejak.toISOString()).not('status', 'in', '(draft,batal)'); }), semua('invoice', 'id,sisa,tempo', 'id', function (q) { return q.eq('batal', false).gt('sisa', 0); })]); if (h[0].error) throw h[0].error; if (location.hash !== H || !D) return;
    var piutang = h[2].reduce(function (s, v) { return s + Number(v.sisa); }, 0), telat = h[2].filter(function (v) { return v.tempo < hariIni(); }).length, tunggu14 = h[0].count || 0, hr = []; for (var i = 0; i < 14; i++) { var t0 = new Date(sejak); t0.setDate(t0.getDate() + i); hr.push({ t: t0, v: 0, n: 0 }); } h[1].forEach(function (o) { var w = new Date(o.waktu); w.setHours(0, 0, 0, 0); var x = hr[Math.round((w - sejak) / 864e5)]; if (x) { x.v += Number(o.total); x.n++; } });
    var jumlah14 = h[1].reduce(function (s, o) { return s + Number(o.total); }, 0), top14 = Math.max.apply(null, hr.map(function (x) { return x.v; }));
    var grafik = '<section class="kartu"><h2>Nilai order 14 hari terakhir</h2><p class="kecil" style="margin:2px 0 14px">' + (h[1].length ? rp(jumlah14) + ' dari ' + h[1].length + ' order, tanpa draft dan yang batal' : 'Grafik terisi setelah ada order yang dikirim') + '</p>' + (h[1].length ? '<div class="kolom" role="img" aria-label="Nilai order per hari, tertinggi ' + rp(top14) + '">' + hr.map(function (x, i) { return '<div title="' + hari(x.t) + ': ' + rp(x.v) + ', ' + x.n + ' order"><span>' + (x.v && x.v === top14 ? (x.v >= 1e6 ? (x.v / 1e6).toLocaleString('id-ID', { maximumFractionDigits: 1 }) + ' jt' : Math.round(x.v / 1e3).toLocaleString('id-ID') + ' rb') : '') + '</span><i style="height:' + (x.v ? Math.max(3, x.v / top14 * 110).toFixed(0) : 2) + 'px"' + (x.v ? '' : ' class="nol"') + '></i><small>' + (i % 3 === 1 ? x.t.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' }) : '') + '</small></div>'; }).join('') + '</div>' : '') + '</section>';
    var P = D.produk, naik = P.filter(function (p) { return p.tanda === 1; }).length, turun = P.filter(function (p) { return p.tanda === -1; }).length, kosong = P.filter(function (p) { return !p.modal; }).length;
    function u(w, a, b, s) { return '<a class="' + w + '" href="#/katalog" data-saring="' + s + '"><span class="kecil">' + a + '</span><b>' + b + '</b></a>'; }
    var kel = kelompok(), data, judul, ket, tipis = P.filter(function (p) { return menipis(p); }).length, belum = P.filter(function (p) { return !D.st[p.id]; }).length;
    if (mgr()) { judul = 'Margin rata-rata per kelompok'; ket = 'Laba dibagi harga normal sebelum PPN dikeluarkan, hanya produk yang modalnya terisi';
      data = kel.map(function (k) { var a = k.isi.filter(function (p) { return p.modal; }); return { n: k.nama, v: a.length ? a.reduce(function (s, p) { return s + (p.harga - p.modal) / p.harga; }, 0) / a.length * 100 : 0 }; }).filter(function (x) { return x.v; }); }
    else { judul = 'Produk per kelompok'; ket = 'Jumlah produk di katalog'; data = kel.map(function (k) { return { n: k.nama, v: k.isi.length }; }); }
    data.sort(function (a, b) { return b.v - a.v; }); var mx = data.length ? data[0].v : 1;
    halaman({ menu: 'beranda', judul: 'Halo, ' + (saya.nama || PERAN[saya.peran]), sub: PERAN[saya.peran], kanan: '<span class="merek">' + logoKS() + '</span>',
      isi: '<div class="ubin"><a class="' + (tunggu14 ? 'y' : 'b') + '" href="#/order" data-order><span class="kecil">Order menunggu</span><b>' + tunggu14 + '</b></a><a class="' + (piutang ? 'y' : 'g') + '" href="#/invoice" data-inv=""><span class="kecil">Belum dibayar</span><b>' + singkat(piutang) + '</b></a><a class="' + (telat ? 'r' : 'g') + '" href="#/invoice" data-inv="telat"><span class="kecil">Invoice telat</span><b>' + telat + '</b></a>' + '<a class="' + (tipis ? 'r' : 'g') + '" href="#/stok" data-stok="menipis"><span class="kecil">Stok menipis</span><b>' + tipis + '</b></a>' + u('y', 'Harga naik', naik, 'naik') + u('g', 'Harga turun', turun, 'turun') + (mgr() ? u(kosong ? 'r' : 'g', 'Modal kosong', kosong, 'modal') + '<a class="kartu" href="#/stok" data-stok="kosong"><span class="kecil">Stok belum diisi</span><b>' + belum + '</b></a>' : '') + '</div>' +
        (D.tunda.length || tunggu14 ? '<section><h2 style="margin-bottom:8px">' + (saya.peran === 'salesman' ? 'Menunggu konfirmasi' : 'Perlu diproses') + '</h2><div class="kartu baris">' + h[0].data.map(barisOrder).join('') + D.tunda.slice(0, 5).map(barisTunda).join('') + '</div></section>' : '') + grafik +
        '<section class="kartu"><h2>' + judul + '</h2><p class="kecil" style="margin:2px 0 14px">' + ket + '</p><div class="batang">' + data.map(function (x) { return '<div><div class="kv"><span>' + e(x.n) + '</span><b>' + (mgr() ? persen(x.v) : x.v) + '</b></div><i style="--w:' + Math.max(1, x.v / mx * 100).toFixed(1) + '%"></i></div>'; }).join('') + '</div></section>' +
        '<p class="kecil">Omzet dan laba akan muncul di sini setelah fiturnya dipasang pada tahap berikutnya.</p>' });
    app.querySelectorAll('[data-saring]').forEach(function (a) { a.onclick = function () { K = { q: '', kel: 'Semua', saring: a.dataset.saring, tampil: 60 }; }; });
    app.querySelectorAll('[data-inv]').forEach(function (a) { a.onclick = function () { KV.invoice = { q: '', s: a.dataset.inv, n: 50 }; }; });
    app.querySelectorAll('[data-order]').forEach(function (a) { a.onclick = function () { KO = { q: '', s: 'menunggu', n: 50 }; }; });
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
        '<section class="kartu" style="background:var(--sedang)">' + kv('Harga normal', rp(p.harga), 1) + kv('Grosir (diskon ' + persen(D.atur.diskon_grosir || 0) + ')', rp(grosir(p))) + (p.tanda ? kv('Perubahan terakhir', p.tanda === 1 ? '▲ Naik' : '▼ Turun') : '') + '</section><button type="button" class="tbl" id="ko">Tambah ke order</button><section class="kartu"><h2 style="margin-bottom:4px">Stok per gudang</h2>' + D.gudang.filter(function (g) { return g.aktif; }).map(function (g) { var x = (D.st[p.id] || {})[g.id], s = statusStok(p, g.id), t = D.tugas.some(function (y) { return y.id === g.id; }); return '<div class="sg"><span class="t"><b>' + e(g.nama) + '</b><span class="kecil ' + s[1] + '">' + s[0] + (x && x.ditahan ? ', ' + x.ditahan + ' ditahan untuk order' : '') + (!t && x && x.minimum ? ', minimum ' + x.minimum : '') + '</span></span>' + (t ? '<label class="kecil">Minimum <input class="isi" data-min="' + g.id + '" inputmode="numeric" value="' + (x ? x.minimum : 0) + '"></label>' : '') + '<b style="font-size:18px;min-width:44px;text-align:right">' + jml(p, g.id).toLocaleString('id-ID') + '</b></div>'; }).join('') + '</section>' +
        (mgr() ? '<section class="kartu">' + kv('Modal', p.modal ? rp(p.modal) : 'Belum diisi', 0, p.modal ? '' : 'tr') + (laba !== null ? kv('Laba per unit', rp(laba), 1, laba > 0 ? 'tg' : 'tr') + kv('Laba dari modal', persen(laba / p.modal * 100)) + kv('Laba bila grosir', rp(grosir(p) - p.modal)) : '') + '</section>' +
          '<section class="kartu"><h2 style="margin-bottom:12px">Ubah harga</h2><form id="fh"><label class="kol">Harga jual<input class="isi" name="harga" inputmode="numeric" required value="' + p.harga.toLocaleString('id-ID') + '"></label><label class="kol">Modal<input class="isi" name="modal" inputmode="decimal" placeholder="Belum diisi" value="' + (p.modal ? p.modal.toLocaleString('id-ID') : '') + '"></label><button class="tbl">Simpan harga</button></form></section><section class="kartu" id="rh"><h2>Riwayat harga</h2><p class="kecil">Memuat</p></section>' : '') + '</div></div>' });
    $('#ko').onclick = function () { if (this.dataset.ada) { location.hash = '#/buat-order'; return; } F.order = F.order || draftBaru(); if (!F.order.baris.some(function (b) { return b.id === p.id; })) tambahOrder(F.order, p); this.dataset.ada = 1; this.textContent = 'Buka order, ' + F.order.baris.length + ' barang'; pesan(p.kode + ' ada di order.'); };
    app.querySelectorAll('[data-min]').forEach(function (x) { x.onchange = async function () { var n = x.value.trim(); if (!/^\d{1,7}$/.test(n)) return pesan('Stok minimum harus angka 0 atau lebih.', 1); try { await rpc('atur_minimum', { p_produk: p.id, p_gudang: Number(x.dataset.min), p_minimum: Number(n) }); await muatStok(); pesan('Stok minimum tersimpan.'); if (location.hash === '#/produk/' + id) await produk(id); } catch (z) { pesan(terjemah(z), 1); } }; });
    if (saya.peran !== 'salesman') sb.from('stok_gerak').select('*').eq('produk_id', p.id).order('id', { ascending: false }).limit(10).then(function (r) { var k = $('.dua-kol>:last-child'); if (r.error || !r.data.length || !k || location.hash !== '#/produk/' + id) return; k.insertAdjacentHTML('beforeend', '<section class="kartu"><h2 style="margin-bottom:4px">Pergerakan stok</h2><div class="baris" style="padding:0">' + r.data.map(function (x) { return '<a href="#/' + (x.surat_jalan_id ? 'surat-jalan/' + x.surat_jalan_id : 'dokumen/' + x.dokumen_id) + '"><span class="t"><b>' + e(x.keterangan) + '</b><span class="kecil">' + e(gd(x.gudang_id).nama) + ', ' + tgl(x.waktu) + ', ' + e(x.oleh_nama) + '</span></span><span style="text-align:right"><b class="' + (x.jumlah > 0 ? 'tg' : 'tr') + '">' + (x.jumlah > 0 ? '+' : '') + x.jumlah + '</b><br><span class="kecil">sisa ' + x.sisa + '</span></span></a>'; }).join('') + '</div></section>'); });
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
  async function muatStok(T) {
    T = T || D;
    var kerja = saya.peran !== 'salesman';
    var h = await Promise.all([semua('gudang', '*', 'id'), semua('stok', '*', 'produk_id,gudang_id'), saya.peran === 'admin' ? sb.from('gudang_admin').select('gudang_id').eq('pengguna_id', saya.id) : { data: [] }, kerja ? sb.from('dokumen_stok').select('*').in('status', ['dikirim', 'menunggu']).order('id', { ascending: false }).limit(50) : { data: [] }]);
    if (h[2].error) throw h[2].error; if (h[3].error) throw h[3].error;
    T.gudang = h[0]; T.st = {}; h[1].forEach(function (x) { (T.st[x.produk_id] = T.st[x.produk_id] || {})[x.gudang_id] = x; });
    var t = h[2].data.map(function (x) { return x.gudang_id; }); T.tugas = h[0].filter(function (g) { return g.aktif && (mgr() || t.indexOf(g.id) > -1); });
    T.tunda = h[3].data.filter(function (d) { return d.status === 'menunggu' ? mgr() : T.tugas.some(function (g) { return g.id === d.tujuan_id || g.id === d.gudang_id; }); });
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
    function info(b) { var a = (j === 'transfer' ? ters : jml)(pr(b.id), f.g), q = b.q;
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
      if (j === 'transfer') { if (!f.ke || f.ke === f.g) return pesan('Pilih gudang tujuan yang berbeda.', 1); var k = f.baris.filter(function (b) { return b.q > ters(pr(b.id), f.g); })[0]; if (k) return pesan('Stok ' + pr(k.id).kode + ' tidak cukup.', 1); }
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

  // ---------- order: data ----------
  var SO = { draft: ['Draft', ''], menunggu: ['Menunggu', 'y'], dikonfirmasi: ['Dikonfirmasi', 'b'], dikirim: ['Dikirim', 'b'], selesai: ['Selesai', 'g'], batal: ['Batal', 'r'] };
  var KO = { q: '', s: '', n: 50 }, KC = { q: '', n: 60 };
  function ters(p, g) { var s = D.st[p.id]; if (!s) return 0; return g ? (s[g] ? s[g].jumlah - s[g].ditahan : 0) : Object.keys(s).reduce(function (n, k) { return n + s[k].jumlah - s[k].ditahan; }, 0); }
  function kvv(a, b, t, w) { return '<div class="kv' + (t ? ' tebal' : '') + '"><span>' + a + '</span><span style="text-align:right;overflow-wrap:anywhere' + (w ? ';color:var(--' + w + ')' : '') + '">' + b + '</span></div>'; }
  function hari(t) { return new Date(t).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }); }
  function bacaDiskon(v) { v = String(v).trim().replace(',', '.'); if (v === '') return 0; var n = Number(v); return /^\d{1,3}(\.\d{1,2})?$/.test(v) && n <= 100 ? n : null; }
  function angkaD(n) { return Number(n).toLocaleString('id-ID', { maximumFractionDigits: 2 }); }
  // Hitungan ini harus sama dengan simpan_pesanan di database
  function hitungOrder(L, d, tarif) { var s = 0, m = 0; L.forEach(function (b) { b.sub = Math.round(b.q * b.h * Math.round((100 - b.d) * 100) / 10000); s += b.sub; m = Math.max(m, Math.round((100 - (100 - b.d) * (100 - d) / 100) * 100) / 100); }); var k = Math.round(s * Math.round(d * 100) / 10000), p = s - k - Math.round((s - k) * 10000 / (10000 + Math.round(tarif * 100))); return { sub: s, disk: k, ppn: p, total: s - k, maks: m }; }
  async function muatCust() { D.cust = await semua('customer', '*', 'nama,id'); D.cust.forEach(function (c) { c.cari = (c.nama + ' ' + c.kota + ' ' + c.kontak).toLowerCase(); }); }
  function cs(id) { return D.cust.filter(function (c) { return c.id === Number(id); })[0]; }
  function barisOrder(o) { var s = SO[o.status]; return '<a href="#/order/' + o.id + '"><span class="t"><b>' + e(o.customer_nama) + '</b><span class="kecil">' + e(o.nomor) + ', ' + hari(o.waktu) + (saya.peran === 'salesman' ? '' : ', ' + e(o.salesman_nama)) + '</span></span><span style="text-align:right;flex:none"><b style="display:block;font-weight:700">' + rp(o.total) + '</b><span class="cip ' + s[1] + '" style="margin-top:4px">' + s[0] + '</span></span></a>'; }

  // ---------- order: daftar ----------
  function order() {
    halaman({ menu: 'order', judul: 'Order', sub: saya.peran === 'salesman' ? 'Order Anda' : 'Semua salesman', kanan: '<a class="tbl muda" style="min-height:44px" href="#/buat-order">Buat order</a>',
      bawah: '<label class="cari">' + ikon(I.cari, 20) + '<input id="q" type="search" autocomplete="off" aria-label="Cari nomor atau customer" placeholder="Cari nomor atau customer" value="' + e(KO.q) + '"></label><div class="pil" id="st">' + [['', 'Semua']].concat(Object.keys(SO).map(function (k) { return [k, SO[k][0]]; })).map(function (x) { return '<button type="button" data-s="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div>',
      isi: '<div class="aksi" style="grid-template-columns:1fr 1fr"><a class="g" href="#/invoice">Invoice</a><a class="b" href="#/surat-jalan">Surat jalan</a></div><p role="status" id="jml" class="kecil">Memuat</p><div class="kartu baris" id="lo" style="display:none"></div><button type="button" class="tbl dua" id="lagi" style="display:none">Tampilkan lebih banyak</button>' });
    var no = 0, jeda;
    async function ambil() {
      var u = ++no; app.querySelectorAll('#st button').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.s === KO.s); });
      var q = sb.from('pesanan').select('id,nomor,status,customer_nama,salesman_nama,total,waktu', { count: 'exact' }), k = KO.q.replace(/[^\p{L}\p{N} .-]/gu, ' ').trim();
      if (KO.s) q = q.eq('status', KO.s); if (k) q = q.or('nomor.ilike."%' + k + '%",customer_nama.ilike."%' + k + '%"');
      var r = await q.order('id', { ascending: false }).range(0, KO.n - 1); if (u !== no || !$('#lo')) return; if (r.error) { $('#jml').textContent = terjemah(r.error); return; }
      $('#jml').textContent = r.count ? r.count.toLocaleString('id-ID') + ' order' : KO.q || KO.s ? 'Tidak ada order yang cocok.' : 'Belum ada order. Ketuk Buat order untuk memulai.';
      $('#lo').style.display = r.data.length ? '' : 'none'; $('#lo').innerHTML = r.data.map(barisOrder).join(''); $('#lagi').style.display = r.count > r.data.length ? '' : 'none';
    }
    $('#q').oninput = function () { KO.q = this.value; KO.n = 50; clearTimeout(jeda); jeda = setTimeout(ambil, 250); };
    $('#st').onclick = function (ev) { var b = ev.target.closest('button'); if (b) { KO.s = b.dataset.s; KO.n = 50; ambil(); } };
    $('#lagi').onclick = function () { KO.n += 50; ambil(); };
    return ambil();
  }

  // ---------- order: buat dan ubah ----------
  function draftBaru() { return { id: null, versi: null, cust: 0, baris: [], diskon: 0, ppn: true, catatan: '', kunci: uuid() }; }
  function gudangPilih(p) { var a = D.gudang.filter(function (g) { return g.aktif; }); a.sort(function (x, y) { return ters(p, y.id) - ters(p, x.id); }); return a.length ? a[0].id : 0; }
  function tambahOrder(f, p) { var g = gudangPilih(p), ada = f.baris.filter(function (b) { return b.id === p.id; }); if (ada.length) { var lain = D.gudang.filter(function (x) { return x.aktif && !ada.some(function (b) { return b.g === x.id; }); })[0]; if (!lain) return false; g = lain.id; } f.baris.push({ id: p.id, g: g, q: 1, d: 0 }); return true; }
  async function buatOrder(id) {
    var H = location.hash; await Promise.all([muatStok(), muatCust()]); if (location.hash !== H) return;
    var kunci = id ? 'ubah' + id : 'order', f = F[kunci];
    if (id) {
      var h = await Promise.all([sb.from('pesanan').select('*').eq('id', id).maybeSingle(), semua('pesanan_baris', '*', 'urut', function (q) { return q.eq('pesanan_id', id); })]); if (h[0].error) throw h[0].error; if (location.hash !== H) return;
      var o = h[0].data; if (!o || (o.status !== 'draft' && o.status !== 'menunggu')) { location.hash = o ? '#/order/' + id : '#/order'; return; }
      if (!f || f.versi !== o.versi) f = F[kunci] = { id: o.id, nomor: o.nomor, status: o.status, versi: o.versi, cust: o.customer_id, diskon: Number(o.diskon), ppn: Number(o.ppn) > 0, catatan: o.catatan, kunci: uuid(), baris: h[1].map(function (b) { return { id: b.produk_id, g: b.gudang_id, q: b.jumlah, d: Number(b.diskon) }; }) };
    } else f = f || (F.order = draftBaru());
    f.baris = f.baris.filter(function (b) { return pr(b.id); });
    var tarif = D.atur.ppn || 0, batas = D.atur.batas_diskon || 0, aktif = D.gudang.filter(function (g) { return g.aktif; }), salah = {};
    halaman({ menu: 'order', kembali: id ? 'order/' + id : 'order', judul: id ? 'Ubah order' : 'Buat order', sub: id ? f.nomor : '',
      isi: '<div class="dua-kol"><div><section class="kartu" style="background:var(--biru0)" id="kc"></section><section class="kartu"><label class="kol">Tambah barang<input class="isi" id="tambah" type="search" autocomplete="off" placeholder="Ketik nama atau kode"></label><div class="baris" style="padding:0" id="usul"></div></section><section class="kartu" id="isian"></section></div>' +
        '<div><section class="kartu" style="background:var(--sedang)"><div class="ps"><span>Pajak</span><div class="saklar" id="pj"><button type="button" data-p="1">PPN</button><button type="button" data-p="0">Non PPN</button></div></div><label class="ps"><span>Diskon order</span><span><input class="isi dk" id="do" inputmode="decimal" value="' + (f.diskon ? angkaD(f.diskon) : '') + '" placeholder="0"> %</span></label><div id="tot"></div></section><div id="pd"></div><label class="kol">Catatan<input class="isi" id="cat" maxlength="500" value="' + e(f.catatan) + '" placeholder="Boleh dikosongkan"></label><div class="tombol"><button type="button" class="tbl dua" data-k="0">Simpan draft</button><button type="button" class="tbl" data-k="1">' + (f.status === 'menunggu' ? 'Simpan perubahan' : 'Kirim order') + '</button></div><p class="kecil">Order yang dikirim menunggu konfirmasi Admin atau Manager. Stok ditahan setelah dikonfirmasi.</p></div></div>' });
    function gambarCust() {
      var c = cs(f.cust), K1 = $('#kc');
      if (c) { K1.innerHTML = '<div style="display:flex;align-items:center;gap:12px"><span class="t" style="flex:1;min-width:0"><span class="kecil">Customer</span><b style="font-size:16px">' + e(c.nama) + '</b><span class="kecil">' + e(c.kota || 'Kota belum diisi') + '</span></span><button type="button" class="teks">Ganti</button></div>'; $('.teks', K1).onclick = function () { f.cust = 0; gambarCust(); $('#cc').focus(); }; return; }
      K1.innerHTML = '<label class="kol">Customer<input class="isi" id="cc" type="search" autocomplete="off" placeholder="Cari nama atau kota"></label><div class="baris" style="padding:0" id="cu"></div><a class="teks" style="display:inline-flex;align-items:center" href="#/customer/baru" id="cb">Tambah customer baru</a>';
      $('#cb').onclick = function () { F.balik = H; };
      function u() { var k = $('#cc').value.toLowerCase().split(/\s+/).filter(Boolean), L = D.cust.filter(function (c) { return c.aktif && k.every(function (w) { return c.cari.indexOf(w) > -1; }); }); $('#cu').innerHTML = L.slice(0, k.length ? 8 : 5).map(function (c) { return '<button type="button" class="pilih" data-c="' + c.id + '"><span class="t"><b>' + e(c.nama) + '</b><span class="kecil">' + e(c.kota || '-') + '</span></span><span style="color:var(--tua);font-weight:700">Pilih</span></button>'; }).join('') || '<p class="kecil">' + (k.length ? 'Customer tidak ditemukan.' : 'Belum ada customer.') + '</p>'; }
      $('#cc').oninput = u; $('#cu').onclick = function (ev) { var b = ev.target.closest('[data-c]'); if (b) { f.cust = Number(b.dataset.c); gambarCust(); } }; u();
    }
    function hitung() {
      f.baris.forEach(function (b) { b.h = pr(b.id).harga; }); var t = hitungOrder(f.baris.map(function (b) { return b.q === '' ? { q: 0, h: b.h, d: b.d } : b; }), f.diskon, f.ppn ? tarif : 0);
      t.d = f.diskon; $('#tot').innerHTML = jumlahTotal(t, f.ppn ? tarif : 0);
      $('#pd').innerHTML = f.baris.length && t.maks > batas ? '<p class="kartu y" style="padding:12px 16px"><b>Perlu persetujuan Manager.</b> Diskon ' + angkaD(t.maks) + '% melewati batas ' + angkaD(batas) + '%.</p>' : '';
      app.querySelectorAll('#pj button').forEach(function (b) { b.setAttribute('aria-pressed', (b.dataset.p === '1') === f.ppn); });
      app.querySelectorAll('#isian [data-i]').forEach(function (el) { var b = f.baris[el.dataset.i], a = ters(pr(b.id), b.g); $('.inf', el).innerHTML = (b.q || 0) > a ? '<span class="tr">Stok tersedia ' + a + '</span>' : 'Stok tersedia ' + a; $('.sbt', el).textContent = rp(b.q === '' ? 0 : b.sub); });
      return t;
    }
    function gambar() {
      salah = {}; $('#isian').innerHTML = f.baris.length ? '<div class="baris" style="padding:0">' + f.baris.map(function (b, i) { var p = pr(b.id), k = e(p.kode); return '<div class="bo" data-i="' + i + '"><span class="t"><b>' + e(p.nama) + '</b><span class="kecil">' + k + ', ' + rp(p.harga) + '</span></span><div class="bo2"><span class="jl"><button type="button" data-d="-1" aria-label="Kurangi ' + k + '">−</button><input class="q" inputmode="numeric" aria-label="Jumlah ' + k + '" value="' + b.q + '"><button type="button" data-d="1" aria-label="Tambah ' + k + '">+</button></span><b class="sbt"></b></div><div class="bo2"><label class="kecil">Gudang <select class="isi gd" aria-label="Gudang ' + k + '">' + opsi(aktif, b.g) + '</select></label><label class="kecil">Diskon <input class="isi dk" inputmode="decimal" aria-label="Diskon ' + k + '" value="' + (b.d ? angkaD(b.d) : '') + '" placeholder="0"> %</label></div><div class="bo2"><span class="kecil inf"></span><button type="button" class="teks tr" data-h aria-label="Hapus ' + k + '">Hapus</button></div></div>'; }).join('') + '</div>' : '<p class="kecil">Belum ada barang. Cari di kotak Tambah barang, atau tambahkan dari Katalog.</p>'; hitung();
    }
    var S = $('#isian');
    S.onclick = function (ev) { var t = ev.target.closest('button'); if (!t) return; var el = t.closest('[data-i]'), b = f.baris[el.dataset.i]; if ('h' in t.dataset) { f.baris.splice(el.dataset.i, 1); return gambar(); } b.q = Math.max(1, (b.q || 0) + Number(t.dataset.d)); $('.q', el).value = b.q; hitung(); };
    S.oninput = function (ev) { var t = ev.target, el = t.closest('[data-i]'), b = f.baris[el.dataset.i]; if (t.classList.contains('q')) { var v = t.value.replace(/\D/g, '').slice(0, 7); t.value = v; b.q = v === '' ? '' : Number(v); } else if (t.classList.contains('dk')) { var d = bacaDiskon(t.value); salah[el.dataset.i] = d === null; t.setAttribute('aria-invalid', d === null); if (d !== null) b.d = d; } hitung(); };
    S.onchange = function (ev) { var t = ev.target; if (!t.classList.contains('gd')) return; var i = Number(t.closest('[data-i]').dataset.i), b = f.baris[i], g = Number(t.value); if (f.baris.some(function (x, j) { return j !== i && x.id === b.id && x.g === g; })) { t.value = b.g; return pesan('Barang ini sudah ada dari gudang itu. Ubah jumlahnya saja.', 1); } b.g = g; hitung(); };
    var T = $('#tambah'), U = $('#usul');
    function usul() { var k = T.value.toLowerCase().split(/\s+/).filter(Boolean); if (!k.length) { U.innerHTML = ''; return; } var L = D.produk.filter(function (p) { return k.every(function (w) { return p.cari.indexOf(w) > -1; }); }), x = T.value.trim().toLowerCase(); L.sort(function (a, b) { return (b.kode.toLowerCase() === x) - (a.kode.toLowerCase() === x); });
      U.innerHTML = L.length ? L.slice(0, 8).map(function (p) { return '<button type="button" class="pilih" data-p="' + p.id + '"><span class="t"><b>' + e(p.nama) + '</b><span class="kecil">' + e(p.kode) + ', ' + rp(p.harga) + ', tersedia ' + ters(p) + '</span></span><span style="color:var(--tua);font-weight:700">Tambah</span></button>'; }).join('') + (L.length > 8 ? '<p class="kecil">' + (L.length - 8) + ' lainnya. Ketik lebih lengkap.</p>' : '') : '<p class="kecil">Barang tidak ditemukan.</p>'; }
    T.oninput = usul; U.onclick = function (ev) { var b = ev.target.closest('[data-p]'); if (!b) return; if (!tambahOrder(f, pr(b.dataset.p))) return pesan('Barang ini sudah ada di order dari semua gudang. Ubah jumlahnya saja.', 1); T.value = ''; usul(); gambar(); T.focus(); };
    $('#pj').onclick = function (ev) { var b = ev.target.closest('button'); if (b) { f.ppn = b.dataset.p === '1'; hitung(); } };
    $('#do').oninput = function () { var d = bacaDiskon(this.value); salah.o = d === null; this.setAttribute('aria-invalid', d === null); if (d !== null) { f.diskon = d; hitung(); } };
    $('#cat').oninput = function () { f.catatan = this.value; };
    app.querySelectorAll('[data-k]').forEach(function (B) { B.onclick = async function () {
      if (!f.cust) return pesan('Pilih customer dulu.', 1); if (!f.baris.length) return pesan('Tambahkan minimal satu barang.', 1);
      if (Object.keys(salah).some(function (k) { return salah[k]; })) return pesan('Ada diskon yang salah. Isi angka 0 sampai 100, maksimal 2 angka di belakang koma.', 1);
      var x = f.baris.filter(function (b) { return !b.q; })[0]; if (x) return pesan('Isi jumlah untuk ' + pr(x.id).kode + '.', 1);
      var t = hitung(), tb = app.querySelectorAll('[data-k]'); tb.forEach(function (b) { b.disabled = true; });
      try { var i = await rpc('simpan_pesanan', { p_id: f.id, p_versi: f.versi, p_customer: f.cust, p_diskon: f.diskon, p_ppn: f.ppn, p_catatan: f.catatan, p_baris: f.baris.map(function (b) { return { produk_id: b.id, gudang_id: b.g, jumlah: b.q, diskon: b.d }; }), p_total: t.total, p_kirim: B.dataset.k === '1', p_kunci: f.kunci });
        delete F[kunci]; pesan(B.dataset.k === '1' ? 'Order terkirim.' : 'Draft tersimpan.'); location.replace('#/order/' + i);
      } catch (z) { if (z.code === 'P0002') { try { await muatData(); await muatCust(); await buatOrder(id); return pesan('Harga atau tarif baru saja berubah dan sudah diperbarui. Periksa totalnya, lalu simpan lagi.', 1); } catch (y) { z = y; } }
        tb.forEach(function (b) { b.disabled = false; }); if (z.code) f.kunci = uuid(); pesan(z.code ? terjemah(z) : 'Koneksi terputus. Tekan tombolnya sekali lagi. Order tidak akan tercatat dua kali.', 1); } }; });
    gambarCust(); gambar();
  }

  // ---------- order: detail ----------
  async function detailOrder(id) {
    var H = '#/order/' + id, h = await Promise.all([sb.from('pesanan').select('*').eq('id', id).maybeSingle(), semua('pesanan_baris', '*', 'urut', function (q) { return q.eq('pesanan_id', id); }), semua('pesanan_log', '*', 'id', function (q) { return q.eq('pesanan_id', id); }), dokOrder(id), muatStok()]); if (h[0].error) throw h[0].error;
    if (location.hash !== H) return; var o = h[0].data, B = h[1], s; if (!o) { pesan('Order tidak ditemukan.', 1); location.hash = '#/order'; return; } s = SO[o.status];
    var staf = saya.peran !== 'salesman', batas = D.atur.batas_diskon || 0, besar = Number(o.diskon_maks) > batas, ak = [], ke = { draft: 0, menunggu: 1, dikonfirmasi: 2, dikirim: 3, selesai: 4 }[o.status];
    var gn = B.map(function (b) { return b.gudang_id; }).filter(function (g, i, a) { return a.indexOf(g) === i; }), asing = staf && gn.some(function (g) { return !D.tugas.some(function (t) { return t.id === g; }) && !(mgr()); });
    if (o.status === 'draft') ak.push(['batal', 'Batalkan', 'dua'], ['ubah', 'Ubah', 'dua'], ['kirim', 'Kirim order', '']);
    if (o.status === 'menunggu') { ak.push(['batal', 'Batalkan', 'dua'], ['ubah', 'Ubah', 'dua']); if (staf && !asing) { ak.push(['kembalikan', 'Kembalikan', 'dua']); if (mgr() || !besar) ak.push(['konfirmasi', besar ? 'Setujui dan konfirmasi' : 'Konfirmasi', '']); } }
    var dok = h[3], jalan = o.status === 'dikonfirmasi' || o.status === 'dikirim', adaDok = dok.inv.some(function (v) { return !v.batal; }) || dok.sj.some(function (v) { return v.status !== 'batal'; });
    var bisaKirim = o.status === 'dikonfirmasi' && staf && B.some(function (b) { return b.jumlah > (dok.kirim[b.urut] || 0) && D.tugas.some(function (g) { return g.id === b.gudang_id; }); }), bisaTagih = jalan && staf && B.some(function (b) { return (o.ditutup ? dok.kirim[b.urut] || 0 : b.jumlah) > (dok.tagih[b.urut] || 0); }), adaKirim = Object.keys(dok.kirim).length > 0;
    if (o.status === 'dikonfirmasi' && staf && !asing && !adaDok) ak.push(['batal', 'Batalkan order', 'dua']);
    if (o.status === 'dikonfirmasi' && staf && !asing && adaKirim) ak.push(['tutup', 'Tutup sisa barang', 'dua']);
    if (bisaTagih) ak.push(['invoice', 'Buat invoice', bisaKirim ? 'dua' : '']);
    if (bisaKirim) ak.push(['sj', 'Buat surat jalan', '']);
    var modal = 0, tanpa = 0; if (mgr()) B.forEach(function (b) { var p = pr(b.produk_id); if (p && p.modal) modal += p.modal * b.jumlah; else tanpa++; }); var bersih = o.total - o.nilai_ppn;
    halaman({ menu: 'order', kembali: 'order', judul: o.nomor, sub: hari(o.waktu) + ', ' + o.salesman_nama, kanan: '<span class="cip ' + s[1] + '">' + s[0] + '</span>',
      isi: '<div class="dua-kol"><div>' + (o.status === 'batal' ? '' : '<section class="kartu"><ol class="tahap">' + ['Draft', 'Menunggu', 'Konfirmasi', 'Dikirim', 'Selesai'].map(function (t, i) { return '<li class="' + (i < ke ? 'lewat' : i === ke ? 'kini' : '') + '"' + (i === ke ? ' aria-current="step"' : '') + '>' + t + '</li>'; }).join('') + '</ol></section>') +
        (o.alasan ? '<p class="kartu r" style="padding:12px 16px"><b>' + (o.status === 'batal' ? 'Dibatalkan: ' : 'Dikembalikan: ') + '</b>' + e(o.alasan) + '</p>' : '') +
        (o.status === 'menunggu' && besar ? '<p class="kartu y" style="padding:12px 16px"><b>' + (mgr() ? 'Perlu persetujuan Anda.' : 'Menunggu persetujuan Manager.') + '</b> Diskon ' + angkaD(o.diskon_maks) + '%, batasnya ' + angkaD(batas) + '%.</p>' : '') +
        (asing && o.status !== 'draft' && o.status !== 'batal' ? '<p class="kartu y" style="padding:12px 16px">Order ini memakai gudang yang tidak ditugaskan kepada Anda, jadi hanya Manager yang bisa memprosesnya.</p>' : '') +
        '<section class="kartu" style="background:var(--biru0)">' + kvv('Customer', '<a href="#/customer/' + o.customer_id + '"><b>' + e(o.customer_nama) + '</b></a>') + (o.catatan ? kvv('Catatan', e(o.catatan)) : '') + '</section>' +
        '<div class="kartu baris">' + B.map(function (b) { var a = ters({ id: b.produk_id }, b.gudang_id), k = (o.status === 'draft' || o.status === 'menunggu') && a < b.jumlah; return '<div><span class="t"><b>' + e(b.nama) + '</b><span class="kecil">' + e(b.kode) + ', ' + b.jumlah.toLocaleString('id-ID') + ' x ' + rp(b.harga) + (Number(b.diskon) ? ', diskon ' + angkaD(b.diskon) + '%' : '') + '</span><span class="kecil' + (k ? ' tr' : '') + '">' + e(gd(b.gudang_id).nama) + (k ? ', stok tersedia ' + a : '') + (jalan ? ', dikirim ' + (dok.kirim[b.urut] || 0) + ', ditagih ' + (dok.tagih[b.urut] || 0) : '') + '</span></span><b style="font-weight:700;flex:none">' + rp(b.subtotal) + '</b></div>'; }).join('') + '</div></div>' +
        '<div><section class="kartu" style="background:var(--sedang)">' + jumlahTotal({ sub: o.subtotal, disk: Number(o.nilai_diskon), d: o.diskon, ppn: o.nilai_ppn, total: o.total }, Number(o.ppn)) + '</section>' +
        (mgr() ? '<section class="kartu g">' + (tanpa === B.length ? '<p>Laba belum bisa dihitung karena modal barangnya kosong.</p>' : kvv('Perkiraan laba kotor', tanpa ? 'Belum lengkap' : rp(bersih - modal), 1, !tanpa && bersih < modal ? 'merah' : '') + '<p class="kecil">' + (tanpa ? tanpa + ' barang belum punya modal. Isi modalnya di Katalog.' : 'Sesudah PPN dikeluarkan, dengan modal sekarang. Hanya Manager yang melihat ini.') + '</p>') + '</section>' : '') +
        (o.status === 'dikonfirmasi' ? '<p class="kecil">Barang yang belum dikirim ditahan di ' + e(gn.map(function (g) { return gd(g).nama; }).join(' dan ')) + '.</p>' : '') + (o.ditutup ? '<p class="kartu y" style="padding:12px 16px">Sisa barang tidak jadi dikirim. Tagihan mengikuti barang yang dikirim.</p>' : '') +
        (dok.inv.length || dok.sj.length ? '<section><h2 style="margin-bottom:8px">Dokumen</h2><div class="kartu baris">' + dok.inv.map(barisInv).join('') + dok.sj.map(barisSJ).join('') + '</div></section>' : '') +
        '<div id="al"></div>' + (ak.length ? '<div class="tombol" id="ak">' + ak.map(function (a) { return '<button type="button" class="tbl ' + a[2] + '" data-a="' + a[0] + '">' + a[1] + '</button>'; }).join('') + '</div>' : '') +
        '<section class="kartu"><h2 style="margin-bottom:4px">Riwayat</h2><div class="baris" style="padding:0">' + h[2].slice().reverse().map(function (l) { return '<div style="min-height:48px"><span class="t"><b>' + e(l.keterangan) + '</b><span class="kecil">' + e(l.oleh_nama) + ', ' + tgl(l.waktu) + '</span></span></div>'; }).join('') + '</div></section></div></div>' });
    async function jalankan(a, alasan) {
      app.querySelectorAll('.tombol button').forEach(function (x) { x.disabled = true; });
      try { await rpc('proses_pesanan', { p_id: o.id, p_aksi: a, p_versi: o.versi, p_alasan: alasan || '' }); pesan({ kirim: 'Order terkirim.', konfirmasi: 'Order dikonfirmasi, stok ditahan.', kembalikan: 'Order dikembalikan ke salesman.', batal: 'Order dibatalkan.' }[a]); } catch (x) { pesan(terjemah(x), 1); }
      await detailOrder(id);
    }
    app.querySelectorAll('#ak [data-a]').forEach(function (b) { b.onclick = function () { var a = b.dataset.a; if (a === 'ubah') { location.hash = '#/ubah-order/' + id; return; } if (a === 'invoice' || a === 'sj') { location.hash = (a === 'sj' ? '#/buat-surat-jalan/' : '#/buat-invoice/') + id; return; } if (a === 'tutup') return mintaAlasan($('#al'), $('#ak'), 'Kenapa sisa barang tidak dikirim?', 'Tutup sisa barang', async function (x) { await rpc('tutup_pesanan', { p_id: o.id, p_alasan: x }); pesan('Sisa barang ditutup, stok dilepas.'); await detailOrder(id); }); if (a !== 'batal' && a !== 'kembalikan') return jalankan(a);
      $('#ak').style.display = 'none'; $('#al').innerHTML = '<form class="kartu"><label class="kol">' + (a === 'batal' ? 'Alasan pembatalan' : 'Apa yang perlu diubah?') + '<input class="isi" name="x" maxlength="300"' + (a === 'batal' ? ' placeholder="Boleh dikosongkan"' : ' required') + '></label><div class="tombol"><button type="button" class="tbl dua" data-t>Kembali</button><button class="tbl">' + (a === 'batal' ? 'Ya, batalkan' : 'Kembalikan') + '</button></div></form>';
      $('#al input').focus(); $('#al [data-t]').onclick = function () { $('#al').innerHTML = ''; $('#ak').style.display = ''; }; $('#al form').onsubmit = function (ev) { ev.preventDefault(); jalankan(a, ev.target.x.value); }; }; });
  }

  // ---------- customer ----------
  async function customer(id, ubah) {
    var H = location.hash; await muatCust(); var sm = []; if (mgr()) { var r = await sb.from('pengguna').select('id,nama,email,peran,aktif').not('peran', 'is', null).order('nama'); if (r.error) throw r.error; sm = r.data; } if (location.hash !== H) return;
    function nm(u) { var x = sm.filter(function (y) { return y.id === u; })[0]; return x ? x.nama || x.email : ''; }
    if (!id) {
      F.balik = null; halaman({ menu: 'customer', kembali: 'lainnya', judul: 'Customer', sub: D.cust.length + ' customer', kanan: '<a class="tbl muda" style="min-height:44px" href="#/customer/baru">Tambah</a>', bawah: '<label class="cari">' + ikon(I.cari, 20) + '<input id="q" type="search" autocomplete="off" aria-label="Cari nama atau kota" placeholder="Cari nama atau kota" value="' + e(KC.q) + '"></label>', isi: '<p id="kosong" role="status"></p><div class="kartu baris" id="lc"></div><button type="button" class="tbl dua" id="lagi">Tampilkan lebih banyak</button>' });
      var g = function () { var k = KC.q.toLowerCase().split(/\s+/).filter(Boolean), L = D.cust.filter(function (c) { return k.every(function (w) { return c.cari.indexOf(w) > -1; }); }); $('#kosong').textContent = L.length ? '' : k.length ? 'Customer tidak ditemukan.' : 'Belum ada customer. Ketuk Tambah untuk memulai.'; $('#kosong').style.display = L.length ? 'none' : ''; $('#lc').style.display = L.length ? '' : 'none'; $('#lagi').style.display = L.length > KC.n ? '' : 'none';
        $('#lc').innerHTML = L.slice(0, KC.n).map(function (c) { return '<a href="#/customer/' + c.id + '"><span class="t"><b>' + e(c.nama) + '</b><span class="kecil">' + e([c.kota, c.kontak, nm(c.salesman)].filter(Boolean).join(', ') || 'Data belum lengkap') + '</span></span>' + (c.aktif ? '' : '<span class="cip">Nonaktif</span>') + ikon(I.kanan, 18) + '</a>'; }).join(''); };
      $('#q').oninput = function () { KC.q = this.value; KC.n = 60; g(); }; $('#lagi').onclick = function () { KC.n += 60; g(); }; return g();
    }
    var c = id === 'baru' ? { id: null, nama: '', kota: '', kontak: '', wa: '', alamat: '', catatan: '', salesman: null, aktif: true } : cs(id); if (!c) { pesan('Customer tidak ditemukan.', 1); location.hash = '#/customer'; return; }
    var boleh = !c.id || saya.peran !== 'salesman' || c.salesman === saya.id;
    if (c.id && !ubah) {
      var o = await sb.from('pesanan').select('id,nomor,status,customer_nama,salesman_nama,total,waktu').eq('customer_id', c.id).order('id', { ascending: false }).limit(20); if (o.error) throw o.error; var pt = await semua('invoice', 'id,sisa', 'id', function (q) { return q.eq('customer_id', c.id).eq('batal', false).gt('sisa', 0); }); if (location.hash !== H) return;
      halaman({ menu: 'customer', kembali: 'customer', judul: c.nama, sub: c.kota, isi: '<div class="dua-kol"><div><section class="kartu">' + kvv('Belum dibayar', rp(pt.reduce(function (s, v) { return s + Number(v.sisa); }, 0)), 1) + kvv('Kontak', e(c.kontak || '-')) + kvv('WhatsApp', c.wa ? '<a href="https://wa.me/' + e(c.wa) + '" target="_blank" rel="noopener"><b>+' + e(c.wa) + '</b></a>' : '-') + kvv('Alamat kirim', e(c.alamat || '-')) + (mgr() ? kvv('Salesman', e(c.salesman ? nm(c.salesman) || '-' : 'Semua salesman')) : '') + (c.catatan ? kvv('Catatan', e(c.catatan)) : '') + (c.aktif ? '' : kvv('Status', 'Nonaktif', 0, 'merah')) + '</section><div class="tombol">' + (boleh ? '<a class="tbl dua" href="#/customer/' + c.id + '/ubah">Ubah data</a>' : '') + (c.aktif ? '<button type="button" class="tbl" id="bo">Buat order</button>' : '') + '</div></div><div><section><h2 style="margin-bottom:8px">Order terakhir</h2>' + (o.data.length ? '<div class="kartu baris">' + o.data.map(barisOrder).join('') + '</div>' : '<p class="kecil">Belum ada order.</p>') + '</section></div></div>' });
      if ($('#bo')) $('#bo').onclick = function () { F.order = F.order || draftBaru(); F.order.cust = c.id; location.hash = '#/buat-order'; }; return;
    }
    if (!boleh) { location.hash = '#/customer/' + c.id; return; }
    function i(n, l, a) { return '<label class="kol">' + l + '<input class="isi" name="' + n + '" value="' + e(c[n]) + '" ' + (a || '') + '></label>'; }
    halaman({ menu: 'customer', kembali: c.id ? 'customer/' + c.id : F.balik ? F.balik.slice(2) : 'customer', judul: c.id ? 'Ubah customer' : 'Customer baru', isi: '<form class="kartu" id="fc" style="max-width:560px">' + i('nama', 'Nama toko atau perusahaan', 'required maxlength="100"') + i('kota', 'Kota', 'maxlength="60"') + i('kontak', 'Nama kontak', 'maxlength="80"') + i('wa', 'Nomor WhatsApp', 'inputmode="tel" maxlength="24" placeholder="0812 3456 7890"') + i('alamat', 'Alamat kirim', 'maxlength="300"') + i('catatan', 'Catatan', 'maxlength="300"') +
      (mgr() ? '<label class="kol">Salesman<select class="isi" name="salesman"><option value="">Semua salesman</option>' + sm.filter(function (u) { return (u.aktif && u.peran === 'salesman') || u.id === c.salesman; }).map(function (u) { return '<option value="' + u.id + '"' + (u.id === c.salesman ? ' selected' : '') + '>' + e(u.nama || u.email) + '</option>'; }).join('') + '</select></label><p class="kecil">Customer yang diberi salesman hanya terlihat oleh salesman itu, Admin, dan Manager.</p>' : '') + (c.id ? '<label class="cek"><input type="checkbox" name="aktif"' + (c.aktif ? ' checked' : '') + '>Customer aktif</label>' : '') + '<button class="tbl">Simpan customer</button></form>' });
    $('#fc').onsubmit = async function (ev) { ev.preventDefault(); var f = ev.target, b = $('.tbl', f); b.disabled = true;
      try { var n = await rpc('simpan_customer', { p_id: c.id, p_nama: f.nama.value, p_kota: f.kota.value, p_kontak: f.kontak.value, p_wa: f.wa.value, p_alamat: f.alamat.value, p_catatan: f.catatan.value, p_salesman: f.salesman ? f.salesman.value || null : c.salesman, p_aktif: f.aktif ? f.aktif.checked : true }); pesan('Customer tersimpan.');
        if (!c.id && F.balik) { var t = F.balik, k = t.split('/')[2]; F.balik = null; var d = F[k ? 'ubah' + k : 'order']; if (d) d.cust = n; location.replace(t); } else location.replace('#/customer/' + n); } catch (x) { b.disabled = false; pesan(terjemah(x), 1); } };
  }

  // ---------- diskon dan PPN ----------
  function aturHarga() {
    function i(k, l, t) { return '<label class="kol">' + l + '<input class="isi" name="' + k + '" inputmode="decimal" required value="' + angkaD(D.atur[k] || 0) + '"></label><p class="kecil" style="margin-top:-8px">' + t + '</p>'; }
    halaman({ menu: 'lainnya', kembali: 'lainnya', judul: 'Diskon, PPN, dan tempo', sub: 'Berlaku untuk order dan invoice baru', isi: '<form class="kartu" id="fa" style="max-width:560px">' + i('batas_diskon', 'Batas diskon tanpa persetujuan (%)', 'Order dengan diskon di atas angka ini harus disetujui Manager.') + i('diskon_grosir', 'Diskon harga grosir (%)', 'Hanya untuk harga grosir yang tampil di Katalog. Diskon order tetap diisi manual.') + i('ppn', 'Tarif PPN (%)', 'Harga jual sudah termasuk PPN. Tarif ini dipakai untuk memecah DPP dan PPN di invoice.') + '<label class="kol">Jatuh tempo (hari)<input class="isi" name="tempo" inputmode="numeric" required value="' + (D.atur.tempo || 0) + '"></label><p class="kecil" style="margin-top:-8px">Terisi otomatis saat membuat invoice, dan masih bisa diganti.</p><button class="tbl">Simpan</button></form>' });
    $('#fa').onsubmit = async function (ev) { ev.preventDefault(); var f = ev.target, k = ['batas_diskon', 'diskon_grosir', 'ppn'], v = k.map(function (x) { return bacaDiskon(f[x].value); }); if (v.indexOf(null) > -1) return pesan('Isi angka 0 sampai 100.', 1); k.push('tempo'); v.push(/^\d{1,3}$/.test(f.tempo.value.trim()) && Number(f.tempo.value) <= 365 ? Number(f.tempo.value) : null); if (v[3] === null) return pesan('Jatuh tempo diisi 0 sampai 365 hari.', 1); $('.tbl', f).disabled = true;
      try { for (var n = 0; n < 4; n++) if (v[n] !== D.atur[k[n]]) await rpc('atur_pengaturan', { p_kunci: k[n], p_nilai: v[n] }); await muatData(); pesan('Pengaturan tersimpan.'); } catch (x) { await muatData(); pesan(terjemah(x), 1); } if (location.hash === '#/atur-harga') aturHarga(); };
  }

  // ---------- invoice dan surat jalan: umum ----------
  var KV = { invoice: { q: '', s: '', n: 50 }, sj: { q: '', s: '', n: 50 } }, CB = { transfer: 'Transfer', tunai: 'Tunai', giro: 'Giro', lainnya: 'Lainnya' };
  var SS = { dikirim: ['Dikirim', 'b'], diterima: ['Diterima', 'g'], batal: ['Batal', 'r'] };
  function hariIni() { return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()); }
  function tambahHari(t, n) { var d = new Date(t + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
  function tglD(t) { return new Date(t + 'T00:00:00').toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }); }
  function staf() { return saya.peran !== 'salesman'; }
  function singkat(n) { n = Number(n); return 'Rp ' + (n >= 1e9 ? (n / 1e9).toLocaleString('id-ID', { maximumFractionDigits: 1 }) + ' M' : n >= 1e6 ? (n / 1e6).toLocaleString('id-ID', { maximumFractionDigits: 1 }) + ' jt' : n.toLocaleString('id-ID')); }
  function stInv(v) { return v.batal ? ['Batal', 'r'] : Number(v.sisa) <= 0 ? ['Lunas', 'g'] : v.tempo < hariIni() ? ['Telat', 'r'] : Number(v.dibayar) > 0 ? ['Sebagian', 'y'] : ['Belum bayar', 'b']; }
  function barisInv(v) { var s = stInv(v); return '<a href="#/invoice/' + v.id + '"><span class="t"><b>' + e(v.customer_nama) + '</b><span class="kecil">' + e(v.nomor) + '</span><span class="kecil">' + (Number(v.sisa) > 0 && !v.batal ? 'Tempo ' + tglD(v.tempo) : tglD(v.tanggal)) + '</span></span><span style="text-align:right;flex:none"><b style="display:block;font-weight:700">' + rp(v.total) + '</b><span class="cip ' + s[1] + '" style="margin-top:4px">' + s[0] + '</span></span></a>'; }
  function barisSJ(v) { var s = SS[v.status]; return '<a href="#/surat-jalan/' + v.id + '"><span class="t"><b>' + e(v.customer_nama) + '</b><span class="kecil">' + e(v.nomor) + ', ' + tglD(v.tanggal) + '</span><span class="kecil">Dari ' + e(gd(v.gudang_id).nama) + '</span></span><span class="cip ' + s[1] + '">' + s[0] + '</span></a>'; }
  function jumlahTotal(T, tarif) { return '<div class="kv"><span>Subtotal</span><span>' + rp(T.sub) + '</span></div>' + (T.disk ? kvv('Diskon ' + angkaD(T.d) + '%', '-' + rp(T.disk), 0, 'merah') : '') + kvv('Total', rp(T.total), 1) + (tarif ? '<p class="kecil">Sudah termasuk PPN ' + angkaD(tarif) + '% ' + rp(T.ppn) + ', DPP ' + rp(T.total - T.ppn) + '</p>' : '<p class="kecil">Non PPN</p>'); }
  // Tombol yang butuh alasan: menampilkan isian, lalu menjalankan f(alasan)
  function mintaAlasan(wadah, sembunyi, label, tombol, f) {
    sembunyi.style.display = 'none'; wadah.innerHTML = '<form class="kartu"><label class="kol">' + label + '<input class="isi" name="x" maxlength="300" required></label><div class="tombol"><button type="button" class="tbl dua" data-t>Kembali</button><button class="tbl">' + tombol + '</button></div></form>';
    $('input', wadah).focus(); $('[data-t]', wadah).onclick = function () { wadah.innerHTML = ''; sembunyi.style.display = ''; };
    $('form', wadah).onsubmit = async function (ev) { ev.preventDefault(); wadah.querySelectorAll('button').forEach(function (b) { b.disabled = true; }); try { await f(ev.target.x.value); } catch (x) { wadah.querySelectorAll('button').forEach(function (b) { b.disabled = false; }); pesan(terjemah(x), 1); } };
  }

  // ---------- invoice dan surat jalan: daftar ----------
  function daftarJual(j) {
    var N = KV[j], iv = j === 'invoice', tab = iv ? [['', 'Semua'], ['belum', 'Belum bayar'], ['sebagian', 'Sebagian'], ['telat', 'Telat'], ['lunas', 'Lunas'], ['batal', 'Batal']] : [['', 'Semua'], ['dikirim', 'Dikirim'], ['diterima', 'Diterima'], ['batal', 'Batal']];
    halaman({ menu: iv ? 'invoice' : 'surat-jalan', kembali: 'order', judul: iv ? 'Invoice' : 'Surat jalan', sub: iv ? 'Tagihan dan pembayaran' : 'Pengiriman barang',
      bawah: '<label class="cari">' + ikon(I.cari, 20) + '<input id="q" type="search" autocomplete="off" aria-label="Cari nomor atau customer" placeholder="Cari nomor atau customer" value="' + e(N.q) + '"></label><div class="pil" id="st">' + tab.map(function (x) { return '<button type="button" data-s="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div>',
      isi: '<p role="status" id="jml" class="kecil">Memuat</p><div class="kartu baris" id="lo" style="display:none"></div><button type="button" class="tbl dua" id="lagi" style="display:none">Tampilkan lebih banyak</button>' });
    var no = 0, jeda;
    async function ambil() {
      var u = ++no, k = N.q.replace(/[^\p{L}\p{N} .-]/gu, ' ').trim(), q = sb.from(iv ? 'invoice' : 'surat_jalan').select(iv ? 'id,nomor,customer_nama,tanggal,tempo,total,dibayar,sisa,batal' : 'id,nomor,customer_nama,tanggal,status,gudang_id', { count: 'exact' });
      app.querySelectorAll('#st button').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.s === N.s); });
      if (!iv) { if (N.s) q = q.eq('status', N.s); } else if (N.s === 'batal') q = q.eq('batal', true); else if (N.s) { q = q.eq('batal', false); q = N.s === 'lunas' ? q.eq('sisa', 0) : q.gt('sisa', 0); if (N.s === 'belum') q = q.eq('dibayar', 0); if (N.s === 'sebagian') q = q.gt('dibayar', 0); if (N.s === 'telat') q = q.lt('tempo', hariIni()); }
      if (k) q = q.or('nomor.ilike."%' + k + '%",customer_nama.ilike."%' + k + '%"');
      var r = await q.order('id', { ascending: false }).range(0, N.n - 1); if (u !== no || !$('#lo')) return; if (r.error) { $('#jml').textContent = terjemah(r.error); return; }
      $('#jml').textContent = r.count ? r.count.toLocaleString('id-ID') + (iv ? ' invoice' : ' surat jalan') : N.q || N.s ? 'Tidak ada yang cocok.' : 'Belum ada. ' + (staf() ? 'Buat dari halaman order yang sudah dikonfirmasi.' : 'Admin membuatnya dari order yang sudah dikonfirmasi.');
      $('#lo').style.display = r.data.length ? '' : 'none'; $('#lo').innerHTML = r.data.map(iv ? barisInv : barisSJ).join(''); $('#lagi').style.display = r.count > r.data.length ? '' : 'none';
    }
    $('#q').oninput = function () { N.q = this.value; N.n = 50; clearTimeout(jeda); jeda = setTimeout(ambil, 250); };
    $('#st').onclick = function (ev) { var b = ev.target.closest('button'); if (b) { N.s = b.dataset.s; N.n = 50; ambil(); } };
    $('#lagi').onclick = function () { N.n += 50; ambil(); };
    return ambil();
  }

  // ---------- menerbitkan invoice atau surat jalan dari order ----------
  async function dokOrder(id) {
    var h = await Promise.all([sb.from('invoice').select('*,invoice_baris(urut,jumlah)').eq('pesanan_id', id).order('id'), sb.from('surat_jalan').select('*,surat_jalan_baris(urut,jumlah)').eq('pesanan_id', id).order('id')]); h.forEach(function (x) { if (x.error) throw x.error; });
    var K1 = {}, T1 = {}; h[0].data.forEach(function (v) { if (!v.batal) v.invoice_baris.forEach(function (b) { T1[b.urut] = (T1[b.urut] || 0) + b.jumlah; }); }); h[1].data.forEach(function (v) { if (v.status !== 'batal') v.surat_jalan_baris.forEach(function (b) { K1[b.urut] = (K1[b.urut] || 0) + b.jumlah; }); });
    return { inv: h[0].data, sj: h[1].data, kirim: K1, tagih: T1 };
  }
  async function terbit(j, id) {
    var H = location.hash, iv = j === 'invoice', h = await Promise.all([sb.from('pesanan').select('*').eq('id', id).maybeSingle(), semua('pesanan_baris', '*', 'urut', function (q) { return q.eq('pesanan_id', id); }), dokOrder(id), muatStok()]); if (h[0].error) throw h[0].error; if (location.hash !== H) return;
    var o = h[0].data, dok = h[2]; if (!o) { location.hash = '#/order'; return; }
    var c = await sb.from('customer').select('*').eq('id', o.customer_id).maybeSingle(); if (c.error) throw c.error; c = c.data || {}; if (location.hash !== H) return;
    var kel = {}, L = h[1].map(function (b) { var p = pr(b.produk_id), br = p ? p.brand : '', sisa = iv ? (o.ditutup ? dok.kirim[b.urut] || 0 : b.jumlah) - (dok.tagih[b.urut] || 0) : b.jumlah - (dok.kirim[b.urut] || 0); return { u: b.urut, nama: b.nama, kode: b.kode, g: b.gudang_id, br: br, h: Number(b.harga), d: Number(b.diskon), sisa: sisa, q: sisa, k: iv ? br : b.gudang_id + '|' + br }; }).filter(function (b) { return b.sisa > 0 && (iv || D.tugas.some(function (g) { return g.id === b.g; })); });
    L.forEach(function (b) { kel[b.k] = iv ? b.br : gd(b.g).nama + (h[1].some(function (x) { var p = pr(x.produk_id); return p && p.brand !== b.br; }) ? ', ' + b.br : ''); }); var kk = Object.keys(kel);
    if (!kk.length || (iv ? o.status !== 'dikonfirmasi' && o.status !== 'dikirim' : o.status !== 'dikonfirmasi')) { pesan(iv ? 'Semua barang di order ini sudah ditagih.' : 'Tidak ada barang yang menunggu dikirim dari gudang Anda.', 1); location.replace('#/order/' + id); return; }
    var pilih = kk[0], kunci = uuid(), tg = hariIni(), kop = D.brand.filter(function (b) { return b.kode === L[0].br; })[0] || {};
    function i(n, l, v, a) { return '<label class="kol">' + l + '<input class="isi" name="' + n + '" value="' + e(v) + '" ' + (a || '') + '></label>'; }
    halaman({ menu: iv ? 'invoice' : 'surat-jalan', kembali: 'order/' + id, judul: iv ? 'Buat invoice' : 'Buat surat jalan', sub: o.nomor + ', ' + o.customer_nama,
      isi: (iv && !kop.alamat ? '<p class="kartu y" style="padding:12px 16px">Kop surat ' + e(kop.nama) + ' belum diisi. ' + (mgr() ? '<a href="#/kop"><b>Isi sekarang</b></a>, atau nanti sebelum dicetak.' : 'Minta Manager mengisinya sebelum dicetak.') + '</p>' : '') +
        '<form class="dua-kol" id="ft"><div>' + (kk.length > 1 ? '<label class="kol">' + (iv ? 'Brand' : 'Dikirim dari') + '<select class="isi" name="kel">' + kk.map(function (k) { return '<option value="' + e(k) + '">' + e(kel[k]) + '</option>'; }).join('') + '</select></label>' : iv ? '' : '<section class="kartu" style="background:var(--biru0)">' + kvv('Dikirim dari', e(kel[pilih])) + '</section>') + '<section class="kartu" id="isian"></section></div><div><section class="kartu" style="display:grid;gap:14px">' +
        i('tanggal', iv ? 'Tanggal invoice' : 'Tanggal kirim', tg, 'type="date" required max="' + tg + '"') + (iv ? i('tempo', 'Jatuh tempo', tambahHari(tg, D.atur.tempo || 0), 'type="date" required') : i('alamat', 'Alamat kirim', c.alamat || '', 'maxlength="300"') + i('sopir', 'Nama sopir atau kurir', '', 'maxlength="80"') + i('kendaraan', 'Nomor kendaraan', '', 'maxlength="40"')) + i('catatan', 'Catatan', '', 'maxlength="500" placeholder="Boleh dikosongkan"') + '</section><section class="kartu" style="background:var(--sedang)" id="tot"></section><button class="tbl">' + (iv ? 'Terbitkan invoice' : 'Terbitkan surat jalan') + '</button><p class="kecil">' + (iv ? 'Nomor invoice dibuat otomatis. Invoice yang sudah terbit tidak bisa diubah, hanya bisa dibatalkan Manager.' : 'Stok gudang berkurang saat surat jalan terbit.') + '</p></div></form>' });
    function isi() { return L.filter(function (b) { return b.k === pilih; }); }
    function hitung() { var A = isi().filter(function (b) { return b.q > 0; }), t = hitungOrder(A, Number(o.diskon), Number(o.ppn)); t.d = Number(o.diskon); t.n = A.length;
      $('#tot').innerHTML = iv ? jumlahTotal(t, Number(o.ppn)) : kvv(A.length + ' barang', A.reduce(function (s, b) { return s + b.q; }, 0).toLocaleString('id-ID') + ' unit', 1);
      app.querySelectorAll('#isian [data-i]').forEach(function (el) { var b = L[el.dataset.i]; $('.inf', el).innerHTML = b.q > b.sisa ? '<span class="tr">Maksimal ' + b.sisa + '</span>' : (iv ? 'Belum ditagih ' : 'Belum dikirim ') + b.sisa + (b.q === 0 ? ', dilewati' : ''); if (iv) $('.sbt', el).textContent = b.q ? rp(b.sub) : rp(0); }); return t; }
    function gambar() { $('#isian').innerHTML = '<div class="baris" style="padding:0">' + isi().map(function (b) { var k = e(b.kode); return '<div class="bo" data-i="' + L.indexOf(b) + '"><span class="t"><b>' + e(b.nama) + '</b><span class="kecil">' + k + (iv ? ', ' + rp(b.h) + (b.d ? ', diskon ' + angkaD(b.d) + '%' : '') : '') + '</span></span><div class="bo2"><span class="jl"><button type="button" data-d="-1" aria-label="Kurangi ' + k + '">−</button><input inputmode="numeric" aria-label="Jumlah ' + k + '" value="' + b.q + '"><button type="button" data-d="1" aria-label="Tambah ' + k + '">+</button></span><span class="kecil inf"></span>' + (iv ? '<b class="sbt"></b>' : '') + '</div></div>'; }).join('') + '</div>'; hitung(); }
    var S = $('#isian'), f = $('#ft');
    S.onclick = function (ev) { var t = ev.target.closest('button'); if (!t) return; var el = t.closest('[data-i]'), b = L[el.dataset.i]; b.q = Math.min(b.sisa, Math.max(0, b.q + Number(t.dataset.d))); $('input', el).value = b.q; hitung(); };
    S.oninput = function (ev) { var b = L[ev.target.closest('[data-i]').dataset.i], v = ev.target.value.replace(/\D/g, '').slice(0, 7); ev.target.value = v; b.q = Number(v); hitung(); };
    if (f.kel) f.kel.onchange = function () { pilih = this.value; gambar(); };
    if (iv) { var geser = true; f.tempo.oninput = function () { geser = false; }; f.tanggal.onchange = function () { if (geser && this.value) f.tempo.value = tambahHari(this.value, D.atur.tempo || 0); }; }
    f.onsubmit = async function (ev) { ev.preventDefault(); var t = hitung(), A = isi().filter(function (b) { return b.q > 0; }); if (!A.length) return pesan('Isi jumlah minimal satu barang.', 1); var x = A.filter(function (b) { return b.q > b.sisa; })[0]; if (x) return pesan('Jumlah ' + x.kode + ' maksimal ' + x.sisa + '.', 1);
      var B = $('button.tbl:not(.dua)', f), br = A.map(function (b) { return { urut: b.u, jumlah: b.q }; }); B.disabled = true;
      try { var n = iv ? await rpc('terbit_invoice', { p_pesanan: o.id, p_tanggal: f.tanggal.value, p_tempo: f.tempo.value, p_catatan: f.catatan.value, p_baris: br, p_total: t.total, p_kunci: kunci }) : await rpc('terbit_surat_jalan', { p_pesanan: o.id, p_gudang: A[0].g, p_tanggal: f.tanggal.value, p_alamat: f.alamat.value, p_sopir: f.sopir.value, p_kendaraan: f.kendaraan.value, p_catatan: f.catatan.value, p_baris: br, p_kunci: kunci });
        pesan(iv ? 'Invoice terbit.' : 'Surat jalan terbit, stok berkurang.'); location.replace((iv ? '#/invoice/' : '#/surat-jalan/') + n);
      } catch (z) { B.disabled = false; if (z.code) kunci = uuid(); pesan(z.code ? terjemah(z) : 'Koneksi terputus. Tekan tombolnya sekali lagi. Dokumen tidak akan terbit dua kali.', 1); } };
    gambar();
  }

  // ---------- detail invoice ----------
  async function detailInvoice(id) {
    var H = '#/invoice/' + id, h = await Promise.all([sb.from('invoice').select('*').eq('id', id).maybeSingle(), semua('invoice_baris', '*', 'urut', function (q) { return q.eq('invoice_id', id); }), semua('pembayaran', '*', 'id', function (q) { return q.eq('invoice_id', id); }), mgr() ? semua('invoice_modal', '*', 'urut', function (q) { return q.eq('invoice_id', id); }) : []]); if (h[0].error) throw h[0].error; if (location.hash !== H) return;
    var v = h[0].data, B = h[1], P = h[2]; if (!v) { pesan('Invoice tidak ditemukan.', 1); location.hash = '#/invoice'; return; }
    var w = await Promise.all([sb.from('pesanan').select('id,nomor').eq('id', v.pesanan_id).maybeSingle(), sb.from('customer').select('wa').eq('id', v.customer_id).maybeSingle()]); if (location.hash !== H) return;
    var s = stInv(v), sisa = Number(v.sisa), total = Number(v.total), modal = 0, tanpa = B.length - h[3].length; h[3].forEach(function (m) { var b = B.filter(function (x) { return x.urut === m.urut; })[0]; if (b) modal += Number(m.modal) * b.jumlah; }); var bersih = total - v.nilai_ppn, no = (w[1].data || {}).wa || '', kop = D.brand.filter(function (b) { return b.kode === v.brand; })[0] || {};
    var teks = 'Invoice ' + v.nomor + '\n' + v.customer_nama + '\nTotal ' + rp(total) + (sisa !== total ? '\nSisa tagihan ' + rp(sisa) : '') + '\nJatuh tempo ' + tglD(v.tempo) + ((v.kop.rekening || kop.rekening) ? '\n\nPembayaran:\n' + (v.kop.rekening || kop.rekening) : '');
    halaman({ menu: 'invoice', kembali: 'invoice', judul: v.nomor, sub: v.customer_nama + ', ' + tglD(v.tanggal), kanan: '<span class="cip ' + s[1] + '">' + s[0] + '</span>',
      isi: '<div class="dua-kol"><div>' + (v.batal ? '<p class="kartu r" style="padding:12px 16px"><b>Dibatalkan: </b>' + e(v.alasan) + '</p>' : '<section class="kartu ' + (s[1] === 'g' ? 'g' : s[1] === 'r' ? 'r' : 'y') + '"><div class="kv" style="padding:0"><span style="color:inherit">Sisa tagihan</span><span>Tempo ' + tglD(v.tempo) + '</span></div><div style="font-size:26px;font-weight:700;margin:4px 0 10px">' + rp(sisa) + '</div><div class="maju"><i style="width:' + (total ? Math.round(v.dibayar / total * 100) : 100) + '%"></i></div><p style="font-size:13px;margin-top:8px">Sudah dibayar ' + rp(v.dibayar) + ' dari ' + rp(total) + '</p></section>') +
        '<div class="tombol"><a class="tbl" href="#/cetak-invoice/' + v.id + '">Cetak atau PDF</a>' + (v.batal ? '' : '<a class="tbl dua" target="_blank" rel="noopener" href="https://wa.me/' + e(no) + '?text=' + encodeURIComponent(teks) + '">WhatsApp</a>') + '</div>' +
        '<div class="kartu baris">' + B.map(function (b) { return '<div><span class="t"><b>' + e(b.nama) + '</b><span class="kecil">' + e(b.kode) + ', ' + b.jumlah.toLocaleString('id-ID') + ' x ' + rp(b.harga) + (Number(b.diskon) ? ', diskon ' + angkaD(b.diskon) + '%' : '') + '</span></span><b style="font-weight:700;flex:none">' + rp(b.subtotal) + '</b></div>'; }).join('') + '</div></div>' +
        '<div><section class="kartu" style="background:var(--sedang)">' + jumlahTotal({ sub: v.subtotal, disk: Number(v.nilai_diskon), d: v.diskon, ppn: v.nilai_ppn, total: total }, Number(v.ppn)) + '</section>' +
        (mgr() && !v.batal ? '<section class="kartu g">' + (tanpa ? '<p>Laba belum bisa dihitung. ' + tanpa + ' barang belum punya modal saat invoice terbit.</p>' : kvv('Laba kotor', rp(bersih - modal), 1, bersih < modal ? 'merah' : '') + '<p class="kecil">Sesudah PPN dikeluarkan, dengan modal saat invoice terbit.</p>') + '</section>' : '') +
        '<section class="kartu"><h2 style="margin-bottom:4px">Pembayaran</h2>' + (P.length ? '<div class="baris" style="padding:0">' + P.map(function (p) { return '<div style="' + (p.batal ? 'opacity:.7' : '') + '"><span class="t"><b>' + CB[p.cara] + ', ' + tglD(p.tanggal) + (p.batal ? ' (batal)' : '') + '</b><span class="kecil">' + e((p.batal ? p.alasan : p.catatan) || 'Dicatat ' + p.oleh_nama) + '</span></span><b style="font-weight:700' + (p.batal ? ';text-decoration:line-through' : '') + '">' + rp(p.jumlah) + '</b>' + (mgr() && !p.batal ? '<button type="button" class="teks tr" data-bb="' + p.id + '" aria-label="Batalkan pembayaran ' + rp(p.jumlah) + '">Batal</button>' : '') + '</div>'; }).join('') + '</div>' : '<p class="kecil">Belum ada pembayaran.</p>') + '</section><div id="al"></div><div id="ak" class="tombol">' + (mgr() && !v.batal && Number(v.dibayar) === 0 ? '<button type="button" class="tbl dua" id="bi">Batalkan invoice</button>' : '') + (staf() && !v.batal && sisa > 0 ? '<button type="button" class="tbl" id="cb">Catat pembayaran</button>' : '') + '</div>' +
        '<section class="kartu">' + (w[0].data ? kvv('Order', '<a href="#/order/' + v.pesanan_id + '"><b>' + e(w[0].data.nomor) + '</b></a>') : '') + kvv('Salesman', e(v.salesman_nama)) + kvv('Diterbitkan', e(v.oleh_nama) + ', ' + tgl(v.waktu)) + (v.catatan ? kvv('Catatan', e(v.catatan)) : '') + '</section></div></div>' });
    var al = $('#al'), ak = $('#ak'); async function ulang(t) { pesan(t); await detailInvoice(id); }
    if ($('#bi')) $('#bi').onclick = function () { mintaAlasan(al, ak, 'Alasan membatalkan invoice', 'Ya, batalkan', async function (x) { await rpc('batal_invoice', { p_id: v.id, p_alasan: x }); await ulang('Invoice dibatalkan.'); }); };
    app.querySelectorAll('[data-bb]').forEach(function (b) { b.onclick = function () { mintaAlasan(al, ak, 'Alasan membatalkan pembayaran ini', 'Ya, batalkan', async function (x) { await rpc('batal_bayar', { p_id: Number(b.dataset.bb), p_alasan: x }); await ulang('Pembayaran dibatalkan.'); }); }; });
    if ($('#cb')) $('#cb').onclick = function () { var kunci = uuid(), t = hariIni(); ak.style.display = 'none';
      al.innerHTML = '<form class="kartu"><h2>Catat pembayaran</h2><label class="kol">Jumlah<input class="isi" name="jumlah" inputmode="numeric" required value="' + sisa.toLocaleString('id-ID') + '"></label><label class="kol">Tanggal bayar<input class="isi" type="date" name="tanggal" required max="' + t + '" value="' + t + '"></label><label class="kol">Cara bayar<select class="isi" name="cara">' + Object.keys(CB).map(function (k) { return '<option value="' + k + '">' + CB[k] + '</option>'; }).join('') + '</select></label><label class="kol">Catatan<input class="isi" name="catatan" maxlength="200" placeholder="Boleh dikosongkan"></label><div class="tombol"><button type="button" class="tbl dua" data-t>Kembali</button><button class="tbl">Simpan pembayaran</button></div></form>';
      var f = $('form', al); f.jumlah.focus(); f.jumlah.oninput = function () { var x = this.value.replace(/\D/g, '').slice(0, 13); this.value = x ? Number(x).toLocaleString('id-ID') : ''; }; $('[data-t]', al).onclick = function () { al.innerHTML = ''; ak.style.display = ''; };
      f.onsubmit = async function (ev) { ev.preventDefault(); var n = Number(f.jumlah.value.replace(/\D/g, '')), b = f.querySelectorAll('button'); if (!n) return pesan('Isi jumlah bayar.', 1); if (n > sisa) return pesan('Jumlah bayar melebihi sisa tagihan ' + rp(sisa) + '.', 1); b.forEach(function (x) { x.disabled = true; });
        try { await rpc('catat_bayar', { p_invoice: v.id, p_tanggal: f.tanggal.value, p_jumlah: n, p_cara: f.cara.value, p_catatan: f.catatan.value, p_kunci: kunci }); await ulang(n === sisa ? 'Invoice lunas.' : 'Pembayaran tercatat.'); } catch (x) { b.forEach(function (y) { y.disabled = false; }); if (x.code) kunci = uuid(); pesan(x.code ? terjemah(x) : 'Koneksi terputus. Tekan tombolnya sekali lagi. Pembayaran tidak akan tercatat dua kali.', 1); } }; };
  }

  // ---------- detail surat jalan ----------
  async function detailSJ(id) {
    var H = '#/surat-jalan/' + id, h = await Promise.all([sb.from('surat_jalan').select('*').eq('id', id).maybeSingle(), semua('surat_jalan_baris', '*', 'urut', function (q) { return q.eq('surat_jalan_id', id); })]); if (h[0].error) throw h[0].error; if (location.hash !== H) return;
    var v = h[0].data, B = h[1]; if (!v) { pesan('Surat jalan tidak ditemukan.', 1); location.hash = '#/surat-jalan'; return; } var o = (await sb.from('pesanan').select('id,nomor').eq('id', v.pesanan_id).maybeSingle()).data; if (location.hash !== H) return;
    var s = SS[v.status], bisa = D.tugas.some(function (g) { return g.id === v.gudang_id; }) && staf(), kurang = B.reduce(function (n, b) { return n + b.sisa; }, 0);
    halaman({ menu: 'surat-jalan', kembali: 'surat-jalan', judul: v.nomor, sub: v.customer_nama + ', ' + tglD(v.tanggal), kanan: '<span class="cip ' + s[1] + '">' + s[0] + '</span>',
      isi: '<div class="dua-kol"><div>' + (v.status === 'batal' ? '<p class="kartu r" style="padding:12px 16px"><b>Dibatalkan: </b>' + e(v.alasan) + '. Stok sudah dikembalikan.</p>' : '') + '<section class="kartu" style="background:var(--biru0)">' + kvv('Gudang asal', e(gd(v.gudang_id).nama)) + kvv('Alamat kirim', e([v.alamat, v.kota].filter(Boolean).join(', ') || '-')) + kvv('Sopir', e(v.sopir || '-')) + kvv('Kendaraan', e(v.kendaraan || '-')) + (v.catatan ? kvv('Catatan', e(v.catatan)) : '') + '</section>' +
        '<div class="kartu baris">' + B.map(function (b) { return '<div><span class="t"><b>' + e(b.nama) + '</b><span class="kecil">' + e(b.kode) + ', dipesan ' + b.dipesan.toLocaleString('id-ID') + (b.sisa ? ', sisa ' + b.sisa.toLocaleString('id-ID') : '') + '</span></span><b style="font-weight:700">' + b.jumlah.toLocaleString('id-ID') + '</b></div>'; }).join('') + '</div></div><div><div class="total"><span>Total dikirim</span><b>' + B.reduce(function (n, b) { return n + b.jumlah; }, 0).toLocaleString('id-ID') + ' unit</b></div>' + (kurang && v.status !== 'batal' ? '<p class="kartu y" style="padding:12px 16px">Saat surat jalan ini terbit, masih ada ' + kurang.toLocaleString('id-ID') + ' unit yang belum dikirim.</p>' : '') +
        '<div id="al"></div><div class="tombol" id="ak"><a class="tbl dua" href="#/cetak-sj/' + v.id + '">Cetak atau PDF</a>' + (bisa && (v.status === 'dikirim' || (v.status === 'diterima' && mgr())) ? '<button type="button" class="tbl dua" id="bt">Batalkan</button>' : '') + (bisa && v.status === 'dikirim' ? '<button type="button" class="tbl" id="tr">Tandai diterima</button>' : '') + '</div><section class="kartu">' + (o ? kvv('Order', '<a href="#/order/' + o.id + '"><b>' + e(o.nomor) + '</b></a>') : '') + kvv('Diterbitkan', e(v.oleh_nama) + ', ' + tgl(v.waktu)) + (v.selesai_nama ? kvv(s[0], e(v.selesai_nama) + ', ' + tgl(v.selesai_waktu)) : '') + '</section></div></div>' });
    if ($('#tr')) $('#tr').onclick = async function () { this.disabled = true; try { await rpc('proses_surat_jalan', { p_id: v.id, p_aksi: 'terima', p_alasan: '' }); pesan('Barang ditandai diterima customer.'); } catch (x) { pesan(terjemah(x), 1); } await detailSJ(id); };
    if ($('#bt')) $('#bt').onclick = function () { mintaAlasan($('#al'), $('#ak'), 'Alasan membatalkan surat jalan', 'Ya, batalkan', async function (x) { await rpc('proses_surat_jalan', { p_id: v.id, p_aksi: 'batal', p_alasan: x }); pesan('Surat jalan dibatalkan, stok dikembalikan.'); await detailSJ(id); }); };
  }

  // ---------- cetak ----------
  function terbilang(n) {
    var S = ['', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan', 'sepuluh', 'sebelas'];
    function f(x) { return x < 12 ? S[x] : x < 20 ? f(x - 10) + ' belas' : x < 100 ? f(Math.floor(x / 10)) + ' puluh ' + f(x % 10) : x < 200 ? 'seratus ' + f(x - 100) : x < 1000 ? f(Math.floor(x / 100)) + ' ratus ' + f(x % 100) : x < 2000 ? 'seribu ' + f(x - 1000) : x < 1e6 ? f(Math.floor(x / 1000)) + ' ribu ' + f(x % 1000) : x < 1e9 ? f(Math.floor(x / 1e6)) + ' juta ' + f(x % 1e6) : x < 1e12 ? f(Math.floor(x / 1e9)) + ' miliar ' + f(x % 1e9) : f(Math.floor(x / 1e12)) + ' triliun ' + f(x % 1e12); }
    var t = (n ? f(n) : 'nol').replace(/\s+/g, ' ').trim() + ' rupiah'; return t[0].toUpperCase() + t.slice(1);
  }
  async function cetak(j, id) {
    var H = location.hash, iv = j === 'invoice', t = iv ? 'invoice' : 'surat_jalan', h = await Promise.all([sb.from(t).select('*').eq('id', id).maybeSingle(), semua(t + '_baris', '*', 'urut', function (q) { return q.eq(t + '_id', id); })]); if (h[0].error) throw h[0].error; if (location.hash !== H) return;
    var v = h[0].data, B = h[1], balik = '#/' + (iv ? 'invoice/' : 'surat-jalan/') + id; if (!v) { location.hash = '#/' + (iv ? 'invoice' : 'surat-jalan'); return; }
    var w = await Promise.all([sb.from('pesanan').select('nomor').eq('id', v.pesanan_id).maybeSingle(), v.kop.logo ? sb.from('logo_arsip').select('isi').eq('kunci', v.kop.logo).maybeSingle() : { data: null }]); if (location.hash !== H) return;
    // Kop memakai data saat dokumen terbit; bagian yang waktu itu kosong diisi dari pengaturan sekarang
    var br = D.brand.filter(function (b) { return b.kode === v.brand; })[0] || {}, k = function (x) { return v.kop[x] || (x === 'nama' ? br.kop_nama || br.nama : br[x]) || ''; }, logo = (w[1].data && w[1].data.isi) || br.logo || '', on = (w[0].data || {}).nomor || '', n = function (x) { return Number(x).toLocaleString('id-ID'); };
    function ttd(L) { return '<div class="ttd" style="grid-template-columns:repeat(' + L.length + ',minmax(0,1fr))">' + L.map(function (x) { return '<div>' + x + '<span></span><small>Nama dan tanggal</small></div>'; }).join('') + '</div>'; }
    var T = Number(v.total), P = Number(v.nilai_ppn), adaDiskon = iv && B.some(function (b) { return Number(b.diskon) > 0; });
    app.innerHTML = '<div class="cetak"><div class="alat"><a class="tbl dua" href="' + balik + '">Kembali</a><button type="button" class="tbl" id="pr">Cetak atau simpan PDF</button></div>' + (!k('alamat') ? '<p class="alat galat">Alamat di kop belum diisi.' + (mgr() ? ' <a href="#/kop"><b>Isi kop surat</b></a>' : ' Minta Manager mengisinya.') + '</p>' : '') +
      '<div class="lembar"><article class="a4">' + (v.batal || v.status === 'batal' ? '<div class="capbatal">BATAL</div>' : '') + '<header><div class="kp">' + (logo ? '<img src="' + e(logo) + '" alt="">' : '') + '<div><b>' + e(k('nama')) + '</b>' + ['alamat', 'telepon', 'email'].map(function (x) { return k(x) ? '<div>' + e(k(x)) + '</div>' : ''; }).join('') + '</div></div><div class="kn"><h1>' + (iv ? 'INVOICE' : 'SURAT JALAN') + '</h1><strong>' + e(v.nomor) + '</strong></div></header>' +
      '<section class="pihak"><div><small>' + (iv ? 'Kepada' : 'Dikirim ke') + '</small><b>' + e(v.customer_nama) + '</b>' + (v.alamat ? '<div>' + e(v.alamat) + '</div>' : '') + (v.kota ? '<div>' + e(v.kota) + '</div>' : '') + '</div><div class="kn"><small>' + (iv ? 'Tanggal invoice' : 'Tanggal kirim') + '</small><b>' + tglD(v.tanggal) + '</b>' + (iv ? '<div>Jatuh tempo ' + tglD(v.tempo) + '</div>' : '<div>Gudang asal: ' + e(gd(v.gudang_id).nama) + '</div>') + '<div>Order ' + e(on) + '</div></div></section>' +
      '<table><thead><tr><th>Kode</th><th style="width:' + (iv ? '40' : '48') + '%">Nama barang</th>' + (iv ? '<th class="n">Jumlah</th><th class="n">Harga</th>' + (adaDiskon ? '<th class="n">Diskon</th>' : '') + '<th class="n">Subtotal</th>' : '<th class="n">Dipesan</th><th class="n">Dikirim</th><th class="n">Sisa</th>') + '</tr></thead><tbody>' + B.map(function (b) { return '<tr><td>' + e(b.kode) + '</td><td>' + e(b.nama) + '</td>' + (iv ? '<td class="n">' + n(b.jumlah) + '</td><td class="n">' + n(b.harga) + '</td>' + (adaDiskon ? '<td class="n">' + (Number(b.diskon) ? angkaD(b.diskon) + '%' : '-') + '</td>' : '') + '<td class="n">' + n(b.subtotal) + '</td>' : '<td class="n">' + n(b.dipesan) + '</td><td class="n"><b>' + n(b.jumlah) + '</b></td><td class="n">' + n(b.sisa) + '</td>') + '</tr>'; }).join('') + '</tbody></table>' +
      (iv ? '<div class="jumlah">' + (Number(v.nilai_diskon) ? '<div><span>Subtotal</span><span>' + rp(v.subtotal) + '</span></div><div><span>Diskon ' + angkaD(v.diskon) + '%</span><span>-' + rp(v.nilai_diskon) + '</span></div>' : '') + (Number(v.ppn) ? '<div><span>DPP</span><span>' + rp(T - P) + '</span></div><div><span>PPN ' + angkaD(v.ppn) + '%</span><span>' + rp(P) + '</span></div>' : '') + '<div class="akhir"><span>Total</span><span>' + rp(T) + '</span></div></div>' + (Number(v.ppn) ? '<p class="ket">Harga barang sudah termasuk PPN.</p>' : '') + '<div class="bilang"><small>Terbilang</small><b>' + terbilang(T) + '</b></div>' + (k('rekening') ? '<div class="rek"><b>Pembayaran</b><div>' + e(k('rekening')) + '</div></div>' : '') + (v.catatan ? '<div class="rek"><b>Catatan</b><div>' + e(v.catatan) + '</div></div>' : '') + ttd(['Hormat kami', 'Penerima'])
        : '<div class="jumlah"><div class="akhir"><span>Total dikirim</span><span>' + n(B.reduce(function (a, b) { return a + b.jumlah; }, 0)) + ' unit</span></div></div><div class="kirim"><div><b>Pengiriman</b><div>Sopir: ' + e(v.sopir || '..............................') + '</div><div>Kendaraan: ' + e(v.kendaraan || '........................') + '</div></div>' + (v.catatan ? '<div><b>Catatan</b><div>' + e(v.catatan) + '</div></div>' : '') + '</div><p>Mohon periksa jumlah dan kondisi barang sebelum tanda tangan.</p>' + ttd(['Pengirim', 'Sopir', 'Penerima'])) + '</article></div></div>';
    document.title = v.nomor; $('#pr').onclick = function () { window.print(); };
    function pas() { var a = $('.a4'); if (a) a.style.zoom = Math.min(1, ($('.lembar').clientWidth) / 794); } pas(); window.onresize = pas;
  }

  // ---------- kop surat ----------
  function kopSurat() {
    halaman({ menu: 'lainnya', kembali: 'lainnya', judul: 'Kop surat', sub: 'Tampil di invoice dan surat jalan', isi: '<div class="dua-kol">' + D.brand.filter(function (b) { return b.kode !== 'KS'; }).map(function (b) { function i(n, l, a) { return '<label class="kol">' + l + '<input class="isi" name="' + n + '" value="' + e(b[n]) + '" ' + a + '></label>'; } return '<div><form class="kartu" data-k="' + e(b.kode) + '"><h2>' + e(b.nama) + '</h2>' + i('kop_nama', 'Nama perusahaan', 'maxlength="100" placeholder="' + e(b.nama) + '"') + i('alamat', 'Alamat', 'maxlength="300"') + i('telepon', 'Telepon atau WhatsApp', 'maxlength="60"') + i('email', 'Email', 'maxlength="100"') + '<label class="kol">Rekening pembayaran<textarea class="isi" name="rekening" rows="3" maxlength="300" placeholder="Nama bank, nomor rekening, atas nama">' + e(b.rekening) + '</textarea></label><button class="tbl">Simpan kop ' + e(b.nama) + '</button></form></div>'; }).join('') + '</div><p class="kecil">Dokumen yang sudah terbit tetap memakai kop saat diterbitkan. Bagian yang waktu itu masih kosong akan terisi otomatis.</p>' });
    app.querySelectorAll('form[data-k]').forEach(function (f) { f.onsubmit = async function (ev) { ev.preventDefault(); var b = $('.tbl', f); b.disabled = true; try { await rpc('simpan_kop', { p_kode: f.dataset.k, p_nama: f.kop_nama.value, p_alamat: f.alamat.value, p_telepon: f.telepon.value, p_email: f.email.value, p_rekening: f.rekening.value }); await muatData(); pesan('Kop surat tersimpan.'); } catch (x) { pesan(terjemah(x), 1); } b.disabled = false; }; });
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
    halaman({ menu: 'lainnya', judul: 'Lainnya', isi: '<div class="kartu baris">' + m('customer', I.customer, 'b', 'Customer', 'Kontak, alamat kirim, dan ordernya') + m('invoice', I.invoice, 'g', 'Invoice', 'Tagihan dan pembayaran') + m('surat-jalan', I['surat-jalan'], 'y', 'Surat jalan', 'Pengiriman barang') + (mgr() ? m('kop', I.kop, 'b', 'Kop surat', 'Alamat dan rekening di invoice') + m('atur-harga', I.diskon, 'g', 'Diskon, PPN, dan tempo', 'Batas diskon ' + angkaD(D.atur.batas_diskon || 0) + '%, PPN ' + angkaD(D.atur.ppn || 0) + '%') + m('gudang', I.gudang, 'y', 'Gudang', D.gudang.filter(function (g) { return g.aktif; }).length + ' gudang aktif') + m('impor', I.impor, 'b', 'Impor harga', 'Perbarui harga dari Excel atau CSV') + m('pengguna', I.pengguna, 'g', 'Pengguna', 'Peran Manager, Salesman, Admin') + m('logo', I.logo, 'r', 'Impor logo', 'K&amp;S, KNS, MONZO') : '') + '</div>' +
      '<section class="kartu"><h2>Akun saya</h2><div class="kv"><span>Nama</span><span>' + e(saya.nama || '-') + '</span></div><div class="kv"><span>Email</span><span style="overflow-wrap:anywhere">' + e(saya.email) + '</span></div><div class="kv"><span>Peran</span><span>' + PERAN[saya.peran] + '</span></div><form id="fs" style="margin-top:12px"><label class="kol">Kata sandi baru<input class="isi" type="password" name="p" minlength="8" autocomplete="new-password" required placeholder="Minimal 8 karakter"></label><button class="tbl dua">Ganti kata sandi</button></form></section><button type="button" class="tbl dua" id="keluar">Keluar</button><p class="kecil">FAEYZA tahap 4: katalog, stok, order, invoice, dan surat jalan.</p>' });
    $('#keluar').onclick = keluar;
    $('#fs').onsubmit = async function (ev) { ev.preventDefault(); var r = await sb.auth.updateUser({ password: ev.target.p.value }); if (r.error) return pesan(terjemah(r.error), 1); ev.target.reset(); pesan('Kata sandi diganti.'); };
  }

  // ---------- masuk ----------
  async function keluar() { await sb.auth.signOut({ scope: 'local' }); D = saya = null; F = {}; KO = { q: '', s: '', n: 50 }; KC = { q: '', n: 60 }; KV = { invoice: { q: '', s: '', n: 50 }, sj: { q: '', s: '', n: 50 } }; KS = { q: '', g: 0, saring: '', tampil: 60 }; K = { q: '', kel: 'Semua', saring: '', tampil: 60 }; history.replaceState(null, '', '#/beranda'); masuk(); }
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
    if (dari === 'katalog') posisi = simpanY; var R = { beranda: beranda, katalog: katalog, produk: function () { return produk(h[1]); }, lainnya: lainnya, stok: stok, order: function () { return h[1] ? detailOrder(h[1]) : order(); }, 'buat-order': function () { return buatOrder(); }, 'ubah-order': function () { return buatOrder(h[1]); }, customer: function () { return customer(h[1], h[2]); }, invoice: function () { return h[1] ? detailInvoice(h[1]) : daftarJual('invoice'); }, 'surat-jalan': function () { return h[1] ? detailSJ(h[1]) : daftarJual('sj'); }, 'cetak-invoice': function () { return cetak('invoice', h[1]); }, 'cetak-sj': function () { return cetak('sj', h[1]); } };
    if (saya.peran !== 'salesman') { R['stok-masuk'] = function () { return formStok('masuk'); }; R.transfer = function () { return formStok('transfer'); }; R.opname = function () { return formStok('opname'); }; R.dokumen = function () { return dokumen(h[1]); }; R['impor-stok'] = imporStok; R['buat-invoice'] = function () { return terbit('invoice', h[1]); }; R['buat-surat-jalan'] = function () { return terbit('sj', h[1]); }; }
    if (mgr()) { R.impor = impor; R.pengguna = pengguna; R.logo = logo; R.gudang = function () { return gudang(h[1]); }; R['atur-harga'] = aturHarga; R.kop = kopSurat; }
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
