(function () {
  var T = {
    es: {
      head: "llevas {h} de 5 aciertos",
      headDone: "¡moneda conseguida! {h} aciertos",
      headDead: "ya no llegas a 5 aciertos",
      summary: "✓ {h} acertados · ✗ {m} fallados · ● {p} pendientes",
      reach: "si todo sale bien puedes llegar a {max}",
      updated: "actualizado {d}",
      nextTitle: "próximos partidos",
      noNext: "no hay partidos tuyos pendientes",
      root: "animas a {t}",
      conflict: "tienes a los dos: uno de esos picks lo vas a fallar",
      noPick: "no te afecta",
      help30: "tienen que ganar los 3 partidos sin perder ninguno",
      helpAdv: "tienen que pasar con 3 victorias, pero perdiendo 1 o 2",
      help03: "tienen que perder los 3 partidos sin ganar ninguno",
      hit: "✓ acertado",
      miss: "✗ fallado",
      live: "● pendiente",
      r30live: "tiene que ganar {n} seguidos",
      r30miss: "ya ha perdido un partido",
      r30last: "tiene que ganar el próximo",
      r03last: "tiene que perder el próximo",
      rAdvLive: "le {faltan} {w} · {lose}",
      rAdvLive0: "le {faltan} {w} · tiene que perder alguno antes",
      rAdvMiss3: "ha pasado 3-0",
      rAdvMissOut: "eliminado",
      r03live: "tiene que perder {n} seguidos",
      r03miss: "ya ha ganado un partido",
      rHit: "¡salió como dijiste!",
      vs: "vs",
      allMatches: "ver todos los resultados",
      round: "ronda {n}",
      pending: "por jugar",
      source: "resultados de hltv ↗",
      error: "no se han podido cargar los datos"
    },
    en: {
      head: "{h} of 5 correct",
      headDone: "coin earned! {h} correct",
      headDead: "5 correct is out of reach",
      summary: "✓ {h} correct · ✗ {m} wrong · ● {p} pending",
      reach: "best case you get {max}",
      updated: "updated {d}",
      nextTitle: "next matches",
      noNext: "none of your teams left to play",
      root: "you want {t}",
      conflict: "you picked both: one of them will fail",
      noPick: "doesn't affect you",
      help30: "they must win all 3 matches without losing",
      helpAdv: "they must get 3 wins while losing 1 or 2",
      help03: "they must lose all 3 matches without winning",
      hit: "✓ correct",
      miss: "✗ wrong",
      live: "● pending",
      r30live: "must win {n} in a row",
      r30miss: "already lost a match",
      r30last: "must win the next one",
      r03last: "must lose the next one",
      rAdvLive: "needs {w} · {lose}",
      rAdvLive0: "needs {w} · must lose one first",
      rAdvMiss3: "went 3-0",
      rAdvMissOut: "eliminated",
      r03live: "must lose {n} in a row",
      r03miss: "already won a match",
      rHit: "went as you said!",
      vs: "vs",
      allMatches: "see all results",
      round: "round {n}",
      pending: "to play",
      source: "results from hltv ↗",
      error: "couldn't load the data"
    }
  };

  var data = null;

  function lang() {
    return "es";
  }

  function fmt(s, o) {
    return s.replace(/\{(\w+)\}/g, function (_, k) {
      return o[k];
    });
  }

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function records(matches) {
    var r = {};
    matches.forEach(function (m) {
      [m.a, m.b].forEach(function (t) {
        if (!r[t]) r[t] = { w: 0, l: 0, next: null };
      });
      if (!m.score) return;
      var s = m.score.split("-").map(Number);
      var win = s[0] > s[1] ? m.a : m.b;
      var lose = win === m.a ? m.b : m.a;
      r[win].w++;
      r[lose].l++;
    });
    return r;
  }

  function status(kind, rec) {
    if (kind === "threeZero") {
      if (rec.l > 0) return "miss";
      return rec.w === 3 ? "hit" : "live";
    }
    if (kind === "zeroThree") {
      if (rec.w > 0) return "miss";
      return rec.l === 3 ? "hit" : "live";
    }
    if (rec.l === 3 || (rec.w === 3 && rec.l === 0)) return "miss";
    if (rec.w === 3) return "hit";
    return "live";
  }

  function reason(kind, st, r, t) {
    if (st === "hit") return t.rHit;
    if (kind === "threeZero") {
      if (st === "miss") return t.r30miss;
      return 3 - r.w === 1 ? t.r30last : fmt(t.r30live, { n: 3 - r.w });
    }
    if (kind === "zeroThree") {
      if (st === "miss") return t.r03miss;
      return 3 - r.l === 1 ? t.r03last : fmt(t.r03live, { n: 3 - r.l });
    }
    if (st === "miss") return r.l === 3 ? t.rAdvMissOut : t.rAdvMiss3;
    var nw = 3 - r.w;
    var es = lang() === "es";
    var w = es ? nw + (nw === 1 ? " victoria" : " victorias") : nw + (nw === 1 ? " win" : " wins");
    var faltan = es ? (nw === 1 ? "falta" : "faltan") : "";
    if (r.l === 0) return fmt(t.rAdvLive0, { w: w, faltan: faltan });
    var nl = 2 - r.l;
    var lose = es
      ? nl === 0 ? "no puede perder más" : "puede perder " + nl + " más"
      : nl === 0 ? "can't lose again" : "can lose " + nl + " more";
    return fmt(t.rAdvLive, { w: w, faltan: faltan, lose: lose });
  }

  // qué resultado le conviene al usuario en el próximo partido: "win", "lose" o null
  function wish(kind, r) {
    if (kind === "threeZero") return "win";
    if (kind === "zeroThree") return "lose";
    if (r.w === 2 && r.l === 0) return "lose";
    return "win";
  }

  function render() {
    if (!data) return;
    var L = lang();
    var t = T[L];
    var rec = records(data.matches);
    var count = { hit: 0, miss: 0, live: 0 };
    var pickInfo = {};
    var dots = [];

    ["threeZero", "advance", "zeroThree"].forEach(function (kind) {
      var ul = document.getElementById("pk-" + kind);
      ul.textContent = "";
      data.picks[kind].forEach(function (team) {
        var r = rec[team] || { w: 0, l: 0 };
        var st = status(kind, r);
        count[st]++;
        dots.push(st);
        if (st === "live") pickInfo[team] = wish(kind, r);

        var li = el("li", "pk-item pk-" + st);
        var left = el("div", "pk-team");
        left.appendChild(el("strong", null, team));
        left.appendChild(el("small", null, reason(kind, st, r, t)));
        li.appendChild(left);
        var right = el("div", "pk-right");
        right.appendChild(el("span", "pk-rec", r.w + "-" + r.l));
        right.appendChild(el("span", "pk-badge", t[st]));
        li.appendChild(right);
        ul.appendChild(li);
      });
    });

    // cabecera
    var max = count.hit + count.live;
    var head = count.hit >= 5 ? fmt(t.headDone, { h: count.hit }) : max < 5 ? t.headDead : fmt(t.head, { h: count.hit });
    document.getElementById("pk-headline").textContent = head;
    var order = { hit: 0, live: 1, miss: 2 };
    dots.sort(function (a, b) {
      return order[a] - order[b];
    });
    var ol = document.getElementById("pk-dots");
    ol.textContent = "";
    dots.forEach(function (d, i) {
      var li = el("li", "pk-dot pk-dot-" + d);
      if (i === 4) li.className += " pk-goal";
      ol.appendChild(li);
    });
    document.getElementById("pk-summary").textContent =
      fmt(t.summary, { h: count.hit, m: count.miss, p: count.live }) + (count.hit < 5 && max >= 5 ? " · " + fmt(t.reach, { max: max }) : "");

    var d = new Date(data.updated);
    document.getElementById("pk-updated").textContent = fmt(t.updated, {
      d: d.toLocaleString(L === "en" ? "en-GB" : "es-ES", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })
    });
    document.getElementById("pk-event").textContent = (data.event + " · " + data.stage).toLowerCase();
    document.querySelectorAll("[data-pk]").forEach(function (n) {
      var v = t[n.getAttribute("data-pk")];
      if (v != null) n.textContent = v;
    });

    // próximos partidos: a quién animar
    var next = document.getElementById("pk-next");
    next.textContent = "";
    var upcoming = data.matches.filter(function (m) {
      return !m.score;
    });
    upcoming.sort(function (x, y) {
      var a = (pickInfo[x.a] ? 1 : 0) + (pickInfo[x.b] ? 1 : 0);
      var b = (pickInfo[y.a] ? 1 : 0) + (pickInfo[y.b] ? 1 : 0);
      return b - a;
    });
    var shown = 0;
    upcoming.forEach(function (m) {
      var wa = pickInfo[m.a];
      var wb = pickInfo[m.b];
      if (!wa && !wb) return;
      shown++;
      // equipo al que animar
      var wantA = null;
      if (wa && wb) {
        var aWins = wa === "win" && wb === "lose";
        var bWins = wb === "win" && wa === "lose";
        wantA = aWins ? true : bWins ? false : null;
      } else if (wa) {
        wantA = wa === "win";
      } else {
        wantA = wb !== "win";
      }
      var li = el("li", "pk-match");
      var row = el("div", "pk-vs");
      row.appendChild(el("span", "pk-a" + (wantA === true ? " want" : ""), m.a));
      row.appendChild(el("span", "pk-sc", t.vs));
      row.appendChild(el("span", "pk-b" + (wantA === false ? " want" : ""), m.b));
      li.appendChild(row);
      var note =
        wantA === null ? t.conflict : fmt(t.root, { t: wantA ? m.a : m.b });
      li.appendChild(el("p", "pk-root" + (wantA === null ? " bad" : ""), note));
      next.appendChild(li);
    });
    if (!shown) next.appendChild(el("li", "pk-empty", t.noNext));

    // todos los resultados
    var mine = {};
    Object.keys(data.picks).forEach(function (k) {
      data.picks[k].forEach(function (x) {
        mine[x] = true;
      });
    });
    var box = document.getElementById("pk-rounds");
    box.textContent = "";
    var rounds = {};
    data.matches.forEach(function (m) {
      if (m.score) (rounds[m.round] = rounds[m.round] || []).push(m);
    });
    Object.keys(rounds)
      .sort(function (a, b) {
        return b - a;
      })
      .forEach(function (n) {
        box.appendChild(el("p", "sub", fmt(t.round, { n: n })));
        var ul = el("ul", "pk-matches");
        rounds[n].forEach(function (m) {
          var li = el("li");
          var s = m.score.split("-").map(Number);
          li.appendChild(el("span", "pk-a" + (s[0] > s[1] ? " win" : "") + (mine[m.a] ? " mine" : ""), m.a));
          li.appendChild(el("span", "pk-sc", m.score));
          li.appendChild(el("span", "pk-b" + (s[1] > s[0] ? " win" : "") + (mine[m.b] ? " mine" : ""), m.b));
          ul.appendChild(li);
        });
        box.appendChild(ul);
      });
  }

  fetch("/pickem/data.json", { cache: "no-store" })
    .then(function (r) {
      return r.json();
    })
    .then(function (j) {
      data = j;
      render();
    })
    .catch(function () {
      document.getElementById("pk-summary").textContent = T[lang()].error;
    });
})();
