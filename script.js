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

  const D = "M74.0 40.0 C64.8 19.0 32.8 23.0 30.0 58.0 C35.2 29.0 67.2 25.0 74.0 40.0Z M30.0 58.0 C26.6 94.9 54.6 96.9 70.0 78.0 C57.4 91.1 29.4 89.1 30.0 58.0Z M70.0 78.0 C71.1 71.8 70.5 65.8 68.0 60.0 C66.9 66.2 67.5 72.2 70.0 78.0Z M50.0 61.0 C58.0 62.6 66.0 62.6 74.0 61.0 C66.0 59.4 58.0 59.4 50.0 61.0Z M74.0 40.0 C93.6 28.4 93.6 28.4 98.0 6.0 C90.6 26.3 90.6 26.3 74.0 40.0Z M86.0 22.0 C95.0 17.6 95.0 17.6 104.0 22.0 C95.0 15.6 95.0 15.6 86.0 22.0Z M30.0 58.0 C16.3 55.5 16.3 55.5 6.0 46.0 C14.9 58.1 14.9 58.1 30.0 58.0Z M70.0 78.0 C68.4 97.0 68.4 97.0 80.0 112.0 C71.4 96.0 71.4 96.0 70.0 78.0Z M76.0 96.0 C66.1 94.9 66.1 94.9 62.0 104.0 C67.1 96.7 67.1 96.7 76.0 96.0Z M88.0 50.0 C95.9 65.6 105.9 81.6 120.0 92.0 C110.1 78.4 100.1 62.4 88.0 50.0Z M120.0 48.0 C107.9 60.5 93.9 78.5 86.0 94.0 C98.1 81.5 112.1 63.5 120.0 48.0Z M120.0 48.0 C123.6 34.8 123.6 34.8 134.0 26.0 C121.6 33.6 121.6 33.6 120.0 48.0Z M86.0 94.0 C82.4 107.2 82.4 107.2 72.0 116.0 C84.4 108.4 84.4 108.4 86.0 94.0Z M136.0 92.0 C139.2 72.0 139.2 52.0 136.0 32.0 C132.8 52.0 132.8 72.0 136.0 92.0Z M136.0 32.0 C144.0 53.4 154.7 73.4 168.0 92.0 C160.0 70.6 149.3 50.6 136.0 32.0Z M168.0 92.0 C171.2 72.0 171.2 52.0 168.0 32.0 C164.8 52.0 164.8 72.0 168.0 92.0Z M136.0 32.0 C135.4 13.0 135.4 13.0 120.0 2.0 C132.6 14.6 132.6 14.6 136.0 32.0Z M128.0 16.0 C118.8 14.0 118.8 14.0 114.0 22.0 C119.6 15.6 119.6 15.6 128.0 16.0Z M168.0 32.0 C171.4 14.6 171.4 14.6 184.0 2.0 C168.6 13.0 168.6 13.0 168.0 32.0Z M176.0 16.0 C184.4 15.6 184.4 15.6 190.0 22.0 C185.2 14.0 185.2 14.0 176.0 16.0Z M136.0 92.0 C128.8 98.4 128.8 98.4 130.0 108.0 C130.8 99.2 130.8 99.2 136.0 92.0Z M178.0 54.0 C176.0 102.8 208.0 102.8 206.0 54.0 C208.0 97.2 176.0 97.2 178.0 54.0Z M206.0 54.0 C208.1 45.9 208.1 45.9 214.0 40.0 C206.3 44.9 206.3 44.9 206.0 54.0Z M222.0 28.0 C219.0 49.3 219.0 70.7 222.0 92.0 C225.0 70.7 225.0 49.3 222.0 28.0Z M240.0 28.0 C237.0 49.3 237.0 70.7 240.0 92.0 C243.0 70.7 243.0 49.3 240.0 28.0Z M222.0 28.0 C224.9 12.0 224.9 12.0 212.0 2.0 C222.1 13.0 222.1 13.0 222.0 28.0Z M240.0 28.0 C239.9 13.0 239.9 13.0 250.0 2.0 C237.1 12.0 237.1 12.0 240.0 28.0Z M240.0 92.0 C241.0 103.3 241.0 103.3 252.0 106.0 C242.6 101.9 242.6 101.9 240.0 92.0Z M14.0 122.0 C60.0 113.6 110.0 125.6 150.0 118.0 C110.0 122.4 60.0 110.4 14.0 122.0Z M150.0 118.0 C190.0 113.6 240.0 125.6 286.0 122.0 C240.0 122.4 190.0 110.4 150.0 118.0Z M150.0 106.0 C146.6 114.7 146.6 123.3 150.0 132.0 C153.4 123.3 153.4 114.7 150.0 106.0Z M138.0 119.0 C146.0 121.2 154.0 121.2 162.0 119.0 C154.0 116.8 146.0 116.8 138.0 119.0Z M48.0 117.0 C47.4 109.4 47.4 109.4 40.0 108.0 C46.0 110.8 46.0 110.8 48.0 117.0Z M92.0 120.0 C92.2 128.0 92.2 128.0 100.0 130.0 C93.8 126.8 93.8 126.8 92.0 120.0Z M208.0 117.0 C207.4 109.4 207.4 109.4 200.0 108.0 C206.0 110.8 206.0 110.8 208.0 117.0Z M252.0 120.0 C252.2 128.0 252.2 128.0 260.0 130.0 C253.8 126.8 253.8 126.8 252.0 120.0Z M14.0 122.0 C9.1 114.3 9.1 114.3 0.0 114.0 C8.1 116.1 8.1 116.1 14.0 122.0Z M286.0 122.0 C291.9 116.1 291.9 116.1 300.0 114.0 C290.9 114.3 290.9 114.3 286.0 122.0Z";
  let clicks = [];
  let shown = null;

  function show() {
    if (shown) return;
    const tag = document.createElement("div");
    tag.className = "gx-tag";
    tag.setAttribute("role", "img");
    tag.setAttribute("aria-label", "GxNull");
    tag.innerHTML =
      '<svg viewBox="-4 -2 308 138" fill="currentColor" aria-hidden="true"><path d="' + D + '"/></svg>';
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
