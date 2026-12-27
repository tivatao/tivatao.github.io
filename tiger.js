/* =============================================================
   Tiger walk + falling dots
   - swaps the tiger's walking frames (from tiger-frames.js)
   - drops round dots from behind the tiger at irregular moments;
     they fall with gravity, bounce a few times on the dot row under
     the tail, come to rest, and after a few seconds simply vanish.
   Settings you can change are in SETTINGS below.
   ============================================================= */

(function () {
  var SETTINGS = {
    stepMs: 130,          // time per walking frame (bigger = slower walk)
    minGapMs: 250,        // shortest wait between dots
    maxGapMs: 5000,       // longest wait between dots
    burstChance: 0.25,    // chance that a dot is followed quickly by another
    gravity: 1.7,         // pull downwards (in tiger-widths per second²)
    restMinMs: 2000,      // a landed dot stays at least this long...
    restMaxMs: 5000,      // ...and at most this long, then disappears at once
    maxDots: 18           // most dots on screen at once
  };

  var data = window.TIGER;
  var pre = document.querySelector(".tiger");
  var wrap = document.querySelector(".tiger-wrap");
  if (!data || !pre || !wrap) return;

  // Respect people who have "reduce motion" turned on: keep the still tiger.
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  /* ---------- walking ---------- */
  var frame = 0;
  setInterval(function () {
    frame = (frame + 1) % data.frames.length;
    pre.innerHTML = data.frames[frame];
  }, SETTINGS.stepMs);

  /* ---------- round, slightly wobbly dot shape ---------- */
  function blobPath() {
    var n = 14, ph = Math.random() * 6.28, amp = 0.035 + Math.random() * 0.025, pts = [];
    for (var i = 0; i < n; i++) {
      var a = (2 * Math.PI * i) / n;
      var r = 9.5 * (1 + amp * Math.sin(2 * a + ph) + 0.025 * Math.sin(3 * a + ph * 1.7));
      pts.push([12 + r * Math.cos(a), 12 + r * Math.sin(a)]);
    }
    var d = "M" + pts[0][0].toFixed(2) + "," + pts[0][1].toFixed(2);
    for (var j = 0; j < n; j++) {
      var p0 = pts[(j - 1 + n) % n], p1 = pts[j], p2 = pts[(j + 1) % n], p3 = pts[(j + 2) % n];
      d += " C" + (p1[0] + (p2[0] - p0[0]) / 6).toFixed(2) + "," + (p1[1] + (p2[1] - p0[1]) / 6).toFixed(2) +
           " " + (p2[0] - (p3[0] - p1[0]) / 6).toFixed(2) + "," + (p2[1] - (p3[1] - p1[1]) / 6).toFixed(2) +
           " " + p2[0].toFixed(2) + "," + p2[1].toFixed(2);
    }
    return d + "Z";
  }

  /* ---------- geometry ---------- */
  function geom() {
    var w = wrap.getBoundingClientRect();
    var p = pre.getBoundingClientRect();
    var link = document.querySelector(".dot svg");
    var size = link ? link.getBoundingClientRect().width : 22;
    var mobile = window.matchMedia("(hover: none), (max-width: 700px)").matches;
    var ground;
    if (!mobile && link) {
      var l = link.getBoundingClientRect();
      ground = l.top + l.height / 2 - w.top;          // same line as the menu dots
    } else {
      ground = p.bottom - w.top + 6 + size / 2;        // just under the paws on phones
    }
    return {
      tw: p.width,
      bx: p.left - w.left + data.meta.buttX * p.width,
      by: p.top - w.top + data.meta.buttY * p.height,
      ground: ground,
      size: size
    };
  }

  /* ---------- falling dots ---------- */
  var dots = [];
  var layer = document.createElement("div");
  layer.className = "poop-layer";
  wrap.appendChild(layer);

  function spawn() {
    if (dots.length < SETTINGS.maxDots && !document.hidden) {
      var g = geom();
      var el = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      el.setAttribute("viewBox", "0 0 24 24");
      el.setAttribute("class", "poop");
      el.style.width = el.style.height = g.size + "px";
      var path = document.createElementNS("http://www.w3.org/2000/svg", "path");
      path.setAttribute("d", blobPath());
      el.appendChild(path);
      layer.appendChild(el);
      dots.push({
        el: el,
        x: g.bx, y: g.by,                                   // start at the tiger's rear
        vx: -(0.04 + Math.random() * 0.26) * g.tw,          // thrown backwards, random strength
        vy: (-0.32 + Math.random() * 0.36) * g.tw,          // up, level or slightly down
        rot: Math.random() * 360,
        spin: (Math.random() - 0.5) * 300,
        bounce: 0.3 + Math.random() * 0.25,                  // how springy this dot is
        age: 0, landed: false, rest: 0,
        restFor: (SETTINGS.restMinMs + Math.random() * (SETTINGS.restMaxMs - SETTINGS.restMinMs)) / 1000
      });
    }
    // irregular rhythm: mostly uneven pauses, sometimes a quick follow-up
    var wait = Math.random() < SETTINGS.burstChance
      ? 120 + Math.random() * 350
      : SETTINGS.minGapMs + Math.pow(Math.random(), 1.6) * (SETTINGS.maxGapMs - SETTINGS.minGapMs);
    setTimeout(spawn, wait);
  }

  var last = performance.now();
  function tick(now) {
    var dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    var g = geom();
    for (var i = dots.length - 1; i >= 0; i--) {
      var d = dots[i];
      d.age += dt;
      if (!d.landed) {
        d.vy += SETTINGS.gravity * g.tw * dt;
        d.x += d.vx * dt;
        d.y += d.vy * dt;
        d.rot += d.spin * dt;
        if (d.y >= g.ground) {
          d.y = g.ground;
          if (d.vy > 0.06 * g.tw) {                         // bounce, losing energy each time
            d.vy = -d.vy * d.bounce;
            d.vx *= 0.6;                                    // ground friction
            d.spin *= 0.5;
          } else {                                          // too little energy: settle
            d.vy = 0; d.vx = 0; d.spin = 0;
            d.landed = true;
          }
        }
      } else {
        d.rest += dt;                                       // lies still on the ground
      }
      var grow = Math.min(1, 0.35 + d.age * 5);             // squeezes out small, then full size
      d.el.style.transform = "translate(" + (d.x - g.size / 2) + "px," + (d.y - g.size / 2) + "px) rotate(" + d.rot + "deg) scale(" + grow + ")";
      if (d.landed && d.rest >= d.restFor) {                // gone at once, no fade
        d.el.remove();
        dots.splice(i, 1);
      }
    }
    requestAnimationFrame(tick);
  }

  setTimeout(spawn, 700);
  requestAnimationFrame(tick);
})();
