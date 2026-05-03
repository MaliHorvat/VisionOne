(() => {
  const qs = (sel, root = document) => root.querySelector(sel);
  const qsa = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  const clamp = (n, min, max) => Math.min(max, Math.max(min, n));

  const formatNumber = (n, digits = 2) => {
    if (!Number.isFinite(n)) return "—";
    return n.toLocaleString("sl-SI", { maximumFractionDigits: digits, minimumFractionDigits: digits });
  };

  const isReducedMotion = () => window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const loadData = async () => {
    const res = await fetch("/data.json?v=20260429", { cache: "no-store" });
    if (!res.ok) throw new Error("data_json_failed");
    return res.json();
  };

  const setupPageTransitions = () => {
    document.body.classList.add("page-ready");

    const isInternalLink = (a) => {
      if (!a || !a.getAttribute) return false;
      const href = a.getAttribute("href") || "";
      if (!href || href.startsWith("#") || href.startsWith("mailto:") || href.startsWith("tel:")) return false;
      if (href.startsWith("http")) return false;
      const url = new URL(href, window.location.href);
      if (url.origin !== window.location.origin) return false;
      const last = url.pathname.split("/").pop() || "";
      const hasExtension = last.includes(".");
      if (hasExtension && !last.endsWith(".html")) return false;
      return true;
    };

    document.addEventListener("click", (e) => {
      const a = e.target?.closest?.("a");
      if (!a) return;
      if (!isInternalLink(a)) return;

      const url = new URL(a.getAttribute("href"), window.location.href);
      if (url.pathname === window.location.pathname && url.hash === window.location.hash) return;

      e.preventDefault();
      document.body.classList.add("page-leave");
      const go = () => (window.location.href = url.toString());
      if (isReducedMotion()) return go();
      setTimeout(go, 180);
    });
  };

  const setupPointerGlow = () => {
    const items = qsa(".cta-btn, .btn");
    if (items.length === 0) return;
    items.forEach((el) => {
      el.addEventListener("pointermove", (e) => {
        const r = el.getBoundingClientRect();
        const x = ((e.clientX - r.left) / Math.max(1, r.width)) * 100;
        const y = ((e.clientY - r.top) / Math.max(1, r.height)) * 100;
        el.style.setProperty("--x", `${x}%`);
        el.style.setProperty("--y", `${y}%`);
      });
    });
  };

  const setupNav = () => {
    const toggle = qs("[data-nav-toggle]");
    const nav = qs("[data-nav]");
    if (!toggle || !nav) return;

    const close = () => document.body.classList.remove("nav-open");
    const open = () => document.body.classList.add("nav-open");

    const setActive = () => {
      const trimmed = window.location.pathname.replace(/\/+$/, "");
      let current = (trimmed.split("/").pop() || "index").toLowerCase();
      if (current.endsWith(".html")) current = current.slice(0, -5);
      qsa("a", nav).forEach((a) => {
        const href = a.getAttribute("href") || "";
        if (!href || href.startsWith("#")) return;
        const url = new URL(href, window.location.origin);
        const targetTrimmed = url.pathname.replace(/\/+$/, "");
        let target = (targetTrimmed.split("/").pop() || "index").toLowerCase();
        if (target.endsWith(".html")) target = target.slice(0, -5);
        if (target === current) {
          a.setAttribute("aria-current", "page");
        } else {
          a.removeAttribute("aria-current");
        }
      });
    };

    toggle.addEventListener("click", () => {
      const next = !document.body.classList.contains("nav-open");
      next ? open() : close();
    });

    qsa("a", nav).forEach((a) => a.addEventListener("click", () => close()));

    document.addEventListener("click", (e) => {
      if (!document.body.classList.contains("nav-open")) return;
      const t = e.target;
      if (t === toggle || toggle.contains(t)) return;
      if (t === nav || nav.contains(t)) return;
      close();
    });

    window.addEventListener("resize", () => {
      if (window.innerWidth > 640) close();
    });

    setActive();
  };

  const setupScrollReveal = () => {
    const items = qsa("[data-reveal], .reveal");
    if (items.length === 0) return;

    items.forEach((el) => el.classList.add("reveal-init"));
    if (isReducedMotion() || !("IntersectionObserver" in window)) {
      items.forEach((el) => el.classList.add("is-visible"));
      return;
    }

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          io.unobserve(entry.target);
        });
      },
      { threshold: 0.15 }
    );

    items.forEach((el) => io.observe(el));
  };

  const setupContactForm = async (data) => {
    const form = qs("#contact-form");
    if (!form) return;

    const status = qs("#contact-status");
    const nameEl = qs("#contact-name");
    const emailEl = qs("#contact-email");
    const msgEl = qs("#contact-message");

    const to = data?.site?.company?.email || "info@visionone.si";

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const name = (nameEl?.value || "").trim();
      const email = (emailEl?.value || "").trim();
      const message = (msgEl?.value || "").trim();

      const subject = `Povpraševanje - ${name || "VisionOne"}`;
      const body = `Ime: ${name}\nEmail: ${email}\n\nSporočilo:\n${message}`;

      if (status) status.textContent = "Odpiram email odjemalec...";
      window.location.href = `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    });
  };

  const setupNotifyMe = async (data) => {
    const form = qs("#notify-form");
    const input = qs("#notify-email");
    const status = qs("#notify-status");
    if (!form || !input) return;

    const to = data?.site?.company?.email || "info@visionone.si";

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const email = (input.value || "").trim();
      const isOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
      if (!isOk) {
        if (status) status.textContent = "Vpiši veljaven email naslov.";
        input.focus();
        return;
      }

      const subject = "Obvesti me, ko se odpre trgovina";
      const body = `Prosim, obvestite me, ko se odpre trgovina.\n\nEmail: ${email}\nStran: ${window.location.href}\n`;
      if (status) status.textContent = "Odpiram email odjemalec...";
      window.location.href = `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    });
  };

  const renderServices = (services) => {
    const grid = qs("#services-grid");
    if (!grid || !Array.isArray(services)) return;

    const iconSvg = (name) => {
      if (name === "camera") {
        return `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M4 8.5h10.5a3 3 0 0 1 0 6H4V8.5Z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>
          <path d="M14 11.5h6l-1.5 2L20 15.5h-6v-4Z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>
          <circle class="svg-spin" cx="9.2" cy="11.5" r="2.2" stroke="currentColor" stroke-width="1.6"/>
        </svg>`;
      }
      if (name === "shield") {
        return `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M12 3l7 3v6c0 5-3 8-7 9-4-1-7-4-7-9V6l7-3Z" stroke="currentColor" stroke-width="1.6"/>
          <path class="svg-pulse" d="M12 7v6" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
          <path class="svg-pulse" d="M9 10h6" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
        </svg>`;
      }
      if (name === "key") {
        return `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M10 14a4 4 0 1 1 0-8 4 4 0 0 1 0 8Z" stroke="currentColor" stroke-width="1.6"/>
          <path d="M13.5 10H21v3h-2v2h-3v-2h-2.5v-3Z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>
        </svg>`;
      }
      return `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M4 7h16v4H4V7Z" stroke="currentColor" stroke-width="1.6"/>
        <path class="svg-pulse" d="M7 11v6M17 11v6" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
        <path d="M6 17h12v3H6v-3Z" stroke="currentColor" stroke-width="1.6"/>
      </svg>`;
    };

    grid.innerHTML = services
      .map((s) => {
        const bullets = (s.details || []).map((d) => `<li>${d}</li>`).join("");
        return `
          <article class="glass-card reveal" data-reveal>
            <div class="glass-icon">${iconSvg(s.icon)}</div>
            <h3>${s.name}</h3>
            <p>${s.summary}</p>
            <ul class="glass-list">${bullets}</ul>
          </article>
        `;
      })
      .join("");
  };

  const renderPackages = (packages) => {
    const grid = qs("#packages-grid");
    if (!grid || !Array.isArray(packages)) return;

    grid.innerHTML = packages
      .map((p) => {
        const features = (p.features || []).map((f) => `<li>${f}</li>`).join("");
        const featured = p.featured ? "featured" : "";
        return `
          <article class="price-card ${featured} reveal" data-reveal>
            <div class="price-top">
              <div>
                <div class="price-name">${p.name}</div>
                <div class="price-badge">${p.badge}</div>
              </div>
              <div class="price">${p.price}</div>
            </div>
            <ul class="glass-list">${features}</ul>
            <div class="price-actions">
              <a class="btn btn-primary" href="/kontakt/">Zahtevaj ponudbo</a>
              <a class="btn btn-ghost" href="/storitve/">Podrobnosti</a>
            </div>
          </article>
        `;
      })
      .join("");
  };

  const setupHomepageLinks = () => {
    const btn = qs("[data-scrollto]");
    if (!btn) return;
    btn.addEventListener("click", (e) => {
      const id = btn.getAttribute("data-scrollto");
      if (!id) return;
      const target = qs(id);
      if (!target) return;
      e.preventDefault();
      target.scrollIntoView({ behavior: isReducedMotion() ? "auto" : "smooth", block: "start" });
    });
  };

  const poeCalculator = () => {
    const countEl = qs("#poe-count");
    const wattsEl = qs("#poe-watts");
    const resultEl = qs("#poe-result");
    const headroomEl = qs("#poe-headroom");
    if (!countEl || !wattsEl || !resultEl) return;

    const calc = () => {
      const count = clamp(Number(countEl.value || 0), 0, 9999);
      const watts = clamp(Number(wattsEl.value || 0), 0, 200);
      const total = count * watts;
      const headroom = total * 1.2;
      resultEl.textContent = `${formatNumber(total, 1)} W`;
      if (headroomEl) headroomEl.textContent = `${formatNumber(headroom, 1)} W (20% rezerva)`;
    };

    countEl.addEventListener("input", calc);
    wattsEl.addEventListener("input", calc);
    calc();
  };

  const storageCalculator = () => {
    const camsEl = qs("#storage-cams");
    const mbpsEl = qs("#storage-mbps");
    const daysEl = qs("#storage-days");
    const resultEl = qs("#storage-result");
    if (!camsEl || !mbpsEl || !daysEl || !resultEl) return;

    const calc = () => {
      const cams = clamp(Number(camsEl.value || 0), 0, 9999);
      const mbps = clamp(Number(mbpsEl.value || 0), 0, 500);
      const days = clamp(Number(daysEl.value || 0), 0, 3650);

      const bitsPerSecond = cams * mbps * 1_000_000;
      const bytesPerSecond = bitsPerSecond / 8;
      const totalBytes = bytesPerSecond * 86400 * days;
      const tb = totalBytes / 1_000_000_000_000;

      resultEl.textContent = `${formatNumber(tb, 2)} TB`;
    };

    camsEl.addEventListener("input", calc);
    mbpsEl.addEventListener("input", calc);
    daysEl.addEventListener("input", calc);
    calc();
  };

  const randomPassword = (length, includeSymbols) => {
    const letters = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";
    const digits = "0123456789";
    const symbols = "!@#$%^&*()-_=+[]{};:,.?";
    const pool = letters + digits + (includeSymbols ? symbols : "");

    const bytes = new Uint32Array(length);
    crypto.getRandomValues(bytes);

    let out = "";
    for (let i = 0; i < length; i++) {
      out += pool[bytes[i] % pool.length];
    }
    return out;
  };

  const passwordGenerator = () => {
    const lenEl = qs("#pw-length");
    const symEl = qs("#pw-symbols");
    const outEl = qs("#pw-output");
    const genBtn = qs("#pw-generate");
    const copyBtn = qs("#pw-copy");
    if (!lenEl || !symEl || !outEl || !genBtn) return;

    const render = () => {
      const len = clamp(Number(lenEl.value || 16), 10, 64);
      const includeSymbols = Boolean(symEl.checked);
      const pw = randomPassword(len, includeSymbols);
      outEl.value = pw;
    };

    genBtn.addEventListener("click", () => render());
    lenEl.addEventListener("input", () => render());
    symEl.addEventListener("change", () => render());

    if (copyBtn) {
      copyBtn.addEventListener("click", async () => {
        try {
          await navigator.clipboard.writeText(outEl.value);
          copyBtn.textContent = "Kopirano";
          setTimeout(() => (copyBtn.textContent = "Kopiraj"), 1200);
        } catch {
          copyBtn.textContent = "Ni uspelo";
          setTimeout(() => (copyBtn.textContent = "Kopiraj"), 1200);
        }
      });
    }

    render();
  };

  const simulatedTools = () => {
    const items = qsa("[data-simtool]");
    if (items.length === 0) return;

    items.forEach((btn) => {
      btn.addEventListener("click", () => {
        const resultId = btn.getAttribute("data-result");
        const resultEl = resultId ? qs(`#${resultId}`) : null;
        if (!resultEl) return;

        const original = btn.textContent;
        btn.disabled = true;
        btn.textContent = btn.getAttribute("data-loading") || "Skeniram…";
        resultEl.innerHTML = `<span class="spinner" aria-hidden="true"></span> <span>${btn.getAttribute("data-loading-text") || "Skeniranje omrežja..."}</span>`;

        setTimeout(() => {
          btn.disabled = false;
          btn.textContent = original;
          resultEl.textContent = btn.getAttribute("data-success") || "OK";
          resultEl.classList.add("pulse-once");
          setTimeout(() => resultEl.classList.remove("pulse-once"), 600);
        }, 3000);
      });
    });
  };

  const renderPortalData = (data) => {
    const p = data?.portal;
    if (!p) return;

    const setText = (id, v) => {
      const el = qs(id);
      if (el) el.textContent = v;
    };
    const setTag = (id, kind) => {
      const el = qs(id);
      if (!el) return;
      el.classList.remove("ok", "warn", "off");
      el.classList.add(kind);
    };

    const projects = Array.isArray(p.projects) ? p.projects : [];
    const onlineCount = projects.filter((x) => x.status === "online").length;
    const warnCount = projects.filter((x) => x.status === "warning").length;
    setText("#portal-projects", `${projects.length} projektov`);
    setText("#portal-projects-sub", `${onlineCount} online • ${warnCount} opozorilo`);
    setTag("#portal-projects-sub", warnCount > 0 ? "warn" : "ok");

    const inv = Array.isArray(p.inventory) ? p.inventory : [];
    const low = inv.filter((x) => x.state === "low").length;
    const cams = inv.find((x) => String(x.sku).includes("CAM"))?.inStock ?? 0;
    const nvrs = inv.find((x) => String(x.sku).includes("NVR"))?.inStock ?? 0;
    const switches = inv.find((x) => String(x.sku).includes("SW-POE"))?.inStock ?? 0;
    setText("#portal-inventory", `Kamere: ${cams} • NVR: ${nvrs} • Switchi PoE: ${switches}`);
    setText("#portal-inventory-sub", low > 0 ? `${low} artiklov nizko` : "Zaloga OK");
    setTag("#portal-inventory-sub", low > 0 ? "warn" : "ok");

    const renderTable = (tbodySel, rows, cols) => {
      const tbody = qs(tbodySel);
      if (!tbody) return;
      tbody.innerHTML = rows
        .map((r) => {
          return `<tr>${cols
            .map((c) => {
              const val = r[c.key];
              if (c.type === "tag") {
                const v = typeof c.map === "function" ? c.map(val, r) : val;
                const cls =
                  v === "online" || v === "ok" ? "ok" :
                  v === "warning" || v === "low" ? "warn" :
                  "off";
                const label =
                  v === "online" ? "Online" :
                  v === "warning" ? "Pozor" :
                  v === "ok" ? "OK" :
                  v === "low" ? "Nizko" :
                  "Offline";
                return `<td data-label="${c.label}"><span class="tag ${cls}">${label}</span></td>`;
              }
              return `<td data-label="${c.label}" class="${c.mono ? "mono" : ""}">${val ?? "—"}</td>`;
            })
            .join("")}</tr>`;
        })
        .join("");
    };

    renderTable(
      "#clients-tbody",
      Array.isArray(p.clients) ? p.clients : [],
      [
        { key: "client", label: "Stranka" },
        { key: "location", label: "Lokacija" },
        { key: "contact", label: "Kontakt" },
        { key: "system", label: "Sistem" },
        { key: "status", label: "Status", type: "tag" }
      ]
    );

    renderTable(
      "#ips-tbody",
      Array.isArray(p.cameraIps) ? p.cameraIps : [],
      [
        { key: "device", label: "Naprava" },
        { key: "ip", label: "IP", mono: true },
        { key: "vlan", label: "VLAN", mono: true },
        { key: "ping", label: "Zadnji ping", mono: true },
        { key: "note", label: "Opomba" }
      ]
    );

    renderTable(
      "#inv-tbody",
      Array.isArray(p.inventory) ? p.inventory : [],
      [
        { key: "item", label: "Artikel" },
        { key: "sku", label: "SKU", mono: true },
        { key: "inStock", label: "Na zalogi", mono: true },
        { key: "reserved", label: "Rezervirano", mono: true },
        {
          key: "state",
          label: "Stanje",
          type: "tag",
          map: (v) => v
        }
      ]
    );

    const kb = qs("#kb-list");
    if (kb && Array.isArray(p.knowledgeBase)) {
      kb.innerHTML = p.knowledgeBase.map((x) => `<li>${x}</li>`).join("");
    }
  };

  const setupPortalIntro = async () => {
    const boot = qs("#portal-boot");
    if (!boot) return { show: () => {}, hide: () => {} };

    const msg = qs("#portal-boot-msg");
    const bar = qs("#portal-boot-bar");
    let t = 0;

    const set = (m, p) => {
      if (msg) msg.textContent = m;
      if (bar) bar.style.width = `${clamp(p, 0, 100)}%`;
    };

    const show = () => {
      boot.style.display = "grid";
      boot.setAttribute("aria-hidden", "false");
      set("Inicializiram sistem…", 10);
      if (isReducedMotion()) return;
      t = window.setInterval(() => {
        const cur = Number((bar?.style.width || "10%").replace("%", "")) || 10;
        set(msg?.textContent || "Inicializiram sistem…", clamp(cur + 7, 10, 95));
      }, 180);
    };

    const hide = () => {
      if (t) window.clearInterval(t);
      set("Končano.", 100);
      if (isReducedMotion()) {
        boot.style.display = "none";
        boot.setAttribute("aria-hidden", "true");
        return;
      }
      boot.classList.add("boot-hide");
      setTimeout(() => {
        boot.style.display = "none";
        boot.setAttribute("aria-hidden", "true");
        boot.classList.remove("boot-hide");
      }, 260);
    };

    return { show, hide, set };
  };

  const setupPortalPage = async (data) => {
    if (!qs("[data-portal]")) return;

    qsa(".portal-sidebar .sidebar-link").forEach((a) => {
      a.addEventListener("click", () => {
        qsa(".portal-sidebar .sidebar-link").forEach((x) => x.classList.remove("active"));
        a.classList.add("active");
      });
    });

    const boot = await setupPortalIntro();
    boot.show();
    boot.set?.("Nalaganje podatkov…", 22);

    try {
      renderPortalData(data);
      boot.set?.("Pripravljam orodja…", 58);
      poeCalculator();
      storageCalculator();
      passwordGenerator();
      simulatedTools();
      boot.set?.("Pripravljeno.", 92);
    } finally {
      setTimeout(() => boot.hide(), isReducedMotion() ? 0 : 350);
    }
  };

  const setupDataDrivenSections = async (data) => {
    renderServices(data?.site?.services);
    renderPackages(data?.site?.packages);
  };

  document.addEventListener("DOMContentLoaded", async () => {
    setupPageTransitions();
    setupPointerGlow();
    setupNav();
    setupScrollReveal();
    setupHomepageLinks();

    let data = null;
    try {
      data = await loadData();
    } catch {
      data = null;
    }

    await setupContactForm(data);
    await setupNotifyMe(data);
    await setupDataDrivenSections(data);
    await setupPortalPage(data);

    requestAnimationFrame(() => setupScrollReveal());
  });
})();
