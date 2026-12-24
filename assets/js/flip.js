/*
 * Page turning on phones.
 *
 * On a phone held upright, the front page is split into newspaper pages.
 * A swipe from right to left, or the bar at the bottom, folds the sheet over
 * and uncovers the next page. Links between the front page and the blog turn
 * the same way in browsers that support cross-document view transitions.
 *
 * This file loads in <head> without defer, so that hidden pages never flash
 * and the pagereveal listener is in place before the first paint.
 */
(function () {
  "use strict";

  var root = document.documentElement;
  var phone = window.matchMedia("(max-width: 48rem) and (orientation: portrait) and (pointer: coarse)");
  var still = window.matchMedia("(prefers-reduced-motion: reduce)");
  var DURATION = 650;

  /* ---- The fold --------------------------------------------------------- */

  // The part of the sheet still lying flat, for a turn that is `p` done (0 to 1).
  // The fold leans, because a hand pulls the bottom corner first.
  function fold(p) {
    var w = window.innerWidth, h = window.innerHeight;
    var lean = 0.16 * w * Math.sin(Math.PI * p);
    var x = w * (1 - p);
    return { w: w, h: h, top: x + lean, bottom: x - lean };
  }

  function flatClip(f) {
    return "polygon(-1px 0, " + f.top + "px 0, " + f.bottom + "px " + f.h + "px, -1px " + f.h + "px)";
  }

  function element(name) {
    var el = document.createElement("div");
    el.className = name;
    el.setAttribute("aria-hidden", "true");
    return el;
  }

  function drawFold(flap, shade, p) {
    var f = fold(p);
    var dx = f.bottom - f.top;
    var length = Math.sqrt(dx * dx + f.h * f.h);
    var ux = dx / length, uy = f.h / length;
    // Reflection across the fold line: the underside of the sheet.
    var a = 2 * ux * ux - 1, b = 2 * ux * uy, d = 2 * uy * uy - 1;
    var e = f.top - a * f.top, g = -b * f.top;
    flap.style.transform = "matrix(" + [a, b, b, d, e, g].join(",") + ")";
    flap.style.clipPath = "polygon(" + f.top + "px 0, " + (f.w + 1) + "px 0, " + (f.w + 1) + "px " + f.h + "px, " + f.bottom + "px " + f.h + "px)";
    flap.style.setProperty("--fold", (f.top + f.bottom) / 2 + "px");
    flap.style.setProperty("--lean", 90 + Math.atan2(-dx, f.h) * 180 / Math.PI + "deg");
    shade.style.transform = "translateX(" + f.top + "px) rotate(" + Math.atan2(-dx, f.h) + "rad)";
    shade.style.opacity = Math.min(1, 6 * p, 6 * (1 - p));
    return f;
  }

  function ease(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }

  function run(from, to, draw, done) {
    var time = Math.max(180, DURATION * Math.abs(to - from));
    var start = null;
    requestAnimationFrame(function frame(now) {
      if (start === null) start = now;
      var t = Math.min(1, (now - start) / time);
      draw(from + (to - from) * ease(t));
      if (t < 1) requestAnimationFrame(frame); else done();
    });
  }

  /* ---- Between documents ------------------------------------------------ */

  window.addEventListener("pagereveal", function (event) {
    var transition = event.viewTransition;
    if (!transition) return;
    if (!phone.matches || still.matches) { transition.skipTransition(); return; }

    var activation = window.navigation && navigation.activation;
    var back = !!(activation && activation.from && activation.navigationType === "traverse" &&
      activation.entry.index < activation.from.index);
    var flap = element("flap"), shade = element("shade");
    flap.style.viewTransitionName = "flap";
    shade.style.viewTransitionName = "shade";
    root.append(shade, flap);
    root.classList.toggle("turning-back", back);
    drawFold(flap, shade, back ? 1 : 0);

    transition.ready.then(function () {
      var frames = [];
      for (var i = 0; i <= 30; i++) {
        var p = i / 30;
        frames.push({ clipPath: flatClip(fold(p)) });
      }
      // Paused, and moved by the same clock as the fold, so the two never drift apart.
      var clip = root.animate(frames, {
        duration: 1000,
        fill: "both",
        pseudoElement: back ? "::view-transition-new(root)" : "::view-transition-old(root)"
      });
      clip.pause();
      function draw(p) {
        clip.currentTime = 1000 * p;
        drawFold(flap, shade, p);
      }
      draw(back ? 1 : 0);
      run(back ? 1 : 0, back ? 0 : 1, draw, function () { transition.skipTransition(); });
    }).catch(function () {});
    transition.finished.finally(function () {
      flap.remove();
      shade.remove();
      root.classList.remove("turning-back");
    });
  });

  /* ---- The front page as a paper ---------------------------------------- */

  if (phone.matches) root.classList.add("paged");
  document.addEventListener("DOMContentLoaded", function () {
    var bar = document.getElementById("folio");
    if (!bar) { root.classList.remove("paged"); return; }

    var picker = bar.querySelector("select");
    var buttons = bar.querySelectorAll("button");
    var pages = Array.prototype.map.call(picker.options, function (option) {
      return { id: option.value, parts: document.querySelectorAll('[data-page~="' + option.value + '"]') };
    });
    var current = indexOf(location.hash);
    var turn = null;

    function indexOf(hash) {
      var i = pages.findIndex(function (page) { return "#" + page.id === hash; });
      return i < 0 ? 0 : i;
    }

    function open(index) {
      pages.forEach(function (page, i) {
        page.parts.forEach(function (part) { part.classList.toggle("is-open", i === index); });
      });
    }

    function scroll(y) { window.scrollTo({ top: y, behavior: "instant" }); }

    function label() {
      picker.selectedIndex = current;
      buttons[0].disabled = current === 0;
      buttons[1].disabled = current === pages.length - 1;
    }

    // A copy of a page, pinned over the real one so that it can be folded.
    function sheetOf(index, offset) {
      var sheet = element("sheet");
      var inner = document.createElement("div");
      pages[index].parts.forEach(function (part) {
        var copy = part.cloneNode(true);
        copy.classList.add("is-open");
        var typed = part.querySelectorAll("input, textarea");
        copy.querySelectorAll("input, textarea").forEach(function (field, i) { field.value = typed[i].value; });
        inner.appendChild(copy);
      });
      inner.querySelectorAll("[id]").forEach(function (el) { el.removeAttribute("id"); });
      inner.style.transform = "translateY(" + -offset + "px)";
      sheet.inert = true;
      sheet.appendChild(inner);
      return sheet;
    }

    function begin(to) {
      var forward = to > current;
      turn = { from: current, to: to, forward: forward, y: window.scrollY, p: forward ? 0 : 1 };
      turn.sheet = sheetOf(forward ? current : to, forward ? turn.y : 0);
      turn.flap = element("flap");
      turn.shade = element("shade");
      draw(turn.p);
      document.body.append(turn.sheet, turn.shade, turn.flap);
      if (forward) { open(to); scroll(0); }
    }

    function draw(p) {
      turn.p = p;
      turn.sheet.style.clipPath = flatClip(drawFold(turn.flap, turn.shade, p));
    }

    function end(completed) {
      var target = completed === turn.forward ? 1 : 0;
      turn.settling = true;
      run(turn.p, target, draw, function () {
        var t = turn;
        if (completed) {
          current = t.to;
          if (!t.forward) { open(current); scroll(0); }
        } else if (t.forward) {
          open(t.from);
          scroll(t.y);
        }
        t.sheet.remove();
        t.flap.remove();
        t.shade.remove();
        turn = null;
        if (completed) finish(t.push);
      });
    }

    function finish(push) {
      label();
      var url = current ? "#" + pages[current].id : location.pathname;
      if (push !== null) history[push ? "pushState" : "replaceState"](null, "", url);
    }

    // push: true adds a history entry, false replaces it, null leaves it alone.
    function goTo(index, push) {
      if (turn || index === current || !pages[index]) return;
      if (still.matches) {
        current = index;
        open(index);
        scroll(0);
        finish(push);
        return;
      }
      begin(index);
      turn.push = push;
      end(true);
    }

    function setMode() {
      root.classList.toggle("paged", phone.matches);
      if (phone.matches) { open(current); label(); }
    }
    setMode();
    phone.addEventListener("change", setMode);

    buttons[0].addEventListener("click", function () { goTo(current - 1, false); });
    buttons[1].addEventListener("click", function () { goTo(current + 1, false); });
    picker.addEventListener("change", function () {
      var index = picker.selectedIndex;
      label();
      goTo(index, true);
    });
    window.addEventListener("popstate", function () {
      if (phone.matches) goTo(indexOf(location.hash), null);
    });
    document.addEventListener("click", function (event) {
      var link = event.target.closest("a[href]");
      if (!link || !phone.matches || link.origin !== location.origin || link.pathname !== location.pathname) return;
      if (link.classList.contains("skip")) return;
      event.preventDefault();
      goTo(indexOf(link.hash), true);
    });

    /* Swiping */

    var touch = null;
    document.addEventListener("touchstart", function (event) {
      touch = null;
      var t = event.touches[0];
      var zoomed = window.visualViewport && visualViewport.scale > 1.01;
      // Leave the screen edges to the browser's own back gesture.
      if (!phone.matches || turn || zoomed || event.touches.length > 1) return;
      if (t.clientX < 20 || t.clientX > window.innerWidth - 8) return;
      if (event.target.closest(".letter, .folio")) return;
      touch = { x: t.clientX, y: t.clientY, lastX: t.clientX, lastTime: event.timeStamp, speed: 0, active: false };
    }, { passive: true });

    document.addEventListener("touchmove", function (event) {
      if (!touch) return;
      if (event.touches.length > 1) { release(false); return; }
      var t = event.touches[0];
      var dx = t.clientX - touch.x, dy = t.clientY - touch.y;
      if (!touch.active) {
        if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
        var to = current + (dx < 0 ? 1 : -1);
        if (Math.abs(dx) < 1.3 * Math.abs(dy) || !pages[to]) { touch = null; return; }
        touch.active = true;
        touch.x = t.clientX;
        dx = 0;
        if (!still.matches) begin(to); else touch.to = to;
      }
      if (event.cancelable) event.preventDefault();
      var elapsed = event.timeStamp - touch.lastTime;
      if (elapsed > 0) touch.speed = (t.clientX - touch.lastX) / elapsed;
      touch.lastX = t.clientX;
      touch.lastTime = event.timeStamp;
      if (!turn) return;
      // The sheet follows the finger. A full turn takes about three quarters of the screen.
      var moved = Math.max(0, Math.min(1, (turn.forward ? -dx : dx) / (0.75 * window.innerWidth)));
      draw(turn.forward ? moved : 1 - moved);
    }, { passive: false });

    function release(allowed) {
      var t = touch;
      touch = null;
      if (!t || !t.active) return;
      if (!turn) {
        if (allowed) goTo(t.to, false);
        return;
      }
      var moved = turn.forward ? turn.p : 1 - turn.p;
      var speed = turn.forward ? -t.speed : t.speed;
      turn.push = false;
      end(allowed && speed > -0.2 && (moved > 0.35 || speed > 0.35));
    }
    document.addEventListener("touchend", function () { release(true); });
    document.addEventListener("touchcancel", function () { release(false); });
  });
})();
