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
  if (!sticky || !hero) return;

  let pastHero = false;
  const blockers = new Set();
  const sync = () =>
    sticky.classList.toggle("is-visible", pastHero && blockers.size === 0);

  new IntersectionObserver(([entry]) => {
    pastHero = !entry.isIntersecting;
    sync();
  }).observe(hero);

  const blockObserver = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) blockers.add(entry.target);
      else blockers.delete(entry.target);
    }
    sync();
  });
  document
    .querySelectorAll("#randevu, .footer")
    .forEach((el) => blockObserver.observe(el));
})();
