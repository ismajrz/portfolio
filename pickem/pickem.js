(function () {
  var T = {
    es: {
      hit: "acertado",
      miss: "fallado",
      live: "en juego",
      need: "necesitas 5 para la moneda",
      summary: "{h} acertados · {m} fallados · {p} en juego · máximo posible {max}",
      done: "¡moneda asegurada!",
      dead: "ya no llegas a 5",
      updated: "actualizado {d}",
      next: "siguiente: vs {t}",
      round: "ronda {n}",
      matches: "partidos",
      pending: "por jugar",
      error: "no se han podido cargar los datos"
    },
    en: {
      hit: "correct",
      miss: "wrong",
      live: "alive",
      need: "you need 5 for the coin",
      summary: "{h} correct · {m} wrong · {p} alive · best case {max}",
      done: "coin secured!",
      dead: "5 is out of reach",
      updated: "updated {d}",
      next: "next: vs {t}",
      round: "round {n}",
      matches: "matches",
      pending: "to play",
      error: "couldn't load the data"
    }
  };

  var data = null;

  function lang() {
    try {
      return localStorage.getItem("isma-lang") === "en" ? "en" : "es";
    } catch (e) {
      return "es";
    }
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
      if (!m.score) {
        r[m.a].next = m.b;
        r[m.b].next = m.a;
        return;
      }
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

  function render() {
    if (!data) return;
    var t = T[lang()];
    var rec = records(data.matches);
    var count = { hit: 0, miss: 0, live: 0 };

    ["threeZero", "advance", "zeroThree"].forEach(function (kind) {
      var ul = document.getElementById("pk-" + kind);
      ul.textContent = "";
      data.picks[kind].forEach(function (team) {
        var r = rec[team] || { w: 0, l: 0, next: null };
        var st = status(kind, r);
        count[st]++;
        var li = el("li", "pk-item pk-" + st);
        var left = el("div", "pk-team");
        left.appendChild(el("strong", null, team));
        if (st === "live" && r.next) left.appendChild(el("small", null, fmt(t.next, { t: r.next })));
        li.appendChild(left);
        var right = el("div", "pk-right");
        right.appendChild(el("span", "pk-rec", r.w + "-" + r.l));
        right.appendChild(el("span", "pk-badge", t[st]));
        li.appendChild(right);
        ul.appendChild(li);
      });
    });

    var max = count.hit + count.live;
    document.getElementById("pk-hits").textContent = count.hit;
    var line = fmt(t.summary, { h: count.hit, m: count.miss, p: count.live, max: max });
    var extra = count.hit >= 5 ? t.done : max < 5 ? t.dead : t.need;
    document.getElementById("pk-summary").textContent = line + " · " + extra;

    var d = new Date(data.updated);
    document.getElementById("pk-updated").textContent = fmt(t.updated, {
      d: d.toLocaleString(lang() === "en" ? "en-GB" : "es-ES", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })
    });
    document.getElementById("pk-event").textContent = (data.event + " · " + data.stage).toLowerCase();
    document.querySelector('[data-pk="matches"]').textContent = t.matches;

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
      (rounds[m.round] = rounds[m.round] || []).push(m);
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
          var s = m.score ? m.score.split("-").map(Number) : null;
          var a = el("span", "pk-a" + (s && s[0] > s[1] ? " win" : "") + (mine[m.a] ? " mine" : ""), m.a);
          var mid = el("span", "pk-sc", m.score || t.pending);
          var b = el("span", "pk-b" + (s && s[1] > s[0] ? " win" : "") + (mine[m.b] ? " mine" : ""), m.b);
          li.appendChild(a);
          li.appendChild(mid);
          li.appendChild(b);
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

  document.querySelectorAll("[data-set-lang]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      setTimeout(render, 0);
    });
  });
})();
