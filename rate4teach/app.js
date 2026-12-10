(() => {
  "use strict";

  function stripTitles(rawName) {
    const titleTokens = new Set([
      "mgr", "ing", "rndr", "paeddr", "phdr", "thdr", "judr", "mudr", "mvdr",
      "doc", "prof", "bc", "mga", "akad", "arch", "dr", "ph", "d", "csc", "drsc",
      "mba", "llm", "mpa", "msc", "bsc"
    ]);

    const cleaned = String(rawName || "")
      .replace(/,\s*(ph\.?\s*d\.?|csc\.?|drsc\.?|di\.?s\.?|mba|llm|mpa|msc|bsc)/gi, "")
      .replace(/\b(ph\.?\s*d\.?|csc\.?|drsc\.?|mba|llm|mpa|msc|bsc)\b/gi, "")
      .trim();

    const parts = cleaned.split(/\s+/).filter(Boolean);
    const filtered = parts.filter((part) => {
      const normalized = part.toLowerCase().replace(/[.,]/g, "");
      return !titleTokens.has(normalized);
    });

    return (filtered.length > 0 ? filtered : parts).join(" ").trim();
  }

  function makeTeacherId(cleanName) {
    return cleanName
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_|_$/g, "");
  }

  const RAW_TEACHERS = [
    "Apltauerová-Žáková Iveta",
    "Bálintová Zuzana",
    "Becková Eva",
    "Berard Marion",
    "Cekulová Adéla",
    "Divišová Kateřina",
    "Doleželová Marcela",
    "Dopita Lukáš",
    "Grecmanová Jitka",
    "Hádrová Lenka",
    "Haluza Jakub",
    "Hnízdilová Hana",
    "Chasáková Tereza",
    "Chytilová Monika",
    "Jestřábová Lucie",
    "Jiříčková Pavla",
    "Juráková Ivana",
    "Klíč Bronislav",
    "Kolařík Tomáš",
    "Krahulcová Iveta",
    "Lakomá Šárka",
    "Marčan Libor",
    "Marek Michal",
    "Matoušek Lukáš, MBA",
    "Mikulková Alena",
    "Mlateček Ivan",
    "Moudrá Renata",
    "Müller Michal",
    "Nevlud Pavel",
    "Novotná Jana",
    "Opavská Helena",
    "Oříšková Hana",
    "Pechová Ilona",
    "Přibylová Petra",
    "Přikryl Tomáš",
    "Přikrylová Dita",
    "Raček Ondřej",
    "Rašková Hana",
    "Ropová Denisa",
    "Ryšavá Lucie",
    "Sadílková Zdeňka",
    "Sedláček Petr",
    "Schwartzhoff Steven",
    "Staňková Alena",
    "Střídecký František",
    "Svobodová Gabriela",
    "Svobodová Radka",
    "Svozilová Helena",
    "Šišková Jana",
    "Škvařil Luděk",
    "Šubert Radim, Ph.D.",
    "Valoušková Barbora",
    "Vanča Jaromír",
    "Večeřa Filip",
    "Volek René",
    "Volek Robert"
  ];

  const ACCENTS = ["#7c3aed", "#ec4899", "#0ea5e9", "#10b981", "#f97316", "#6366f1"];

  const JOKES_BY_STAR = {
    1: "1 ★ — Přežils hodinu, to se počítá.",
    2: "2 ★ — Takový ten klasický den ve škole.",
    3: "3 ★ — Poctivý kabinetní průměr.",
    4: "4 ★ — Tohle už se dá v klidu vydržet.",
    5: "5 ★ — Absolutní legenda sborovny!"
  };

  const teachers = RAW_TEACHERS.map((raw, idx) => {
    const name = stripTitles(raw);
    return {
      id: makeTeacherId(name),
      name,
      accent: ACCENTS[idx % ACCENTS.length]
    };
  });

  function getDeviceId() {
    const KEY = "rate4teach_device_id_v1";
    let id = null;

    try { id = localStorage.getItem(KEY); } catch (_) {}

    if (!id) {
      const match = document.cookie.match(new RegExp("(?:^|; )" + KEY + "=([^;]*)"));
      if (match) id = decodeURIComponent(match[1]);
    }

    if (!id) {
      id = "r4t_" + (
        (typeof crypto !== "undefined" && crypto.randomUUID)
          ? crypto.randomUUID()
          : Math.random().toString(36).slice(2) + Date.now().toString(36)
      );
    }

    try { localStorage.setItem(KEY, id); } catch (_) {}
    try {
      document.cookie = `${KEY}=${encodeURIComponent(id)}; max-age=31536000; path=/; SameSite=Lax`;
    } catch (_) {}

    return id;
  }

  const deviceId = getDeviceId();
  const RATINGS_STORAGE_KEY = "rate4teach_ratings_v1";

  function loadRatings() {
    try {
      const parsed = JSON.parse(localStorage.getItem(RATINGS_STORAGE_KEY) || "{}");
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch (_) {
      return {};
    }
  }

  function saveRatings(data) {
    try {
      localStorage.setItem(RATINGS_STORAGE_KEY, JSON.stringify(data));
    } catch (_) {}
  }

  let ratingsStore = loadRatings();
  let burstAnimation = null;

  function showToast(message) {
    const toast = document.getElementById("r4tToast");
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add("show");
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => toast.classList.remove("show"), 1900);
  }

  function getStatsForTeacher(teacherId) {
    const perDevice = ratingsStore[teacherId] || {};
    const validScores = Object.values(perDevice)
      .map((v) => Number(v))
      .filter((n) => Number.isInteger(n) && n >= 1 && n <= 5);

    const voteCount = validScores.length;
    const avg = voteCount > 0 ? validScores.reduce((sum, n) => sum + n, 0) / voteCount : 0;

    const rawMine = Number(perDevice[deviceId] || 0);
    const myRating = (Number.isInteger(rawMine) && rawMine >= 1 && rawMine <= 5) ? rawMine : 0;

    return { avg, voteCount, myRating };
  }

  function formatVotesWord(count) {
    if (count === 1) return "hlas";
    if (count >= 2 && count <= 4) return "hlasy";
    return "hlasů";
  }

  function updateSummaryBar() {
    const totalEl = document.getElementById("r4tTotalTeachers");
    const myEl = document.getElementById("r4tMyVotedCount");
    const allEl = document.getElementById("r4tAllVotesCount");

    let myVoted = 0;
    let totalVotes = 0;

    teachers.forEach((t) => {
      const st = getStatsForTeacher(t.id);
      if (st.myRating > 0) myVoted += 1;
      totalVotes += st.voteCount;
    });

    if (totalEl) totalEl.textContent = `${teachers.length} učitelů`;
    if (myEl) myEl.textContent = `Tvých hlasů: ${myVoted} / ${teachers.length}`;
    if (allEl) allEl.textContent = `Celkem hlasů: ${totalVotes}`;
  }

  function setRating(teacherId, starsValue) {
    const clamped = Math.max(1, Math.min(5, Math.round(Number(starsValue))));
    if (!ratingsStore[teacherId]) {
      ratingsStore[teacherId] = {};
    }

    const hadVote = Number.isInteger(Number(ratingsStore[teacherId][deviceId])) &&
      Number(ratingsStore[teacherId][deviceId]) >= 1 &&
      Number(ratingsStore[teacherId][deviceId]) <= 5;

    ratingsStore[teacherId][deviceId] = clamped;
    saveRatings(ratingsStore);

    burstAnimation = { teacherId, upTo: clamped, at: Date.now() };
    render();
    showToast(hadVote ? `Hodnocení změněno na ${clamped} ★` : `Uloženo ${clamped} ★`);
  }

  function render() {
    const listEl = document.getElementById("r4tList");
    if (!listEl) return;

    const query = (document.getElementById("r4tSearch")?.value || "").trim().toLowerCase();
    const sortBy = document.getElementById("r4tSort")?.value || "name";
    const animateNow = burstAnimation && (Date.now() - burstAnimation.at < 550) ? burstAnimation : null;

    const rows = teachers
      .filter((t) => !query || t.name.toLowerCase().includes(query))
      .map((t) => ({ ...t, stats: getStatsForTeacher(t.id) }))
      .sort((a, b) => {
        if (sortBy === "avg-desc") return b.stats.avg - a.stats.avg || a.name.localeCompare(b.name, "cs");
        if (sortBy === "avg-asc") return a.stats.avg - b.stats.avg || a.name.localeCompare(b.name, "cs");
        if (sortBy === "votes-desc") return b.stats.voteCount - a.stats.voteCount || a.name.localeCompare(b.name, "cs");
        if (sortBy === "my-desc") return b.stats.myRating - a.stats.myRating || a.name.localeCompare(b.name, "cs");
        return a.name.localeCompare(b.name, "cs");
      });

    listEl.innerHTML = "";
    updateSummaryBar();

    if (rows.length === 0) {
      listEl.innerHTML = `<div class="r4t-empty">Nikdo s tímhle jménem v rate4teach není.</div>`;
      return;
    }

    rows.forEach((teacher) => {
      const { avg, voteCount, myRating } = teacher.stats;

      const card = document.createElement("div");
      card.className = "r4t-card" + (myRating > 0 ? " is-rated" : "");
      card.style.setProperty("--r4t-accent", teacher.accent);

      const left = document.createElement("div");
      const titleEl = document.createElement("div");
      titleEl.className = "r4t-name";
      titleEl.textContent = teacher.name;

      const quipEl = document.createElement("div");
      quipEl.className = "r4t-quip";
      quipEl.textContent = myRating > 0
        ? `${JOKES_BY_STAR[myRating]} (kliknutím změníš)`
        : "Ještě bez tvého hlasu – rozsviť 1 až 5 hvězd";

      left.appendChild(titleEl);
      left.appendChild(quipEl);

      const right = document.createElement("div");
      right.className = "r4t-right";

      const starsWrap = document.createElement("div");
      starsWrap.className = "r4t-stars";

      const starButtons = [];
      for (let i = 1; i <= 5; i++) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "r4t-star" + (i <= myRating ? " lit" : "");
        btn.textContent = "★";
        btn.setAttribute("aria-label", `${teacher.name}: ${i} z 5 hvězd`);
        btn.title = `${i} z 5`;

        if (animateNow && animateNow.teacherId === teacher.id && i <= animateNow.upTo) {
          setTimeout(() => btn.classList.add("burst"), (i - 1) * 50);
        }

        btn.addEventListener("mouseenter", () => {
          starButtons.forEach((b, idx) => {
            b.classList.toggle("lit", idx < i);
          });
        });

        btn.addEventListener("click", () => {
          setRating(teacher.id, i);
        });

        starsWrap.appendChild(btn);
        starButtons.push(btn);
      }

      starsWrap.addEventListener("mouseleave", () => {
        starButtons.forEach((b, idx) => {
          b.classList.toggle("lit", idx < myRating);
        });
      });

      const avgBox = document.createElement("div");
      avgBox.className = "r4t-avg-box";
      avgBox.innerHTML = `
        <div class="r4t-avg-score">${voteCount > 0 ? avg.toFixed(1) + " ★" : "— ★"}</div>
        <div class="r4t-avg-votes">${voteCount} ${formatVotesWord(voteCount)}</div>
      `;

      right.appendChild(starsWrap);
      right.appendChild(avgBox);

      card.appendChild(left);
      card.appendChild(right);
      listEl.appendChild(card);
    });

    if (animateNow) {
      burstAnimation = null;
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    document.getElementById("r4tSearch")?.addEventListener("input", render);
    document.getElementById("r4tSort")?.addEventListener("change", render);
    document.getElementById("r4tClearFilter")?.addEventListener("click", () => {
      const searchEl = document.getElementById("r4tSearch");
      const sortEl = document.getElementById("r4tSort");
      if (searchEl) searchEl.value = "";
      if (sortEl) sortEl.value = "name";
      render();
    });

    render();
  });
})();