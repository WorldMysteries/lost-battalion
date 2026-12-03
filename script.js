(function () {
  "use strict";

  function markActiveNav() {
    const page = location.pathname.split("/").pop() || "index.html";
    document.querySelectorAll(".site-nav__link").forEach(link => {
      const href = link.getAttribute("href");
      if (href === page || (page === "" && href === "index.html")) link.classList.add("active");
    });
  }

  function observeReveal(selector, stagger) {
    const els = document.querySelectorAll(selector);
    if (!els.length) return;
    if (!("IntersectionObserver" in window)) {
      els.forEach(el => el.classList.add("visible"));
      return;
    }
    const io = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const el = entry.target;
          setTimeout(() => el.classList.add("visible"), Number(el.dataset.delay || 0));
          io.unobserve(el);
        }
      });
    }, { threshold: 0.12 });
    els.forEach((el, i) => {
      el.dataset.delay = String((i % (stagger || 4)) * 60);
      io.observe(el);
    });
  }

  /* ================= Таймлайн (timeline.html) ================= */
  function initTimeline() {
    const timelineEl = document.getElementById("timeline");
    if (!timelineEl) return;

    const filtersEl  = document.getElementById("filters");
    const modal      = document.getElementById("modal");
    const modalDate    = document.getElementById("modalDate");
    const modalTitle   = document.getElementById("modalTitle");
    const modalBadge   = document.getElementById("modalBadge");
    const modalDetails = document.getElementById("modalDetails");
    const modalFact    = document.getElementById("modalFact");
    const btnPrev    = document.getElementById("modalPrev");
    const btnNext    = document.getElementById("modalNext");
    let activeCategory = "all";
    let currentId = null;

    /* фильтры */
    function makeBtn(key, label, color, icon) {
      const b = document.createElement("button");
      b.className = "filter-btn";
      b.dataset.cat = key;
      b.textContent = (icon ? icon + " " : "") + label;
      if (key === "all") { b.classList.add("active"); b.style.background = "var(--accent)"; }
      b.addEventListener("click", () => setCategory(key));
      return b;
    }

    function setCategory(key) {
      activeCategory = key;
      filtersEl.querySelectorAll(".filter-btn").forEach(b => {
        const isActive = b.dataset.cat === key;
        b.classList.toggle("active", isActive);
        b.style.background = isActive ? (key === "all" ? "var(--accent)" : CATEGORIES[key].color) : "var(--bg-card)";
        b.style.color = isActive ? "#12100c" : "";
      });
      document.querySelectorAll(".event").forEach(card => {
        card.classList.toggle("hidden", key !== "all" && card.dataset.cat !== key);
      });
    }

    filtersEl.appendChild(makeBtn("all", "Все события", null, "🕯"));
    Object.entries(CATEGORIES).forEach(([key, def]) =>
      filtersEl.appendChild(makeBtn(key, def.label, def.color, def.icon))
    );

    /* карточки */
    TIMELINE_EVENTS.forEach(ev => {
      const cat = CATEGORIES[ev.category];
      const card = document.createElement("article");
      card.className = "event";
      card.dataset.cat = ev.category;
      card.dataset.id = ev.id;
      card.style.borderLeftColor = cat.color;
      card.tabIndex = 0;
      card.setAttribute("role", "button");
      card.setAttribute("aria-haspopup", "dialog");
      card.setAttribute("aria-label", ev.date + ": " + ev.title + ". Открыть подробности.");

      card.innerHTML =
        '<span class="event__marker" style="border-color:' + cat.color + '">' + cat.icon + "</span>" +
        '<p class="event__year" style="color:' + cat.color + '">' + ev.year + "</p>" +
        '<h3 class="event__title">' + ev.title + "</h3>" +
        '<p class="event__text">' + ev.short + "</p>" +
        '<span class="event__hint">Подробнее</span>';

      card.addEventListener("click", () => openModal(ev.id));
      card.addEventListener("keydown", e => {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openModal(ev.id); }
      });
      timelineEl.appendChild(card);
    });

    observeReveal(".event", 4);

    /* модальное окно */
    function visibleEvents() {
      const list = activeCategory === "all"
        ? TIMELINE_EVENTS
        : TIMELINE_EVENTS.filter(e => e.category === activeCategory);
      return list.map(e => e.id);
    }

    function openModal(id) {
      const ev = TIMELINE_EVENTS.find(e => e.id === id);
      if (!ev) return;
      currentId = id;
      const cat = CATEGORIES[ev.category];
      modalDate.textContent  = ev.date;
      modalTitle.textContent = ev.title;
      modalBadge.textContent = cat.icon + " " + cat.label;
      modalBadge.style.background = cat.color;
      modalDetails.innerHTML = "";
      ev.details.forEach(text => {
        const li = document.createElement("li");
        li.textContent = text;
        modalDetails.appendChild(li);
      });
      modalFact.textContent = "★ " + ev.facts;
      modal.hidden = false;
      document.body.classList.add("modal-open");
      modal.querySelector(".modal__card").scrollTop = 0;
      modal.querySelector(".modal__close").focus();
      const visible = visibleEvents();
      const idx = visible.indexOf(id);
      btnPrev.disabled = idx <= 0;
      btnNext.disabled = idx === visible.length - 1;
    }

    function closeModal() {
      modal.hidden = true;
      document.body.classList.remove("modal-open");
      const card = document.querySelector('.event[data-id="' + currentId + '"]');
      if (card) card.focus();
    }

    function step(dir) {
      const visible = visibleEvents();
      const nextId = visible[visible.indexOf(currentId) + dir];
      if (nextId) openModal(nextId);
    }

    modal.addEventListener("click", e => { if (e.target.hasAttribute("data-close")) closeModal(); });
    btnPrev.addEventListener("click", () => step(-1));
    btnNext.addEventListener("click", () => step(1));
    document.addEventListener("keydown", e => {
      if (modal.hidden) return;
      if (e.key === "Escape") closeModal();
      if (e.key === "ArrowLeft")  step(-1);
      if (e.key === "ArrowRight") step(1);
    });
  }

  /* ================= Версии (theories.html) ================= */
  function initTheories() {
    const wrap = document.getElementById("theories");
    if (!wrap) return;

    THEORIES.forEach(t => {
      const card = document.createElement("article");
      card.className = "theory-card theory--" + t.tone;
      card.innerHTML =
        "<h3>" + t.icon + " " + t.title + "</h3>" +
        '<p class="theory-card__verdict" style="color:' + VERDICT_COLORS[t.tone] + '">' + t.verdict + "</p>" +
        t.paragraphs.map(p => "<p>" + p + "</p>").join("");
      wrap.appendChild(card);
    });
    observeReveal(".theory-card", 3);
  }

  const VERDICT_COLORS = {
    green: "#7bd88f", red: "#ff7b72", purple: "#c792ea", amber: "#e5c07b"
  };

  /* ================= Доказательства (evidence.html) ================= */
  function initEvidence() {
    const wrap = document.getElementById("evidence");
    if (!wrap) return;

    const modal      = document.getElementById("modal");
    const modalDate    = document.getElementById("modalDate");
    const modalTitle   = document.getElementById("modalTitle");
    const modalBadge   = document.getElementById("modalBadge");
    const modalDetails = document.getElementById("modalDetails");
    const modalFact    = document.getElementById("modalFact");
    const btnPrev    = document.getElementById("modalPrev");
    const btnNext    = document.getElementById("modalNext");
    let currentId = null;

    EVIDENCE.forEach(ev => {
      const group = EVIDENCE_GROUPS[ev.value];
      const card = document.createElement("article");
      card.className = "evidence-card";
      card.dataset.id = ev.id;
      card.tabIndex = 0;
      card.setAttribute("role", "button");
      card.setAttribute("aria-haspopup", "dialog");
      card.style.borderTop = "3px solid " + group.color;
      card.innerHTML =
        '<div class="evidence-card__icon">' + ev.icon + "</div>" +
        '<p class="evidence-card__meta" style="color:' + group.color + '">' + ev.meta + "</p>" +
        "<h3>" + ev.title + "</h3>" +
        "<p>" + ev.text.slice(0, 120) + "…</p>" +
        '<span class="event__hint">Полный текст</span>';
      card.addEventListener("click", () => openEvidence(ev.id));
      card.addEventListener("keydown", e => {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openEvidence(ev.id); }
      });
      wrap.appendChild(card);
    });

    observeReveal(".evidence-card", 4);

    function openEvidence(id) {
      const ev = EVIDENCE.find(e => e.id === id);
      if (!ev) return;
      currentId = id;
      const group = EVIDENCE_GROUPS[ev.value];
      modalDate.textContent  = "Доказательство · " + group.label;
      modalTitle.textContent = ev.icon + " " + ev.title;
      modalBadge.textContent = ev.meta;
      modalBadge.style.background = group.color;
      modalDetails.innerHTML = "";
      const li = document.createElement("li");
      li.textContent = ev.text;
      modalDetails.appendChild(li);
      const summary = EVIDENCE_SUMMARY[id];
      modalFact.textContent = "★ " + (summary || "");
      modal.hidden = false;
      document.body.classList.add("modal-open");
      modal.querySelector(".modal__card").scrollTop = 0;
      modal.querySelector(".modal__close").focus();
      const idx = EVIDENCE.findIndex(e => e.id === id);
      btnPrev.disabled = idx <= 0;
      btnNext.disabled = idx === EVIDENCE.length - 1;
    }

    function closeModal() {
      modal.hidden = true;
      document.body.classList.remove("modal-open");
      const card = document.querySelector('.evidence-card[data-id="' + currentId + '"]');
      if (card) card.focus();
    }

    function step(dir) {
      const idx = EVIDENCE.findIndex(e => e.id === currentId);
      const next = EVIDENCE[idx + dir];
      if (next) openEvidence(next.id);
    }

    modal.addEventListener("click", e => { if (e.target.hasAttribute("data-close")) closeModal(); });
    btnPrev.addEventListener("click", () => step(-1));
    btnNext.addEventListener("click", () => step(1));
    document.addEventListener("keydown", e => {
      if (modal.hidden) return;
      if (e.key === "Escape") closeModal();
      if (e.key === "ArrowLeft")  step(-1);
      if (e.key === "ArrowRight") step(1);
    });
  }

  const EVIDENCE_SUMMARY = {
    dispatch: "Ключевая фраза «батальон исчез как батальон» родилась из честного признания: связь потеряна, тела не собраны, пленных списков нет.",
    press:    "Печать 1915 года опровергает версию «замалчивания из-за королевской связи»: семьи узнавали потери из газет через две недели.",
    coxon:    "Капитан Коксон — первый «пропавший», вернувшийся в документы живым: доказательство, что батальон погиб и попал в плен, а не растворился.",
    turkish:  "Османские списки: ~180 рядовых и 13 офицеров в плену — численность, закрывающая значительную часть «пропавших без вести».",
    edwards:  "180 тел на пути атаки в 800 ярдах за турецкими линиями — география гибели, совпадающая с донесениями. Загадка оказалась полем боя.",
    helles:   "440+ норфолкцев на панелях Хеллеса — цена «исчезновения»: погибшие без опознания в жарком августе 1915-го.",
    nz1965:   "История об «облаке» опубликована через 50 лет и ни разу — ни документами, ни участниками — не подтверждалась.",
    modern:   "Сводный вывод архивов и полевых данных: классическая трагедия неудачной атаки на Сувла, а не мистика."
  };

  /* --- Старт --- */
  markActiveNav();
  initTimeline();
  initTheories();
  initEvidence();
})();