/**
 * mobile.js — additive mobile-only behaviour for the pengaju page.
 *
 * Rules:
 *   - Only runs below 720 px; event listeners are additive only.
 *   - Never touches field IDs, validation logic, autosave wiring,
 *     or any internal state of the section JS modules.
 *   - No new build dependencies.
 */
(function () {
  "use strict";

  /* ---------------------------------------------------------------
     1.  Inject "Ganti peran" row into the mobile menu.
         Clicking it performs the same logout/redirect as the
         existing #switchToGate button (which is hidden on mobile).
  --------------------------------------------------------------- */
  (function injectGantiPeranRow() {
    var menu = document.getElementById("mobileMenu");
    var btn = document.getElementById("mobileMenuBtn");
    if (!menu) return;

    var row = document.createElement("button");
    row.className = "switch-role-row";
    row.type = "button";
    row.setAttribute("aria-label", "Ganti peran: kembali ke halaman masuk");
    row.innerHTML =
      '<span class="sr-label">Ganti peran</span>' +
      '<span class="sr-icon">↩</span>';

    row.addEventListener("click", function () {
      // Close the menu first
      menu.classList.remove("open");
      if (btn) {
        btn.classList.remove("open");
        btn.setAttribute("aria-expanded", "false");
        btn.setAttribute("aria-label", "Buka menu");
      }
      // Reuse same logout logic as #switchToGate
      var gate = document.getElementById("switchToGate");
      if (gate) {
        gate.click();
      } else {
        window.location.href = "../login/index.html";
      }
    });

    menu.appendChild(row);
  })();

  /* ---------------------------------------------------------------
     2.  Form cards — set initial collapsed/open state on mobile.
         First card: open.  All subsequent cards: collapsed.
         Only applied below 720 px so desktop is unaffected.
  --------------------------------------------------------------- */
  (function initFormCardState() {
    if (!window.matchMedia("(max-width: 719px)").matches) return;

    var cards = document.querySelectorAll(".form-card");
    cards.forEach(function (card, index) {
      var toggle = card.querySelector(".form-card-toggle");
      if (toggle) toggle.disabled = false;
      if (index === 0) {
        // First card: ensure it is open (remove collapsed class if set)
        card.classList.remove("collapsed");
      } else {
        // Subsequent cards: start collapsed
        card.classList.add("collapsed");
      }
      if (toggle) toggle.setAttribute("aria-expanded", card.classList.contains("collapsed") ? "false" : "true");
    });
  })();

  /* ---------------------------------------------------------------
     3.  Re-apply collapsed/open defaults on resize from ≥720 → <720
         (e.g. user rotates phone from landscape to portrait after
         having expanded cards at a wider width).
  --------------------------------------------------------------- */
  (function watchResize() {
    var mq = window.matchMedia("(max-width: 719px)");
    var previouslyMobile = mq.matches;

    function onBreakpointChange(e) {
      var nowMobile = e.matches;
      if (nowMobile && !previouslyMobile) {
        // Just entered mobile: apply default collapsed state
        var cards = document.querySelectorAll(".form-card");
        cards.forEach(function (card, index) {
          var toggle = card.querySelector(".form-card-toggle");
          if (toggle) toggle.disabled = false;
          if (index === 0) {
            card.classList.remove("collapsed");
          } else {
            card.classList.add("collapsed");
          }
          if (toggle) toggle.setAttribute("aria-expanded", card.classList.contains("collapsed") ? "false" : "true");
        });
      } else if (!nowMobile && previouslyMobile) {
        // Just entered desktop: remove all collapsed classes
        document
          .querySelectorAll(".form-card.collapsed")
          .forEach(function (card) {
            card.classList.remove("collapsed");
          });
        document.querySelectorAll(".form-card-toggle").forEach(function (toggle) {
          toggle.disabled = true;
          toggle.setAttribute("aria-expanded", "true");
        });
      }
      previouslyMobile = nowMobile;
    }

    // Use addEventListener with MediaQueryList for modern browsers
    if (mq.addEventListener) {
      mq.addEventListener("change", onBreakpointChange);
    } else if (mq.addListener) {
      // Safari < 14 fallback
      mq.addListener(onBreakpointChange);
    }
  })();
})();
