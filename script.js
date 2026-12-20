(() => {
  "use strict";
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (s, r = document) => r.querySelector(s);

  /* 1. LLM Playground: token stream */
  const streamDemo = $('[data-demo="stream"]');
  if (streamDemo) {
    const out = $(".stream-text", streamDemo);
    const btn = $('[data-act="run"]', streamDemo);
    const tpsEl = $('[data-k="tps"]', streamDemo);
    const cntEl = $('[data-k="count"]', streamDemo);
    const reply = ["An", " LLM", " reads", " your", " prompt", " as", " tokens", ",", " then", " predicts", " the", " next", " token", ",", " one", " at", " a", " time", ".", " That", "'s", " the", " stream", " you", " see", "."];
    let timer = null;
    const run = () => {
      clearTimeout(timer);
      out.textContent = "";
      btn.disabled = true;
      let i = 0;
      const t0 = performance.now();
      const step = () => {
        if (i >= reply.length) { btn.disabled = false; btn.textContent = "↻ Again"; return; }
        const s = document.createElement("span");
        s.className = "tk"; s.textContent = reply[i++];
        out.appendChild(s);
        const secs = Math.max((performance.now() - t0) / 1000, 0.05);
        cntEl.textContent = i;
        tpsEl.textContent = Math.round(i / secs);
        timer = setTimeout(step, reduce ? 0 : 40 + Math.random() * 70);
      };
      step();
    };
    btn.addEventListener("click", run);
  }

  /* 2. Pipeline Explorer: toy tokenizer */
  const tokIn = $("#tok-in");
  const tokOut = $(".tok-out");
  if (tokIn && tokOut) {
    const prefixes = ["under", "inter", "over", "anti", "pre", "dis", "mis", "non", "re", "un", "in"];
    const suffixes = ["ization", "ational", "ness", "ment", "able", "ible", "less", "tion", "sion", "ing", "est", "ful", "ous", "ly", "ed", "er", "s"];
    const split = (word) => {
      let w = word.toLowerCase().replace(/[^a-z]/g, "");
      if (!w) return [];
      const pre = [], suf = [];
      let guard = 0;
      let changed = true;
      while (changed && guard++ < 6) {
        changed = false;
        for (const p of prefixes) if (w.startsWith(p) && w.length - p.length >= 3) { pre.push(p); w = w.slice(p.length); changed = true; break; }
        for (const s of suffixes) if (w.endsWith(s) && w.length - s.length >= 3) { suf.unshift(s); w = w.slice(0, -s.length); changed = true; break; }
      }
      const core = [];
      const n = Math.ceil(w.length / 6), size = Math.ceil(w.length / n);
      for (let i = 0; i < w.length; i += size) core.push(w.slice(i, i + size));
      return [...pre, ...core, ...suf];
    };
    const idFor = (t) => { let h = 7; for (const c of t) h = (h * 31 + c.charCodeAt(0)) % 50000; return h; };
    const render = () => {
      const words = tokIn.value.trim().split(/\s+/).slice(0, 3);
      tokOut.textContent = "";
      const toks = words.flatMap(split);
      if (!toks.length) { tokOut.innerHTML = '<span class="meter">type a word ↑</span>'; return; }
      toks.forEach((t, i) => {
        const el = document.createElement("span");
        el.className = "tok";
        el.style.animationDelay = (i * 60) + "ms";
        el.innerHTML = `${t}<small>#${idFor(t)}</small>`;
        tokOut.appendChild(el);
      });
    };
    tokIn.addEventListener("input", render);
    render();
  }

  /* 3. GameSwap: 3-way circle */
  const swap = $('[data-demo="swap"]');
  if (swap) {
    const pos = { A: [110, 26], B: [170, 118], C: [50, 118] };
    const order = ["A", "B", "C"];
    const discs = [...swap.querySelectorAll(".disc")];
    const status = $(".swap-status", swap);
    const btn = $('[data-act="swap"]', swap);
    let holder = [0, 1, 2]; // disc i sits at order[holder[i]]
    const place = () => discs.forEach((d, i) => {
      const [x, y] = pos[order[holder[i]]];
      d.setAttribute("cx", x + (i - 1) * 2); d.setAttribute("cy", y - 22);
    });
    place();
    const lerp = (a, b, t) => a + (b - a) * t;
    btn.addEventListener("click", () => {
      btn.disabled = true;
      status.textContent = "searching cycles…";
      const from = holder.map((h) => pos[order[h]]);
      const to = holder.map((h) => pos[order[(h + 1) % 3]]);
      const done = () => {
        holder = holder.map((h) => (h + 1) % 3);
        place();
        status.textContent = "✓ trade circle A→B→C→A";
        btn.disabled = false;
      };
      if (reduce) return done();
      const t0 = performance.now(), dur = 1100;
      const frame = (now) => {
        const t = Math.min((now - t0) / dur, 1), e = t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
        discs.forEach((d, i) => {
          d.setAttribute("cx", lerp(from[i][0], to[i][0], e));
          d.setAttribute("cy", lerp(from[i][1], to[i][1], e) - 22 - Math.sin(Math.PI * e) * 14);
        });
        if (t < 1) requestAnimationFrame(frame); else done();
      };
      requestAnimationFrame(frame);
    });
  }

  /* 4. Digital Detective: tiny terminal */
  const termForm = $(".term-form");
  if (termForm) {
    const input = $("#term-in");
    const out = $(".term-out");
    const cmds = {
      help: "commands: whoami, ls missions, cat clue.txt, clear",
      whoami: "sai-vishal · first-year CS @ Newton School of Technology",
      "ls missions": "01_terminal/  02_os/  03_number_systems/  04_git/  05_networking/",
      ls: "missions/  clue.txt",
      "cat clue.txt": "clue: 0b101010 = 42 in decimal. case solved?",
      pwd: "/home/detective/lab",
    };
    const print = (text, cls) => { const p = document.createElement("p"); if (cls) p.className = cls; p.textContent = text; out.appendChild(p); out.scrollTop = out.scrollHeight; };
    termForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const c = input.value.trim().replace(/\s+/g, " ").toLowerCase();
      input.value = "";
      if (!c) return;
      print("detective@lab:~$ " + c);
      if (c === "clear") { out.textContent = ""; return; }
      if (cmds[c]) print(cmds[c], "ok");
      else print(`${c.split(" ")[0]}: command not found · try 'help'`, "dim");
    });
  }

  /* 5. Desk: drag with pointer + arrow keys */
  const desk = $("#desk");
  if (desk) {
    const items = [...desk.querySelectorAll(".desk-item")];
    const initial = items.map((el) => el.getAttribute("style"));
    const isStacked = () => window.matchMedia("(max-width: 760px)").matches;
    let z = 5;
    const setPx = (el, x, y) => {
      const maxX = desk.clientWidth - el.offsetWidth, maxY = desk.clientHeight - el.offsetHeight;
      el.style.setProperty("--x", Math.max(0, Math.min(x, maxX)) + "px");
      el.style.setProperty("--y", Math.max(0, Math.min(y, maxY)) + "px");
    };
    items.forEach((el) => {
      let sx, sy, ox, oy, id = null;
      el.addEventListener("pointerdown", (e) => {
        if (isStacked() || e.button !== 0) return;
        id = e.pointerId; el.setPointerCapture(id);
        sx = e.clientX; sy = e.clientY; ox = el.offsetLeft; oy = el.offsetTop;
        el.classList.add("dragging"); el.style.zIndex = ++z;
      });
      el.addEventListener("pointermove", (e) => {
        if (e.pointerId !== id) return;
        setPx(el, ox + e.clientX - sx, oy + e.clientY - sy);
      });
      const end = (e) => { if (e.pointerId !== id) return; id = null; el.classList.remove("dragging"); };
      el.addEventListener("pointerup", end);
      el.addEventListener("pointercancel", end);
      el.addEventListener("keydown", (e) => {
        if (isStacked()) return;
        const d = e.shiftKey ? 40 : 12;
        const map = { ArrowLeft: [-d, 0], ArrowRight: [d, 0], ArrowUp: [0, -d], ArrowDown: [0, d] };
        if (!map[e.key]) return;
        e.preventDefault();
        el.style.zIndex = ++z;
        setPx(el, el.offsetLeft + map[e.key][0], el.offsetTop + map[e.key][1]);
      });
    });
    $("#tidy").addEventListener("click", () => items.forEach((el, i) => { el.setAttribute("style", initial[i]); }));
  }

  /* 6. Contact: copy + mailto note */
  const EMAIL = "saivishaldharisa@gmail.com";
  const copyBtn = $("#copy-email"), copied = $("#copied");
  if (copyBtn) copyBtn.addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(EMAIL); copied.textContent = "copied ✓"; }
    catch { copied.textContent = "select & copy: " + EMAIL; }
    setTimeout(() => (copied.textContent = ""), 2500);
  });
  const form = $("#note-form");
  if (form) form.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = form.elements.name, msg = form.elements.msg, subj = form.elements.subject;
    let ok = true;
    [name, msg].forEach((f) => { const bad = !f.value.trim(); f.setAttribute("aria-invalid", bad); if (bad) ok = false; });
    const hint = $("#form-hint");
    if (!ok) { hint.textContent = "Add your name and a note first."; (name.value.trim() ? msg : name).focus(); return; }
    const subject = subj.value.trim() || `A note from ${name.value.trim()}`;
    const body = `Hi Sai Vishal,\n\n${msg.value.trim()}\n\n— ${name.value.trim()}`;
    hint.textContent = "Opening your mail app…";
    const go = () => { window.location.href = `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`; };
    if (typeof window.notebookSend === "function") window.notebookSend(go); else go();
  });
})();
