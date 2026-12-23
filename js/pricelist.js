// Membaca pricelist (.xlsx atau .csv) menjadi baris produk. Mengenali format sheet PRICELIST KNS.
(function (w) {
  function angka(v) {
    if (typeof v === 'number') return isFinite(v) ? v : NaN;
    var s = String(v == null ? '' : v).replace(/rp|\s/gi, ''); if (!s) return null;
    if (/^\d{1,3}([.,]\d{3})+$/.test(s)) s = s.replace(/[.,]/g, '');                       // 36.990 atau 36,990
    else if (/^\d{1,3}(\.\d{3})+,\d+$/.test(s)) s = s.replace(/\./g, '').replace(',', '.'); // 36.990,50
    else if (/^\d{1,3}(,\d{3})+\.\d+$/.test(s)) s = s.replace(/,/g, '');                    // 36,990.50
    else s = s.replace(',', '.');
    return /^\d+(\.\d+)?$/.test(s) ? Number(s) : NaN;
  }
  function csv(t) {
    t = t.replace(/^\uFEFF/, ''); var satu = t.split('\n')[0], p = [';', '\t', ','].sort(function (a, b) { return satu.split(b).length - satu.split(a).length; })[0];
    var out = [], r = [], c = '', q = false;
    for (var i = 0; i < t.length; i++) { var h = t[i];
      if (q) { if (h === '"') { if (t[i + 1] === '"') { c += '"'; i++; } else q = false; } else c += h; }
      else if (h === '"') q = true; else if (h === p) { r.push(c); c = ''; }
      else if (h === '\n') { r.push(c.replace(/\r$/, '')); out.push(r); r = []; c = ''; } else c += h; }
    if (c || r.length) { r.push(c.replace(/\r$/, '')); out.push(r); }
    return out;
  }
  function teks(v) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim(); }
  function kolom(h) {
    var n = h.map(function (x) { return teks(x).toLowerCase(); });
    function cari(daftar) { for (var i = 0; i < daftar.length; i++) { var k = n.indexOf(daftar[i]); if (k > -1) return k; } return -1; }
    return { kode: cari(['kode', 'kode produk', 'sku']), nama: cari(['nama produk', 'nama barang', 'nama', 'description', 'deskripsi']), harga: cari(['harga', 'harga normal', 'harga jual']),
      modal: cari(['harga modal', 'modal', 'hpp']), kategori: cari(['kategori']) };
  }
  // rows: array dua dimensi. Hasil: { baris: [...], gagal: [{baris, sebab}], adaModal }
  function baca(rows, lanjut, tab) {
    var hi = -1, k; for (var i = 0; i < Math.min(rows.length, 30); i++) { k = kolom(rows[i] || []); if (k.kode > -1 && k.nama > -1 && k.harga > -1) { hi = i; break; } }
    if (hi < 0) throw new Error('Judul kolom KODE, NAMA PRODUK, dan HARGA tidak ditemukan di 30 baris pertama.');
    var out = lanjut ? lanjut.baris : [], gagal = lanjut ? lanjut.gagal : [], lihat = lanjut ? lanjut.lihat : {}, kat = '', g0 = gagal.length;
    for (i = hi + 1; i < rows.length; i++) { var r = rows[i] || [], kode = teks(r[k.kode]), nama = teks(r[k.nama]);
      if (!kode) { if (nama) gagal.push({ baris: i + 1, sebab: 'Kode kosong: ' + nama }); else if (k.kategori < 0 && teks(r[0])) kat = teks(r[0]); continue; }
      var h = angka(r[k.harga]), m = k.modal > -1 ? angka(r[k.modal]) : null, s = '';
      if (!nama) s = 'Nama kosong'; else if (!(h > 0)) s = 'Harga bukan angka'; else if (lihat[kode]) s = 'Kode ganda, sama dengan baris ' + lihat[kode]; else if (m !== null && isNaN(m)) s = 'Modal bukan angka';
      if (s) { gagal.push({ baris: i + 1, sebab: s + ' (' + kode + ')' }); continue; }
      lihat[kode] = i + 1;
      out.push({ kode: kode, nama: nama, harga: Math.round(h + 1e-6), modal: m > 0 ? Math.round(m * 100) / 100 : null, kategori: (k.kategori > -1 ? teks(r[k.kategori]) : kat) || null }); }
    if (tab) gagal.slice(g0).forEach(function (g) { g.tab = tab; }); return { baris: out, gagal: gagal, lihat: lihat, adaModal: k.modal > -1 };
  }
  // Membaca stok: kolom KODE dan JUMLAH. Hasil: { baris: [{id, jumlah}], gagal, lewat }
  function bacaStok(rows, produk) {
    var kk = ['kode', 'kode produk', 'sku'], kj = ['jumlah', 'stok', 'stock', 'qty', 'quantity', 'jumlah stok', 'stok akhir'], hi = -1, a, b;
    for (var i = 0; i < Math.min(rows.length, 30) && hi < 0; i++) { var n = (rows[i] || []).map(function (x) { return teks(x).toLowerCase(); }); a = n.findIndex(function (x) { return kk.indexOf(x) > -1; }); b = n.findIndex(function (x) { return kj.indexOf(x) > -1; }); if (a > -1 && b > -1) hi = i; }
    if (hi < 0) throw new Error('Judul kolom KODE dan JUMLAH tidak ditemukan di 30 baris pertama.');
    var peta = {}, lihat = {}, out = [], gagal = [], lewat = 0; produk.forEach(function (p) { peta[p.kode.toUpperCase()] = p.id; });
    for (i = hi + 1; i < rows.length; i++) { var r = rows[i] || [], kode = teks(r[a]); if (!kode) continue; if (teks(r[b]) === '') { lewat++; continue; }
      var j = angka(r[b]), id = peta[kode.toUpperCase()], s = !id ? 'Kode tidak ada di katalog' : !(j >= 0) || j !== Math.floor(j) || j > 1000000 ? 'Jumlah harus angka bulat 0 atau lebih' : lihat[id] ? 'Kode ganda, sama dengan baris ' + lihat[id] : '';
      if (s) { gagal.push({ baris: i + 1, sebab: s + ' (' + kode + ')' }); continue; } lihat[id] = i + 1; out.push({ id: id, jumlah: j }); }
    return { baris: out, gagal: gagal, lewat: lewat };
  }
  w.Pricelist = { angka: angka, csv: csv, baca: baca, bacaStok: bacaStok };
})(typeof window !== 'undefined' ? window : globalThis);
