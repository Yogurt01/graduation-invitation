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

  // Câu ngắn theo nhóm (Nhắn nhủ, chân trang). Thư dài nằm ở letters.json. {self}/{Self} = đại từ tự xưng; {you}/{You} = danh xưng người nhận.
  var COPY = {
    "default": {
      self: "mình",
      you: "",
      greeting: "Thân mời bạn",
      arrive: "Đến cổng trường thì gọi cho {self}, {self} ra đón {you}."
    },
    banbe: { you: "bạn" },
    // Anh chị khóa trên: em - anh/chị (danh xưng lấy từ chữ đầu của tên, xem defaultYou)
    anhchi: { self: "em", you: "anh chị" },
    thayco: {
      self: "em",
      you: "thầy cô",
      arrive: "Đến cổng trường thì gọi cho {self}, {self} ra đón {you}\u00a0ạ."
    },
    giadinh: {
      self: "con",
      you: "người nhà"
    },
    // Bạn riêng (không thuộc nhóm bạn bè chung): mình - cậu, thân thư như giadinh
    banrieng: {
      self: "mình",
      you: "cậu"
    },
    // Bạn cùng khóa K22: mình - cậu, câu ngắn giống bạn bè (self/you lấy từ guests/<id>.json nếu có)
    k22: {
      self: "mình",
      you: "cậu"
    },
    // Bạn thân lâu năm (khách đặc biệt): như k22
    buddy: {
      self: "mình",
      you: "cậu"
    },
    // Khách đặc biệt: như buddy; chân trang sau buổi lễ riêng (xem closingText)
    special: {
      self: "mình",
      you: "cậu"
    },
    // Ba mẹ: con - ba mẹ; Hẹn gặp và chân trang có câu riêng (xem renderNotes, closingText)
    bame: {
      self: "con",
      you: "ba mẹ"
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

  function setText(field, text) {
    var el = document.querySelector('[data-f="' + field + '"]');
    if (el) el.textContent = text;
    return el;
  }

  /* Section "Nhắn nhủ" (tiêu đề, Hẹn gặp, Khi đến): câu chữ theo {you}/{self}; hết giờ thì lời hẹn đổi sang lời cảm ơn. Chỉ dựng bằng text node + textContent. */
  var notes = { you: "bạn", self: "mình", group: "", arrive: COPY["default"].arrive, ended: false };
  // Khối Bức thư: ngữ cảnh điền mẫu thư (render() ghi đè khi có ?id=), mẫu từ letters.json
  var mail = { ctx: { addr: "bạn", you: "bạn", self: "mình" }, group: "banbe", id: "", note: "", data: null, opened: {}, built: false };

  function field(name) { return document.querySelector('[data-f="' + name + '"]'); }
  function youSpan(you) {
    var sp = document.createElement("span");
    sp.className = "name";
    sp.textContent = you;
    return sp;
  }
  function setParts(el, parts) {
    if (!el) return;
    el.textContent = "";
    parts.forEach(function (x) { el.appendChild(typeof x === "string" ? document.createTextNode(x) : x); });
  }
  function renderNotes() {
    var you = notes.you;
    setParts(field("notes-title"), ["Một chút nhắn nhủ cho ", youSpan(you), " vào ngày hôm đó…"]);
    var h = field("meet-h");
    if (h) {
      var l1 = document.createElement("span"), l2 = document.createElement("span");
      setParts(l1, ["Chỉ cần ", youSpan(you), " đến,"]);
      l2.textContent = "vậy là đủ.";
      h.textContent = "";
      h.appendChild(l1);
      h.appendChild(document.createTextNode(" "));
      h.appendChild(l2);
      h.hidden = notes.ended;
    }
    var line = field("meet-line");
    if (line) line.textContent = notes.ended ? (notes.group === "bame" ? "Cảm ơn " + you + " đã đến cùng " + notes.self + " hôm nay." : "Cảm ơn " + you + " đã đến.") : "Hẹn gặp " + you + " tại HCMUS.";
    var arrive = field("arrive");
    if (arrive) arrive.textContent = fill(notes.arrive, notes.self, you);
    var closing = field("closing");
    if (closing) closing.textContent = closingText();
  }
  // Chân trang theo nhóm. Anh chị, gia đình, thầy cô: "Thật vinh dự nếu {self} được chụp cùng {you} một tấm hình vào ngày đặc biệt của {self}."
  // (thầy cô thêm "ạ"; sau buổi lễ: "Thật vinh dự vì đã được chụp cùng {you} ..."). Bạn bè, bạn riêng, homestay76 (self/you theo từng khách) và khi không có id:
  // "Mong được chụp cùng {you} một tấm hình vào ngày đặc biệt của mình." / sau buổi lễ "Cảm ơn {you} đã chụp cùng mình một tấm hình vào ngày đặc biệt này."
  function closingText() {
    var self = notes.self, you = notes.you, g = notes.group;
    if (g === "anhchi" || g === "giadinh" || g === "thayco") {
      var tail = " một tấm hình vào ngày đặc biệt của\u00a0" + self + (g === "thayco" ? "\u00a0ạ" : "") + ".";
      if (notes.ended) return "Thật vinh dự vì đã được chụp cùng " + you + tail;
      return "Thật vinh dự nếu " + (self === "mình" ? "" : self + " ") + "được chụp cùng " + you + tail;
    }
    if (g === "bame") return notes.ended ? "Cảm ơn " + you + ", vì hôm nay và vì tất cả." : "Con mong được chụp cùng " + you + " một tấm hình vào ngày đặc biệt này.";
    if (notes.ended && g === "special") return "Cảm ơn " + you + " đã đến, và đã chụp cùng " + self + " một tấm hình vào ngày đặc biệt này.";
    if (notes.ended) return "Cảm ơn " + you + " đã chụp cùng " + self + " một tấm hình vào ngày đặc biệt này.";
    return "Mong được chụp cùng " + you + " một tấm hình vào ngày đặc biệt của\u00a0" + self + ".";
  }

  function render(guest) {
    var c = pick(guest.group);
    var self = guest.self || c.self;
    var you = guest.you || defaultYou(guest.group, guest.name, c.you);

    // Hero: "Thân mời," / "Kính mời," và cách gọi khách (cột addr; trống thì theo nhóm)
    var gnm = str(guest.name, 60);
    var plain = guest.group === "thayco" || guest.group === "giadinh" || guest.group === "anhchi";
    var addr = str(guest.addr, 60) || (gnm ? (plain ? gnm : "bạn " + gnm) : "bạn");
    var invite = str(guest.invite, 20) || (guest.group === "thayco" ? "Kính mời," : "Thân mời,");
    setText("invite", invite);
    setText("addr", addr);

    // Màn mở đầu: lấy từ cột greeting ("Gửi Hằng", "Kính gửi thầy An"...): phần sau "gửi" tô đỏ, kết thúc bằng ", …".
    // Không có greeting dạng "… gửi X" thì dùng "Gửi {name}".
    var introEl = document.querySelector('[data-f="intro"]');
    if (introEl) {
      var gtxt = str(guest.greeting, 120).replace(/[,\s.…]+$/, "");
      var gm = /^(.*?\bgửi\s+)(\S.*)$/i.exec(gtxt);
      var gpre = gm ? gm[1] : "Gửi ";
      var gname = gm ? gm[2] : str(guest.name, 60);
      introEl.textContent = "";
      introEl.appendChild(document.createTextNode(gpre));
      if (gname) {
        var gs = document.createElement("span");
        gs.className = "name";
        gs.textContent = gname;
        introEl.appendChild(gs);
      } else {
        introEl.appendChild(document.createTextNode("bạn"));
      }
      introEl.appendChild(document.createTextNode(", …"));
      introEl.classList.toggle("is-long", (gpre + (gname || "bạn") + ", …").length > 20); // tên dài thì hạ cỡ
    }

    mail.ctx = { addr: addr, you: you || "bạn", self: self };
    mail.group = guest.group;
    mail.note = guest.note || "";
    notes.you = you || "bạn";
    notes.self = self;
    notes.group = guest.group;
    notes.arrive = c.arrive;
    renderNotes();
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
          note: str(d.note, 800),
          self: str(d.self, 12),
          you: str(d.you, 20),
          addr: str(d.addr, 60),
          invite: str(d.invite, 20),
          signature: str(d.signature, 80)
        };
        if (!guest.greeting && guest.name) guest.greeting = "Gửi " + guest.name;
        if (!guest.greeting) return;
        mail.id = id;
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
  var MAX_PER_ROW = 26;
  // Chỉ memory=yogurt01 (đúng từng chữ) mới có dải phim; còn lại gỡ hẳn khỏi DOM, không dựng khung, không tải ảnh dải phim
  var film = document.querySelector(".film");
  if (film && !doc.classList.contains("memory")) { film.remove(); film = null; }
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
  // Quy tắc: không tải nhạc trước khi khách chạm phong bì (audio preload="none", src chỉ gán lúc phát); phát đúng trong cú chạm
  // phong bì hoặc "Bỏ qua"; âm lượng 0 -> 0.35 trong 3s; mở thư/ảnh thì 0.2, đóng về 0.35 (600ms); bật/tắt fade 400ms;
  // lựa chọn tắt nhớ trong localStorage; tab ẩn thì tạm dừng. Không có assets/audio/bgm.m4a thì photos.json không ghi "audio" và nút ẩn.
  var MUSIC_LOUD = 0.35, MUSIC_DUCK = 0.2, MUSIC_OFF_KEY = "bgm-off";
  var musicStart = null;       // gọi trong cú chạm đầu tiên (phong bì / Bỏ qua)
  var musicDuck = null;        // musicDuck(true) khi mở thư/ảnh, musicDuck(false) khi đóng
  var musicWanted = false;     // khách đã chạm trước khi setupMusic kịp chạy
  function startMusic() { musicWanted = true; if (musicStart) musicStart(); }

  function setupMusic(src) {
    var btn = document.querySelector(".music");
    var audio = document.getElementById("bgm");
    if (!btn || !audio || typeof src !== "string" || !/^assets\/audio\/[\w.-]+\.(m4a|mp3|ogg|opus)$/i.test(src)) return;
    var off = false;
    try { off = localStorage.getItem(MUSIC_OFF_KEY) === "1"; } catch (e) { /* chặn lưu trữ: coi như chưa tắt */ }
    btn.hidden = false;

    // Nút cố định không được che nội dung quan trọng: phần tử đánh dấu data-avoid-music (chữ hero, đồng hồ, Thêm vào lịch, số điện thoại,
    // nút X của hộp thư). Khung nút chạm bất kỳ phần tử nào thì nút mờ còn 0.35 và không chặn thao tác bấm bên dưới (CSS .music.is-dim).
    // data-avoid-music="box": dùng khung của phần tử; mặc định: khung từng dòng chữ bên trong (khối chữ rộng hết hàng không làm nút mờ oan).
    var dimRaf = 0;
    function avoidRects(e) {
      if (!e.getClientRects().length) return [];
      var out = [];
      if (e.getAttribute("data-avoid-music") !== "box") {
        var rg = document.createRange();
        rg.selectNodeContents(e);
        out = Array.prototype.slice.call(rg.getClientRects()).filter(function (r) { return r.width > 1 && r.height > 1; });
      }
      return out.length ? out : [e.getBoundingClientRect()];
    }
    function dimCheck() {
      dimRaf = 0;
      var a = btn.getBoundingClientRect(), pad = 6, over = false;
      var list = document.querySelectorAll("[data-avoid-music]");
      for (var i = 0; i < list.length && !over; i++) {
        var rs = avoidRects(list[i]);
        for (var k = 0; k < rs.length; k++) {
          var b = rs[k];
          if (a.left < b.right + pad && a.right > b.left - pad && a.top < b.bottom + pad && a.bottom > b.top - pad) { over = true; break; }
        }
      }
      btn.classList.toggle("is-dim", over);
    }
    function dimSoon() { if (!dimRaf) dimRaf = requestAnimationFrame(dimCheck); }
    window.addEventListener("scroll", dimSoon, { passive: true });
    window.addEventListener("resize", dimSoon);
    setInterval(dimSoon, 250);   // bắt các thay đổi không do cuộn: chữ hero hiện dần, hộp thư mở, đồng hồ ẩn/hiện
    dimCheck();

    var playing = false, resumeOnShow = false, level = MUSIC_LOUD, vol = 0, raf = 0, tmr = 0;
    var ctx = null, gain = null, graphTried = false;

    // iOS Safari không cho đặt audio.volume: đi qua GainNode để fade chạy được mọi nơi
    function graph() {
      if (graphTried) return;
      graphTried = true;
      try {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        ctx = new AC();
        var node = ctx.createMediaElementSource(audio);
        gain = ctx.createGain();
        gain.gain.value = 0;
        node.connect(gain);
        gain.connect(ctx.destination);
      } catch (e) { ctx = null; gain = null; }
    }
    function fadeTo(to, ms, then) {
      cancelAnimationFrame(raf);
      clearTimeout(tmr);
      if (gain && ctx) {
        var t = ctx.currentTime, cur = gain.gain.value;
        gain.gain.cancelScheduledValues(t);
        gain.gain.setValueAtTime(cur, t);
        gain.gain.linearRampToValueAtTime(to, t + ms / 1000);
        vol = to;
        if (then) tmr = setTimeout(then, ms);
        return;
      }
      var from = audio.volume, t0 = performance.now();
      (function step(now) {
        var k = Math.min(1, (now - t0) / ms);
        try { audio.volume = from + (to - from) * k; } catch (e) { /* chỉ đọc */ }
        if (k < 1) raf = requestAnimationFrame(step); else { vol = to; if (then) then(); }
      })(t0);
    }
    function state(on) {
      btn.classList.toggle("is-playing", on);
      btn.setAttribute("aria-pressed", on ? "true" : "false");
      btn.setAttribute("aria-label", on ? "Tắt nhạc nền" : "Bật nhạc nền");
    }
    function play(ms) {
      if (!audio.getAttribute("src")) audio.src = src; // lần đầu mới tải file
      graph();
      if (ctx && ctx.state === "suspended") ctx.resume();
      if (gain) gain.gain.value = 0; else { try { audio.volume = 0; } catch (e) {} }
      var p = audio.play();
      playing = true;
      state(true);
      var ok = function () { fadeTo(level, ms); };
      if (p && p.then) p.then(ok, function () { playing = false; state(false); }); else ok();
    }
    function stop(ms) {
      playing = false;
      state(false);
      fadeTo(0, ms, function () { if (!playing) audio.pause(); });
    }

    btn.addEventListener("click", function () {
      if (playing) {
        off = true;
        stop(400);
      } else {
        off = false;
        play(400);
      }
      try { localStorage.setItem(MUSIC_OFF_KEY, off ? "1" : "0"); } catch (e) {}
    });
    audio.addEventListener("error", function () { playing = false; state(false); btn.hidden = true; });
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) {
        resumeOnShow = playing;
        if (playing) { playing = false; fadeTo(0, 0); audio.pause(); state(false); }
      } else if (resumeOnShow && !off) {
        resumeOnShow = false;
        play(400);
      }
    });
    musicDuck = function (on) {
      level = on ? MUSIC_DUCK : MUSIC_LOUD;
      if (playing) fadeTo(level, 600);
    };
    musicStart = function () { if (!off && !playing) play(3000); };
    state(false);
    if (musicWanted) musicStart();
  }

  /* ------------------------------------------------------------------
   * 4b. Khung vòm ở thẻ Hẹn gặp: trình chiếu, mỗi ảnh 4s, crossfade 900ms, zoom chậm (CSS), 5 chấm chọn ảnh.
   *     Danh sách ảnh: photos.json -> round5.slides (id, w, h, focus/focusX = object-position, fit = cover | contain). Chỉ tải ảnh kế tiếp trước khi cần; dừng khi thẻ ngoài viewport hoặc tab ẩn.
   *     Reduced motion: không zoom (CSS), 6s mỗi ảnh, chỉ fade.
   * ------------------------------------------------------------------ */
  function setupArch(list) {
    var fig = document.querySelector("[data-arch]");
    var frame = fig && fig.querySelector(".arch__frame");
    var dotsBox = fig && fig.querySelector(".arch__dots");
    var first = frame && frame.querySelector(".arch__slide");
    if (!fig || !frame || !dotsBox || !first || !Array.isArray(list)) return;
    var slides = list.filter(function (x) { return x && /^round5_\d{1,2}$/.test(x.id); }).slice(0, 8);
    if (slides.length < 2) return;

    var FADE = 900, HOLD = reduceMQ.matches ? 6000 : 4000;
    var imgs = [first], dots = [], cur = 0, timer = 0, left = HOLD, t0 = 0, running = false, inView = false, token = 0;
    var pct = function (v, d) { v = Number(v); return isFinite(v) ? Math.max(0, Math.min(100, v)) : d; };
    function place(slide, sl) {  // object-position theo focus; fit = contain thì thêm nền là chính ảnh phóng to + blur
      var img = slide.querySelector(".arch__img");
      img.style.objectPosition = pct(sl.focusX, 50) + "% " + pct(sl.focus, 50) + "%";
      if (sl.fit === "contain") {
        slide.classList.add("is-contain");
        if (!slide.querySelector(".arch__bg")) {
          var bg = img.cloneNode(false);
          bg.className = "arch__bg";
          bg.alt = ""; bg.removeAttribute("loading");
          bg.setAttribute("aria-hidden", "true");
          bg.style.objectPosition = "";
          slide.insertBefore(bg, img);
        }
      }
    }
    first.querySelector(".arch__img").alt = str(slides[0].alt, 100) || "Bền, ảnh chân dung";
    place(first, slides[0]);

    function ensure(i) {         // tạo + tải ảnh i nếu chưa có; trả về slide (div) chứa ảnh
      if (imgs[i]) return imgs[i];
      var sl = slides[i], id = sl.id;
      var w = Number(sl.w) > 0 ? Number(sl.w) : 960, h = Number(sl.h) > 0 ? Number(sl.h) : 960;
      var box = document.createElement("div");
      box.className = "arch__slide";
      box.setAttribute("aria-hidden", "true");
      var im = document.createElement("img");
      im.className = "arch__img";
      im.alt = str(sl.alt, 100) || "Bền, ảnh chân dung";
      im.width = 480; im.height = Math.round(480 * h / w);
      im.decoding = "async";
      im.sizes = "220px";
      im.srcset = "assets/photos/" + id + "-480.webp 480w, assets/photos/" + id + "-960.webp 960w";
      im.src = "assets/photos/" + id + "-480.webp";
      box.appendChild(im);
      place(box, sl);
      frame.appendChild(box);
      imgs[i] = box;
      return box;
    }
    function mark() {
      dots.forEach(function (d, k) { d.setAttribute("aria-current", k === cur ? "true" : "false"); });
    }
    function show(i) {           // chuyển sang ảnh i sau khi ảnh đã tải
      var my = ++token;
      var im = ensure(i);
      var fg = im.querySelector(".arch__img");
      var go = function () {
        if (my !== token) return;
        var prev = imgs[cur];
        if (prev && prev !== im) {
          prev.classList.remove("is-on");
          prev.classList.add("is-out");
          prev.setAttribute("aria-hidden", "true");
          setTimeout(function () { if (!prev.classList.contains("is-on")) prev.classList.remove("is-out"); }, FADE + 60);
        }
        im.classList.remove("is-out");
        void im.offsetWidth;     // khởi động lại hoạt ảnh zoom từ scale 1
        im.classList.add("is-on");
        im.removeAttribute("aria-hidden");
        cur = i;
        mark();
        if (slides.length > 1) ensure((i + 1) % slides.length);   // tải trước đúng 1 ảnh kế tiếp
        left = HOLD; schedule();
      };
      if (fg.complete && fg.naturalWidth) go();
      else { fg.addEventListener("load", go, { once: true }); fg.addEventListener("error", function () { if (my === token) { left = HOLD; schedule(); } }, { once: true }); }
    }
    function schedule() {
      clearTimeout(timer);
      if (!running) return;
      t0 = performance.now();
      timer = setTimeout(function () { show((cur + 1) % slides.length); }, left);
    }
    function update() {
      var run = inView && !document.hidden;
      if (run === running) return;
      running = run;
      fig.classList.toggle("is-paused", !run);
      if (run) { schedule(); ensure((cur + 1) % slides.length); }
      else { clearTimeout(timer); left = Math.max(300, left - (performance.now() - t0)); }
    }

    slides.forEach(function (_, i) {
      var b = document.createElement("button");
      b.type = "button";
      b.setAttribute("aria-label", "Ảnh " + (i + 1) + " trên " + slides.length);
      b.addEventListener("click", function () {
        if (i === cur) return;
        left = HOLD;
        show(i);
      });
      dotsBox.appendChild(b);
      dots.push(b);
    });
    dotsBox.hidden = false;
    mark();
    fig.classList.add("is-paused");
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (es) { inView = es[es.length - 1].isIntersecting; update(); }, { threshold: 0.25 }).observe(fig);
    } else { inView = true; update(); }
    document.addEventListener("visibilitychange", update);
  }

  /* ------------------------------------------------------------------
   * 5. Đồng hồ đếm ngược đến buổi lễ (16:00 06/12/2026 giờ VN = 09:00Z)
   * ------------------------------------------------------------------ */
  function setupCountdown() {
    var sec = document.querySelector(".notes");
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
      notes.ended = true;
      clock.hidden = true;
      renderNotes();
    }
    function tick() {
      var t = Math.floor((target - Date.now()) / 1000);
      if (t <= 0) { over(); return; }
      cells.d.textContent = pad(Math.floor(t / 86400));
      cells.h.textContent = pad(Math.floor(t % 86400 / 3600));
      cells.m.textContent = pad(Math.floor(t % 3600 / 60));
      cells.s.textContent = pad(t % 60);
    }
    function run() { if (!iv && !notes.ended) iv = setInterval(tick, 1000); }
    function stop() { if (iv) { clearInterval(iv); iv = null; } }

    tick();
    if (notes.ended) return;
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

  // Trời sao của section Nhắn nhủ: chỉ chạy khi nằm trong viewport và tab đang hiện
  function setupMeetSky() {
    var sec = document.querySelector(".notes");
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
      startMusic(); // "Bỏ qua" cũng là thao tác của người dùng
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
      startMusic(); // cần nằm trong cú chạm của người dùng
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
    ".mail__letters", ".mail__photos",
    ".notes__title", ".gcard",
    ".film__head", ".film__rows",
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
     ảnh nền 500ms -> lớp tối 600ms (chồng 200ms) -> từng dòng từ trên xuống (viết tay 550ms, chữ in 250ms, cách nhau 100ms)
     -> bảng thông tin 400ms -> gợi ý cuộn. Cuộn/chạm/bấm phím trong lúc đang hiện: hoàn tất ngay. */
  var SEQ = { media: 500, shade: 600, overlap: 200, write: 550, fade: 250, info: 400, gap: 100 };
  function setupHeroSeq(hero) {
    var cue = hero.querySelector(".hero__scroll");
    if (cue) {
      var onScroll = function () { cue.classList.toggle("is-away", window.scrollY > 80); };
      window.addEventListener("scroll", onScroll, { passive: true });
      onScroll();
    }
    var t = SEQ.media + SEQ.shade - SEQ.overlap;   // lớp tối bắt đầu khi ảnh còn 200ms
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
      var bs = getComputedStyle(box);
      var inner = box.clientWidth - (parseFloat(bs.paddingLeft) || 0) - (parseFloat(bs.paddingRight) || 0);   // padding-right chừa chỗ nút nhạc trên màn hẹp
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
   * 7b. Khối "Bức thư": hai lá thư rút gọn + cụm ảnh deco; bấm để phóng to (FLIP), thư được đánh máy từng ký tự
   * ------------------------------------------------------------------ */
  var segmenter = (window.Intl && Intl.Segmenter) ? new Intl.Segmenter("vi", { granularity: "grapheme" }) : null;
  function graphemes(text) {
    text = text.normalize("NFC");
    if (segmenter) return Array.from(segmenter.segment(text), function (x) { return x.segment; });
    return Array.from(text);
  }

  function loadLetters() {
    return fetch("letters.json", { cache: "no-cache" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) { if (d && d.letters && d.cam_on) mail.data = d; })
      .catch(function () { /* không tải được: khối thư ẩn, cụm ảnh vẫn hiện */ });
  }

  function letterTemplate(group) {
    var d = mail.data;
    var key = (d.alias && Object.prototype.hasOwnProperty.call(d.alias, group)) ? d.alias[group] : group;
    // Thiệp nhóm (id trùng tên nhóm, vd. homestay76) dùng mẫu "<nhóm>_group" nếu có
    var gk = key + "_group";
    if (mail.id && mail.id === group && Object.prototype.hasOwnProperty.call(d.letters, gk)) return d.letters[gk];
    return Object.prototype.hasOwnProperty.call(d.letters, key) ? d.letters[key] : d.letters.banbe;
  }

  // Các dòng của thư đã điền. Mẫu có dòng "{note}" (homestay76): lời nhắn riêng đứng đúng chỗ đó (không có note thì bỏ dòng).
  // Mẫu khác: lời nhắn riêng (cột note) là một đoạn thêm trước lời kết.
  function personalLines() {
    var tpl = letterTemplate(mail.group), at = tpl.split("\n");
    var hasSlot = at.indexOf("{note}") >= 0;
    var lines = fillLetter(tpl, mail.ctx).split("\n");
    if (hasSlot) {
      return lines.map(function (l) { return l === "{note}" ? mail.note : l; }).filter(function (l, i) { return !(at[i] === "{note}" && !l); });
    }
    if (mail.note && lines.length > 3) lines.splice(lines.length - 2, 0, mail.note);
    return lines;
  }
  function thanksLines() { return mail.data.cam_on.split("\n"); }

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  // Dựng thân thư: bản đọc cho trình đọc màn hình (đủ chữ, có sẵn) + bản hiển thị aria-hidden gồm từng grapheme
  // (visibility: hidden, bố cục cuối cùng có ngay từ đầu nên không giật khi gõ). Trả về {root, typed, chars}.
  function buildLetter(lines, kind) {
    var root = el("div", "letter");
    var sr = el("div", "visually-hidden");
    var typed = el("div", "letter__typed");
    typed.setAttribute("aria-hidden", "true");
    var chars = [];
    var bold = (mail.data.bold || []);
    var n = lines.length;

    lines.forEach(function (text, i) {
      var role = i === 0 ? "hello" : i === n - 1 ? "sign" : i === n - 2 ? "close" : /^–\s/.test(text) ? "li" : "p";
      var tag = role === "hello" ? "h2" : "p";
      var cls = role === "hello" ? "letter__hello" : role === "sign" ? "letter__sign" : role === "close" ? "letter__close" : role === "li" ? "letter__li" : "";
      var plain = el(role === "hello" ? "h2" : "p", null, text);
      if (role === "hello") plain.id = "modal-title";
      sr.appendChild(plain);

      var line = el(tag, cls);
      // Phần cần tô: tên người nhận trong lời chào (đỏ), nhãn in đậm của dòng "– Ba mẹ, ..."
      var parts = [{ t: text, c: null }];
      if (role === "hello" && kind === "personal" && mail.ctx.addr) {
        var k = text.indexOf(mail.ctx.addr);
        if (k >= 0) parts = [{ t: text.slice(0, k) }, { t: mail.ctx.addr, c: "name" }, { t: text.slice(k + mail.ctx.addr.length) }];
      } else if (role === "li") {
        // in đậm cụm đối tượng được cảm ơn (ba mẹ, anh chị em, ...) xuất hiện sớm nhất trong dòng
        var at = -1, lab = "";
        bold.forEach(function (b) {
          var k = text.indexOf(b);
          if (k >= 0 && (at < 0 || k < at)) { at = k; lab = b; }
        });
        if (at >= 0) parts = [{ t: text.slice(0, at) }, { t: lab, c: "strong" }, { t: text.slice(at + lab.length) }];
      }
      parts.forEach(function (part) {
        if (!part.t) return;
        var host = part.c === "strong" ? el("strong") : part.c === "name" ? el("span", "name") : line;
        if (host !== line) line.appendChild(host);
        graphemes(part.t).forEach(function (g) {
          if (/^\s+$/.test(g)) {
            host.appendChild(document.createTextNode(" "));
            if (chars.length) chars[chars.length - 1].brk = true;
            return;
          }
          var c = el("span", "ch", g);
          host.appendChild(c);
          chars.push({ el: c, g: g, line: i, brk: false });
        });
      });
      if (chars.length) chars[chars.length - 1].brk = true;
      typed.appendChild(line);
    });
    root.appendChild(sr);
    root.appendChild(typed);
    return { root: root, typed: typed, chars: chars };
  }

  var modal = { open: false, opener: null, typer: null, closing: false };

  function lockPage(on) {
    var h = doc;
    if (on) {
      var sbw = window.innerWidth - h.clientWidth;
      if (sbw > 0) h.style.paddingRight = sbw + "px";
      h.classList.add("is-locked");
    } else {
      h.classList.remove("is-locked");
      h.style.paddingRight = "";
    }
  }

  // FLIP: transform đưa panel về đúng vị trí, kích thước, độ nghiêng của phần tử gốc (tâm trùng tâm, scale theo kích thước bố cục)
  function flipFrom(panel, opener) {
    var a = opener.getBoundingClientRect();
    var b = panel.getBoundingClientRect();
    var rot = parseFloat(getComputedStyle(opener).rotate) || 0;
    var sx = (opener.offsetWidth || a.width) / b.width;
    var sy = (opener.offsetHeight || a.height) / b.height;
    var dx = (a.left + a.width / 2) - (b.left + b.width / 2);
    var dy = (a.top + a.height / 2) - (b.top + b.height / 2);
    return "translate(" + dx.toFixed(1) + "px," + dy.toFixed(1) + "px) rotate(" + rot + "deg) scale(" + sx.toFixed(4) + "," + sy.toFixed(4) + ")";
  }

  // Nút X nằm ngoài hộp: bên ngoài góc trên-phải, cách mép 16px; không đủ chỗ thì cố định ở góc màn hình, hộp chừa 72px phía trên
  function placeX(box, panel) {
    var wrap = box.querySelector(".modal__xwrap");
    var keep = panel.style.transform, keepT = panel.style.transition;
    panel.style.transition = "none";
    panel.style.transform = "none";
    box.classList.remove("x-fixed");
    var r = panel.getBoundingClientRect();
    var fits = window.innerWidth - r.right >= 16 + 44 + 8;
    if (fits) {
      wrap.style.left = Math.round(r.right + 16) + "px";
      wrap.style.top = Math.round(Math.max(8, r.top)) + "px";
    } else {
      box.classList.add("x-fixed");
      wrap.style.left = "";
      wrap.style.top = "";
    }
    panel.style.transform = keep;
    panel.style.transition = keepT;
  }

  function openModal(kind, opener, fill) {
    if (modal.open) return;
    modal.open = true;
    modal.opener = opener;
    modal.closing = false;
    if (musicDuck) musicDuck(true);
    var box = document.getElementById("modal");
    var panel = box.querySelector(".modal__panel");
    var body = box.querySelector(".modal__body");
    var reduce = reduceMQ.matches;

    box.classList.remove("is-in", "is-typed");
    panel.className = "modal__panel modal__panel--" + kind + (kind === "letter" ? " paper" : "");
    panel.style.transition = "none";
    panel.style.transform = "none";
    body.textContent = "";
    var info = fill(body) || {};
    box.hidden = false;
    lockPage(true);
    setInert(true);
    mailEl.classList.add("is-opened");
    try { panel.focus({ preventScroll: true }); } catch (e) {}

    placeX(box, panel);
    if (!reduce) {
      panel.style.transform = flipFrom(panel, opener);
      void panel.offsetWidth;                                  // chốt trạng thái đầu rồi mới chạy
      panel.style.transition = "transform .5s cubic-bezier(.2, .8, .2, 1)";
      panel.style.transform = "none";
    }
    requestAnimationFrame(function () { box.classList.add("is-in"); });
    if (info.start) {
      modal.typer = null;
      setTimeout(function () { if (modal.open && !modal.closing) info.start(); }, reduce ? 0 : 520);
    }
  }

  function closeModal() {
    if (!modal.open || modal.closing) return;
    modal.closing = true;
    if (musicDuck) musicDuck(false);
    var box = document.getElementById("modal");
    var panel = box.querySelector(".modal__panel");
    var opener = modal.opener;
    if (modal.typer) modal.typer.stop();
    modal.typer = null;
    var reduce = reduceMQ.matches;
    box.classList.remove("is-in");
    if (!reduce && opener && document.body.contains(opener)) {
      panel.style.transition = "transform .5s cubic-bezier(.4, 0, .2, 1)";
      panel.style.transform = flipFrom(panel, opener);
    }
    setTimeout(function () {
      box.hidden = true;
      box.querySelector(".modal__body").textContent = "";
      panel.style.transition = "none";
      panel.style.transform = "none";
      lockPage(false);
      setInert(false);
      modal.open = false;
      modal.closing = false;
      try { if (opener) opener.focus({ preventScroll: true }); } catch (e) {}
    }, reduce ? 0 : 500);
  }

  // Đánh máy: ~22ms/ký tự, nghỉ 250ms sau dấu chấm cuối câu, thêm nghỉ ngắn khi xuống đoạn; chạm vào thư = hiện hết ngay
  function typeLetter(built, scroller, onDone) {
    var chars = built.chars, i = 0, timer = 0, manual = false, ended = false;
    function end() {
      if (ended) return;
      ended = true;
      clearTimeout(timer);
      built.typed.classList.add("is-done");
      onDone();
    }
    function step() {
      if (i >= chars.length) { end(); return; }
      var c = chars[i++];
      c.el.classList.add("on");
      if (!manual) {
        var r = c.el.getBoundingClientRect(), sr = scroller.getBoundingClientRect();
        if (r.bottom > sr.bottom - 24) scroller.scrollTop += r.bottom - sr.bottom + 72;
      }
      var d = 22;
      if (c.g === "." && c.brk) d = 250;
      else if (c.brk && i < chars.length && chars[i].line !== c.line) d = 140;
      timer = setTimeout(step, d);
    }
    scroller.addEventListener("wheel", function () { manual = true; }, { passive: true });
    scroller.addEventListener("touchmove", function () { manual = true; }, { passive: true });
    var api = { stop: function () { ended = true; clearTimeout(timer); }, finish: end };
    step();
    return api;
  }

  function openLetter(kind, opener) {
    var lines = kind === "personal" ? personalLines() : thanksLines();
    var key = kind;
    openModal("letter", opener, function (body) {
      var built = buildLetter(lines, kind);
      body.appendChild(built.root);
      built.root.setAttribute("tabindex", "0");
      var seen = !!mail.opened[key];
      mail.opened[key] = true;
      if (seen || reduceMQ.matches || !built.chars.length) {
        built.typed.classList.add("is-done");
        return null;
      }
      return {
        start: function () {
          var box = document.getElementById("modal");
          modal.typer = typeLetter(built, built.root, function () { box.classList.add("is-typed"); });
          built.root.addEventListener("click", function () { if (modal.typer) modal.typer.finish(); });
        }
      };
    });
  }

  function openPhoto(p, opener) {
    openModal("photo", opener, function (body) {
      var frame = el("div", "photo");
      var img = el("img");
      img.alt = p.alt || "";
      img.width = p.lw || 1067;
      img.height = p.lh || 1600;
      img.src = "assets/photos/" + p.id + "-600.webp";           // bản nhỏ đã có trong bộ nhớ đệm, thay bằng bản 1600 khi tải xong
      var big = new Image();
      big.onload = function () { if (modal.open) img.src = big.src; };
      big.src = "assets/photos/" + p.id + "-1600.webp";
      frame.appendChild(img);
      body.appendChild(frame);
      return null;
    });
  }

  function setupModal() {
    var box = document.getElementById("modal");
    if (!box) return;
    box.querySelector(".modal__x").addEventListener("click", closeModal);
    var rt;
    window.addEventListener("resize", function () {
      clearTimeout(rt);
      rt = setTimeout(function () { if (modal.open && !modal.closing) placeX(box, box.querySelector(".modal__panel")); }, 120);
    });
    box.addEventListener("click", function (e) {
      if (e.target === box || e.target.classList.contains("modal__veil")) closeModal();
    });
    document.addEventListener("keydown", function (e) {
      if (!modal.open) return;
      if (e.key === "Escape") { e.preventDefault(); closeModal(); return; }
      if (e.key !== "Tab") return;
      var f = [].filter.call(box.querySelectorAll("button, [tabindex='0']"), function (x) { return !x.hidden && x.offsetParent !== null; });
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1], act = document.activeElement;
      if (e.shiftKey && (act === first || act === box.querySelector(".modal__panel"))) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && act === last) { e.preventDefault(); first.focus(); }
    });
  }

  var mailEl = document.getElementById("mail");

  function buildMail() {
    if (!mailEl || mail.built || !photos) return;
    if (!persDone || !mail.dataReady) return;
    mail.built = true;

    // Lá thư
    var letters = mailEl.querySelector(".mail__letters");
    if (letters && mail.data) {
      var tpl = letterTemplate(mail.group).split("\n")[0];
      var pm = /^(.*?\bgửi)\b/i.exec(tpl);   // thiệp nhóm: dòng đầu không có {addr} ("Thân gửi Homestay76,")
      var prefix = (tpl.indexOf("{addr}") >= 0 ? tpl.split("{addr}")[0].trim() : (pm ? pm[1] : "")) || "Thân gửi";
      var title = mailEl.querySelector('[data-f="cardtitle"]');
      title.textContent = prefix + ", ";
      var nm = el("span", "name", mail.ctx.addr);
      title.appendChild(nm);
      mailEl.querySelector('[data-f="cardsub"]').textContent = fillLetter("{self} viết riêng cho {you}", mail.ctx);
      letters.hidden = false;
      var teaser = mailEl.querySelector('[data-f="teaser"]');
      if (teaser) teaser.textContent = thanksLines().slice(1, 5).join(" ");   // vài dòng mở đầu, mờ dần ở đáy
      var ca = letters.querySelector('[data-open="letter"]');
      var cb = letters.querySelector('[data-open="thanks"]');
      ca.addEventListener("click", function () { openLetter("personal", ca); });
      cb.addEventListener("click", function () { openLetter("thanks", cb); });
    }

    // Cụm ảnh deco: to nhỏ theo thứ tự (lớn, vừa, nhỏ...), ưu tiên ảnh dọc cho ô lớn/vừa; ảnh giữ nguyên tỉ lệ
    var cluster = mailEl.querySelector(".mail__photos");
    var list = (photos.deco || []).filter(function (p) { return p && /^deco-\d{1,2}$/.test(p.id) && p.w > 0 && p.h > 0; });
    if (cluster && list.length) {
      var order = list.map(function (p, i) { return { p: p, i: i }; });
      order.sort(function (a, b) { return (b.p.h / b.p.w) - (a.p.h / a.p.w) || a.i - b.i; });
      var cols = [el("div", "mail__col mail__col--1"), el("div", "mail__col mail__col--2")];
      var SIZES = ["l", "m", "s"], ROT = [-2, 1.8, 2.6, -1.6, 2, -2.4];
      order.forEach(function (o, k) {
        var p = o.p;
        var b = el("button", "ph ph--" + SIZES[Math.min(k, 2)]);
        b.type = "button";
        b.setAttribute("aria-haspopup", "dialog");
        b.style.setProperty("--i", String(k % 4));
        b.style.setProperty("--rot", ROT[k % ROT.length] + "deg");
        b.style.setProperty("--bdel", (-k * 1.3) + "s");
        var im = el("img");
        im.alt = p.alt || "";
        im.width = p.w;
        im.height = p.h;
        im.loading = "lazy";
        im.decoding = "async";
        im.src = "assets/photos/" + p.id + "-600.webp";
        b.appendChild(im);
        b.addEventListener("click", function () { openPhoto(p, b); });
        cols[k % 2].appendChild(b);
      });
      cols.forEach(function (c) { if (c.children.length) cluster.appendChild(c); });
      if (cols[1].children.length === 0) { cluster.style.maxWidth = "360px"; cluster.style.marginInline = "auto"; }
      cluster.hidden = false;
    }
    if (letters && letters.hidden && cluster && cluster.hidden) mailEl.hidden = true;
    watchRunning(mailEl);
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
  loadLetters().then(function () { mail.dataReady = true; buildMail(); });
  whenPersonalized(buildMail);
  setupModal();
  setupCountdown();
  setupMeetSky();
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
      buildMail();
      if (photos.round5) setupArch(photos.round5.slides);
      if (photos.audio) setupMusic(photos.audio);
    });
})();
