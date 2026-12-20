/* Notebook animation layer: plain JS, no libraries.
   Runs only when <html> has .anim (set in <head> unless the visitor
   prefers reduced motion), so reduced-motion visitors get the static page. */
(() => {
  "use strict";
  const root = document.documentElement;
  if (!root.classList.contains("anim")) return;
  window.__notebookAnim = true;

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const raf = window.requestAnimationFrame.bind(window);
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  /* 1. Hero intro: headline writes in word by word, highlighters sweep after
        their words, sketch draws stroke by stroke, labels pop in. */
  const h1 = $(".hero h1");
  if (h1) {
    let i = 0;
    const START = 0.4, STEP = 0.06;
    try {
      h1.setAttribute("aria-label", h1.textContent.replace(/\s+/g, " ").trim());
      const wrapWords = (node) => {
        [...node.childNodes].forEach((n) => {
          if (n.nodeType === 3) {
            const frag = document.createDocumentFragment();
            n.textContent.split(/(\s+)/).forEach((part) => {
              if (!part) return;
              if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
              const w = document.createElement("span");
              w.className = "w";
              w.setAttribute("aria-hidden", "true");
              w.style.setProperty("--d", (START + i++ * STEP).toFixed(2) + "s");
              w.textContent = part;
              frag.appendChild(w);
            });
            n.replaceWith(frag);
          } else if (n.nodeType === 1) {
            n.setAttribute("aria-hidden", "true");
            wrapWords(n);
            n.style.setProperty("--hd", (START + i * STEP + 0.1).toFixed(2) + "s");
          }
        });
      };
      wrapWords(h1);
      root.style.setProperty("--hero-end", (START + i * STEP + 0.2).toFixed(2) + "s");
    } finally {
      h1.classList.add("split");
    }
  }
  $$(".hero .sketch > *").forEach((el, i) => el.style.setProperty("--d", (0.8 + i * 0.08).toFixed(2) + "s"));
  $$(".hero-fig text").forEach((el, i) => el.style.setProperty("--d", (1.6 + i * 0.12).toFixed(2) + "s"));

  /* 2. Hand-drawn scribble under each section title */
  const SCRIBBLES = [
    "M2 7 C30 3 60 9 92 6 S150 3 198 6",
    "M2 6 C40 9 70 2 110 6 S170 9 198 4",
    "M2 5 C25 8 55 3 90 7 S160 2 198 7",
    "M2 8 C35 4 80 8 120 5 S175 6 198 3",
  ];
  $$(".section-head h2").forEach((h2, i) => {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("class", "nb-scribble");
    svg.setAttribute("viewBox", "0 0 200 12");
    svg.setAttribute("preserveAspectRatio", "none");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    const p = document.createElementNS("http://www.w3.org/2000/svg", "path");
    p.setAttribute("d", SCRIBBLES[i % SCRIBBLES.length]);
    p.setAttribute("pathLength", "1");
    svg.appendChild(p);
    h2.appendChild(svg);
  });

  /* 3. Scroll reveals (IntersectionObserver, one-shot) */
  $$("#desk .desk-item").forEach((el, i) => {
    el.style.setProperty("--i", i % 3);
    el.style.setProperty("--sw", (6 + (i % 3) * 1.3).toFixed(1) + "s");
  });
  $$(".log li").forEach((el, i) => el.style.setProperty("--i", i % 2));
  const revealTargets = $$(".section-head, .card, .desk-item, .log li, .direct, .sticky-form, .footer");
  const settle = (e) => {
    if (e.target === e.currentTarget && e.animationName === "nb-flutter") {
      e.currentTarget.classList.add("settled");
      e.currentTarget.removeEventListener("animationend", settle);
    }
  };
  $$(".desk-item").forEach((el) => el.addEventListener("animationend", settle));
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        en.target.classList.add("in");
        io.unobserve(en.target);
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
    revealTargets.forEach((el) => io.observe(el));
  } else {
    revealTargets.forEach((el) => el.classList.add("in"));
  }

  /* 4. Pencil scroll-progress ruler + lab-log line that draws downward */
  const topbar = $(".topbar");
  const log = $(".log");
  let fill = null, pencil = null, barW = 0;
  if (topbar) {
    const bar = document.createElement("div");
    bar.className = "nb-progress";
    bar.setAttribute("aria-hidden", "true");
    bar.innerHTML = '<span class="nb-progress-fill"></span>' +
      '<svg class="nb-pencil" viewBox="0 0 44 12"><rect x="0" y="2" width="6" height="8" rx="1.5" fill="#f19aa8"/>' +
      '<rect x="6" y="2" width="3" height="8" fill="#b9bfc6"/><rect x="9" y="2" width="25" height="8" fill="#f4c542"/>' +
      '<path d="M9 6h25" stroke="#d39a17" stroke-width="1"/><path d="M34 2 43 6 34 10z" fill="#e8c9a0"/>' +
      '<path d="M40 4.6 43 6 40 7.4z" fill="#1d3557"/></svg>';
    topbar.appendChild(bar);
    fill = $(".nb-progress-fill", bar);
    pencil = $(".nb-pencil", bar);
    barW = bar.clientWidth;
  }
  let ticking = false;
  const onScroll = () => {
    ticking = false;
    const max = root.scrollHeight - window.innerHeight;
    const p = max > 0 ? clamp(window.scrollY / max, 0, 1) : 0;
    if (fill) {
      fill.style.transform = `scaleX(${p.toFixed(4)})`;
      pencil.style.transform = `translate3d(${clamp(p * barW - 44, 0, barW - 44).toFixed(1)}px,0,0)`;
    }
    if (log) {
      const r = log.getBoundingClientRect();
      const lp = clamp((window.innerHeight * 0.8 - r.top) / r.height, 0, 1);
      log.style.setProperty("--lp", lp.toFixed(3));
    }
  };
  const queue = () => { if (!ticking) { ticking = true; raf(onScroll); } };
  window.addEventListener("scroll", queue, { passive: true });
  window.addEventListener("resize", () => { if (fill) barW = fill.parentNode.clientWidth; queue(); }, { passive: true });
  onScroll();

  /* 5. 3D paper tilt: hero sketch follows the mouse, project cards lift */
  if (finePointer) {
    const hero = $(".hero"), fig = $(".hero-fig");
    if (hero && fig) {
      let rect = null, ev = null, pending = false;
      hero.addEventListener("pointerenter", () => { rect = hero.getBoundingClientRect(); });
      hero.addEventListener("pointermove", (e) => {
        if (e.pointerType !== "mouse" || window.innerWidth <= 820) return;
        ev = e;
        if (pending) return;
        pending = true;
        raf(() => {
          pending = false;
          if (!rect) rect = hero.getBoundingClientRect();
          const x = clamp((ev.clientX - rect.left) / rect.width - 0.5, -0.5, 0.5);
          const y = clamp((ev.clientY - rect.top) / rect.height - 0.5, -0.5, 0.5);
          fig.style.setProperty("--ry", (x * 14).toFixed(2) + "deg");
          fig.style.setProperty("--rx", (-y * 10).toFixed(2) + "deg");
          fig.style.setProperty("--px", (x * 14).toFixed(1) + "px");
          fig.style.setProperty("--py", (y * 10).toFixed(1) + "px");
        });
      });
      hero.addEventListener("pointerleave", () => {
        rect = null;
        ["--rx", "--ry", "--px", "--py"].forEach((k) => fig.style.removeProperty(k));
      });
    }
    $$(".card").forEach((card) => {
      let rect = null, ev = null, pending = false;
      card.addEventListener("pointerenter", () => { rect = card.getBoundingClientRect(); });
      card.addEventListener("pointermove", (e) => {
        if (e.pointerType !== "mouse" || window.innerWidth <= 760) return;
        ev = e;
        if (pending) return;
        pending = true;
        raf(() => {
          pending = false;
          if (!rect) rect = card.getBoundingClientRect();
          const x = clamp((ev.clientX - rect.left) / rect.width - 0.5, -0.5, 0.5);
          const y = clamp((ev.clientY - rect.top) / rect.height - 0.5, -0.5, 0.5);
          card.style.setProperty("--ry", (x * 5).toFixed(2) + "deg");
          card.style.setProperty("--rx", (-y * 4).toFixed(2) + "deg");
          card.style.setProperty("--lift", "-6px");
          card.classList.add("lift");
        });
      });
      card.addEventListener("pointerleave", () => {
        rect = null;
        ["--rx", "--ry", "--lift"].forEach((k) => card.style.removeProperty(k));
        card.classList.remove("lift");
      });
    });
  }

  /* 6. Pencil crosshair that glides over the graph paper and snaps to the grid */
  if (finePointer && window.innerWidth > 900) {
    const GRID = 20;
    const cross = document.createElement("div");
    cross.className = "nb-cross";
    cross.setAttribute("aria-hidden", "true");
    cross.innerHTML = '<span class="nb-glow"></span><span class="nb-h"></span><span class="nb-v"></span><span class="nb-dot"></span><span class="nb-lbl"></span>';
    document.body.appendChild(cross);
    const [glow, hl, vl, dot, lbl] = [...cross.children];
    let mx = -999, my = -999, cx = -999, cy = -999, gx = -999, gy = -999, running = false, lastLbl = "";
    const step = () => {
      const sy = window.scrollY;
      const tx = Math.round(mx / GRID) * GRID;
      const ty = Math.round((my + sy) / GRID) * GRID - sy;
      if (cx === -999) { cx = tx; cy = ty; gx = mx; gy = my; }
      cx += (tx - cx) * 0.25; cy += (ty - cy) * 0.25;
      gx += (mx - gx) * 0.14; gy += (my - gy) * 0.14;
      hl.style.transform = `translate3d(0,${cy.toFixed(1)}px,0)`;
      vl.style.transform = `translate3d(${cx.toFixed(1)}px,0,0)`;
      dot.style.transform = lbl.style.transform = `translate3d(${cx.toFixed(1)}px,${cy.toFixed(1)}px,0)`;
      glow.style.transform = `translate3d(${gx.toFixed(1)}px,${gy.toFixed(1)}px,0)`;
      const text = `x ${tx / GRID} · y ${Math.round((ty + sy) / GRID)}`;
      if (text !== lastLbl) { lbl.textContent = text; lastLbl = text; }
      if (Math.abs(tx - cx) + Math.abs(ty - cy) + Math.abs(mx - gx) + Math.abs(my - gy) > 0.6) raf(step);
      else running = false;
    };
    const kick = () => { if (!running) { running = true; raf(step); } };
    window.addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse") return;
      mx = e.clientX; my = e.clientY;
      cross.classList.add("on");
      kick();
    }, { passive: true });
    window.addEventListener("scroll", () => { if (mx > -999) kick(); }, { passive: true });
    document.addEventListener("mouseleave", () => cross.classList.remove("on"));
  }

  /* 7. Ink sparkles when a button is pressed */
  const INKS = ["#1d3557", "#b8322a", "#e0a526", "#2557a7"];
  document.addEventListener("click", (e) => {
    const b = e.target.closest(".btn, .mini-btn, .tidy");
    if (!b || !b.animate) return;
    let x = e.clientX, y = e.clientY;
    if (!e.detail) { const r = b.getBoundingClientRect(); x = r.left + r.width / 2; y = r.top + r.height / 2; }
    const n = window.innerWidth < 600 ? 7 : 11;
    for (let i = 0; i < n; i++) {
      const s = document.createElement("span");
      const size = 3 + Math.random() * 5;
      s.className = "nb-ink";
      s.style.width = s.style.height = size.toFixed(1) + "px";
      s.style.background = INKS[i % INKS.length];
      document.body.appendChild(s);
      const a = (Math.PI * 2 * i) / n + Math.random() * 0.6;
      const d = 22 + Math.random() * 30;
      const x0 = x - size / 2, y0 = y - size / 2;
      s.animate([
        { transform: `translate3d(${x0}px,${y0}px,0) scale(1)`, opacity: 1 },
        { transform: `translate3d(${(x0 + Math.cos(a) * d).toFixed(1)}px,${(y0 + Math.sin(a) * d + 6).toFixed(1)}px,0) scale(.2)`, opacity: 0 },
      ], { duration: 520 + Math.random() * 220, easing: "cubic-bezier(.2,.8,.3,1)", fill: "forwards" }).onfinish = () => s.remove();
    }
  });

  /* 8. "Tidy the desk": items glide home instead of jumping (FLIP) */
  const desk = $("#desk");
  if (desk) {
    document.addEventListener("click", (e) => {
      if (!e.target.closest("#tidy")) return;
      const items = $$(".desk-item", desk);
      const before = items.map((el) => [el.offsetLeft, el.offsetTop]);
      setTimeout(() => items.forEach((el, i) => {
        const dx = before[i][0] - el.offsetLeft, dy = before[i][1] - el.offsetTop;
        if (!dx && !dy) return;
        el.animate([{ translate: `${dx}px ${dy}px` }, { translate: "0px 0px" }],
          { duration: 700, delay: i * 45, easing: "cubic-bezier(.3,1.25,.4,1)", fill: "backwards" });
      }), 0);
    }, true);
  }

  /* 9. Contact: stamp thud, note folds into a paper plane, plane flies off,
        then the mail app opens. script.js calls window.notebookSend(go). */
  window.notebookSend = (go) => {
    const form = $("#note-form");
    if (!form || !form.animate) return go();
    if (form.dataset.sending) return;
    form.dataset.sending = "1";
    const btn = $('button[type="submit"]', form);
    if (btn) btn.disabled = true;

    const stamp = document.createElement("span");
    stamp.className = "nb-sent";
    stamp.setAttribute("aria-hidden", "true");
    stamp.textContent = "Sent";
    form.appendChild(stamp);
    stamp.animate([
      { opacity: 0, transform: "scale(2.8) rotate(-32deg)" },
      { opacity: 1, transform: "scale(.88) rotate(-10deg)", offset: 0.6 },
      { opacity: 1, transform: "scale(1) rotate(-12deg)" },
    ], { duration: 420, easing: "cubic-bezier(.3,.7,.3,1)", fill: "forwards" });
    form.animate([{ translate: "0 0" }, { translate: "0 4px" }, { translate: "0 -2px" }, { translate: "0 0" }],
      { duration: 240, delay: 250 });

    const fold = form.animate([
      { transform: "rotate(-1deg)", opacity: 1 },
      { transform: "perspective(700px) rotateX(50deg) scale(.7) rotate(-1deg)", opacity: 0.95, offset: 0.45 },
      { transform: "perspective(700px) rotateX(82deg) scale(.12) rotate(-25deg)", opacity: 0 },
    ], { duration: 460, delay: 650, easing: "cubic-bezier(.5,0,.75,0)", fill: "forwards" });

    const r = form.getBoundingClientRect();
    const cx = r.left + r.width / 2 - 32, cy = r.top + r.height / 2 - 32;
    const plane = document.createElement("div");
    plane.className = "nb-plane";
    plane.setAttribute("aria-hidden", "true");
    plane.innerHTML = '<svg viewBox="0 0 64 64" width="64" height="64"><path d="M4 30 60 8 44 56 32 38z" fill="#fff1a8" stroke="#1d3557" stroke-width="2" stroke-linejoin="round"/>' +
      '<path d="M60 8 32 38 30 52 38 42" fill="#f3e08a" stroke="#1d3557" stroke-width="2" stroke-linejoin="round"/></svg>';
    plane.style.opacity = "0";
    document.body.appendChild(plane);
    const vw = window.innerWidth;
    plane.animate([
      { transform: `translate3d(${cx}px,${cy}px,0) scale(.3) rotate(0deg)`, opacity: 0 },
      { transform: `translate3d(${cx}px,${cy}px,0) scale(1) rotate(-8deg)`, opacity: 1, offset: 0.18 },
      { transform: `translate3d(${cx - 40}px,${cy + 26}px,0) scale(1) rotate(6deg)`, opacity: 1, offset: 0.38 },
      { transform: `translate3d(${vw + 90}px,${cy - 340}px,0) scale(.55) rotate(-28deg)`, opacity: 1 },
    ], { duration: 1150, delay: 1000, easing: "cubic-bezier(.45,0,.25,1)", fill: "both" });

    setTimeout(go, 1650);
    setTimeout(() => {
      plane.remove();
      fold.cancel();
      stamp.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, delay: 900, fill: "forwards" }).onfinish = () => stamp.remove();
      form.animate([
        { opacity: 0, translate: "0 -48px", rotate: "-14deg" },
        { opacity: 1, translate: "0 8px", rotate: "6deg", offset: 0.4 },
        { translate: "0 -3px", rotate: "-3deg", offset: 0.65 },
        { opacity: 1, translate: "0 0", rotate: "0deg" },
      ], { duration: 900, easing: "cubic-bezier(.3,.7,.3,1)" });
      if (btn) btn.disabled = false;
      delete form.dataset.sending;
    }, 2300);
  };
})();
