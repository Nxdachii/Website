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
  document.querySelectorAll('a[href^="#"]').forEach((link) => {
    link.addEventListener("click", (event) => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey ||
          event.shiftKey || event.altKey) return;
      const target = document.querySelector(link.getAttribute("href"));
      if (!target || !lenis) return;
      event.preventDefault();
      const offset = -(header?.offsetHeight || 0) - 12;
      lenis.scrollTo(target, {
        offset,
        duration: 1.1,
        // Yavaş başlayıp yavaş biten yumuşak geçiş
        easing: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
      });
      history.replaceState(null, "", link.getAttribute("href"));
    });
  });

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

  const SVG = "<defs><linearGradient id=\"gxchrome\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#ffffff\"/><stop offset=\".45\" stop-color=\"#b9c2c6\"/><stop offset=\".55\" stop-color=\"#6f787c\"/><stop offset=\"1\" stop-color=\"#e9eef0\"/></linearGradient></defs><path fill=\"url(#gxchrome)\" d=\"M63.0 40.5 L59.1 37.6 L39.7 34.1 L35.0 35.5 L38.9 38.4 L58.3 41.9Z M39.0 34.3 L35.1 36.1 L28.6 47.5 L29.0 51.7 L32.9 49.9 L39.4 38.5Z M30.0 48.0 L27.3 51.6 L27.3 72.4 L30.0 76.0 L32.7 72.4 L32.7 51.6Z M28.5 72.7 L29.5 76.9 L41.2 86.9 L45.5 87.3 L44.5 83.1 L32.8 73.1Z M41.1 86.9 L45.9 87.7 L63.4 82.5 L66.9 79.1 L62.1 78.3 L44.6 83.5Z M64.0 83.0 L66.3 78.6 L66.3 65.4 L64.0 61.0 L61.7 65.4 L61.7 78.6Z M49.0 64.0 L53.0 65.6 L69.0 65.6 L73.0 64.0 L69.0 62.4 L53.0 62.4Z M60.0 40.0 C79.2 30.8 79.2 30.8 84.0 10.0 C76.8 28.8 76.8 28.8 60.0 40.0Z M72.0 24.0 C80.5 21.1 80.5 21.1 88.0 26.0 C80.7 19.3 80.7 19.3 72.0 24.0Z M30.0 58.0 C16.3 55.3 16.3 55.3 8.0 44.0 C14.7 57.7 14.7 57.7 30.0 58.0Z M16.0 49.0 C9.0 52.3 9.0 52.3 10.0 60.0 C10.4 53.1 10.4 53.1 16.0 49.0Z M64.0 80.0 C62.7 97.9 62.7 97.9 76.0 110.0 C65.3 96.9 65.3 96.9 64.0 80.0Z M81.1 49.9 L83.2 55.9 L107.9 90.2 L112.9 94.1 L110.8 88.1 L86.1 53.8Z M112.9 49.9 L107.9 53.8 L83.2 88.1 L81.1 94.1 L86.1 90.2 L110.8 55.9Z M110.0 54.0 C111.9 41.6 111.9 41.6 122.0 34.0 C110.1 40.4 110.1 40.4 110.0 54.0Z M84.0 90.0 C83.0 102.0 83.0 102.0 74.0 110.0 C85.0 103.0 85.0 103.0 84.0 90.0Z M126.0 98.0 L128.7 90.4 L128.7 35.6 L126.0 28.0 L123.3 35.6 L123.3 90.4Z M124.6 31.3 L124.7 36.1 L153.6 91.8 L157.4 94.7 L157.3 89.9 L128.4 34.2Z M156.0 98.0 L158.7 90.4 L158.7 35.6 L156.0 28.0 L153.3 35.6 L153.3 90.4Z M126.0 30.0 C127.0 11.2 127.0 11.2 112.0 0.0 C124.2 12.6 124.2 12.6 126.0 30.0Z M119.0 14.0 C110.3 12.3 110.3 12.3 106.0 20.0 C111.1 13.9 111.1 13.9 119.0 14.0Z M156.0 30.0 C157.8 12.6 157.8 12.6 170.0 0.0 C155.0 11.2 155.0 11.2 156.0 30.0Z M163.0 14.0 C170.9 13.9 170.9 13.9 176.0 20.0 C171.7 12.3 171.7 12.3 163.0 14.0Z M168.0 52.0 L165.5 57.5 L165.5 78.5 L168.0 84.0 L170.5 78.5 L170.5 57.5Z M166.5 78.7 L167.6 82.5 L177.6 90.8 L181.5 91.3 L180.4 87.5 L170.4 79.2Z M178.3 91.0 L182.2 91.3 L193.9 84.6 L195.7 81.0 L191.8 80.7 L180.1 87.4Z M194.0 52.0 L191.5 57.5 L191.5 86.5 L194.0 92.0 L196.5 86.5 L196.5 57.5Z M194.0 88.0 C200.2 94.9 200.2 94.9 202.0 104.0 C202.2 93.9 202.2 93.9 194.0 88.0Z M210.0 20.0 L207.4 27.6 L207.4 88.4 L210.0 96.0 L212.6 88.4 L212.6 27.6Z M226.0 20.0 L223.4 27.6 L223.4 88.4 L226.0 96.0 L228.6 88.4 L228.6 27.6Z M210.0 22.0 C211.9 5.4 211.9 5.4 198.0 -4.0 C209.1 6.6 209.1 6.6 210.0 22.0Z M226.0 22.0 C226.9 6.6 226.9 6.6 238.0 -4.0 C224.1 5.4 224.1 5.4 226.0 22.0Z M226.0 94.0 C228.1 105.9 228.1 105.9 240.0 108.0 C229.5 104.5 229.5 104.5 226.0 94.0Z M6.0 62.0 C-10.5 56.2 -24.5 42.2 -32.0 30.0 C-27.5 45.8 -13.5 59.8 6.0 62.0Z M6.0 70.0 C-11.6 68.0 -27.6 62.0 -38.0 62.0 C-28.4 66.0 -12.4 72.0 6.0 70.0Z M6.0 78.0 C-11.0 80.0 -23.0 90.0 -30.0 96.0 C-21.0 94.0 -9.0 84.0 6.0 78.0Z M-22.0 40.0 C-26.0 46.9 -26.0 46.9 -34.0 48.0 C-25.2 48.3 -25.2 48.3 -22.0 40.0Z M-20.0 88.0 C-25.6 81.0 -25.6 81.0 -34.0 84.0 C-26.0 82.6 -26.0 82.6 -20.0 88.0Z M230.0 62.0 C249.5 59.8 263.5 45.8 268.0 30.0 C260.5 42.2 246.5 56.2 230.0 62.0Z M230.0 70.0 C248.4 72.0 264.4 66.0 274.0 62.0 C263.6 62.0 247.6 68.0 230.0 70.0Z M230.0 78.0 C245.0 84.0 257.0 94.0 266.0 96.0 C259.0 90.0 247.0 80.0 230.0 78.0Z M258.0 40.0 C261.2 48.3 261.2 48.3 270.0 48.0 C262.0 46.9 262.0 46.9 258.0 40.0Z M256.0 88.0 C262.0 82.6 262.0 82.6 270.0 84.0 C261.6 81.0 261.6 81.0 256.0 88.0Z M118.0 -18.0 L116.8 -9.3 L116.8 29.3 L118.0 38.0 L119.2 29.3 L119.2 -9.3Z M118.0 90.0 L116.8 98.7 L116.8 129.3 L118.0 138.0 L119.2 129.3 L119.2 98.7Z M106.0 6.0 L109.7 7.1 L126.3 7.1 L130.0 6.0 L126.3 4.9 L109.7 4.9Z M118 -17 L119.8 -14 L118 -11 L116.2 -14Z M6.0 116.0 C70.0 111.3 170.0 123.3 230.0 116.0 C170.0 120.7 70.0 108.7 6.0 116.0Z M16.8 109.4 L17.8 111.6 L25.4 121.1 L27.2 122.6 L26.2 120.4 L18.6 110.9Z M27.2 109.4 L25.4 110.9 L17.8 120.4 L16.8 122.6 L18.6 121.1 L26.2 111.6Z M42.8 109.4 L43.8 111.6 L51.4 121.1 L53.2 122.6 L52.2 120.4 L44.6 110.9Z M53.2 109.4 L51.4 110.9 L43.8 120.4 L42.8 122.6 L44.6 121.1 L52.2 111.6Z M68.8 109.4 L69.8 111.6 L77.4 121.1 L79.2 122.6 L78.2 120.4 L70.6 110.9Z M79.2 109.4 L77.4 110.9 L69.8 120.4 L68.8 122.6 L70.6 121.1 L78.2 111.6Z M94.8 109.4 L95.8 111.6 L103.4 121.1 L105.2 122.6 L104.2 120.4 L96.6 110.9Z M105.2 109.4 L103.4 110.9 L95.8 120.4 L94.8 122.6 L96.6 121.1 L104.2 111.6Z M120.8 109.4 L121.8 111.6 L129.4 121.1 L131.2 122.6 L130.2 120.4 L122.6 110.9Z M131.2 109.4 L129.4 110.9 L121.8 120.4 L120.8 122.6 L122.6 121.1 L130.2 111.6Z M146.8 109.4 L147.8 111.6 L155.4 121.1 L157.2 122.6 L156.2 120.4 L148.6 110.9Z M157.2 109.4 L155.4 110.9 L147.8 120.4 L146.8 122.6 L148.6 121.1 L156.2 111.6Z M172.8 109.4 L173.8 111.6 L181.4 121.1 L183.2 122.6 L182.2 120.4 L174.6 110.9Z M183.2 109.4 L181.4 110.9 L173.8 120.4 L172.8 122.6 L174.6 121.1 L182.2 111.6Z M198.8 109.4 L199.8 111.6 L207.4 121.1 L209.2 122.6 L208.2 120.4 L200.6 110.9Z M209.2 109.4 L207.4 110.9 L199.8 120.4 L198.8 122.6 L200.6 121.1 L208.2 111.6Z M6 113 L7.8 116 L6 119 L4.2 116Z M230 113 L231.8 116 L230 119 L228.2 116Z\"/>";
  let clicks = [];
  let shown = null;

  function show() {
    if (shown) return;
    const tag = document.createElement("div");
    tag.className = "gx-tag";
    tag.setAttribute("role", "img");
    tag.setAttribute("aria-label", "GxNull");
    tag.innerHTML =
      '<svg viewBox="-40 -22 316 156" aria-hidden="true">' + SVG + "</svg>";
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
    if (clicks.length >= 5) {
      clicks = [];
      show();
    }
  });
})();
