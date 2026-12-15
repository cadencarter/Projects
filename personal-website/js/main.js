/* Builds the page from window.SITE (js/content.js) and wires up the
   interactive bits: theme toggle, mobile menu, attachment tabs, typing
   effect, scroll reveal and active-section highlighting.
   You shouldn't need to edit this file to change content. */

(function () {
  "use strict";

  var S = window.SITE;
  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  var reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ------------------------------------------------------------ helpers */
  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  function isTodo(s) { return /^\s*TODO/.test(String(s || "")); }
  // Escapes text, turns `code` into <code>, and outlines TODO placeholders.
  function fmt(s) {
    if (isTodo(s)) return '<span class="todo" title="Placeholder: edit js/content.js">' + esc(s) + "</span>";
    return esc(s).replace(/`([^`]+)`/g, "<code>$1</code>");
  }
  function chips(list, cls) {
    if (!list || !list.length) return "";
    return '<ul class="chips ' + (cls || "") + '">' + list.map(function (t) {
      return "<li>" + fmt(t) + "</li>";
    }).join("") + "</ul>";
  }
  function bullets(list) {
    if (!list || !list.length) return "";
    return '<ul class="bullets">' + list.map(function (t) { return "<li>" + fmt(t) + "</li>"; }).join("") + "</ul>";
  }
  // <picture> with a .webp source and .jpg fallback, from a path without extension.
  function picture(base, alt, cls) {
    return '<picture class="' + (cls || "") + '">' +
      '<source srcset="' + esc(base) + '.webp" type="image/webp">' +
      '<img src="' + esc(base) + '.jpg" alt="' + esc(alt) + '" loading="lazy" decoding="async">' +
      "</picture>";
  }
  function secHead(num, id, label, note) {
    return '<header class="sec-head reveal">' +
      '<span class="sec-num">' + num + "</span>" +
      '<h2 id="' + id + '-h">' + label + '<span class="sec-paren">()</span></h2>' +
      '<span class="sec-line" aria-hidden="true"></span>' +
      (note ? '<span class="sec-note">' + note + "</span>" : "") +
      "</header>";
  }

  var ICONS = {
    chip: '<rect x="6" y="6" width="12" height="12" rx="2"/><path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4"/><rect x="9.5" y="9.5" width="5" height="5" rx=".5"/>',
    scope: '<rect x="2.5" y="4" width="19" height="14" rx="2"/><path d="M5 13l2.5-4 2.5 6 2.5-8 2.5 6 2-3h2"/><path d="M8 21h8"/>',
    bolt: '<path d="M13 2L4.5 13.5H11L10 22l8.5-11.5H12z"/>',
    code: '<path d="M8 7l-5 5 5 5M16 7l5 5-5 5M13.5 4l-3 16"/>',
    bus: '<path d="M3 7h18M3 12h18M3 17h18"/><circle cx="7" cy="7" r="1.6"/><circle cx="14" cy="12" r="1.6"/><circle cx="10" cy="17" r="1.6"/>',
    tool: '<path d="M14.5 6.5a4 4 0 0 0 5 5L12 19a2.1 2.1 0 0 1-3-3l7.5-7.5a4 4 0 0 0-2-2z"/><path d="M14.5 6.5l3-3"/>',
    os: '<rect x="2.5" y="3.5" width="19" height="13" rx="2"/><path d="M8 20.5h8M12 16.5v4M6 8l2.5 2L6 12M11 12h4"/>',
    pin: '<path d="M12 22s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12z"/><circle cx="12" cy="10" r="2.5"/>',
    mail: '<rect x="2.5" y="5" width="19" height="14" rx="2"/><path d="M3 6.5l9 6.5 9-6.5"/>',
    github: '<path d="M9 19c-4.5 1.4-4.5-2.2-6.3-2.7M15 21.5v-3.4a3 3 0 0 0-.8-2.3c2.8-.3 5.8-1.4 5.8-6.3a4.9 4.9 0 0 0-1.3-3.4 4.6 4.6 0 0 0-.1-3.4s-1.1-.3-3.5 1.3a12 12 0 0 0-6.2 0C6.5 2.4 5.4 2.7 5.4 2.7a4.6 4.6 0 0 0-.1 3.4A4.9 4.9 0 0 0 4 9.5c0 4.9 3 6 5.8 6.3a3 3 0 0 0-.8 2.3v3.4"/>',
    linkedin: '<rect x="2.5" y="2.5" width="19" height="19" rx="3"/><path d="M7.5 10.5v6M7.5 7.5v.01M11.5 16.5v-6M11.5 13a2.5 2.5 0 0 1 5 0v3.5"/>',
    link: '<path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1 1"/><path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1-1"/>',
    download: '<path d="M12 3v12M7 10l5 5 5-5M4 20h16"/>',
    external: '<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
    copy: '<rect x="8.5" y="8.5" width="12" height="12" rx="2"/><path d="M15.5 8.5V5a1.5 1.5 0 0 0-1.5-1.5H5A1.5 1.5 0 0 0 3.5 5v9A1.5 1.5 0 0 0 5 15.5h3.5"/>',
    badge: '<circle cx="12" cy="9" r="6"/><path d="M8.5 13.9L7 22l5-3 5 3-1.5-8.1"/><path d="M9.5 9l1.8 1.8L14.8 7.5"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    cap: '<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c0 1.5 2.7 3 6 3s6-1.5 6-3v-5M22 9v6"/>',
    layers: '<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 12.5l9 5 9-5M3 16.5l9 5 9-5"/>',
    brain: '<path d="M9 4.5A2.5 2.5 0 0 0 6.5 7 3 3 0 0 0 4 10a3 3 0 0 0 1 2.2A3 3 0 0 0 6.5 17a2.5 2.5 0 0 0 5 .5V5A2.5 2.5 0 0 0 9 4.5zM15 4.5A2.5 2.5 0 0 1 17.5 7 3 3 0 0 1 20 10a3 3 0 0 1-1 2.2 3 3 0 0 1-1.5 4.8 2.5 2.5 0 0 1-5 .5"/><path d="M8 10h1.5M14.5 10H16M8.5 14H10M14 14h1.5"/>',
    camera: '<path d="M4 7h3l2-3h6l2 3h3a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1z"/><circle cx="12" cy="13" r="4"/>',
  };
  function icon(name, cls) {
    return '<svg class="ic ' + (cls || "") + '" viewBox="0 0 24 24" aria-hidden="true">' + (ICONS[name] || ICONS.link) + "</svg>";
  }

  /* --------------------------------------------------------------- hero */
  function renderHero() {
    $("#top").innerHTML =
      '<div class="wrap hero__inner">' +
        '<div class="hero__text">' +
          '<p class="hero__prompt mono reveal"><span class="c-green">caden@cadencarter.me</span><span class="c-dim">:</span><span class="c-blue">~</span><span class="c-dim">$</span> whoami</p>' +
          '<h1 class="hero__name reveal">' + esc(S.name) + "</h1>" +
          '<p class="hero__title mono reveal"><span class="c-purple">' + esc(S.title) + '</span> <span class="c-dim">//</span> I build <span class="typed c-cyan" id="typed">' + esc(S.focus[0]) + '</span><span class="caret" aria-hidden="true"></span></p>' +
          '<p class="hero__intro reveal">' + fmt(S.intro) + "</p>" +
          '<div class="hero__cta reveal">' +
            '<a class="btn btn--primary" href="#projects">View projects ' + icon("arrow") + "</a>" +
            '<a class="btn" href="#resume">' + icon("download") + " Resume</a>" +
            '<a class="btn btn--ghost" href="#contact">Contact</a>' +
          "</div>" +
          '<ul class="hero__meta mono reveal">' +
            "<li>" + icon("pin") + esc(S.location) + (S.relocation ? ' <span class="c-green">· ' + esc(S.relocation) + "</span>" : "") + "</li>" +
            (S.contact.links || []).filter(function (l) { return l.url; }).map(function (l) {
              return '<li><a href="' + esc(l.url) + '" target="_blank" rel="noopener">' + icon(l.icon) + esc(l.label) + "</a></li>";
            }).join("") +
          "</ul>" +
        "</div>" +
        '<div class="hero__side reveal">' +
          '<div class="window">' +
            '<div class="window__bar"><span class="dots"><i></i><i></i><i></i></span><span class="window__title mono">headshot.jpg</span></div>' +
            picture(S.headshot, "Portrait of " + S.name, "window__img") +
          "</div>" +
          '<dl class="stats">' + S.stats.map(function (s) {
            return '<div class="stat"><dt class="mono">' + esc(s.label) + "</dt><dd>" + esc(s.value) + "</dd></div>";
          }).join("") + "</dl>" +
        "</div>" +
      "</div>";
    // Above-the-fold photo should load right away.
    var img = $("#top img"); if (img) { img.loading = "eager"; img.fetchPriority = "high"; }
  }

  /* -------------------------------------------------------------- about */
  function renderAbout() {
    var a = S.about;
    $("#about").innerHTML = '<div class="wrap">' + secHead("01", "about", "about") +
      '<div class="about">' +
        '<div class="about__bio reveal">' +
          a.paragraphs.map(function (p) { return "<p>" + fmt(p) + "</p>"; }).join("") +
          '<p class="label mono">// off the clock</p>' + chips(a.hobbies, "chips--soft") +
        "</div>" +
        '<ul class="traits">' + a.traits.map(function (t) {
          return '<li class="card trait reveal">' + icon(t.icon, "trait__ic") +
            "<div><h3>" + esc(t.title) + "</h3><p>" + fmt(t.text) + "</p></div></li>";
        }).join("") + "</ul>" +
      "</div></div>";
  }

  /* ----------------------------------------------------------- projects */
  // Schematic-style diagram: the hub in the middle, one node per attachment.
  function diagram(atts) {
    var spots = [
      { x: 20, y: 18, trace: "M70 68 V128 H150" },
      { x: 280, y: 18, trace: "M330 68 V128 H250" },
      { x: 20, y: 232, trace: "M70 232 V172 H150" },
      { x: 280, y: 232, trace: "M330 232 V172 H250" },
    ];
    var nodes = atts.slice(0, 4).map(function (a, i) {
      var p = spots[i];
      var label = isTodo(a.short) ? "TBD" : a.short;
      return '<path class="trace" d="' + p.trace + '"/>' +
        '<path class="trace trace--flow" d="' + p.trace + '"/>' +
        '<g class="node" data-att="' + esc(a.id) + '" tabindex="0" role="button" aria-label="Show ' + esc(isTodo(a.name) ? "attachment " + (i + 1) : a.name) + '">' +
          '<rect x="' + p.x + '" y="' + p.y + '" width="100" height="50" rx="8"/>' +
          '<text x="' + (p.x + 50) + '" y="' + (p.y + 22) + '" class="node__idx">ATT 0' + (i + 1) + "</text>" +
          '<text x="' + (p.x + 50) + '" y="' + (p.y + 38) + '" class="node__name">' + esc(label) + "</text>" +
        "</g>";
    }).join("");
    return '<svg class="diagram" viewBox="0 0 400 300" role="img" aria-label="Diagram: the hub connected to four attachments">' +
      '<defs><pattern id="dots" width="12" height="12" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r="1" class="dotgrid"/></pattern></defs>' +
      '<rect width="400" height="300" fill="url(#dots)"/>' + nodes +
      '<g class="hub">' +
        '<rect x="150" y="112" width="100" height="76" rx="10"/>' +
        '<text x="200" y="140" class="hub__name">HUB</text>' +
        '<text x="200" y="157" class="hub__chip">' + esc(S.featured.hub.chip) + "</text>" +
        '<rect x="184" y="168" width="32" height="9" rx="4.5" class="hub__port"/>' +
        '<text x="200" y="200" class="hub__port-label">USB-C · Wi-Fi</text>' +
      "</g>" +
      [[150, 128], [250, 128], [150, 172], [250, 172]].map(function (c) {
        return '<circle class="via" cx="' + c[0] + '" cy="' + c[1] + '" r="3"/>';
      }).join("") +
      "</svg>";
  }

  // Each image is a path, or { src, alt } to describe it for screen readers.
  function gallery(a) {
    return '<div class="gallery">' + a.images.map(function (img, i) {
      var src = typeof img === "string" ? img : img.src;
      var alt = (typeof img === "string" ? "" : img.alt) || a.name + " photo " + (i + 1);
      return '<a href="' + esc(src) + '" target="_blank" rel="noopener" class="gallery__item">' +
        '<img src="' + esc(src) + '" alt="' + esc(alt) + '" loading="lazy" decoding="async"></a>';
    }).join("") + "</div>";
  }

  function renderProjects() {
    var f = S.featured;
    var links = (f.links || []).map(function (l) {
      if (!l.url) return isTodo(l.label) ? fmt(l.label) : "";
      return '<a class="btn btn--sm" href="' + esc(l.url) + '" target="_blank" rel="noopener">' + icon("external") + esc(l.label) + "</a>";
    }).join("");

    var tabs = f.attachments.map(function (a, i) {
      return '<button class="tab mono" role="tab" id="tab-' + esc(a.id) + '" aria-controls="panel-' + esc(a.id) + '" aria-selected="' + (i === 0) + '" tabindex="' + (i === 0 ? 0 : -1) + '" data-att="' + esc(a.id) + '">' +
        '<span class="tab__idx">0' + (i + 1) + "</span>" + (isTodo(a.short) ? "TBD" : esc(a.short)) + "</button>";
    }).join("");

    var panels = f.attachments.map(function (a, i) {
      var hasMedia = (a.images || []).length > 0;
      return '<div class="panel' + (hasMedia ? "" : " panel--text") + '" role="tabpanel" id="panel-' + esc(a.id) + '" aria-labelledby="tab-' + esc(a.id) + '"' + (i === 0 ? "" : " hidden") + ">" +
        '<div class="panel__text">' +
          "<h4>" + fmt(a.name) + "</h4>" +
          '<p class="panel__sum">' + fmt(a.summary) + "</p>" +
          (a.detect ? '<p class="panel__id mono"><span class="c-dim">link&nbsp;→</span> ' + fmt(a.detect) + "</p>" : "") +
          bullets(a.points) +
          (a.credit ? '<p class="credit"><span class="mono c-dim">// credit</span> ' + fmt(a.credit) + "</p>" : "") +
          chips(a.tech) +
        "</div>" +
        (hasMedia ? '<div class="panel__media">' + gallery(a) + "</div>" : "") +
      "</div>";
    }).join("");

    var more = (S.more || []).length ? '<div class="grid-3">' + S.more.map(projectCard).join("") + "</div>" : "";

    $("#projects").innerHTML = '<div class="wrap">' + secHead("02", "projects", "projects") +
      '<article class="feature card reveal">' +
        '<div class="feature__top">' +
          '<div class="feature__head">' +
            '<p class="eyebrow mono"><span class="pulse" aria-hidden="true"></span>featured · ' + esc(f.year) + (f.kind ? " · " + esc(f.kind) : "") + "</p>" +
            "<h3>" + esc(f.name) + "</h3>" +
            '<p class="feature__tag">' + fmt(f.tagline) + "</p>" +
            f.overview.map(function (p) { return "<p>" + fmt(p) + "</p>"; }).join("") +
            '<div class="role"><span class="label mono">// my role</span><p>' + fmt(f.role) + "</p></div>" +
            (links ? '<div class="feature__links">' + links + "</div>" : "") +
          "</div>" +
          '<figure class="feature__fig">' + diagram(f.attachments) +
            '<figcaption class="mono">click an attachment to inspect it</figcaption></figure>' +
        "</div>" +

        '<div class="hub-box">' +
          '<h4 class="mono"><span class="c-blue">' + icon("chip") + "</span> " + esc(f.hub.title) + ' <span class="c-dim">· ' + esc(f.hub.chip) + "</span></h4>" +
          bullets(f.hub.points) + chips(f.hub.tech) +
        "</div>" +

        '<div class="atts">' +
          '<div class="tabs" role="tablist" aria-label="Aerial Matrix attachments">' + tabs + "</div>" +
          panels +
        "</div>" +

        ((f.beyond || []).length ? '<div class="takeaways"><span class="label mono">// beyond the attachments</span>' + bullets(f.beyond) + "</div>" : "") +
        '<div class="takeaways"><span class="label mono">// what I took away</span>' + bullets(f.takeaways) + "</div>" +
      "</article>" +
      more +
      '<h3 class="sub-h mono reveal"><span class="c-dim">$</span> ls ./on-the-bench-next</h3>' +
      '<div class="grid-3">' + S.next.map(function (p) {
        return '<article class="card mini reveal"><div class="mini__top"><h4>' + esc(p.name) + '</h4><span class="status mono">' + esc(p.status) + "</span></div>" +
          "<p>" + fmt(p.text) + "</p>" + chips(p.tags, "chips--soft") + "</article>";
      }).join("") + "</div>" +
      "</div>";
  }

  function projectCard(p) {
    return '<article class="card mini reveal"><h4>' + esc(p.name) + "</h4><p>" + fmt(p.summary || p.text) + "</p>" + chips(p.tech) +
      (p.url ? '<a class="more-link mono" href="' + esc(p.url) + '" target="_blank" rel="noopener">view ' + icon("arrow") + "</a>" : "") + "</article>";
  }

  function wireTabs() {
    var tabs = $$(".tab");
    function select(id, focus) {
      tabs.forEach(function (t) {
        var on = t.dataset.att === id;
        t.setAttribute("aria-selected", on);
        t.tabIndex = on ? 0 : -1;
        if (on && focus) t.focus();
      });
      $$(".panel").forEach(function (p) { p.hidden = p.id !== "panel-" + id; });
      $$(".node").forEach(function (n) { n.classList.toggle("is-active", n.dataset.att === id); });
    }
    tabs.forEach(function (t, i) {
      t.addEventListener("click", function () { select(t.dataset.att); });
      t.addEventListener("keydown", function (e) {
        var k = e.key, n = tabs.length, j = null;
        if (k === "ArrowRight") j = (i + 1) % n;
        else if (k === "ArrowLeft") j = (i - 1 + n) % n;
        else if (k === "Home") j = 0;
        else if (k === "End") j = n - 1;
        if (j !== null) { e.preventDefault(); select(tabs[j].dataset.att, true); }
      });
    });
    $$(".node").forEach(function (n) {
      function go() {
        select(n.dataset.att);
        var box = $(".atts");
        if (box && box.getBoundingClientRect().top > innerHeight * 0.6) box.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
      }
      n.addEventListener("click", go);
      n.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); } });
    });
    if (tabs[0]) select(tabs[0].dataset.att);
  }

  /* --------------------------------------------------------- experience */
  function renderExperience() {
    $("#experience").innerHTML = '<div class="wrap">' + secHead("03", "experience", "experience") +
      '<ol class="timeline">' + S.experience.map(function (x) {
        return '<li class="tl reveal"><span class="tl__dot" aria-hidden="true"></span>' +
          '<div class="card tl__card">' +
            '<div class="tl__head"><div><h3>' + fmt(x.title) + '</h3><p class="tl__org">' + fmt(x.org) +
            (x.place ? ' <span class="c-dim">· ' + fmt(x.place) + "</span>" : "") + "</p></div>" +
            '<span class="tl__dates mono">' + fmt(x.dates) + "</span></div>" +
            bullets(x.points) + chips(x.tech) +
          "</div></li>";
      }).join("") + "</ol>" +
      ((S.earlier || []).length ?
        '<div class="earlier reveal"><span class="label mono">// earlier work</span><ul>' + S.earlier.map(function (x) {
          return "<li><span class=\"earlier__org\">" + fmt(x.org) + (x.place ? ' <span class="c-dim">· ' + fmt(x.place) + "</span>" : "") +
            '</span><span class="earlier__role">' + fmt(x.role) + '</span><span class="earlier__dates mono">' + fmt(x.dates) + "</span>" +
            ((x.points || []).length ? '<div class="earlier__pts">' + bullets(x.points) + "</div>" : "") + "</li>";
        }).join("") + "</ul></div>" : "") +
      "</div>";
  }

  /* ---------------------------------------------------------- education */
  function renderEducation() {
    $("#education").innerHTML = '<div class="wrap">' + secHead("04", "education", "education") +
      '<div class="edu">' + S.education.map(function (e) {
        var honors = (e.honors || []).length ? '<p class="label mono">// honors &amp; activities</p>' + bullets(e.honors) : "";
        var course = (e.coursework || []).length ? '<p class="label mono">// relevant coursework</p>' + chips(e.coursework, "chips--soft") : "";
        return '<article class="card edu__card reveal' + (e.photo ? " edu__card--photo" : "") + '">' +
          '<div class="edu__body">' +
            '<div class="edu__head">' + icon("cap", "edu__ic") +
              '<div><h3>' + esc(e.school) + '</h3><p class="edu__deg">' + fmt(e.degree) +
              (e.minor ? ' <span class="c-dim">·</span> ' + fmt(e.minor) : "") + "</p></div></div>" +
            '<dl class="edu__facts mono">' +
              "<div><dt>completed</dt><dd>" + fmt(e.dates) + "</dd></div>" +
              (e.gpa ? '<div><dt>gpa</dt><dd class="c-green">' + fmt(e.gpa) + "</dd></div>" : "") +
              (e.place ? "<div><dt>where</dt><dd>" + fmt(e.place) + "</dd></div>" : "") +
            "</dl>" + honors + course +
          "</div>" +
          (e.photo ? '<div class="edu__photo">' + picture(e.photo, e.photoAlt || "") + "</div>" : "") +
        "</article>";
      }).join("") + "</div>" +
      ((S.certifications || []).length ?
        '<div class="certs reveal"><span class="label mono">// certifications</span><ul>' + S.certifications.map(function (c) {
          return '<li class="cert' + (c.image ? " cert--img" : "") + '">' +
            (c.image ? '<a class="cert__img" href="' + esc(c.image) + '" target="_blank" rel="noopener" aria-label="Open the ' + esc(c.name) + ' certificate">' +
              '<img src="' + esc(c.image) + '" alt="' + esc(c.name) + ' certificate" loading="lazy" decoding="async"></a>' : "") +
            '<div class="cert__body">' + icon("badge") + "<div><h3>" + fmt(c.name) + "</h3>" +
              '<p class="mono c-dim">' + [c.detail, c.issuer, c.year].filter(Boolean).map(fmt).join(" · ") + "</p>" +
              (c.url ? '<p><a class="mono small" href="' + esc(c.url) + '" target="_blank" rel="noopener">verify ' + icon("external") + "</a></p>" : "") +
            "</div></div></li>";
        }).join("") + "</ul></div>" : "") +
      "</div>";
  }

  // A certificate image that isn't there yet shows a clear placeholder.
  function wireCertImages() {
    $$(".cert__img img").forEach(function (img) {
      img.addEventListener("error", function () {
        img.parentNode.innerHTML = '<div class="ph">' + icon("badge") + '<span class="mono">add ' + esc(img.getAttribute("src")) + "</span></div>";
      });
    });
  }

  /* ------------------------------------------------------------- skills */
  function renderSkills() {
    $("#skills").innerHTML = '<div class="wrap">' + secHead("05", "skills", "skills") +
      '<div class="skills">' + S.skills.map(function (g) {
        return '<section class="card skill reveal"><h3 class="mono">' + icon(g.icon, "skill__ic") + esc(g.group) + "</h3>" +
          (g.subgroups ? g.subgroups.map(function (sg) {
            return '<p class="skill__sub mono">// ' + esc(sg.label) + "</p>" +
              '<ol class="skill__list">' + sg.items.map(function (it) { return "<li>" + fmt(it) + "</li>"; }).join("") + "</ol>";
          }).join("") :
          '<ol class="skill__list">' + g.items.map(function (it, i) {
            return '<li style="--i:' + i + '">' + fmt(it) + "</li>";
          }).join("") + "</ol>") +
          ((g.learning || []).length ?
            '<p class="skill__learn-h mono"><span class="pulse" aria-hidden="true"></span>currently learning</p>' +
            '<ul class="skill__list skill__list--learning">' + g.learning.map(function (it) { return "<li>" + fmt(it) + "</li>"; }).join("") + "</ul>" : "") +
          "</section>";
      }).join("") + "</div></div>";
  }

  /* ------------------------------------------------------------- resume */
  function renderResume() {
    var r = S.resume;
    $("#resume").innerHTML = '<div class="wrap">' + secHead("06", "resume", "resume") +
      '<div class="card resume reveal">' +
        '<a class="resume__preview" id="resumePreview" href="' + esc(r.file) + '" target="_blank" rel="noopener" aria-label="Open resume PDF">' +
          (r.preview ? '<img src="' + esc(r.preview) + '" alt="Preview of the first page of the resume" loading="lazy" decoding="async">' :
            '<div class="ph">' + icon("download") + '<span class="mono">resume.pdf</span></div>') +
        "</a>" +
        '<div class="resume__text">' +
          "<h3>Resume</h3>" +
          "<p>A one-page summary of my education, experience, projects and skills.</p>" +
          '<p class="mono c-dim small">pdf · last updated ' + fmt(r.updated) + "</p>" +
          '<div class="resume__btns">' +
            '<a class="btn btn--primary" href="' + esc(r.file) + '" download>' + icon("download") + " Download PDF</a>" +
            '<a class="btn" href="' + esc(r.file) + '" target="_blank" rel="noopener">' + icon("external") + " Open in new tab</a>" +
          "</div>" +
        "</div>" +
      "</div></div>";

  }

  /* ------------------------------------------------------------ contact */
  function renderContact() {
    var c = S.contact;
    var emailTodo = isTodo(c.email);
    var links = c.links.map(function (l) {
      if (!l.url) return '<li><span class="todo">TODO: ' + esc(l.label) + " URL</span></li>";
      return '<li><a class="link-row" href="' + esc(l.url) + '" target="_blank" rel="noopener">' + icon(l.icon) +
        "<span>" + esc(l.label) + '</span><span class="mono c-dim">' + esc(l.url.replace(/^https?:\/\/(www\.)?/, "")) + "</span>" + icon("external", "ext") + "</a></li>";
    }).join("");
    $("#contact").innerHTML = '<div class="wrap">' + secHead("07", "contact", "contact") +
      '<div class="card contact reveal">' +
        '<div class="contact__main">' +
          '<h3>Let’s build something reliable.</h3>' +
          "<p>" + fmt(c.blurb) + "</p>" +
          '<div class="email">' +
            (emailTodo ? fmt(c.email) :
              '<a class="btn btn--primary btn--lg" href="mailto:' + esc(c.email) + '">' + icon("mail") + esc(c.email) + "</a>" +
              '<button class="icon-btn" id="copyEmail" type="button" aria-label="Copy email address" title="Copy email address">' + icon("copy") + "</button>") +
            '<span class="copied mono" id="copied" role="status" aria-live="polite"></span>' +
          "</div>" +
          '<p class="mono c-dim small">' + icon("pin") + esc(S.location) + (c.note ? " · " + fmt(c.note) : "") + "</p>" +
        "</div>" +
        '<ul class="contact__links">' + links + "</ul>" +
      "</div></div>";

    var copy = $("#copyEmail");
    if (copy) copy.addEventListener("click", function () {
      var done = function () { $("#copied").textContent = "copied!"; setTimeout(function () { $("#copied").textContent = ""; }, 1800); };
      if (navigator.clipboard) navigator.clipboard.writeText(c.email).then(done, function () {});
    });
  }

  /* ---------------------------------------------------- behaviors / chrome */
  function themeToggle() {
    var root = document.documentElement;
    $("#themeToggle").addEventListener("click", function () {
      var next = root.dataset.theme === "dark" ? "light" : "dark";
      root.dataset.theme = next;
      localStorage.setItem("theme", next);
    });
    // Follow the system setting until the visitor picks one themselves.
    matchMedia("(prefers-color-scheme: dark)").addEventListener("change", function (e) {
      if (!localStorage.getItem("theme")) root.dataset.theme = e.matches ? "dark" : "light";
    });
  }

  function mobileMenu() {
    var btn = $("#menuToggle"), list = $("#navLinks");
    function set(open) {
      document.body.classList.toggle("menu-open", open);
      btn.setAttribute("aria-expanded", open);
      btn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    }
    btn.addEventListener("click", function () { set(!document.body.classList.contains("menu-open")); });
    list.addEventListener("click", function (e) { if (e.target.closest("a")) set(false); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") set(false); });
  }

  function navState() {
    var nav = $("#nav");
    var onScroll = function () { nav.classList.toggle("is-scrolled", scrollY > 8); };
    addEventListener("scroll", onScroll, { passive: true }); onScroll();
    if (!("IntersectionObserver" in window)) return;
    var links = $$("#navLinks a");
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        links.forEach(function (a) {
          var on = a.getAttribute("href") === "#" + en.target.id;
          a.classList.toggle("is-active", on);
          if (on) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current");
        });
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    $$("main .section").forEach(function (s) { io.observe(s); });
  }

  function reveal() {
    var els = $$(".reveal");
    if (reduceMotion || !("IntersectionObserver" in window)) { els.forEach(function (e) { e.classList.add("in"); }); return; }
    document.documentElement.classList.add("js-reveal");
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } });
    }, { rootMargin: "0px 0px -8% 0px" });
    els.forEach(function (e) { io.observe(e); });
  }

  // Types and deletes each phrase in S.focus, in a loop.
  function typing() {
    var el = $("#typed"); if (!el || reduceMotion || S.focus.length < 2) return;
    var i = 0, ch = S.focus[0].length, deleting = true;
    function tick() {
      var delay = deleting ? 40 : 75;
      if (deleting) {
        ch--;
        if (ch <= 0) { deleting = false; i = (i + 1) % S.focus.length; delay = 250; }
      } else {
        ch++;
        if (ch >= S.focus[i].length) { deleting = true; delay = 2200; }
      }
      el.textContent = S.focus[i].slice(0, Math.max(ch, 0)) || "​";
      setTimeout(tick, delay);
    }
    setTimeout(tick, 2600);
  }

  /* --------------------------------------------------------------- build */
  renderHero();
  renderAbout();
  renderProjects();
  renderExperience();
  renderEducation();
  renderSkills();
  renderResume();
  renderContact();
  $("#year").textContent = new Date().getFullYear();

  wireTabs();
  wireCertImages();
  themeToggle();
  mobileMenu();
  navState();
  reveal();
  typing();
  // Colors are painted in their final state; allow fades from now on.
  requestAnimationFrame(function () { requestAnimationFrame(function () {
    document.documentElement.classList.remove("no-fade");
  }); });

  // Lists every placeholder still on the page in the browser console.
  var todos = $$(".todo").map(function (t) { return t.textContent; });
  if (todos.length) console.info("[site] " + todos.length + " TODO placeholder(s) left in js/content.js:\n- " + todos.join("\n- "));
})();
