/* CampusStay marketing site: menu, Android check, QR code and contact details. No tracking. */
(function () {
  "use strict";

  /* ---- 1. YOUR CONTACT DETAILS: fill these in. Leave "" to keep the placeholder. ----
     email:    for example "hello@yourdomain.com"
     whatsapp: digits only with country code, for example "2348012345678"            */
  var CONTACT = { email: "zetraworld0@gmail.com", whatsapp: "2348056604409" };

  var $ = function (s) { return document.querySelector(s); };

  /* ---- 2. Mobile menu ---- */
  var nav = $("#nav"), burger = $("#burger"), menu = $("#menu");
  function setMenu(open) {
    nav.classList.toggle("open", open);
    burger.setAttribute("aria-expanded", open ? "true" : "false");
    burger.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    document.body.style.overflow = open ? "hidden" : "";
  }
  burger.addEventListener("click", function () { setMenu(!nav.classList.contains("open")); });
  menu.addEventListener("click", function (e) { if (e.target.closest("a")) setMenu(false); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") setMenu(false); });
  window.addEventListener("resize", function () { if (window.innerWidth > 959) setMenu(false); });

  /* ---- 3. Footer year ---- */
  $("#year").textContent = new Date().getFullYear();

  /* ---- 4. Contact details ---- */
  if (CONTACT.email) {
    var e = $("#contact-email"); e.href = "mailto:" + CONTACT.email; e.textContent = CONTACT.email; e.classList.remove("ph");
  }
  if (CONTACT.whatsapp) {
    var w = $("#contact-wa"); w.href = "https://wa.me/" + CONTACT.whatsapp; w.textContent = "+" + CONTACT.whatsapp; w.classList.remove("ph");
  }

  /* ---- 5. Android check: show download buttons on Android, QR code on other devices ---- */
  var isAndroid = /android/i.test(navigator.userAgent);
  var box = $("#not-android"), btns = $("#dl-android");
  if (!isAndroid) {
    btns.hidden = true; box.hidden = false;
    var pageUrl = window.location.href.split("#")[0];
    $("#page-url").textContent = pageUrl;
    drawQr(pageUrl, $("#qr-canvas"));
    $("#show-links").addEventListener("click", function () { btns.hidden = false; box.hidden = true; });
  }

  /* ---- 6. Small QR code generator (byte mode, error level L, versions 1 to 10) ---- */
  function drawQr(text, canvas) {
    var m = makeQr(text);
    if (!m) { canvas.hidden = true; return; }
    var n = m.length, s = 8, b = 4;
    canvas.width = canvas.height = (n + b * 2) * s;
    var c = canvas.getContext("2d");
    c.fillStyle = "#fff"; c.fillRect(0, 0, canvas.width, canvas.height);
    c.fillStyle = "#0A2457";
    for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) if (m[y][x]) c.fillRect((x + b) * s, (y + b) * s, s, s);
  }
  function makeQr(text) {
    var ECC = [0, 7, 10, 15, 20, 26, 18, 20, 24, 30, 18], BLK = [0, 1, 1, 1, 1, 1, 2, 2, 2, 2, 4];
    function rawBits(v) {
      var r = (16 * v + 128) * v + 64;
      if (v >= 2) { var a = Math.floor(v / 7) + 2; r -= (25 * a - 10) * a - 55; if (v >= 7) r -= 36; }
      return r;
    }
    var bytes = Array.prototype.slice.call(new TextEncoder().encode(text)), ver, dc;
    for (ver = 1; ver <= 10; ver++) {
      dc = (rawBits(ver) >> 3) - ECC[ver] * BLK[ver];
      if (4 + (ver < 10 ? 8 : 16) + bytes.length * 8 <= dc * 8) break;
    }
    if (ver > 10) return null;
    var bits = [];
    function put(v, len) { for (var i = len - 1; i >= 0; i--) bits.push((v >>> i) & 1); }
    put(4, 4); put(bytes.length, ver < 10 ? 8 : 16);
    bytes.forEach(function (x) { put(x, 8); });
    put(0, Math.min(4, dc * 8 - bits.length));
    while (bits.length % 8) bits.push(0);
    for (var pad = 0xEC; bits.length < dc * 8; pad ^= 0xEC ^ 0x11) put(pad, 8);
    var data = [];
    for (var i = 0; i < bits.length; i += 8) { var v = 0; for (var j = 0; j < 8; j++) v = (v << 1) | bits[i + j]; data.push(v); }

    function mul(x, y) { var z = 0; for (var i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11D); z ^= ((y >>> i) & 1) * x; } return z; }
    function divisor(d) {
      var r = []; for (var i = 0; i < d - 1; i++) r.push(0); r.push(1);
      var root = 1;
      for (i = 0; i < d; i++) { for (var j = 0; j < r.length; j++) { r[j] = mul(r[j], root); if (j + 1 < r.length) r[j] ^= r[j + 1]; } root = mul(root, 2); }
      return r;
    }
    function remainder(dat, div) {
      var r = div.map(function () { return 0; });
      dat.forEach(function (b) { var f = b ^ r.shift(); r.push(0); div.forEach(function (co, k) { r[k] ^= mul(co, f); }); });
      return r;
    }
    var nb = BLK[ver], el = ECC[ver], raw = rawBits(ver) >> 3, shortLen = Math.floor(raw / nb), nShort = nb - raw % nb, blocks = [], k = 0, div = divisor(el);
    for (i = 0; i < nb; i++) {
      var dat = data.slice(k, k + shortLen - el + (i < nShort ? 0 : 1)); k += dat.length;
      var ecc = remainder(dat, div); if (i < nShort) dat.push(0); blocks.push(dat.concat(ecc));
    }
    var all = [];
    for (i = 0; i < blocks[0].length; i++) blocks.forEach(function (bl, j) { if (i !== shortLen - el || j >= nShort) all.push(bl[i]); });

    var size = ver * 4 + 17, mod = [], fn = [];
    for (i = 0; i < size; i++) { mod.push(new Array(size).fill(false)); fn.push(new Array(size).fill(false)); }
    function setFn(x, y, d) { mod[y][x] = d; fn[y][x] = true; }
    for (i = 0; i < size; i++) { setFn(6, i, i % 2 === 0); setFn(i, 6, i % 2 === 0); }
    function finder(cx, cy) {
      for (var dy = -4; dy <= 4; dy++) for (var dx = -4; dx <= 4; dx++) {
        var dist = Math.max(Math.abs(dx), Math.abs(dy)), xx = cx + dx, yy = cy + dy;
        if (xx >= 0 && xx < size && yy >= 0 && yy < size) setFn(xx, yy, dist !== 2 && dist !== 4);
      }
    }
    finder(3, 3); finder(size - 4, 3); finder(3, size - 4);
    var pos = [];
    if (ver > 1) {
      var na = Math.floor(ver / 7) + 2, step = Math.ceil((ver * 4 + 4) / (na * 2 - 2)) * 2; pos = [6];
      for (var p = size - 7; pos.length < na; p -= step) pos.splice(1, 0, p);
    }
    pos.forEach(function (ax, a) { pos.forEach(function (ay, b) {
      if ((a === 0 && b === 0) || (a === 0 && b === pos.length - 1) || (a === pos.length - 1 && b === 0)) return;
      for (var dy = -2; dy <= 2; dy++) for (var dx = -2; dx <= 2; dx++) setFn(ax + dx, ay + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
    }); });
    function bit(x, i) { return ((x >>> i) & 1) !== 0; }
    function format(mask) {
      var d = (1 << 3) | mask, r = d;
      for (var q = 0; q < 10; q++) r = (r << 1) ^ ((r >>> 9) * 0x537);
      var f = ((d << 10) | r) ^ 0x5412, t;
      for (t = 0; t <= 5; t++) setFn(8, t, bit(f, t));
      setFn(8, 7, bit(f, 6)); setFn(8, 8, bit(f, 7)); setFn(7, 8, bit(f, 8));
      for (t = 9; t < 15; t++) setFn(14 - t, 8, bit(f, t));
      for (t = 0; t < 8; t++) setFn(size - 1 - t, 8, bit(f, t));
      for (t = 8; t < 15; t++) setFn(8, size - 15 + t, bit(f, t));
      setFn(8, size - 8, true);
    }
    format(0);
    if (ver >= 7) {
      var vr = ver; for (i = 0; i < 12; i++) vr = (vr << 1) ^ ((vr >>> 11) * 0x1F25);
      var vb = (ver << 12) | vr;
      for (i = 0; i < 18; i++) { var a2 = size - 11 + (i % 3), b2 = Math.floor(i / 3); setFn(a2, b2, bit(vb, i)); setFn(b2, a2, bit(vb, i)); }
    }
    var idx = 0;
    for (var right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (var vert = 0; vert < size; vert++) for (var jj = 0; jj < 2; jj++) {
        var x = right - jj, up = ((right + 1) & 2) === 0, y = up ? size - 1 - vert : vert;
        if (!fn[y][x] && idx < all.length * 8) { mod[y][x] = bit(all[idx >>> 3], 7 - (idx & 7)); idx++; }
      }
    }
    for (var yy = 0; yy < size; yy++) for (var xx = 0; xx < size; xx++) if (!fn[yy][xx] && (xx + yy) % 2 === 0) mod[yy][xx] = !mod[yy][xx];
    format(0);
    return mod;
  }
})();
