/* =============================================================
   Full-screen viewer for gallery images
   - click an artwork: it opens full screen
   - if the work has extra views (<a class="view" href="..."> inside its
     <figure>), ‹ › and the arrow keys go through those views first,
     then on to the next work
   - works whose link goes to a page (e.g. project-example.html)
     simply open that page
   - Esc, the × button, or clicking the empty space: close
   ============================================================= */

(function () {
  var isImage = /\.(jpe?g|png|webp|gif|avif)$/i;
  var slides = [];   // every image, in order: { src, alt, caption, n, of }
  var starts = [];   // first slide of each work

  Array.prototype.forEach.call(document.querySelectorAll(".gallery figure"), function (fig) {
    var main = fig.querySelector("a:not(.view)");
    if (!main || !isImage.test(main.getAttribute("href"))) return;   // a page link: leave it alone

    var srcs = [main.getAttribute("href")];
    Array.prototype.forEach.call(fig.querySelectorAll("a.view"), function (v) {
      srcs.push(v.getAttribute("href"));
    });

    var thumb = main.querySelector("img");
    var cap = fig.querySelector("figcaption");
    var first = slides.length;

    srcs.forEach(function (src, i) {
      slides.push({
        src: src,
        alt: thumb ? thumb.alt : "",
        caption: cap ? cap.innerHTML : "",
        n: i + 1,
        of: srcs.length
      });
    });

    // a visible second image (pair): clicking it opens the viewer at that image
    Array.prototype.forEach.call(fig.querySelectorAll("a.view"), function (v, i) {
      v.addEventListener("click", function (e) {
        e.preventDefault();
        open(first + i + 1);
      });
    });

    // small note under the thumbnail, e.g. "3 views" (not for pairs)
    if (srcs.length > 1 && cap && !fig.classList.contains("pair") && !cap.querySelector(".views-note")) {
      var note = document.createElement("span");
      note.className = "views-note";
      note.textContent = srcs.length + " views";
      cap.appendChild(note);
    }

    main.addEventListener("click", function (e) {
      e.preventDefault();
      open(first);
    });
    starts.push(first);
  });

  if (!slides.length) return;

  var box = document.createElement("div");
  box.className = "lightbox";
  box.innerHTML =
    '<button class="lb-close" aria-label="Close">×</button>' +
    '<button class="lb-prev" aria-label="Previous">‹</button>' +
    '<div class="lb-stage"><img alt=""></div>' +
    '<button class="lb-next" aria-label="Next">›</button>' +
    '<div class="lb-caption"></div>';
  document.body.appendChild(box);

  var stage = box.querySelector(".lb-stage");
  var img = box.querySelector("img");
  var caption = box.querySelector(".lb-caption");
  var current = 0;

  function show(i) {
    current = (i + slides.length) % slides.length;
    var s = slides[current];
    img.src = s.src;
    img.alt = s.alt;
    caption.innerHTML = s.caption.replace(/<span class="views-note">.*?<\/span>/, "") +
      (s.of > 1 ? '<span class="lb-count">' + s.n + " / " + s.of + "</span>" : "");
  }

  function open(i) {
    show(i);
    box.classList.add("open");
    document.body.style.overflow = "hidden";
  }

  function close() {
    box.classList.remove("open");
    document.body.style.overflow = "";
  }

  box.querySelector(".lb-close").addEventListener("click", close);
  box.querySelector(".lb-prev").addEventListener("click", function (e) { e.stopPropagation(); show(current - 1); });
  box.querySelector(".lb-next").addEventListener("click", function (e) { e.stopPropagation(); show(current + 1); });
  stage.addEventListener("click", function (e) { if (e.target === stage) close(); });

  document.addEventListener("keydown", function (e) {
    if (!box.classList.contains("open")) return;
    if (e.key === "Escape") close();
    if (e.key === "ArrowLeft") show(current - 1);
    if (e.key === "ArrowRight") show(current + 1);
  });
})();
