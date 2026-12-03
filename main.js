(function () {
  var STR = {
    es: {
      title: "isma · @ismajrz",
      title404: "404 · isma",
      titlePickem: "pick'em · isma",
      nowPickT: "pick'em del major",
      nowPickD: "mis pronósticos del pgl major singapore y cómo van.",
      description: "isma (@ismajrz). apps, bots y webs. estudiando dam.",
      skip: "saltar al contenido",
      photoAlt: "avatar de isma",
      langLabel: "idioma",
      bio1: "apps, bots y webs.",
      bio2: "estudiando dam.",
      chip1: "2 servidores de roleplay montados desde cero",
      chip2: "apps para mac e iphone",
      chip3: "webs para pequeños negocios",
      workTitle: "lo que he hecho",
      work1t: "servidores de roleplay",
      work1d: "servidores de roleplay de gta v y red dead redemption 2, y varios scripts en lua",
      work2t: "apps varias para macos e ios",
      work2d: "desarrollo con xcode.",
      work3t: "webs para pequeños negocios",
      work3d: "páginas sencillas y directas.",
      work4t: "investigaciones osint",
      work4d: "a partir de correos, teléfonos y nombres de usuario.",
      projectsTitle: "proyectos",
      private: "privado",
      learning: "aprendiendo",
      projBot: "bot en python que filtra ofertas de tecnología, viajes y videojuegos y las envía por discord.",
      projZuky: "panel personal de vida",
      projFantasy: "web instalable en el móvil para llevar las multas de una liga fantasy entre amigos.",
      projVideoT: "agente productor de vídeo",
      projVideo: "pipeline en python que idea, guioniza, pone voz y renderiza vídeos para varios canales de youtube automatizados.",
      projSiteT: "este portfolio",
      projSite: "web estática en html, css y javascript, en español e inglés.",
      code: "link",
      nowTitle: "ahora",
      now3t: "explorando",
      now3d: "ia en local, agentes, automatización de flujos de trabajo y desarrollo asistido por ia.",
      now2t: "estudiando",
      now2d: "dam, desarrollo de aplicaciones multiplataforma.",
      stackTitle: "stack",
      ai: "ia local",
      networks: "redes",
      findTitle: "dónde encontrarme",
      ghHint: "lo que voy publicando",
      newTab: "se abre en otra pestaña",
      setupTitle: "mi setup",
      setPc: "pc de sobremesa",
      setBoard: "placa",
      setUpgrade: "(pendiente de cambiar)",
      setLaptops: "portátiles",
      setMonitors: "monitores",
      setExternal: "externo",
      setKeyboards: "teclados",
      setGaming: "para jugar",
      setWork: "para trabajar y dam",
      setMice: "ratones y alfombrillas",
      setRed: "(rojo)",
      setHeadphones: "auriculares",
      setWhite: "(blanco y naranja)",
      contactTitle: "contacto",
      ctaPurpose: "para colaboraciones, trabajo o propuestas",
      ctaAction: "escribir",
      ctaButton: "escríbeme",
      missing: "esta página no existe.",
      backHome: "volver al inicio"
    },
    en: {
      title: "isma · @ismajrz",
      title404: "404 · isma",
      titlePickem: "pick'em · isma",
      nowPickT: "major pick'em",
      nowPickD: "my pgl major singapore predictions and how they're going.",
      description: "isma (@ismajrz). apps, bots and websites. studying dam.",
      skip: "skip to content",
      photoAlt: "avatar of isma",
      langLabel: "language",
      bio1: "apps, bots and websites.",
      bio2: "studying dam.",
      chip1: "2 roleplay servers built from scratch",
      chip2: "apps for mac and iphone",
      chip3: "sites for small businesses",
      workTitle: "what i've done",
      work1t: "roleplay servers",
      work1d: "roleplay servers for gta v and red dead redemption 2, plus several scripts in lua",
      work2t: "various apps for macos and ios",
      work2d: "development with xcode.",
      work3t: "websites for small businesses",
      work3d: "simple, straightforward pages.",
      work4t: "osint investigations",
      work4d: "from emails, phone numbers and usernames.",
      projectsTitle: "projects",
      private: "private",
      learning: "learning",
      projBot: "a python bot that filters offers in tech, travel and video games and sends them through discord.",
      projZuky: "personal life dashboard",
      projFantasy: "installable web app to keep track of the fines in a fantasy league among friends.",
      projVideoT: "video producer agent",
      projVideo: "python pipeline that comes up with ideas, writes scripts, adds voiceover and renders videos for several automated youtube channels.",
      projSiteT: "this portfolio",
      projSite: "static site in html, css and javascript, in spanish and english.",
      code: "link",
      nowTitle: "now",
      now3t: "exploring",
      now3d: "local ai, agents, workflow automation and ai-assisted development.",
      now2t: "studying",
      now2d: "dam, multiplatform application development.",
      stackTitle: "stack",
      ai: "local ai",
      networks: "networks",
      findTitle: "where to find me",
      ghHint: "what i publish",
      newTab: "opens in a new tab",
      setupTitle: "my setup",
      setPc: "desktop pc",
      setBoard: "board",
      setUpgrade: "(upgrade coming)",
      setLaptops: "laptops",
      setMonitors: "monitors",
      setExternal: "external",
      setKeyboards: "keyboards",
      setGaming: "for gaming",
      setWork: "for work and dam",
      setMice: "mice and mousepads",
      setRed: "(red)",
      setHeadphones: "headphones",
      setWhite: "(white and orange)",
      contactTitle: "contact",
      ctaPurpose: "for collaborations, work or proposals",
      ctaAction: "write",
      ctaButton: "write me",
      missing: "this page doesn't exist.",
      backHome: "back home"
    }
  };

  var KEY = "isma-lang";

  function stored() {
    try {
      return localStorage.getItem(KEY) === "en" ? "en" : "es";
    } catch (e) {
      return "es";
    }
  }

  function apply(lang) {
    var dict = STR[lang] || STR.es;
    var page = document.body.getAttribute("data-page");
    document.documentElement.lang = lang;
    document.title = page === "404" ? dict.title404 : page === "pickem" ? dict.titlePickem : dict.title;

    var desc = document.querySelector('meta[name="description"]');
    if (desc && page !== "pickem") desc.setAttribute("content", page === "404" ? dict.missing : dict.description);

    document.querySelectorAll("[data-i18n]").forEach(function (el) {
      var value = dict[el.getAttribute("data-i18n")];
      if (value != null) el.textContent = value;
    });

    document.querySelectorAll("[data-i18n-alt]").forEach(function (el) {
      var value = dict[el.getAttribute("data-i18n-alt")];
      if (value != null) el.alt = value;
    });

    document.querySelectorAll("[data-i18n-aria]").forEach(function (el) {
      var value = dict[el.getAttribute("data-i18n-aria")];
      if (value != null) el.setAttribute("aria-label", value);
    });

    document.querySelectorAll("[data-set-lang]").forEach(function (btn) {
      btn.setAttribute("aria-pressed", btn.getAttribute("data-set-lang") === lang ? "true" : "false");
    });

    try {
      localStorage.setItem(KEY, lang);
    } catch (e) {}
  }

  document.querySelectorAll("[data-set-lang]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      apply(btn.getAttribute("data-set-lang"));
    });
  });

  apply(stored());
})();
