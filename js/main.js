/* Thư mời Lễ tốt nghiệp — JS thuần, không thư viện.
   Quy tắc: mọi dữ liệu từ URL/JSON chỉ gán bằng textContent; mọi đường dẫn tương đối. */
(function () {
  "use strict";

  var doc = document.documentElement;
  doc.classList.add("js-ok"); // báo cho đoạn script trong <head>: main.js đã chạy, không cần tắt chế độ JS
  var reduceMQ = window.matchMedia("(prefers-reduced-motion: reduce)");

  /* ------------------------------------------------------------------
   * 1. Cá nhân hóa: ?id=<id> -> guests/<id>.json
   * ------------------------------------------------------------------ */
  var ID_RE = /^[a-z0-9-]{3,40}$/;

  // Thân thư theo nhóm (docs/brief.md). {self}/{Self} = đại từ tự xưng; {you}/{You} = danh xưng người nhận.
  var COPY = {
    "default": {
      self: "mình",
      you: "",
      greeting: "Thân mời bạn",
      signature: "Nguyễn Hữu Bền",
      body: [
        "{Self} tốt nghiệp rồi.",
        "Chiều Chủ nhật này, {self} muốn được gặp những người đã đi cùng {self} suốt mấy năm qua. Ghé trường một lúc, chụp với {self} vài tấm ảnh, vậy là đủ\u00a0vui."
      ],
      arrive: "Đến trường thì gọi cho {self}, {self} ra đón. Cứ ngồi chờ ở sảnh\u00a0I.",
      closing: "Đến được hay không, nhắn {self} một tiếng là\u00a0được."
    },
    banbe: { signature: "Bền", you: "bạn" },
    // Anh chị khóa trên: em - anh/chị (danh xưng lấy từ chữ đầu của tên, xem defaultYou)
    anhchi: { self: "em", you: "anh chị", signature: "Bền" },
    thayco: {
      self: "em",
      you: "thầy cô",
      signature: "Em, Nguyễn Hữu Bền",
      body: [
        "{Self} đã hoàn thành chương trình cử nhân.",
        "Chiều Chủ nhật này, {self} rất mong được gặp {you} ở trường, để nói lời cảm ơn trực tiếp và chụp cùng nhau vài tấm ảnh."
      ],
      arrive: "{You} đến trường thì gọi {self}, {self} ra đón ở\u00a0sảnh\u00a0I\u00a0ạ.",
      closing: "{You} có đến được không, nhắn {self} một\u00a0tiếng\u00a0ạ."
    },
    giadinh: {
      self: "con",
      you: "người nhà",
      body: [
        "{Self} tốt nghiệp rồi.",
        "Chiều Chủ nhật này, {self} mong được đón {you} ở trường, cùng chụp vài tấm ảnh kỷ niệm."
      ],
      arrive: "Đến trường thì gọi cho {self}, {self} ra đón. Cứ ngồi chờ ở sảnh\u00a0I."
    },
    // Bạn riêng (không thuộc nhóm bạn bè chung): mình - cậu, thân thư như giadinh
    banrieng: {
      self: "mình",
      you: "cậu",
      signature: "Bền",
      body: [
        "{Self} tốt nghiệp rồi.",
        "Chiều Chủ nhật này, {self} mong được đón {you} ở trường, cùng chụp vài tấm ảnh kỷ niệm."
      ]
    }
  };

  function pick(group) {
    var base = COPY["default"];
    var g = Object.prototype.hasOwnProperty.call(COPY, group) ? COPY[group] : {};
    var out = {};
    for (var k in base) out[k] = Object.prototype.hasOwnProperty.call(g, k) ? g[k] : base[k];
    return out;
  }

  function str(v, max) {
    if (typeof v !== "string") return "";
    v = v.replace(/[\u0000-\u001F\u007F]/g, " ").trim();
    return v.length > max ? v.slice(0, max) : v;
  }

  function cap(t) { return t.charAt(0).toUpperCase() + t.slice(1); }

  function fill(tpl, self, you) {
    return tpl.replace(/\{self\}/g, self).replace(/\{Self\}/g, cap(self))
              .replace(/\{you\}/g, you).replace(/\{You\}/g, cap(you));
  }

  // Điền mẫu thư (letters.json): {addr}, {you}, {self}. Placeholder đứng đầu câu (đầu dòng, sau . ! ? …) tự viết hoa chữ đầu.
  // Trả về chuỗi thuần; nơi dùng chỉ gán bằng textContent.
  function fillLetter(tpl, vars) {
    return String(tpl).split("\n").map(function (line) {
      var out = "", last = 0, re = /\{(addr|you|self)\}/g, m;
      while ((m = re.exec(line))) {
        out += line.slice(last, m.index);
        var v = vars[m[1]] || "";
        if (v && (!out.trim() || /[.!?…]\s*$/.test(out))) v = v.charAt(0).toUpperCase() + v.slice(1);
        out += v;
        last = m.index + m[0].length;
      }
      return out + line.slice(last);
    }).join("\n");
  }

  // Danh xưng mặc định theo nhóm khi cột you trống: anhchi/thayco lấy từ chữ đầu của tên
  function defaultYou(group, name, fallback) {
    var m = /^(anh|chị|thầy|cô)(?=\s|$)/i.exec((name || "").trim());
    if ((group === "anhchi" || group === "thayco") && m) return m[1].toLowerCase();
    return fallback;
  }

  // Gán text, bọc tên riêng (needle đầu tiên tìm thấy, đứng riêng như một từ) trong <span class="name">.
  // Chỉ dùng createElement + textContent.
  function isLetter(ch) { return !!ch && /\p{L}/u.test(ch); }
  function findName(text, needles) {
    for (var k = 0; k < needles.length; k++) {
      var n = needles[k];
      if (!n) continue;
      var from = 0, i;
      while ((i = text.indexOf(n, from)) !== -1) {
        if (!isLetter(text.charAt(i - 1)) && !isLetter(text.charAt(i + n.length))) return [i, n.length];
        from = i + 1;
      }
    }
    return null;
  }
  function fillNamed(el, text, needles) {
    el.textContent = "";
    var m = findName(text, needles);
    if (!m) { el.textContent = text; return; }
    var span = document.createElement("span");
    span.className = "name";
    span.textContent = text.slice(m[0], m[0] + m[1]);
    if (m[0]) el.appendChild(document.createTextNode(text.slice(0, m[0])));
    el.appendChild(span);
    if (m[0] + m[1] < text.length) el.appendChild(document.createTextNode(text.slice(m[0] + m[1])));
  }
  function setNamed(field, text, needles) {
    var el = document.querySelector('[data-f="' + field + '"]');
    if (el) fillNamed(el, text, needles);
    return el;
  }
  var HOST_NAMES = ["Nguyễn Hữu Bền", "Bền"];
  function guestNames(name) {
    var words = name.split(/\s+/);
    return [name, words[words.length - 1]];
  }

  function setText(field, text) {
    var el = document.querySelector('[data-f="' + field + '"]');
    if (el) el.textContent = text;
    return el;
  }

  // Như setText, nhưng chữ "I" sau "sảnh" bọc trong span.serif-i (Cormorant). Chỉ dùng text node.
  var HALL_RE = /[Ss]ảnh\u00a0I(?![A-Za-z])/;
  function setHallText(field, text) {
    var el = document.querySelector('[data-f="' + field + '"]') || document.querySelector("[data-" + field + "]");
    if (!el) return;
    var m = HALL_RE.exec(text);
    if (!m) { el.textContent = text; return; }
    var cut = m.index + m[0].length - 1;
    var span = document.createElement("span");
    span.className = "serif-i";
    span.textContent = "I";
    el.textContent = "";
    el.appendChild(document.createTextNode(text.slice(0, cut)));
    el.appendChild(span);
    el.appendChild(document.createTextNode(text.slice(cut + 1)));
  }

  /* Khối "Hẹn gặp": câu chữ theo {you}; hết giờ thì đổi sang lời cảm ơn */
  var meet = { you: "bạn", ended: false };
  function renderMeet() {
    var l2 = document.querySelector("[data-meet-l2]");
    if (l2) { // chỉ tô đỏ danh xưng {you}; dựng bằng createElement + textContent
      var you = document.createElement("span");
      you.className = "name";
      you.textContent = meet.you;
      l2.textContent = "có ";
      l2.appendChild(you);
      l2.appendChild(document.createTextNode(" là vui."));
    }
    var el = document.querySelector("[data-meet]");
    if (el && meet.ended) el.textContent = "Cảm ơn " + meet.you + " đã đến.";
  }

  function render(guest) {
    var c = pick(guest.group);
    var self = guest.self || c.self;
    var you = guest.you || defaultYou(guest.group, guest.name, c.you);

    var greeting = guest.greeting || c.greeting;
    if (!/[,.:!?…]$/.test(greeting)) greeting += ",";
    setNamed("greeting", greeting, guestNames(guest.name || ""));
    // Hero: "Thân mời," / "Kính mời," và cách gọi khách (cột addr; trống thì theo nhóm)
    var gnm = str(guest.name, 60);
    var plain = guest.group === "thayco" || guest.group === "giadinh" || guest.group === "anhchi";
    var addr = str(guest.addr, 60) || (gnm ? (plain ? gnm : "bạn " + gnm) : "bạn");
    var invite = str(guest.invite, 20) || (guest.group === "thayco" ? "Kính mời," : "Thân mời,");
    setText("invite", invite);
    setText("addr", addr);

    // Màn mở đầu: "Gửi {name}, …" lấy cột name (đỏ), không có tên thì "Gửi bạn, …"
    var introEl = document.querySelector('[data-f="intro"]');
    if (introEl) {
      var gname = str(guest.name, 60);
      introEl.textContent = "";
      introEl.appendChild(document.createTextNode("Gửi "));
      if (gname) {
        var gs = document.createElement("span");
        gs.className = "name";
        gs.textContent = gname;
        introEl.appendChild(gs);
      } else {
        introEl.appendChild(document.createTextNode("bạn"));
      }
      introEl.appendChild(document.createTextNode(", …"));
      introEl.classList.toggle("is-long", ("Gửi " + (gname || "bạn") + ", …").length > 20); // tên dài thì hạ cỡ
    }

    var note = setText("note", guest.note || "");
    if (note) note.hidden = !guest.note;

    var body = document.querySelector('[data-f="body"]');
    if (body) {
      body.textContent = "";
      c.body.forEach(function (line) {
        var p = document.createElement("p");
        p.textContent = fill(line, self, you);
        body.appendChild(p);
      });
    }
    setNamed("signature", guest.signature || c.signature, HOST_NAMES);
    meet.you = you || "bạn";
    renderMeet();
    setHallText("arrive", fill(c.arrive, self, you));
    setHallText("closing", fill(c.closing, self, you));
  }

  var persDone = false, persCbs = [];
  function whenPersonalized(fn) { if (persDone) fn(); else persCbs.push(fn); }
  function personalized() {
    persDone = true;
    persCbs.splice(0).forEach(function (fn) { fn(); });
    if (typeof maybeReveal === "function") maybeReveal();
  }

  function personalize() {
    var id = null;
    try { id = new URLSearchParams(location.search).get("id"); } catch (e) { /* URL lạ: bỏ qua */ }
    var done = function () { doc.classList.remove("is-personalizing"); personalized(); };
    if (!id || !ID_RE.test(id)) { done(); return; }

    var req = window.__guestReq || fetch("guests/" + id + ".json", { cache: "no-cache", credentials: "omit" });
    window.__guestReq = null;
    Promise.resolve(req)
      .then(function (r) { return r && r.ok ? r.json() : null; })
      .then(function (d) {
        if (!d || typeof d !== "object") return;
        var guest = {
          name: str(d.name, 80),
          group: str(d.group, 20),
          greeting: str(d.greeting, 120),
          note: str(d.note, 400),
          self: str(d.self, 12),
          you: str(d.you, 20),
          signature: str(d.signature, 80)
        };
        if (!guest.greeting && guest.name) guest.greeting = "Gửi " + guest.name;
        if (!guest.greeting) return;
        render(guest);
      })
      .catch(function () { /* id sai/404/mạng lỗi: giữ thư mời chung, không báo lỗi */ })
      .then(done);
  }

  /* ------------------------------------------------------------------
   * 2. Chạy/dừng chuyển động theo khả kiến (viewport + tab)
   * ------------------------------------------------------------------ */
  function watchRunning(el) {
    var inView = false;
    function update() {
      var run = inView && !document.hidden && !reduceMQ.matches;
      el.classList.toggle("is-running", run);
    }
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) {
        inView = entries[entries.length - 1].isIntersecting;
        update();
      }).observe(el);
    } else {
      inView = true;
    }
    document.addEventListener("visibilitychange", update);
    if (reduceMQ.addEventListener) reduceMQ.addEventListener("change", update);
    update();
  }

  /* ------------------------------------------------------------------
   * 3. Dải phim
   * ------------------------------------------------------------------ */
  // Biến thể cho ảnh lặp (ít ảnh): điểm nhìn + độ phóng. Ảnh 3:2 trong khung 3:2 không dư chỗ,
  // nên điểm nhìn đặt bằng transform-origin (phóng về phía điểm đó) chứ không chỉ object-position.
  var VARIANTS = [
    ["50% 50%", 1.0], ["20% 25%", 1.6], ["75% 35%", 1.35],
    ["40% 80%", 1.8], ["85% 70%", 1.5], ["30% 45%", 2.1]
  ];
  var MAX_PER_ROW = 22;
  var film = document.querySelector(".film");
  var photos = null;

  function px(el, name) {
    return parseFloat(getComputedStyle(el).getPropertyValue(name)) || 0;
  }

  // Ảnh dải phim chỉ tải khi dải phim cách màn hình <= 600px (không phụ thuộc ngưỡng lazy của trình duyệt)
  function loadImg(img) {
    var src = img.getAttribute("data-src");
    if (!src) return;
    img.srcset = img.getAttribute("data-srcset");
    img.src = src;
    img.removeAttribute("data-src");
    img.removeAttribute("data-srcset");
  }

  function makeFrame(p, i, vary, eager, hidden) {
    var cell = document.createElement("div");
    cell.className = "frame";
    var win = document.createElement("div");
    win.className = "frame__win";
    var img = document.createElement("img");
    // Gán thuộc tính trước, src sau cùng: gán src là trình duyệt tải ngay
    img.sizes = "(min-width: 768px) 240px, 180px";
    img.width = 360;
    img.height = 240;
    img.alt = "";
    img.decoding = "async";
    img.setAttribute("data-src", "assets/photos/" + p.id + "-360.webp");
    img.setAttribute("data-srcset", "assets/photos/" + p.id + "-360.webp 360w, assets/photos/" + p.id + "-480.webp 480w");
    if (eager) loadImg(img);
    if (vary) {
      var v = VARIANTS[i % VARIANTS.length];
      img.style.transformOrigin = v[0];
      img.style.transform = "scale(" + v[1] + ")";
    }
    win.appendChild(img);
    cell.appendChild(win);
    if (hidden) cell.setAttribute("aria-hidden", "true");
    return cell;
  }

  function rowLists(strip) {
    // Chỉ nhận id đúng mẫu do optimize_images.py sinh ra (dùng để ghép đường dẫn ảnh)
    var list = strip.filter(function (p) { return p && /^strip-\d{2,3}$/.test(p.id); });
    if (!list.length) return [[], []];
    var a, b;
    if (list.length <= 2) {
      a = list.slice();
      b = list.slice().reverse();
    } else {
      a = list.filter(function (_, i) { return i % 2 === 0; });
      b = list.filter(function (_, i) { return i % 2 === 1; });
    }
    return [a.slice(0, MAX_PER_ROW), b.slice(0, MAX_PER_ROW)];
  }

  var eagerImages = false;

  // Nền lưới ảnh của "Lời tri ân": lặp ảnh dải phim từ photos.json, tải khi gần vào màn hình
  // Dải ảnh dưới bảng kính của khối thông tin: ảnh đầu tiên trong photos.json
  function buildInfoPhoto() {
    var box = document.querySelector(".info__photo");
    if (!box || !photos) return;
    // Ảnh dải nền "band" (indi); thiếu thì dùng ảnh dải phim đầu tiên
    var b = photos.band && photos.band.id === "band" ? photos.band : null;
    var p = b || (photos.strip || []).filter(function (q) { return q && /^strip-\d{2,3}$/.test(q.id); })[0];
    if (!p) return;
    var img = document.createElement("img");
    img.alt = "";
    img.decoding = "async";
    img.width = 1280;
    img.height = 854;
    var s1 = b ? "assets/photos/band-800.webp" : "assets/photos/" + p.id + "-480.webp";
    img.setAttribute("data-src", s1);
    img.setAttribute("data-srcset", b ? "assets/photos/band-800.webp 800w, assets/photos/band-1280.webp 1280w" : s1 + " 480w");
    img.sizes = "100vw";
    var bx = Number(p.focusX), by = Number(p.focus);
    if (b && isFinite(bx) && isFinite(by)) img.style.objectPosition = Math.max(0, Math.min(100, bx)) + "% " + Math.max(0, Math.min(100, by)) + "%";
    box.textContent = "";
    box.appendChild(img);
    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (es) {
        if (es.some(function (e) { return e.isIntersecting; })) { loadImg(img); io.disconnect(); }
      }, { rootMargin: "600px 0px" });
      io.observe(box);
    } else {
      loadImg(img);
    }
  }

  function buildThanksBg() {
    var bg = document.querySelector(".thanks__bg");
    if (!bg || !photos) return;
    // Ô vuông từ ảnh indi (grid-NN); thiếu thì dùng ảnh dải phim
    var grid = (photos.grid || []).filter(function (p) { return p && /^grid-\d{2}$/.test(p.id); });
    var list = grid.length ? grid : (photos.strip || []).filter(function (p) { return p && /^strip-\d{2,3}$/.test(p.id); });
    if (!list.length) return;
    var gs = grid.length ? "-320.webp" : "-360.webp";
    bg.textContent = "";
    for (var i = 0; i < 30; i++) {
      var p = list[i % list.length];
      var v = VARIANTS[(i * 5 + 1) % VARIANTS.length];
      var cell = document.createElement("div");
      var img = document.createElement("img");
      img.alt = "";
      img.decoding = "async";
      img.width = 360;
      img.height = 240;
      img.style.transformOrigin = v[0];
      img.style.transform = "scale(" + v[1] + ")";
      img.setAttribute("data-src", "assets/photos/" + p.id + gs);
      img.setAttribute("data-srcset", "assets/photos/" + p.id + gs + (grid.length ? " 320w" : " 360w"));
      cell.appendChild(img);
      bg.appendChild(cell);
    }
    var load = function () { bg.querySelectorAll("img[data-src]").forEach(loadImg); };
    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (entries) {
        if (entries.some(function (e) { return e.isIntersecting; })) { load(); io.disconnect(); }
      }, { rootMargin: "600px 0px" });
      io.observe(bg.parentNode);
    } else {
      load();
    }
  }

  function buildFilm() {
    if (!film || !photos) return;
    var rows = film.querySelectorAll(".film__row");
    var lists = rowLists(photos.strip || []);
    var reduce = reduceMQ.matches;

    rows.forEach(function (row, r) {
      var track = row.querySelector(".film__track");
      var list = lists[r];
      track.textContent = "";
      if (!list.length) return;

      var cellW = px(film, "--frame-w") + px(film, "--gap");
      var speed = px(film, r === 0 ? "--speed-1" : "--speed-2") || 25;
      var vary = list.length < 4;
      // Hàng 2 bắt đầu ở biến thể khác hàng 1 khi chỉ có 1 ảnh
      var offset = r * 3;

      // Một nửa track: lặp danh sách đến khi >= chiều rộng màn hình + 1 khung
      var need = reduce ? Math.max(list.length, vary ? VARIANTS.length : 0)
                        : Math.max(list.length, Math.ceil((window.innerWidth + cellW) / cellW));
      var half = [];
      for (var i = 0; i < need; i++) half.push(list[i % list.length]);

      var frag = document.createDocumentFragment();
      half.forEach(function (p, i) { frag.appendChild(makeFrame(p, i + offset, vary, eagerImages, false)); });
      if (!reduce) {
        // Nửa thứ hai giống hệt -> translateX(-50%) khớp liền mạch
        half.forEach(function (p, i) { frag.appendChild(makeFrame(p, i + offset, vary, eagerImages, true)); });
      }
      track.appendChild(frag);
      track.style.setProperty("--dur", (half.length * cellW / speed).toFixed(2) + "s");
    });

    if (reduce) {
      rows.forEach(function (row) {
        row.setAttribute("tabindex", "0");
        row.setAttribute("role", "region");
        row.setAttribute("aria-label", "Dải ảnh, vuốt ngang để xem");
      });
    } else {
      rows.forEach(function (row) {
        row.removeAttribute("tabindex");
        row.removeAttribute("role");
        row.removeAttribute("aria-label");
      });
    }
  }

  function setupFilm() {
    if (!film) return;
    watchRunning(film);

    // Ảnh khung tải khi dải phim sắp vào màn hình
    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (entries) {
        if (!entries.some(function (e) { return e.isIntersecting; })) return;
        eagerImages = true;
        film.querySelectorAll("img[data-src]").forEach(loadImg);
        io.disconnect();
      }, { rootMargin: "600px 0px" });
      io.observe(film);
    } else {
      eagerImages = true;
    }

    var lastW = window.innerWidth;
    var t;
    window.addEventListener("resize", function () {
      clearTimeout(t);
      t = setTimeout(function () {
        if (window.innerWidth === lastW) return;
        lastW = window.innerWidth;
        buildFilm();
      }, 200);
    });
    if (reduceMQ.addEventListener) reduceMQ.addEventListener("change", buildFilm);
  }

  /* ------------------------------------------------------------------
   * 4. Nhạc nền: nút bật/tắt, không tự phát, tải khi bấm
   * ------------------------------------------------------------------ */
  var musicStart = null; // gọi trong cú chạm đầu tiên (màn mở đầu) để bắt đầu phát nhạc
  function setupMusic(src) {
    var btn = document.querySelector(".music");
    var audio = document.getElementById("bgm");
    if (!btn || !audio || typeof src !== "string" || !/^assets\/audio\/[\w.-]+\.(m4a|mp3|ogg|opus)$/i.test(src)) return;
    btn.hidden = false;
    var TARGET = 0.6;
    var raf;

    function fade(to, ms, then) {
      cancelAnimationFrame(raf);
      var from = audio.volume, t0 = performance.now();
      (function step(now) {
        var k = Math.min(1, (now - t0) / ms);
        try { audio.volume = from + (to - from) * k; } catch (e) { /* iOS: volume chỉ đọc */ }
        if (k < 1) raf = requestAnimationFrame(step); else if (then) then();
      })(t0);
    }
    function state(on) {
      btn.classList.toggle("is-playing", on);
      btn.setAttribute("aria-pressed", on ? "true" : "false");
      btn.setAttribute("aria-label", on ? "Tắt nhạc nền" : "Bật nhạc nền");
    }
    btn.addEventListener("click", function () {
      if (audio.paused) {
        if (!audio.getAttribute("src")) audio.src = src;
        try { audio.volume = 0; } catch (e) {}
        var p = audio.play();
        state(true);
        if (p && p.then) {
          p.then(function () { fade(TARGET, 800); }, function () { state(false); });
        } else {
          fade(TARGET, 800);
        }
      } else {
        state(false);
        fade(0, 500, function () { audio.pause(); });
      }
    });
    audio.addEventListener("error", function () { state(false); btn.hidden = true; });
    musicStart = function () { if (audio.paused && !btn.hidden) btn.click(); };
  }

  /* ------------------------------------------------------------------
   * 5. Sao chép địa chỉ
   * ------------------------------------------------------------------ */
  function setupCopy() {
    var btn = document.querySelector("[data-copy]");
    var status = document.querySelector(".route__status");
    if (!btn || !status) return;
    var t;
    function say(msg) {
      status.textContent = msg;
      clearTimeout(t);
      t = setTimeout(function () { status.textContent = ""; }, 3000);
    }
    function fallback(text) {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      var ok = false;
      try { ok = document.execCommand("copy"); } catch (e) {}
      document.body.removeChild(ta);
      return ok;
    }
    btn.addEventListener("click", function () {
      var text = btn.getAttribute("data-copy");
      var ok = function () { say("Đã sao chép địa chỉ."); };
      var fail = function () {
        if (fallback(text)) ok(); else say("Chưa sao chép được. Nhấn giữ vào địa chỉ phía trên để sao chép.");
      };
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(text).then(ok, fail);
      } else {
        fail();
      }
    });
  }

  /* ------------------------------------------------------------------
   * 5b. Đồng hồ đếm ngược đến buổi lễ (16:00 06/12/2026 giờ VN = 09:00Z)
   * ------------------------------------------------------------------ */
  function setupCountdown() {
    var sec = document.querySelector(".meet");
    var clock = sec && sec.querySelector(".meet__clock");
    if (!clock) return;
    var target = Date.parse(sec.getAttribute("data-target"));
    if (!isFinite(target)) return;
    var cells = {};
    clock.querySelectorAll("[data-u]").forEach(function (b) { cells[b.getAttribute("data-u")] = b; });
    var iv = null;

    function pad(n) { return (n < 10 ? "0" : "") + n; }
    function over() {
      if (iv) { clearInterval(iv); iv = null; }
      meet.ended = true;
      clock.hidden = true;
      var title = sec.querySelector(".meet__title");
      if (title) title.hidden = true;
      renderMeet();
    }
    function tick() {
      var t = Math.floor((target - Date.now()) / 1000);
      if (t <= 0) { over(); return; }
      cells.d.textContent = pad(Math.floor(t / 86400));
      cells.h.textContent = pad(Math.floor(t % 86400 / 3600));
      cells.m.textContent = pad(Math.floor(t % 3600 / 60));
      cells.s.textContent = pad(t % 60);
    }
    function run() { if (!iv && !meet.ended) iv = setInterval(tick, 1000); }
    function stop() { if (iv) { clearInterval(iv); iv = null; } }

    tick();
    if (meet.ended) return;
    clock.hidden = false;
    run();
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) stop(); else { tick(); run(); }
    });
  }

  /* ------------------------------------------------------------------
   * 5c. Trời đêm: một canvas, 120-180 sao nhấp nháy chậm, 10% trôi ngang, sao băng 4-9s/lần
   * ------------------------------------------------------------------ */
  function rand(a, b) { return a + Math.random() * (b - a); }

  function createSky(canvas, keepoutFn) {
    var ctx = canvas.getContext && canvas.getContext("2d");
    if (!ctx) return null;
    var N = Math.floor(rand(120, 181));
    var stars = [];
    for (var i = 0; i < N; i++) {
      stars.push({
        x: Math.random(), y: Math.random(),
        r: rand(0.5, 1.6),
        per: rand(2, 6), ph: rand(0, 6.2832),
        a: rand(0.55, 1),
        vx: i % 10 === 0 ? rand(0.004, 0.012) * (Math.random() < 0.5 ? -1 : 1) : 0 // trôi ngang rất chậm (tỉ lệ bề ngang / giây)
      });
    }
    var w = 1, h = 1, running = false, raf = 0;
    var t0 = performance.now(), last = t0;
    var shoot = null, nextShoot = t0 + rand(4000, 9000), noShoot = false;
    var keep = [], keepAt = 0;

    function size() {
      var r = canvas.getBoundingClientRect();
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = Math.max(1, Math.round(r.width));
      h = Math.max(1, Math.round(r.height));
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      keepAt = 0;
      draw(performance.now());
    }
    function inKeep(px, py) {
      for (var k = 0; k < keep.length; k++) {
        var q = keep[k];
        if (px >= q.l && px <= q.r && py >= q.t && py <= q.b) return true;
      }
      return false;
    }
    function spawn(now) {
      var ang = rand(25, 45) * Math.PI / 180;       // chéo từ trên phải xuống trái
      shoot = { x0: w * rand(0.45, 0.95), y0: h * rand(0, 0.35), dx: -Math.cos(ang), dy: Math.sin(ang),
                len: rand(80, 140), dist: rand(220, 380), t: now, life: 800 };
    }
    function draw(now) {
      var dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      var still = reduceMQ.matches;
      ctx.clearRect(0, 0, w, h);
      if (keepoutFn && now - keepAt > 800) { keep = keepoutFn(canvas) || []; keepAt = now; }
      ctx.fillStyle = "#EFE8D8";
      for (var i = 0; i < stars.length; i++) {
        var s = stars[i];
        if (s.vx && !still) s.x = (s.x + s.vx * dt + 1) % 1;
        var tw = still ? 1 : 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(6.2832 * (now - t0) / 1000 / s.per + s.ph));
        var px = s.x * w, py = s.y * h;
        // Sao nằm sau chữ (dòng chào) chỉ mờ nhẹ để không làm giảm tương phản
        ctx.globalAlpha = s.a * tw * (keep.length && inKeep(px, py) ? 0.12 : 1);
        if (s.r < 1) ctx.fillRect(px - s.r / 2, py - s.r / 2, s.r, s.r);
        else { ctx.beginPath(); ctx.arc(px, py, s.r / 2 + 0.2, 0, 6.2832); ctx.fill(); }
      }
      ctx.globalAlpha = 1;
      if (still || noShoot) { shoot = null; return; }
      if (!shoot && now >= nextShoot) spawn(now);
      if (shoot) {
        var p = (now - shoot.t) / shoot.life;
        if (p >= 1) { shoot = null; nextShoot = now + rand(4000, 9000); return; }
        var hx = shoot.x0 + shoot.dx * shoot.dist * p, hy = shoot.y0 + shoot.dy * shoot.dist * p;
        var tx = hx - shoot.dx * shoot.len, ty = hy - shoot.dy * shoot.len;
        var al = Math.sin(Math.PI * p);
        var g = ctx.createLinearGradient(hx, hy, tx, ty);
        g.addColorStop(0, "rgba(239,232,216," + al.toFixed(3) + ")");
        g.addColorStop(1, "rgba(239,232,216,0)");
        ctx.strokeStyle = g;
        ctx.lineWidth = 1.5;
        ctx.lineCap = "round";
        ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(tx, ty); ctx.stroke();
      }
    }
    function frame(now) {
      raf = 0;
      if (!running) return;
      draw(now);
      raf = requestAnimationFrame(frame);
    }
    var rt;
    function onResize() { clearTimeout(rt); rt = setTimeout(size, 150); }
    window.addEventListener("resize", onResize);

    var api = {
      start: function () {
        if (reduceMQ.matches) { size(); return; } // tĩnh: vẽ một lần
        if (running) return;
        running = true;
        last = performance.now();
        if (nextShoot < last) nextShoot = last + rand(2000, 6000);
        raf = requestAnimationFrame(frame);
      },
      stop: function () { running = false; if (raf) cancelAnimationFrame(raf); raf = 0; },
      noShoot: function (v) { noShoot = v; if (v) shoot = null; },
      shootNow: function () { spawn(performance.now()); },
      destroy: function () {
        api.stop();
        clearTimeout(rt);
        window.removeEventListener("resize", onResize);
        if (canvas.parentNode) canvas.parentNode.removeChild(canvas);
      },
      size: size
    };
    canvas.__sky = api;
    size();
    return api;
  }

  // Khối "Hẹn gặp": chỉ chạy khi nằm trong viewport và tab đang hiện
  function setupMeetSky() {
    var sec = document.querySelector(".meet");
    var cv = sec && sec.querySelector(".sky");
    if (!cv) return;
    var sky = createSky(cv, null);
    if (!sky) return;
    if (reduceMQ.matches) { sky.start(); return; }
    var inView = false;
    function update() { if (inView && !document.hidden) sky.start(); else sky.stop(); }
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (es) { inView = es[es.length - 1].isIntersecting; update(); }).observe(sec);
    } else {
      inView = true;
    }
    document.addEventListener("visibilitychange", update);
    update();
  }

  /* ------------------------------------------------------------------
   * 6. Màn mở đầu: phong bì -> đếm 3-2-1 -> lật nắp, thư trượt ra -> mờ vào trang
   * ------------------------------------------------------------------ */
  var gate = { open: false, cbs: [] };      // các hiệu ứng vào màn chờ màn mở đầu xong
  function whenIntroDone(fn) { if (gate.open) fn(); else gate.cbs.push(fn); }
  function releaseGate() {
    if (gate.open) return;
    gate.open = true;
    gate.cbs.splice(0).forEach(function (fn) { fn(); });
  }

  var PAGE_SEL = ".hero, main, footer, .music";
  function setInert(on) {
    document.querySelectorAll(PAGE_SEL).forEach(function (el) {
      if (on) el.setAttribute("inert", ""); else el.removeAttribute("inert");
    });
  }

  function setupIntro() {
    var intro = document.getElementById("intro");
    if (!intro || !doc.classList.contains("js")) { releaseGate(); return; }
    var env = intro.querySelector(".env");
    var leave = intro.querySelector(".env__leave");
    var count = intro.querySelector(".count");
    var skipBtn = intro.querySelector(".intro__skip");
    if (!env || !leave || !count) { releaseGate(); return; }

    var reduce = reduceMQ.matches;
    var started = false, timers = [];
    var skyEl = intro.querySelector(".sky");
    var greetEl = intro.querySelector(".intro__greet");
    var sky = skyEl ? createSky(skyEl, function () { return greetEl ? [greetEl.getBoundingClientRect()].map(function (r) { return { l: r.left, r: r.right, t: r.top, b: r.bottom }; }) : []; }) : null;
    if (sky) sky.start();
    function at(ms, fn) { timers.push(setTimeout(fn, ms)); }

    function onKey(e) {
      if (e.key === "Tab") intro.classList.add("kbd");
      if (e.key === "Escape" && !intro.classList.contains("is-leaving")) fastLeave();
    }
    function finish() {
      timers.forEach(clearTimeout);
      timers = [];
      if (sky) sky.destroy(); // dừng requestAnimationFrame và gỡ canvas màn mở đầu
      env.removeEventListener("click", start);
      if (skipBtn) skipBtn.removeEventListener("click", fastLeave);
      document.removeEventListener("keydown", onKey);
      intro.remove(); // gỡ hẳn khỏi DOM: không còn animation/listener nào chạy nền
      doc.classList.remove("intro-on");
      setInert(false);
      releaseGate(); // hero hiện từng phần, các khối dưới hiện dần khi cuộn tới
      var hero = document.querySelector(".hero");
      if (hero) { hero.setAttribute("tabindex", "-1"); hero.focus({ preventScroll: true }); }
    }
    // Mờ thẳng vào trang chính (reduced-motion, "Bỏ qua", Escape)
    function fastLeave() {
      timers.forEach(clearTimeout);
      timers = [];
      started = true;
      intro.classList.add("is-leaving");
      releaseGate();
      var hero = document.querySelector(".hero");
      at(560, function () { finish(); if (hero) hero.removeAttribute("tabindex"); });
    }
    function beat(n) {
      var t = String(n);
      if (!/^[123]$/.test(t)) return; // chỉ được hiện "3", "2", "1"
      var el = document.createElement("span");
      el.className = "count__n";
      el.textContent = t;
      el.setAttribute("data-n", t);
      el.addEventListener("animationend", function () { if (el.parentNode) el.parentNode.removeChild(el); });
      count.appendChild(el);
    }
    function start() {
      if (started) return;
      started = true;
      if (musicStart) musicStart(); // cần nằm trong cú chạm của người dùng
      if (reduce) { fastLeave(); return; }
      timers.forEach(clearTimeout);
      timers = [];
      intro.classList.remove("is-hint");
      intro.classList.add("is-started", "is-open"); // tắt gợi ý; con dấu tách đôi + mờ (350ms); nắp lật lên (600ms, từ 350ms)
      if (sky) sky.noShoot(true);                    // lúc đếm ngược không có sao băng
      at(950, function () { intro.classList.add("is-pull"); });             // thư trượt lên 35% (600ms)
      at(1550, function () { leave.classList.add("is-away"); });            // phong bì + thư blur và mờ đi (400ms)
      at(1950, function () { intro.classList.add("is-counting"); beat(3); });
      at(2925, function () { beat(2); });                                  // số sau hiện khi số trước mờ được nửa
      at(3900, function () { beat(1); });
      at(5100, function () { intro.classList.add("is-dark"); });           // số 1 mờ xong: tối về đen 700ms
      at(6000, finish);                                                    // giữ đen 200ms rồi gỡ màn mở đầu
    }

    // Dòng chào chỉ bắt đầu viết khi: sao đã hiện -> phong bì rõ hẳn (hết blur) -> font Imperial Script đã tải -> đã có tên khách.
    // Trước đó mặt nạ che kín 100% nên không có nét chữ nào lộ ra.
    var writeStarted = false;
    function startWrite() {
      if (writeStarted || started || !greetEl) return;
      writeStarted = true;
      greetEl.addEventListener("animationend", function onEnd(e) {
        if (e.animationName !== "write") return;
        greetEl.removeEventListener("animationend", onEnd);
        showHint(300);
      });
      greetEl.classList.add("is-write");
      at(2200, function () { showHint(0); }); // dự phòng nếu animationend không đến
    }
    function showHint(delay) {
      at(delay, function () { if (!started) intro.classList.add("is-hint"); });
    }
    function readyThenWrite() {
      var envDone = false, fontDone = false, got = false;
      function go() { if (envDone && fontDone && got) startWrite(); }
      var envT = setTimeout(function () { envDone = true; go(); }, 1500); // dự phòng nếu animationend không đến
      timers.push(envT);
      env.addEventListener("animationend", function onEnv(e) {
        if (e.target !== env) return;
        env.removeEventListener("animationend", onEnv);
        envDone = true; go();
      });
      var txt = greetEl ? greetEl.textContent : "";
      var fp = (document.fonts && document.fonts.load) ? document.fonts.load('400 48px "Imperial Script"', "Gửi bạn, …ƯỞẰẬ" + txt) : Promise.resolve();
      var ft = setTimeout(function () { fontDone = true; go(); }, 2500); // font chậm thì vẫn viết, không treo màn mở đầu
      timers.push(ft);
      Promise.resolve(fp).then(function () { return document.fonts && document.fonts.ready; }).catch(function () {}).then(function () {
        fontDone = true; go();
      });
      whenPersonalized(function () { got = true; go(); });
    }

    doc.classList.add("intro-on");
    setInert(true);
    env.addEventListener("click", start);
    if (skipBtn) skipBtn.addEventListener("click", fastLeave);
    document.addEventListener("keydown", onKey);
    try { env.focus({ preventScroll: true }); } catch (e) {}
    if (reduce) { if (greetEl) greetEl.classList.add("is-write"); } else readyThenWrite();
  }

  /* ------------------------------------------------------------------
   * 7. Cuộn hiện dần: fade + dịch lên 16px, mỗi lần một nhóm lệch 100ms, hiện một lần.
   *    Chỉ ẩn khi <html class="js">; lỗi thì gỡ hết lớp .rv để nội dung hiện bình thường.
   * ------------------------------------------------------------------ */
  var REVEAL = [
    ".letter__greeting", ".letter__note", ".letter__body p", ".letter__sign",
    ".slate > div", ".info .actions > *",
    ".sheet", ".thanks__title", ".thanks__line", ".thanks__sign",
    ".meet__l1", ".meet__l2", ".arch", ".meet__clock", ".meet__line",
    ".film__head", ".film__rows",
    ".route .h2", ".route__addr", ".route .actions > *", ".route__parking-title", ".parking li",
    ".end .wrap > *"
  ].join(",");
  var STEP = 100, MAX_STEPS = 6, revealStarted = false;

  function clearReveal() {
    document.querySelectorAll(".rv").forEach(function (el) {
      el.classList.remove("rv", "is-in");
      el.style.transitionDelay = "";
    });
  }

  function setupReveal() {
    if (revealStarted) return;
    revealStarted = true;
    if (!doc.classList.contains("js") || reduceMQ.matches || !("IntersectionObserver" in window)) return;
    var els = [].slice.call(document.querySelectorAll(REVEAL));
    if (!els.length) return;
    var io;

    function show(el, delay) {
      io.unobserve(el);
      el.style.transitionDelay = delay + "ms";
      el.classList.add("is-in");
      setTimeout(function () {       // xong thì gỡ hẳn .rv để không đè transition riêng (hover nút...)
        el.classList.remove("rv", "is-in");
        el.style.transitionDelay = "";
      }, delay + 900);
    }

    io = new IntersectionObserver(function (entries) {
      var inView = [];
      entries.forEach(function (e) {
        if (e.isIntersecting) inView.push(e.target);
        else if (e.boundingClientRect.bottom < 0) show(e.target, 0); // đã cuộn qua: hiện luôn, không chờ
      });
      inView.sort(function (a, b) { return a.compareDocumentPosition(b) & 4 ? -1 : 1; });
      inView.forEach(function (el, i) { show(el, Math.min(i, MAX_STEPS) * STEP); });
    }, { rootMargin: "0px 0px -6% 0px", threshold: 0 });

    els.forEach(function (el) { el.classList.add("rv"); });
    els.forEach(function (el) { io.observe(el); });
  }

  function maybeReveal() {
    if (!gate.open || !persDone) return;
    try { setupReveal(); } catch (e) { clearReveal(); }
  }
  whenIntroDone(maybeReveal);

  /* Hero hiện như đang viết tay (hiệu ứng ở CSS .js .hero [data-seq]; ở đây chỉ tính độ trễ):
     ảnh nền 800ms -> lớp tối 1000ms -> từng dòng từ trên xuống (viết tay 900ms, chữ in 300ms, cách nhau 150ms)
     -> bảng thông tin 500ms -> gợi ý cuộn. Cuộn/chạm/bấm phím trong lúc đang hiện: hoàn tất ngay. */
  var SEQ = { media: 800, shade: 1000, write: 900, fade: 300, info: 500, gap: 150 };
  function setupHeroSeq(hero) {
    var cue = hero.querySelector(".hero__scroll");
    if (cue) {
      var onScroll = function () { cue.classList.toggle("is-away", window.scrollY > 80); };
      window.addEventListener("scroll", onScroll, { passive: true });
      onScroll();
    }
    var t = SEQ.media + SEQ.shade;
    hero.querySelectorAll("[data-seq]").forEach(function (el) {
      var kind = el.getAttribute("data-seq");
      var dur = SEQ[kind] || SEQ.fade;
      el.style.setProperty("--d", t + "ms");
      el.style.setProperty("--dur", dur + "ms");
      t += dur + SEQ.gap;
    });
    if (cue) cue.style.setProperty("--d", t + "ms");
    var total = t + 600;

    var EVENTS = ["wheel", "touchstart", "pointerdown", "keydown", "scroll"];
    var timer = 0, t0 = 0, finished = false;
    function settle() {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      EVENTS.forEach(function (n) { document.removeEventListener(n, complete, true); });
      hero.classList.add("is-written"); // gỡ mặt nạ khỏi chữ viết tay
    }
    function complete() {
      if (performance.now() - t0 < 80) return;   // bỏ qua chính cú chạm/phím vừa tắt màn mở đầu
      hero.classList.add("is-done");
      settle();
    }
    whenIntroDone(function () {
      hero.classList.add("is-go");
      if (reduceMQ.matches) { hero.classList.add("is-done"); settle(); return; }
      t0 = performance.now();
      EVENTS.forEach(function (n) { document.addEventListener(n, complete, { capture: true, passive: true }); });
      timer = setTimeout(settle, total);
    });
  }

  /* "Nguyễn Hữu Bền" luôn một hàng: cỡ chữ co theo bề rộng khung chữ (đo sau khi font tải), 34-120px. */
  function fitName(hero) {
    var p = hero.querySelector(".hero__name");
    var box = hero.querySelector(".hero__text");
    var span = p && p.querySelector(".name");
    if (!p || !box || !span) return;
    var MIN = 34, MAX = 120;
    function fit() {
      p.style.fontSize = "100px";
      var inner = box.clientWidth;
      var w = span.getBoundingClientRect().width;
      if (!w || !inner) return;
      var size = Math.floor(100 * inner / w * 0.985);  // chừa 1.5% cho nét chữ thừa
      p.style.fontSize = Math.max(MIN, Math.min(MAX, size)) + "px";
    }
    fit();
    var load = document.fonts && document.fonts.load ? document.fonts.load('400 100px "Imperial Script"', "Nguyễn Hữu Bền") : Promise.resolve();
    Promise.resolve(load).then(function () { return document.fonts && document.fonts.ready; }).catch(function () {}).then(fit);
    var rt;
    window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(fit, 120); });
  }

  /* ------------------------------------------------------------------
   * 8. Khởi động
   * ------------------------------------------------------------------ */
  try { setupIntro(); } catch (e) { // lỗi bất ngờ: bỏ màn mở đầu, hiện trang bình thường
    doc.classList.remove("js", "intro-on");
    setInert(false);
    releaseGate();
  }
  personalize();
  setupCountdown();
  setupMeetSky();
  setupCopy();
  var hero = document.querySelector(".hero");
  if (hero) { watchRunning(hero); setupHeroSeq(hero); fitName(hero); }
  setupFilm();

  fetch("assets/photos/photos.json", { cache: "no-cache" })
    .then(function (r) { return r.ok ? r.json() : null; })
    .catch(function () { return null; })
    .then(function (d) {
      photos = d && Array.isArray(d.strip) ? d : { strip: [{ id: "strip-01" }] };
      var h = photos.hero;
      if (h && hero) {
        var num = function (v, dflt) { v = Number(v); return isFinite(v) ? Math.max(0, Math.min(100, v)) : dflt; };
        var fx = num(h.focusX, 50);
        var fy = num(h.focus, 30);
        hero.style.setProperty("--hero-pos", fx + "% " + fy + "%");
        hero.style.setProperty("--hero-x", fx + "%");
      }
      buildFilm();
      buildThanksBg();
      buildInfoPhoto();
      if (photos.audio) setupMusic(photos.audio);
    });
})();
