(function () {
  var root = document.documentElement;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var toggle = document.getElementById("themeToggle");
  toggle.addEventListener("click", function () {
    var next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
    root.setAttribute("data-theme", next);
    try {
      localStorage.setItem("theme", next);
    } catch (e) {}
  });

  document.getElementById("year").textContent = new Date().getFullYear();

  var nav = document.getElementById("nav");
  var links = Array.prototype.slice.call(document.querySelectorAll(".nav-links a"));
  var sections = links.map(function (a) {
    return document.querySelector(a.getAttribute("href"));
  });

  var statement = document.getElementById("statement");
  var words = [];
  if (statement) {
    var text = statement.textContent.trim().split(/\s+/);
    statement.textContent = "";
    text.forEach(function (word, i) {
      var span = document.createElement("span");
      span.className = "w";
      span.textContent = word;
      statement.appendChild(span);
      if (i < text.length - 1) statement.appendChild(document.createTextNode(" "));
      words.push(span);
    });
  }

  var parallaxItems = Array.prototype.slice.call(document.querySelectorAll("[data-speed]"));
  var hero = document.querySelector(".hero");
  var ticking = false;

  function update() {
    ticking = false;
    var y = window.scrollY;
    var vh = window.innerHeight;

    nav.classList.toggle("scrolled", y > 8);

    if (!reduce && y < vh * 1.5) {
      parallaxItems.forEach(function (el) {
        var speed = parseFloat(el.getAttribute("data-speed"));
        el.style.transform = "translate3d(0," + (y * speed).toFixed(1) + "px,0)";
      });
      hero.style.setProperty("--p", Math.min(y / vh, 1));
    }

    if (words.length) {
      var rect = statement.getBoundingClientRect();
      var start = vh * 0.85;
      var end = vh * 0.35;
      var progress = (start - rect.top) / (start - end + rect.height * 0.6);
      progress = Math.max(0, Math.min(1, progress));
      var count = Math.round(progress * words.length);
      for (var i = 0; i < words.length; i++) {
        words[i].classList.toggle("on", i < count);
      }
    }

    var current = -1;
    sections.forEach(function (s, i) {
      if (s && s.getBoundingClientRect().top <= vh * 0.4) current = i;
    });
    links.forEach(function (a, i) {
      a.classList.toggle("active", i === current);
    });
  }

  function onScroll() {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(update);
    }
  }

  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  update();

  var revealEls = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && !reduce) {
    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("in");
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.15, rootMargin: "0px 0px -8% 0px" }
    );
    revealEls.forEach(function (el) {
      io.observe(el);
    });
  } else {
    revealEls.forEach(function (el) {
      el.classList.add("in");
    });
  }

  var panel = document.getElementById("flablyPanel");
  var icon = document.getElementById("flablyIcon");
  var shownAt = Date.now();
  var minDelay = 700;

  function finishSkeleton() {
    var wait = Math.max(0, minDelay - (Date.now() - shownAt));
    setTimeout(function () {
      panel.classList.remove("skeleton");
    }, wait);
  }

  if (icon.complete && icon.naturalWidth > 0) {
    finishSkeleton();
  } else {
    icon.addEventListener("load", finishSkeleton);
    icon.addEventListener("error", finishSkeleton);
  }

  if (!reduce) {
    window.addEventListener(
      "scroll",
      function () {
        var r = panel.getBoundingClientRect();
        var vh = window.innerHeight;
        if (r.bottom < 0 || r.top > vh) return;
        var p = (r.top + r.height / 2 - vh / 2) / vh;
        icon.style.setProperty("--py", (p * -40).toFixed(1) + "px");
      },
      { passive: true }
    );
  }
})();

(function () {
  var space = document.getElementById("space");
  if (!space) return;
  var inner = document.querySelector(".hero-inner");
  var starBox = document.getElementById("stars");
  var rings = Array.prototype.slice.call(space.querySelectorAll("[data-ring]"));
  var bodies = Array.prototype.slice.call(space.querySelectorAll("[data-orbit]"));
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var TWO_PI = Math.PI * 2;
  var geom = [];
  var t = 0;
  var last = 0;
  var paused = false;

  function buildStars() {
    var count = space.clientWidth < 720 ? 38 : 80;
    var frag = document.createDocumentFragment();
    for (var i = 0; i < count; i++) {
      var s = document.createElement("span");
      var size = Math.random() < 0.8 ? 1 : 2;
      s.className = "star";
      s.style.left = (Math.random() * 100).toFixed(2) + "%";
      s.style.top = (Math.random() * 100).toFixed(2) + "%";
      s.style.width = size + "px";
      s.style.height = size + "px";
      s.style.setProperty("--o", (0.25 + Math.random() * 0.55).toFixed(2));
      if (!reduceMotion && Math.random() < 0.35) {
        s.style.animation = "twinkle " + (3 + Math.random() * 5).toFixed(1) + "s ease-in-out " + (-Math.random() * 8).toFixed(1) + "s infinite alternate";
      }
      frag.appendChild(s);
    }
    starBox.appendChild(frag);
  }

  function layout() {
    var W = space.clientWidth;
    var H = space.clientHeight;
    var iw = inner.offsetWidth;
    var ih = inner.offsetHeight;
    var pill = W < 560 ? 52 : 70;
    var rx = Math.max(110, Math.min(iw * 0.56, W / 2 - pill - 8));
    var maxRy = Math.max(120, H / 2 - 100);
    var ry = Math.min(maxRy, Math.max(ih * 1.08, rx * 0.9));
    geom = rings.map(function (r) {
      var s = parseFloat(r.getAttribute("data-scale"));
      r.style.width = (rx * s * 2).toFixed(1) + "px";
      r.style.height = (ry * s * 2).toFixed(1) + "px";
      return { rx: rx * s, ry: ry * s, period: parseFloat(r.getAttribute("data-period")) };
    });
    render();
  }

  function render() {
    bodies.forEach(function (el) {
      var g = geom[parseInt(el.getAttribute("data-orbit"), 10)];
      if (!g) return;
      var dir = parseFloat(el.getAttribute("data-dir") || "1");
      var phase = parseFloat(el.getAttribute("data-phase") || "0");
      var th = (phase + (dir * t) / g.period) * TWO_PI;
      var x = g.rx * Math.sin(th);
      var y = -g.ry * Math.cos(th);
      el.style.transform = "translate(calc(-50% + " + x.toFixed(1) + "px), calc(-50% + " + y.toFixed(1) + "px))";
    });
  }

  function tick(now) {
    if (!last) last = now;
    var dt = Math.min((now - last) / 1000, 0.1);
    last = now;
    if (!paused) {
      t += dt;
      render();
    }
    requestAnimationFrame(tick);
  }

  bodies.forEach(function (el) {
    if (el.tagName !== "A") return;
    el.addEventListener("pointerenter", function () { paused = true; });
    el.addEventListener("pointerleave", function () { paused = false; });
    el.addEventListener("focus", function () { paused = true; });
    el.addEventListener("blur", function () { paused = false; });
  });

  buildStars();
  layout();

  if ("ResizeObserver" in window) {
    var ro = new ResizeObserver(layout);
    ro.observe(space);
    ro.observe(inner);
  } else {
    window.addEventListener("resize", layout);
  }

  if (!reduceMotion) requestAnimationFrame(tick);
})();

(function () {
  var brand = document.querySelector(".brand");
  if (!brand) return;
  brand.addEventListener("click", function (e) {
    if (brand.pathname !== window.location.pathname) return;
    e.preventDefault();
    var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
    if (window.location.hash) {
      history.replaceState(null, "", window.location.pathname + window.location.search);
    }
  });
})();