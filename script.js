// Psikolog Emel Gönül — menü, sabit randevu butonu ve küçük yardımcılar.
(() => {
  "use strict";

  const header = document.querySelector(".header");
  const toggle = document.querySelector(".menu-toggle");
  const nav = document.querySelector(".nav");

  // Menü (mobil)
  function setMenu(open) {
    if (!toggle || !nav) return;
    nav.classList.toggle("is-open", open);
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Menüyü kapat" : "Menüyü aç");
    document.body.classList.toggle("menu-open", open);
    if (lenis) open ? lenis.stop() : lenis.start();
  }

  // Yumuşak kaydırma (Lenis). Cihazda "hareketi azalt" açıksa devreye girmez.
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
  let lenis = null;

  function syncSmoothScroll() {
    if (lenis) {
      lenis.destroy();
      lenis = null;
    }
    if (!reduceMotion.matches && typeof window.Lenis === "function") {
      // Yumuşak ama gecikmesiz: lerp 0.1 tekerlek hareketini ~0.4 sn içinde
      // tamamlar; tekerlek çarpanı 0.9 her tıkta daha kısa, sakin adımlar verir.
      // Dokunmatik ekranlarda tarayıcının kendi kaydırması kullanılır.
      lenis = new window.Lenis({
        autoRaf: true,
        lerp: 0.1,
        smoothWheel: true,
        wheelMultiplier: 0.9,
        syncTouch: false,
        anchors: false,
        overscroll: true,
        prevent: (el) => Boolean(el.closest(".nav.is-open")),
      });
      if (document.body.classList.contains("menu-open")) lenis.stop();
    }
  }

  syncSmoothScroll();
  reduceMotion.addEventListener("change", syncSmoothScroll);

  // Sayfa içi bağlantılar: üst menünün yüksekliğini hesaba katarak kaydır.
  // Adres çubuğuna #bölüm eklenmez; adres her zaman temiz kalır.
  // (Google adresteki # sonrasını zaten dikkate almaz; SEO'ya etkisi yoktur.)
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  function jumpTo(target, smooth = true, moveFocus = false) {
    // Mobil menü açıksa önce kapat; açıkken kaydırma durdurulmuş olur.
    if (nav?.classList.contains("is-open")) setMenu(false);
    // Hedefi kendimiz hesaplıyoruz: üst menü + 12px boşluk.
    const top = Math.max(
      0,
      target.getBoundingClientRect().top + window.scrollY - (header?.offsetHeight || 0) - 12
    );
    if (lenis && smooth) {
      lenis.scrollTo(top, { duration: 1.1, easing: ease, force: true });
    } else if (lenis) {
      lenis.scrollTo(top, { immediate: true });
    } else {
      window.scrollTo({
        top,
        behavior: smooth && !reduceMotion.matches ? "smooth" : "auto",
      });
    }
    // Yalnızca klavyeyle gezenler için odağı bölüme taşı (fareyle tıklayınca değil)
    if (!moveFocus) return;
    const focusEl = target.matches("h1, h2, main")
      ? target
      : target.querySelector("h1, h2") || target;
    if (!focusEl.hasAttribute("tabindex")) focusEl.setAttribute("tabindex", "-1");
    focusEl.focus({ preventScroll: true });
  }

  document.querySelectorAll('a[href^="#"]').forEach((link) => {
    link.addEventListener("click", (event) => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey ||
          event.shiftKey || event.altKey) return;
      const id = link.getAttribute("href").slice(1);
      const target = id && document.getElementById(id);
      if (!target) return;
      event.preventDefault();
      // event.detail 0 ise bağlantı klavyeyle (Enter) açılmıştır
      jumpTo(target, true, event.detail === 0);
    });
  });

  addEventListener("hashchange", () => {
    const target = document.getElementById(decodeURIComponent(location.hash.slice(1)));
    history.replaceState(history.state, "", location.pathname + location.search);
    if (target) jumpTo(target);
  });

  // Başka sayfadan /#bölüm ile gelindiyse: bölüme git, sonra adresi temizle.
  if (location.hash) {
    const target = document.getElementById(decodeURIComponent(location.hash.slice(1)));
    history.replaceState(history.state, "", location.pathname + location.search);
    if (target) {
      addEventListener("load", () => jumpTo(target, false), { once: true });
    }
  }

  toggle?.addEventListener("click", () =>
    setMenu(!nav.classList.contains("is-open"))
  );

  nav?.querySelectorAll("a").forEach((link) =>
    link.addEventListener("click", () => setMenu(false))
  );

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && nav?.classList.contains("is-open")) {
      setMenu(false);
      toggle.focus();
    }
  });

  matchMedia("(min-width: 881px)").addEventListener("change", (event) => {
    if (event.matches) setMenu(false);
  });

  // Üst çubuk çizgisi
  const onScroll = () =>
    header?.classList.toggle("is-scrolled", window.scrollY > 8);
  addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  // Yıl
  const year = document.querySelector("[data-year]");
  if (year) year.textContent = new Date().getFullYear();

  if (!("IntersectionObserver" in window)) return;

  // Menüde bulunulan bölümü işaretle
  const links = nav ? [...nav.querySelectorAll('a[href^="#"]:not(.btn)')] : [];
  const sections = links
    .map((link) => document.querySelector(link.getAttribute("href")))
    .filter(Boolean);

  const sectionObserver = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        for (const link of links) {
          const active = link.getAttribute("href") === "#" + entry.target.id;
          if (active) link.setAttribute("aria-current", "true");
          else link.removeAttribute("aria-current");
        }
      }
    },
    { rootMargin: "-40% 0px -55% 0px" }
  );
  sections.forEach((section) => sectionObserver.observe(section));

  // Mobil sabit randevu butonu: girişten sonra görünür,
  // randevu bölümü ve alt bilgi ekrandayken gizlenir.
  const sticky = document.querySelector(".sticky-cta");
  const hero = document.querySelector(".hero");
  if (!sticky) return;

  let pastHero = false;
  const blockers = new Set();
  const sync = () =>
    sticky.classList.toggle("is-visible", pastHero && blockers.size === 0);

  if (hero) {
    new IntersectionObserver(([entry]) => {
      pastHero = !entry.isIntersecting;
      sync();
    }).observe(hero);
  } else {
    // Yazı sayfaları: biraz okuduktan sonra görünür.
    const onArticleScroll = () => {
      pastHero = window.scrollY > 600;
      sync();
    };
    addEventListener("scroll", onArticleScroll, { passive: true });
    onArticleScroll();
  }

  const blockObserver = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) blockers.add(entry.target);
      else blockers.delete(entry.target);
    }
    sync();
  });
  document
    .querySelectorAll("#randevu, #mola, .footer, .article-cta")
    .forEach((el) => blockObserver.observe(el));
})();

// Sol altta rüzgârda sallanan karahindiba ve uçuşan tohumlar.
(async () => {
  "use strict";

  const media = matchMedia("(prefers-reduced-motion: reduce)");
  const moving = () =>
    !media.matches &&
    document.documentElement.dataset.motion !== "reduced";

  const random = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const TAU = Math.PI * 2;

  const files = [
    "dandelion",
    "dandelion-light",
    "dandelion-seed",
    "dandelion-seed-light",
  ];

  const sources = files.map(name =>
    new URL(`/assets/${name}.webp`, location.origin).href
  );

  try {
    await Promise.all(
      sources.map(src => new Promise((resolve, reject) => {
        const image = new Image();
        image.onload = resolve;
        image.onerror = reject;
        image.src = src;
      }))
    );
  } catch (_) {
    return;
  }

  if (document.getElementById("eg-breeze")) return;

  const field = document.createElement("div");
  field.id = "eg-breeze";
  field.setAttribute("aria-hidden", "true");
  document.body.append(field);

  // Renk değişimi için koyu bölüm yok; çiçek ve tohumlar hep koyu tonda.
  const section = null;
  const stem = { x: .26239699, y: .92155240 };

  const matrix = {
    a: .0025160997,
    b: .0000584534,
    c: -.0000584534,
    d: .0025160997,
    e: .13048322,
    f: .31576062,
  };

  const seeds = [];
  let width = 0, height = 0, size = 390;
  let time = 0, frame = 0, last = 0, lastStep = 0;
  let nextSeed = 1.5, breeze = 0;
  let previousScroll = scrollY, dirty = true;
  let top = Infinity, bottom = Infinity, fade = 1;
  let resizePending = true, bag = [], warmIndex = 0;

  const warmOffset = random(0, TAU);

  function piece(first) {
    const el = document.createElement("div");
    el.className = "eg-piece";

    const layers = [0, 1].map(i => {
      const layer = document.createElement("div");
      layer.className = "eg-pigment";

      const image = document.createElement("img");
      image.src = sources[first + i];
      image.alt = "";
      image.draggable = false;

      layer.append(image);
      el.append(layer);

      return { layer, image };
    });

    field.append(el);

    return {
      el,
      layers,
      mask: "",
      x: 0,
      y: 0,
      box: 0,
    };
  }

  const flower = piece(0);

  function geometry(p, box, w, h, x, y, origin) {
    p.box = box;
    p.el.style.width = p.el.style.height = `${box}px`;

    for (const { image } of p.layers) {
      Object.assign(image.style, {
        width: `${w}px`,
        height: `${h}px`,
        left: `${x}px`,
        top: `${y}px`,
        transformOrigin: origin,
      });
    }
  }

  function tint(p, y = p.y) {
    const end = y + p.box;
    let key;

    if (end <= top || y >= bottom) {
      key = "ink";
    } else if (y >= top + fade && end <= bottom - fade) {
      key = "light";
    } else {
      key = `${top - y},${bottom - y}`;
    }

    if (key === p.mask) return;
    p.mask = key;

    p.layers.forEach(({ layer }, i) => {
      const single = key === "ink" || key === "light";

      layer.style.display =
        single && i !== (key === "light" ? 1 : 0)
          ? "none"
          : "block";

      let mask = "none";

      if (!single) {
        const weight = value => {
          const t = clamp(
            Math.min(value - top, bottom - value) / fade,
            0,
            1
          );

          return t * t * (3 - 2 * t);
        };

        const stops = [
          ...new Set(
            [y, end, top, top + fade, bottom - fade, bottom]
              .filter(v => v >= y && v <= end)
          ),
        ].sort((a, b) => a - b);

        mask = `linear-gradient(to bottom,${stops.map(v => {
          const alpha = weight(v);
          return (
            `rgba(0,0,0,${i ? alpha : 1 - alpha}) ` +
            `${v - y}px`
          );
        }).join(",")})`;
      }

      layer.style.maskImage = mask;
      layer.style.webkitMaskImage = mask;
    });
  }

    let sectionBounds = null;

  function measure() {
    if (resizePending || !sectionBounds) {
      const rect = section?.getBoundingClientRect();

      sectionBounds = rect
        ? {
            top: rect.top + scrollY,
            bottom: rect.bottom + scrollY
          }
        : {
            top: Infinity,
            bottom: Infinity
          };
    }

    top = sectionBounds.top - scrollY;
    bottom = sectionBounds.bottom - scrollY;

    if (resizePending) {
      const w = field.clientWidth;
      const h = field.clientHeight;
      fade = Math.max(
        .5,
        parseFloat(
          getComputedStyle(document.documentElement)
            .getPropertyValue("--process-fade")
        ) || 1
      );

      if (width && height) {
        for (const s of seeds) {
          s.x *= w / width;
          s.y *= h / height;
        }
      }

      width = w;
      height = h;
      size = width <= 600 ? 280 : width >= 2200 ? 500 : width >= 1680 ? 440 : 390;

      const pad = size * .15;

      geometry(
        flower,
        size + pad * 2,
        size,
        size,
        pad,
        pad,
        `${stem.x * size}px ${stem.y * size}px`
      );

      flower.x = (width <= 600 ? -60 : -80) - pad;
      flower.y = height + 1 - stem.y * size - pad;

      flower.el.style.transform =
        `translate3d(${flower.x}px,${flower.y}px,0)`;

      flower.el.style.opacity =
        width <= 600 ? ".7" : ".82";

      while (seeds.length > (width < 600 ? 8 : 12)) {
        seeds.pop().el.remove();
      }

      resizePending = false;
    }

    dirty = false;
  }

  function artworkPoint(x, y) {
    const px =
      (matrix.a * x + matrix.c * y + matrix.e - stem.x) * size;

    const py =
      (matrix.b * x + matrix.d * y + matrix.f - stem.y) * size;

    const angle =
      (Math.cos(time * TAU / 9.52) * 2 - 1.3308414) *
      Math.PI / 180;

    return {
      x:
        flower.x + size * .15 + stem.x * size +
        px * Math.cos(angle) - py * Math.sin(angle),
      y:
        height + 1 +
        px * Math.sin(angle) + py * Math.cos(angle),
    };
  }

  function release(warm = false) {
    if (seeds.length >= (width < 600 ? 8 : 12)) return;

    const center = artworkPoint(80, 100);
    let source, heading;

    for (let attempt = 0; attempt < 12; attempt++) {
      if (!bag.length) {
        bag = [-2.65, -1.85, -1.1, -.35, .45, 1.15];

        for (let i = bag.length - 1; i > 0; i--) {
          const j = Math.floor(random(0, i + 1));
          [bag[i], bag[j]] = [bag[j], bag[i]];
        }
      }

      const angle = bag.pop() + random(-.18, .18);
      const radius = random(58, 76);

      source = artworkPoint(
        80 + Math.cos(angle) * radius,
        100 + Math.sin(angle) * radius
      );

      heading = Math.atan2(
        source.y - center.y,
        source.x - center.x
      );

      if (
        source.x > 6 &&
        source.x < width - 6 &&
        source.y > 20 &&
        source.y < height - 12
      ) break;
    }

    if (warm) {
      heading =
        warmOffset + warmIndex++ * TAU / 3 +
        random(-.25, .25);
    }

    const depth = random(.75, 1.12);
    const speed = random(22, 30) * depth;

    const w = random(
      width < 600 ? 35 : 42,
      width < 600 ? 49 : 61
    ) * depth;

    const h = w * .54910714;
    const box = Math.ceil(Math.hypot(w, h) * 2);

    const s = Object.assign(piece(2), {
      x: warm ? random(.12, .9) * width : source.x,
      y: warm ? random(.12, .85) * height : source.y,
      vx: Math.cos(heading) * speed,
      vy: Math.sin(heading) * speed,
      heading: heading + random(-1.3, 1.3),
      speed,
      depth,
      angle: heading,
      spin: random(-.025, .025),
      phase: random(0, TAU),
      alpha: random(.5, .76),
      age: warm ? 8 : 0,
      life: random(85, 125),
      turnAt: time + random(3.5, 7),
      recovering: false,
    });

    geometry(
      s,
      box,
      w,
      h,
      box / 2 - w * .76,
      box / 2 - h * .42,
      "76% 42%"
    );

    seeds.push(s);
  }

  function update(dt) {
    time += dt;
    breeze *= Math.exp(-dt * 2);

    if (time >= nextSeed) {
      release();
      nextSeed = time + random(2.8, 4.8);
    }

    for (let i = seeds.length - 1; i >= 0; i--) {
      const s = seeds[i];
      s.age += dt;

      const outside =
        s.x < -45 || s.x > width + 45 ||
        s.y < -45 || s.y > height + 45;

      if (outside && !s.recovering) {
        s.heading =
          Math.atan2(height * .5 - s.y, width * .5 - s.x) +
          random(-.6, .6);

        s.recovering = true;
      } else if (
        s.recovering &&
        s.x > 25 && s.x < width - 25 &&
        s.y > 25 && s.y < height - 25
      ) {
        s.recovering = false;
        s.turnAt = time + random(2, 4);
      }

      if (!s.recovering && time >= s.turnAt) {
        s.heading +=
          (Math.random() < .5 ? -1 : 1) * random(.8, 2.1);

        s.turnAt = time + random(3.5, 7);
      }

      if (s.age > .65) {
        const heading =
          s.heading + Math.sin(time * .22 + s.phase) * .32;

        const blend = 1 - Math.exp(-dt * .35);

        s.vx +=
          (Math.cos(heading) * s.speed - s.vx) * blend;

        s.vy +=
          (Math.sin(heading) * s.speed - s.vy) * blend;
      }

      s.x += (
        s.vx + Math.sin(time * .29 + s.phase) * 3 * s.depth
      ) * dt;

      s.y += (
        s.vy + Math.cos(time * .24 + s.phase) * 3 * s.depth -
        breeze
      ) * dt;

      s.angle += s.spin * dt;

      if (s.age >= s.life) {
        s.el.remove();
        seeds.splice(i, 1);
      }
    }
  }

  function paint() {
    if (dirty || resizePending) measure();

    const rotation =
      `rotate(${Math.cos(time * TAU / 9.52) * 2 - 1.3308414}deg)`;

    for (const { image } of flower.layers) {
      image.style.transform = rotation;
    }

    tint(flower);

    for (const s of seeds) {
      const x = s.x - s.box / 2;
      const y = s.y - s.box / 2;

      s.el.style.transform = `translate3d(${x}px,${y}px,0)`;

      s.el.style.opacity = String(
        Math.max(
          0,
          Math.min(1, s.age / .75, (s.life - s.age) / 8)
        ) * s.alpha
      );

      const angle =
        `rotate(${s.angle + Math.sin(time * .25 + s.phase) * .16}rad)`;

      for (const { image } of s.layers) {
        image.style.transform = angle;
      }

      tint(s, y);
    }
  }

  function tick(now) {
    frame = 0;
    if (document.hidden || !moving()) return;

    const elapsed = now - last;

    if (elapsed >= 1000 / 60) {
      last = now - elapsed % (1000 / 60);

      const dt = Math.min((now - lastStep) / 1000, .05);
      lastStep = now;

      update(dt);
      paint();
    }

    frame = requestAnimationFrame(tick);
  }

  function sync() {
    if (document.hidden || !moving()) {
      cancelAnimationFrame(frame);
      frame = 0;
    } else if (!frame) {
      last = lastStep = performance.now();
      frame = requestAnimationFrame(tick);
    }
  }

  let refreshFrame = 0;

  function refresh() {
    dirty = true;

    if (!refreshFrame) {
      refreshFrame = requestAnimationFrame(() => {
        refreshFrame = 0;

        if (!document.hidden && (!moving() || !frame)) {
          paint();
        }
      });
    }
  }

  function resize() {
    resizePending = true;
    refresh();
  }

  addEventListener("resize", resize, { passive: true });

  window.visualViewport?.addEventListener(
    "resize",
    resize,
    { passive: true }
  );

  addEventListener("scroll", () => {
    breeze = clamp(
      breeze + (scrollY - previousScroll) * .035,
      -8,
      8
    );

    previousScroll = scrollY;
    refresh();
  }, { passive: true });

  document.addEventListener("visibilitychange", () => {
    refresh();
    sync();
  });

  document.addEventListener("emel:motionchange", sync);
  media.addEventListener("change", sync);

  if ("ResizeObserver" in window) {
        new ResizeObserver(() => {
      sectionBounds = null;
      refresh();
    }).observe(document.querySelector("main"));
  }

  measure();

  for (let i = 0; i < 3; i++) release(true);

  paint();
  sync();
})();

// Yazı sayfalarındaki etkileşimli bölümler.
(() => {
  "use strict";

  // Kendini değerlendirme listesi
  document.querySelectorAll(".selfcheck").forEach((box) => {
    const results = (box.dataset.results || "")
      .split("||")
      .map((row) => {
        const [min, msg, cta] = row.split("::");
        return { min: Number(min), msg, cta: cta === "1" };
      })
      .sort((a, b) => a.min - b.min);
    const inputs = [...box.querySelectorAll('input[type="checkbox"]')];
    const count = box.querySelector("[data-count]");
    const msg = box.querySelector("[data-msg]");
    const cta = box.querySelector("[data-cta]");

    const update = () => {
      const n = inputs.filter((i) => i.checked).length;
      count.textContent = n;
      let current = results[0];
      for (const r of results) if (n >= r.min) current = r;
      msg.textContent = current.msg;
      cta.hidden = !current.cta;
    };
    inputs.forEach((i) => i.addEventListener("change", update));
  });

  // Hazırlık listesi
  document.querySelectorAll(".checklist").forEach((box) => {
    const inputs = [...box.querySelectorAll('input[type="checkbox"]')];
    const done = box.querySelector("[data-done]");
    const doneMsg = box.querySelector("[data-done-msg]");
    const update = () => {
      const n = inputs.filter((i) => i.checked).length;
      done.textContent = n;
      doneMsg.hidden = n !== inputs.length;
    };
    inputs.forEach((i) => i.addEventListener("change", update));
  });

  // Bir dakikalık nefes egzersizi: 4 sn al, 6 sn ver, 6 tur.
  document.querySelectorAll(".breath").forEach((box) => {
    const button = box.querySelector("[data-breath-toggle]");
    const status = box.querySelector("[data-breath-status]");
    const ROUNDS = 6;
    let timer = null;
    let tick = null;
    let round = 0;

    function countdown(label, seconds) {
      let left = seconds;
      status.textContent = `${label} · ${left}`;
      clearInterval(tick);
      tick = setInterval(() => {
        left -= 1;
        if (left > 0) status.textContent = `${label} · ${left}`;
      }, 1000);
    }

    function inhale() {
      round += 1;
      box.classList.remove("is-out");
      box.classList.add("is-in");
      countdown(`Nefes alın (${round}/${ROUNDS})`, 4);
      timer = setTimeout(exhale, 4000);
    }

    function exhale() {
      box.classList.remove("is-in");
      box.classList.add("is-out");
      countdown("Yavaşça verin", 6);
      timer = setTimeout(() => {
        if (round < ROUNDS) inhale();
        else stop("Tamamlandı. Bedeninizde neyin değiştiğini fark edin.");
      }, 6000);
    }

    function stop(text) {
      clearTimeout(timer);
      clearInterval(tick);
      timer = null;
      round = 0;
      box.classList.remove("is-in", "is-out");
      status.textContent = text;
      button.textContent = "Yeniden başlat";
    }

    button.addEventListener("click", () => {
      if (timer) {
        stop("Durduruldu. İstediğiniz zaman yeniden başlayabilirsiniz.");
      } else {
        button.textContent = "Durdur";
        inhale();
      }
    });
  });
})();

// İmza
(() => {
  "use strict";
  const brand = document.querySelector('.header .brand[href="#ust"]');
  if (!brand) return;

  let clicks = [];
  let shown = null;
  let preloaded = null;

  function show() {
    if (shown) return;
    const tag = document.createElement("div");
    tag.className = "gx-tag";
    tag.setAttribute("role", "img");
    tag.setAttribute("aria-label", "GxNull");
    tag.innerHTML =
      '<img src="/assets/gxnull.webp" alt="" width="900" height="308" decoding="async" />';
    document.body.append(tag);
    requestAnimationFrame(() => tag.classList.add("is-on"));
    shown = tag;
    const hide = () => {
      tag.classList.remove("is-on");
      setTimeout(() => tag.remove(), 600);
      shown = null;
      document.removeEventListener("pointerdown", hide);
    };
    setTimeout(() => document.addEventListener("pointerdown", hide), 50);
    setTimeout(() => shown === tag && hide(), 7000);
  }

  brand.addEventListener("click", () => {
    const now = Date.now();
    clicks = clicks.filter((t) => now - t < 2000);
    clicks.push(now);
    // İlk tıklamada görseli önceden yükle, beşincide hazır olsun
    if (clicks.length === 1 && !preloaded) {
      preloaded = new Image();
      preloaded.src = "/assets/gxnull.webp";
    }
    if (clicks.length >= 5) {
      clicks = [];
      show();
    }
  });
})();
