(function () {
  var SHORT = {
    "Natus Vincere": "NAVI",
    "Ninjas in Pyjamas": "NIP",
    "100 Thieves": "100T",
    BETBOOM: "BetBoom"
  };

  var KIND = { threeZero: "3-0", advance: "pasa", zeroThree: "0-3" };

  // columnas del bracket suizo, como en el juego y en hltv
  var COLS = [
    ["0:0"],
    ["1:0", "0:1"],
    ["2:0", "1:1", "0:2"],
    ["3:0", "2:1", "1:2", "0:3"],
    ["3:1", "2:2", "1:3"],
    ["3:2", "2:3"]
  ];

  var SIZE = { "0:0": 8, "1:0": 4, "0:1": 4, "2:0": 2, "1:1": 4, "0:2": 2, "2:1": 3, "1:2": 3, "2:2": 3 };

  var data = null;

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function name(t) {
    return SHORT[t] || t;
  }

  // recorre los partidos en orden y guarda en qué grupo (récord previo) se jugó cada uno
  function simulate(matches) {
    var rec = {};
    var pools = {};
    var list = matches.slice().sort(function (a, b) {
      return a.round - b.round;
    });
    list.forEach(function (m) {
      [m.a, m.b].forEach(function (t) {
        if (!rec[t]) rec[t] = { w: 0, l: 0 };
      });
      var key = rec[m.a].w + ":" + rec[m.a].l;
      (pools[key] = pools[key] || []).push(m);
      if (!m.score) return;
      var s = m.score.split("-").map(Number);
      var win = s[0] > s[1] ? m.a : m.b;
      var lose = win === m.a ? m.b : m.a;
      rec[win].w++;
      rec[lose].l++;
    });
    return { rec: rec, pools: pools };
  }

  function status(kind, r) {
    if (kind === "threeZero") return r.l > 0 ? "miss" : r.w === 3 ? "hit" : "live";
    if (kind === "zeroThree") return r.w > 0 ? "miss" : r.l === 3 ? "hit" : "live";
    if (r.l === 3 || (r.w === 3 && r.l === 0)) return "miss";
    return r.w === 3 ? "hit" : "live";
  }

  function reason(kind, st, r) {
    if (st === "hit") return "¡acertado!";
    if (kind === "threeZero") return st === "miss" ? "ya ha perdido un partido" : r.w === 2 ? "tiene que ganar el próximo" : "tiene que ganar " + (3 - r.w) + " seguidos";
    if (kind === "zeroThree") return st === "miss" ? "ya ha ganado un partido" : r.l === 2 ? "tiene que perder el próximo" : "tiene que perder " + (3 - r.l) + " seguidos";
    if (st === "miss") return r.l === 3 ? "eliminado" : "ha pasado 3-0";
    var nw = 3 - r.w;
    var w = nw === 1 ? "le falta 1 victoria" : "le faltan " + nw + " victorias";
    if (r.l === 0) return w + " · tiene que perder alguno antes";
    return w + " · " + (r.l === 2 ? "no puede perder más" : "puede perder 1 más");
  }

  function wish(kind, r) {
    if (kind === "threeZero") return "win";
    if (kind === "zeroThree") return "lose";
    return r.w === 2 && r.l === 0 ? "lose" : "win";
  }

  // ---------- modelo de probabilidades ----------
  // fuerza = ranking hltv al empezar el evento + forma en este major (±15 por victoria/derrota)
  function rating(t, rec) {
    var rk = (data.ranks && data.ranks[t]) || 20;
    var r = rec[t] || { w: 0, l: 0 };
    return 1600 - 10 * rk + 15 * (r.w - r.l);
  }

  // probabilidad de que a gane a b en un bo3 (fórmula elo)
  function pWin(a, b, rec) {
    return 1 / (1 + Math.pow(10, (rating(b, rec) - rating(a, rec)) / 400));
  }

  function rng(seed) {
    return function () {
      seed |= 0;
      seed = (seed + 0x6d2b79f5) | 0;
      var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // simula el resto del suizo muchas veces
  function monteCarlo(baseRec, picks, N) {
    var rand = rng(20261203);
    var teams = Object.keys(baseRec);
    var played0 = {};
    var pending = [];
    data.matches.forEach(function (m) {
      if (m.score) {
        played0[m.a + "|" + m.b] = played0[m.b + "|" + m.a] = 1;
      } else pending.push(m);
    });
    var final = {};
    teams.forEach(function (t) {
      final[t] = {};
    });
    var pickHit = {};
    var hist = [];
    for (var h = 0; h <= 10; h++) hist.push(0);
    Object.keys(picks).forEach(function (t) {
      pickHit[t] = 0;
    });

    for (var n = 0; n < N; n++) {
      var rec = {};
      var opp = {};
      teams.forEach(function (t) {
        rec[t] = { w: baseRec[t].w, l: baseRec[t].l };
        opp[t] = [];
      });
      data.matches.forEach(function (m) {
        if (m.score) {
          opp[m.a].push(m.b);
          opp[m.b].push(m.a);
        }
      });
      var played = Object.assign({}, played0);

      var play = function (a, b) {
        var w = rand() < pWin(a, b, baseRec) ? a : b;
        var l = w === a ? b : a;
        rec[w].w++;
        rec[l].l++;
        opp[a].push(b);
        opp[b].push(a);
        played[a + "|" + b] = played[b + "|" + a] = 1;
      };

      pending.forEach(function (m) {
        play(m.a, m.b);
      });

      for (var guard = 0; guard < 6; guard++) {
        var active = teams.filter(function (t) {
          return rec[t].w < 3 && rec[t].l < 3;
        });
        if (!active.length) break;
        var groups = {};
        active.forEach(function (t) {
          var k = rec[t].w + ":" + rec[t].l;
          (groups[k] = groups[k] || []).push(t);
        });
        Object.keys(groups).forEach(function (k) {
          var g = groups[k];
          var buch = {};
          g.forEach(function (t) {
            buch[t] = opp[t].reduce(function (s, o) {
              return s + rec[o].w - rec[o].l;
            }, 0);
          });
          g.sort(function (a, b) {
            return buch[b] - buch[a] || (data.ranks[a] || 20) - (data.ranks[b] || 20);
          });
          // el mejor contra el peor, evitando repetir cruce
          while (g.length > 1) {
            var a = g.shift();
            var j = g.length - 1;
            while (j > 0 && played[a + "|" + g[j]]) j--;
            var b = g.splice(j, 1)[0];
            play(a, b);
          }
        });
      }

      var hits = 0;
      teams.forEach(function (t) {
        var k = rec[t].w + "-" + rec[t].l;
        final[t][k] = (final[t][k] || 0) + 1;
      });
      Object.keys(picks).forEach(function (t) {
        if (status(picks[t].kind, rec[t]) === "hit") {
          pickHit[t]++;
          hits++;
        }
      });
      hist[hits]++;
    }

    var out = { final: {}, pickHit: {}, hist: hist.map(function (x) { return x / N; }) };
    teams.forEach(function (t) {
      var f = final[t];
      var g = function (k) {
        return (f[k] || 0) / N;
      };
      out.final[t] = {
        z30: g("3-0"),
        adv: g("3-1") + g("3-2"),
        z03: g("0-3"),
        out: g("1-3") + g("2-3"),
        q: g("3-0") + g("3-1") + g("3-2")
      };
    });
    Object.keys(pickHit).forEach(function (t) {
      out.pickHit[t] = pickHit[t] / N;
    });
    return out;
  }

  function pct(x) {
    if (x > 0 && x < 0.005) return "<1%";
    if (x < 1 && x > 0.995) return ">99%";
    return Math.round(x * 100) + "%";
  }

  var PALETTE = ["#e5484d", "#f76b15", "#ffc53d", "#46a758", "#12a594", "#0090ff", "#3e63dd", "#8e4ec6", "#d6409f", "#a18072", "#ad7f58", "#29a383", "#6e56cf", "#e54666", "#978365", "#5b5bd6"];
  var color = {};

  function initials(t) {
    var n = name(t);
    if (/^\d/.test(n)) return n.slice(0, 3);
    var parts = n.split(/\s+/);
    return (parts.length > 1 ? parts[0][0] + parts[1][0] : n.slice(0, 2)).toUpperCase();
  }

  var LOGO = {
    FURIA: "furia", MOUZ: "mouz", Spirit: "spirit", Vitality: "vitality", Falcons: "falcons",
    Aurora: "aurora", BETBOOM: "betboom", "Natus Vincere": "navi", Nemiga: "nemiga", FUT: "fut",
    G2: "g2", Legacy: "legacy", "1win": "1win", "Ninjas in Pyjamas": "nip", Astralis: "astralis",
    "100 Thieves": "100t"
  };

  function badge(t, big) {
    var cls = big ? " bdg-big" : "";
    if (LOGO[t]) {
      var w = el("span", "logo" + cls);
      var img = document.createElement("img");
      img.src = "/pickem/logos/" + LOGO[t] + ".svg";
      img.alt = "";
      img.loading = "lazy";
      img.onerror = function () {
        w.replaceWith(fallback(t, big));
      };
      w.appendChild(img);
      return w;
    }
    return fallback(t, big);
  }

  function fallback(t, big) {
    var b = el("span", "bdg" + (big ? " bdg-big" : ""), initials(t));
    b.style.setProperty("--c", color[t] || "#555");
    b.setAttribute("aria-hidden", "true");
    return b;
  }

  function teamChip(t, picks, extraCls) {
    var p = picks[t];
    var chip = el("span", "tm" + (p ? " pk-" + p.st : "") + (extraCls ? " " + extraCls : ""));
    chip.appendChild(badge(t));
    chip.appendChild(el("span", "tm-n", name(t)));
    if (p) chip.appendChild(el("span", "tm-tag", KIND[p.kind]));
    return chip;
  }

  function streak(seq) {
    var box = el("span", "stk");
    for (var i = 0; i < 5; i++) {
      var v = seq[i];
      box.appendChild(el("i", v ? "sq sq-" + v : "sq", v === "w" ? "V" : v === "l" ? "D" : ""));
    }
    return box;
  }

  function ring(value, label) {
    var r = 46;
    var c = 2 * Math.PI * r;
    var ns = "http://www.w3.org/2000/svg";
    var svg = document.createElementNS(ns, "svg");
    svg.setAttribute("viewBox", "0 0 120 120");
    svg.setAttribute("class", "ring");
    var bg = document.createElementNS(ns, "circle");
    bg.setAttribute("cx", 60); bg.setAttribute("cy", 60); bg.setAttribute("r", r);
    bg.setAttribute("class", "ring-bg");
    var fg = document.createElementNS(ns, "circle");
    fg.setAttribute("cx", 60); fg.setAttribute("cy", 60); fg.setAttribute("r", r);
    fg.setAttribute("class", "ring-fg");
    fg.setAttribute("stroke-dasharray", (c * value).toFixed(1) + " " + c.toFixed(1));
    var tx = document.createElementNS(ns, "text");
    tx.setAttribute("x", 60); tx.setAttribute("y", 66); tx.setAttribute("class", "ring-t");
    tx.textContent = label;
    svg.appendChild(bg); svg.appendChild(fg); svg.appendChild(tx);
    return svg;
  }

  function hour(iso) {
    if (!iso) return "";
    var d = new Date(iso);
    return d.toLocaleString("es-ES", { weekday: "short", hour: "2-digit", minute: "2-digit" });
  }

  function render() {
    var sim = simulate(data.matches);
    var rec = sim.rec;
    Object.keys(data.ranks).sort(function (a, b) {
      return data.ranks[a] - data.ranks[b];
    }).forEach(function (t, i) {
      color[t] = PALETTE[i % PALETTE.length];
    });

    var seq = {};
    data.matches.slice().sort(function (a, b) {
      return a.round - b.round;
    }).forEach(function (m) {
      if (!m.score) return;
      var s = m.score.split("-").map(Number);
      (seq[m.a] = seq[m.a] || []).push(s[0] > s[1] ? "w" : "l");
      (seq[m.b] = seq[m.b] || []).push(s[1] > s[0] ? "w" : "l");
    });

    var picks = {};
    var count = { hit: 0, miss: 0, live: 0 };
    var dots = [];
    Object.keys(KIND).forEach(function (kind) {
      data.picks[kind].forEach(function (t) {
        var r = rec[t] || { w: 0, l: 0 };
        var st = status(kind, r);
        picks[t] = { kind: kind, st: st, r: r };
        count[st]++;
        dots.push(st);
      });
    });

    var mc = monteCarlo(rec, picks, 20000);

    // cabecera
    var max = count.hit + count.live;
    document.getElementById("pk-headline").textContent =
      count.hit >= 5 ? "¡moneda conseguida!" : max < 5 ? "ya no llegas a 5" : count.hit + " de 5 aciertos";
    var order = { hit: 0, live: 1, miss: 2 };
    dots.sort(function (a, b) {
      return order[a] - order[b];
    });
    var ol = document.getElementById("pk-dots");
    ol.textContent = "";
    dots.forEach(function (d, i) {
      ol.appendChild(el("li", "pk-dot pk-dot-" + d + (i === 4 ? " pk-goal" : ""), d === "hit" ? "✓" : d === "miss" ? "✕" : ""));
    });
    document.getElementById("pk-summary").innerHTML = "";
    [["hit", "✓", count.hit], ["live", "●", count.live], ["miss", "✕", count.miss]].forEach(function (x) {
      var sp = el("span", "cnt cnt-" + x[0]);
      sp.appendChild(el("b", null, String(x[2])));
      sp.appendChild(document.createTextNode(" " + x[1]));
      document.getElementById("pk-summary").appendChild(sp);
    });
    var d = new Date(data.updated);
    document.getElementById("pk-updated").textContent =
      "actualizado " + d.toLocaleString("es-ES", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
    document.getElementById("pk-event").textContent = (data.event + " · " + data.stage).toLowerCase();

    // probabilidades
    var coin = 0;
    var exp = 0;
    mc.hist.forEach(function (x, i) {
      if (i >= 5) coin += x;
      exp += x * i;
    });
    var gauge = document.getElementById("pk-coin");
    gauge.textContent = "";
    gauge.appendChild(ring(coin, pct(coin)));
    document.getElementById("pk-coin-odds").textContent = "de sacarla";
    document.getElementById("pk-exp").textContent = exp.toFixed(1).replace(".", ",");
    var hist = document.getElementById("pk-hist");
    hist.textContent = "";
    var top = Math.max.apply(null, mc.hist);
    mc.hist.forEach(function (x, i) {
      var li = el("li", "hb" + (i >= 5 ? " hb-ok" : ""));
      li.title = i + " aciertos: " + pct(x);
      li.appendChild(el("span", "hb-v", x >= 0.005 ? pct(x) : ""));
      var b = el("span", "hb-b");
      b.style.height = (top ? Math.max(2, (x / top) * 100) : 0) + "%";
      li.appendChild(b);
      li.appendChild(el("span", "hb-k", String(i)));
      hist.appendChild(li);
    });

    // próximos partidos
    var next = document.getElementById("pk-next");
    next.textContent = "";
    var pend = data.matches.filter(function (m) {
      return !m.score;
    });
    pend.sort(function (a, b) {
      return (a.time || "").localeCompare(b.time || "");
    });
    pend.forEach(function (m) {
      var pa = picks[m.a] && picks[m.a].st === "live" ? wish(picks[m.a].kind, picks[m.a].r) : null;
      var pb = picks[m.b] && picks[m.b].st === "live" ? wish(picks[m.b].kind, picks[m.b].r) : null;
      var wantA = !pa && !pb ? undefined : pa && pb ? (pa === "win" && pb === "lose" ? true : pb === "win" && pa === "lose" ? false : null) : pa ? pa === "win" : pb !== "win";
      var pA = pWin(m.a, m.b, rec);
      var card = el("li", "vs-card" + (wantA === null ? " vs-bad" : wantA === undefined ? " vs-none" : ""));
      card.appendChild(el("p", "vs-time", hour(m.time)));
      var row = el("div", "vs-row");
      [[m.a, pA, wantA === true], [m.b, 1 - pA, wantA === false]].forEach(function (x, i) {
        var side = el("div", "vs-side" + (x[2] ? " want" : "") + (i ? " right" : ""));
        side.appendChild(badge(x[0], true));
        side.appendChild(el("strong", null, name(x[0])));
        if (picks[x[0]]) side.appendChild(el("span", "tm-tag", KIND[picks[x[0]].kind]));
        side.appendChild(el("span", "vs-pct", pct(x[1])));
        side.appendChild(el("span", "vs-odd", "gana"));
        row.appendChild(side);
        if (!i) row.appendChild(el("span", "vs-x", "VS"));
      });
      card.appendChild(row);
      var bar = el("div", "split");
      var fa = el("span", "split-a");
      fa.style.width = (pA * 100).toFixed(1) + "%";
      fa.style.background = color[m.a];
      var fb = el("span", "split-b");
      fb.style.background = color[m.b];
      bar.appendChild(fa);
      bar.appendChild(fb);
      card.appendChild(bar);
      var good = wantA === undefined || wantA === null ? null : wantA ? pA : 1 - pA;
      var note = wantA === undefined ? "no te afecta" : wantA === null ? "⚠ fallas uno sí o sí" : "te conviene que gane " + name(wantA ? m.a : m.b) + " · " + pct(good);
      card.appendChild(el("p", "vs-note", note));
      next.appendChild(card);
    });

    // mis picks
    var grid = document.getElementById("pk-picks");
    grid.textContent = "";
    Object.keys(KIND).forEach(function (kind) {
      data.picks[kind].forEach(function (t) {
        var p = picks[t];
        var prob = p.st === "live" ? mc.pickHit[t] : p.st === "hit" ? 1 : 0;
        var card = el("li", "pc pk-" + p.st);
        var head = el("div", "pc-h");
        head.appendChild(badge(t, true));
        var nm = el("div", "pc-n");
        nm.appendChild(el("strong", null, name(t)));
        nm.appendChild(el("span", "tm-tag", KIND[kind]));
        head.appendChild(nm);
        var stBox = el("div", "pc-stb");
        stBox.appendChild(el("span", "pc-st", p.st === "hit" ? "✓" : p.st === "miss" ? "✕" : pct(prob)));
        stBox.appendChild(el("span", "pc-sl", p.st === "hit" ? "acertado" : p.st === "miss" ? "fallado" : "de acertar"));
        head.appendChild(stBox);
        card.appendChild(head);
        card.appendChild(streak(seq[t] || []));
        var bar = el("div", "pc-bar");
        var f = el("span");
        f.style.width = (prob * 100).toFixed(1) + "%";
        bar.appendChild(f);
        card.appendChild(bar);
        card.appendChild(el("p", "pc-r", reason(kind, p.st, p.r)));
        grid.appendChild(card);
      });
    });

    // bracket
    var br = document.getElementById("pk-bracket");
    br.textContent = "";
    COLS.forEach(function (col) {
      var c = el("div", "col");
      col.forEach(function (key) {
        var p = key.split(":").map(Number);
        var done = p[0] === 3 || p[1] === 3;
        var box = el("div", "pool" + (done ? (p[0] === 3 ? " pool-q" : " pool-e") : ""));
        box.appendChild(el("p", "pool-t", done ? p[0] + "-" + p[1] + (p[0] === 3 ? " · clasificado" : " · eliminado") : key));
        if (done) {
          var wrap = el("div", "pool-teams");
          var any = false;
          Object.keys(rec).forEach(function (t) {
            if (rec[t].w === p[0] && rec[t].l === p[1]) {
              wrap.appendChild(teamChip(t, picks));
              any = true;
            }
          });
          if (!any) wrap.appendChild(el("span", "tbd", "?"));
          box.appendChild(wrap);
        } else {
          var ms = sim.pools[key] || [];
          for (var i = 0; i < (SIZE[key] || 0); i++) {
            var m = ms[i];
            var mt = el("div", "mt");
            if (!m) {
              mt.className += " mt-tbd";
              mt.appendChild(el("span", "tbd", "?"));
              mt.appendChild(el("span", "mt-vs", "vs"));
              mt.appendChild(el("span", "tbd", "?"));
            } else {
              var s = m.score ? m.score.split("-").map(Number) : null;
              if (!s) mt.className += " mt-next";
              [[m.a, 0], [m.b, 1]].forEach(function (x) {
                var row = el("div", "mt-row" + (s ? (s[x[1]] > s[1 - x[1]] ? " w" : " l") : ""));
                row.appendChild(teamChip(x[0], picks));
                if (s) row.appendChild(el("span", "mt-s", String(s[x[1]])));
                else {
                  var pa = pWin(m.a, m.b, rec);
                  row.appendChild(el("span", "mt-s mt-p", pct(x[1] === 0 ? pa : 1 - pa)));
                }
                mt.appendChild(row);
              });
            }
            box.appendChild(mt);
          }
        }
        c.appendChild(box);
      });
      br.appendChild(c);
    });

    // tabla de equipos
    var tb = document.getElementById("pk-teams");
    tb.textContent = "";
    Object.keys(rec)
      .sort(function (a, b) {
        return mc.final[b].q - mc.final[a].q;
      })
      .forEach(function (t) {
        var f = mc.final[t];
        var tr = el("tr");
        var td = el("td");
        td.appendChild(teamChip(t, picks));
        tr.appendChild(td);
        var tdS = el("td");
        tdS.appendChild(streak(seq[t] || []));
        tr.appendChild(tdS);
        var tdB = el("td", "stack-td");
        var stack = el("div", "stack");
        [["s30", f.z30], ["sadv", f.adv], ["sout", f.out], ["s03", f.z03]].forEach(function (x) {
          var seg = el("span", x[0]);
          seg.style.width = (x[1] * 100).toFixed(1) + "%";
          seg.title = pct(x[1]);
          if (x[1] >= 0.1) seg.textContent = pct(x[1]);
          stack.appendChild(seg);
        });
        tdB.appendChild(stack);
        tr.appendChild(tdB);
        tr.appendChild(el("td", "num strong", pct(f.q)));
        tb.appendChild(tr);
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
      document.getElementById("pk-summary").textContent = "no se han podido cargar los datos";
    });
})();
