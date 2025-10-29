/* ===== app.js - Joynexa core =====
   Place this file in same folder and ensure pages load <script src="app.js" defer></script>
*/

(() => {
  // --- utilities ---
  const qs = id => document.getElementById(id);
  const lsKey = "joynexa-favs";

  // --- theme toggle (works on all pages) ---
  document.addEventListener("DOMContentLoaded", () => {
    const tbtns = document.querySelectorAll("#themeToggle");
const saved = localStorage.getItem("joynexa-theme");
if (saved === "dark") document.body.classList.add("dark");
tbtns.forEach(b => b && b.addEventListener("click", toggleTheme));


    // attach planner handlers if present
    const getBtn = qs("getSuggestionsBtn");
    const clearBtn = qs("clearResultsBtn");
    if (getBtn) getBtn.addEventListener("click", handleGetSuggestions);
    if (clearBtn) clearBtn.addEventListener("click", clearResults);

    // favorites page actions
    const clearFavBtn = qs("clearFavBtn");
    if (clearFavBtn) clearFavBtn.addEventListener("click", clearFavorites);

    // wire save favorites global delegation
    document.body.addEventListener("click", (e) => {
      if (e.target && e.target.matches(".save-fav")) {
        const title = e.target.getAttribute("data-title");
        const link = e.target.getAttribute("data-link") || "#";
        addFavorite({ title, link });
      }
    });

    // load favorites if favorites page
    renderFavorites();

    // Joy wheel setup
    initJoyWheel();

    // contact form
    const contactForm = qs("contact-form");
    if (contactForm) {
      contactForm.addEventListener("submit", (ev) => {
        ev.preventDefault();
        alert("Thanks! We received your message — we'll get back soon.");
        contactForm.reset();
      });
    }
  });

  function toggleTheme() {
    document.body.classList.toggle("dark");
    const mode = document.body.classList.contains("dark") ? "dark" : "light";
    localStorage.setItem("joynexa-theme", mode);
  }

  /* ===== Favorites (localStorage) ===== */
  function getFavs() {
    return JSON.parse(localStorage.getItem(lsKey) || "[]");
  }
  function addFavorite(item) {
    const favs = getFavs();
    // avoid simple duplicates by title
    if (favs.some(f => f.title === item.title)) {
      flash("Already in favorites");
      return;
    }
    favs.unshift({ title: item.title, link: item.link });
    localStorage.setItem(lsKey, JSON.stringify(favs));
    flash("Saved to Favorites ❤️");
    renderFavorites();
  }
  function renderFavorites() {
    const el = qs("favorites-list");
    if (!el) return;
    const favs = getFavs();
    if (favs.length === 0) {
      el.innerHTML = `<div class="card-small">No favorites yet. Save items from Planner.</div>`;
      return;
    }
    el.innerHTML = favs.map(f => `
      <div class="card-small">
        <strong>${escapeHtml(f.title)}</strong>
        <div style="margin-top:8px">
          <a class="btn ghost" href="${f.link}" target="_blank">Open</a>
        </div>
      </div>
    `).join("");
  }
  function clearFavorites() {
    if (!confirm("Clear all favorites?")) return;
    localStorage.removeItem(lsKey);
    renderFavorites();
    flash("Favorites cleared");
  }

  /* ===== Flash helper ===== */
  function flash(msg) {
    const node = document.createElement("div");
    node.textContent = msg;
    node.style = "position:fixed;right:18px;bottom:18px;background:#6d28d9;color:white;padding:10px 14px;border-radius:10px;z-index:9999";
    document.body.appendChild(node);
    setTimeout(() => node.remove(), 1600);
  }

  /* ===== Suggestion logic (planner) ===== */
  const hobbyGifts = {
    books: ["Book Hamper", "Kindle Paperwhite", "Personalized Bookmark"],
    music: ["Bluetooth Speaker", "Wireless Headphones", "Vinyl Record"],
    gaming: ["Gaming Controller", "RGB Keyboard", "Gift Card (Platform)"],
    fitness: ["Yoga Mat", "Fitness Band", "Gym Voucher"],
    cooking: ["Recipe Book", "Personalized Apron", "Premium Spices"],
    art: ["Sketch Set", "Resin Kit", "Custom Canvas"],
    travel: ["Travel Backpack", "Scratch Map", "Portable Charger"],
    tech: ["Smartwatch", "True Wireless Earbuds", "Portable Projector"]
  };
  const defaultTrending = ["Gift Hamper", "Customized Mug", "Photo Frame", "LED Photo Lamp", "Flower Bouquet"];

  function handleGetSuggestions() {
    const resultsEl = qs("results");
    if (!resultsEl) return;
    resultsEl.innerHTML = "";
    const spinner = qs("spinner");
    spinner && spinner.classList.remove("hidden");

    // read form
    const occasion = qs("occasion") ? qs("occasion").value : "Occasion";
    const relation = qs("relation") ? qs("relation").value : "Friend";
    const age = qs("age") ? qs("age").value : "";
    const budget = qs("budget") ? qs("budget").value : "mid";
    const hobbiesRaw = qs("hobbies") ? qs("hobbies").value : "";
    const hobbies = (hobbiesRaw || "").toLowerCase().split(",").map(s=>s.trim()).filter(Boolean);

    // simulate async load
    setTimeout(() => {
      spinner && spinner.classList.add("hidden");
      const gifts = makeGiftCards(occasion, relation, age, budget, hobbies);
      const venues = makeVenueCards(occasion, relation, age, budget);
      resultsEl.innerHTML = gifts + venues;
      // attach map open geolocation button
      const geoBtn = document.getElementById("openNearbyBtn");
      if (geoBtn) geoBtn.addEventListener("click", openNearby);
      // save last search (optional)
      localStorage.setItem("joynexa-last", JSON.stringify({ occasion, relation, age, hobbies: hobbiesRaw }));
    }, 900);
  }

  function makeGiftCards(occasion, relation, age, budget, hobbies) {
    // personalized list
    let personalized = [];
    hobbies.forEach(h => {
      if (hobbyGifts[h]) personalized = personalized.concat(hobbyGifts[h]);
    });
    if (personalized.length === 0) {
      personalized = [ ...defaultTrending ];
    }
    // shrink to 3
    personalized = [...new Set(personalized)].slice(0,3);

    const giftHTML = `
      <div class="result-card">
        <h4>🛒 Gifts (personalized)</h4>
        <p class="small">Suggestions based on hobbies & budget</p>
        <ul>
          ${personalized.map(g => `<li>${escapeHtml(g)}</li>`).join("")}
        </ul>
        <div class="actions">
          <button class="btn primary save-fav" data-title="${escapeAttr(personalized[0])}" data-link="https://www.google.com/search?q=${encodeURIComponent(personalized[0])}">❤️ Save</button>
          <a class="btn ghost" href="https://www.google.com/search?q=${encodeURIComponent(occasion + ' ' + personalized[0])}" target="_blank">Shop</a>
        </div>
      </div>
    `;
    return giftHTML;
  }

  function makeVenueCards(occasion, relation, age, budget) {
    const categories = ["Party Hall","Rooftop Cafe","Small Theatre","Garden Venue"];
    const venues = categories.map((c, i) => {
      const rating = (Math.random() * 1.5 + 3.5).toFixed(1);
      const link = `https://www.google.com/maps/search/${encodeURIComponent(c + " near me")}`;
      return `
        <div class="result-card">
          <h4>📍 ${escapeHtml(c)}</h4>
          <p class="small">Approx. capacity: ${[30,50,100,200][i%4]} · Rating: ${rating}⭐</p>
          <div class="actions">
            <a class="btn ghost" href="${link}" target="_blank">Open in Maps</a>
            <button id="openNearbyBtn" class="btn primary" onclick="openNearby()">Open Nearby</button>
            <button class="btn ghost save-fav" data-title="${escapeAttr(c)}" data-link="${link}">❤️ Save</button>
          </div>
        </div>
      `;
    });
    return venues.join("");
  }

  /* ===== Venue open helper (geolocation) ===== */
  window.openNearby = function() {
    if (!navigator.geolocation) {
      window.open('https://www.google.com/maps/search/party+hall+near+me', '_blank');
      return;
    }
    navigator.geolocation.getCurrentPosition(pos => {
      const lat = pos.coords.latitude.toFixed(6);
      const lon = pos.coords.longitude.toFixed(6);
      window.open(`https://www.google.com/maps/search/party+hall+near+me/@${lat},${lon},13z`, '_blank');
    }, () => {
      window.open('https://www.google.com/maps/search/party+hall+near+me', '_blank');
    }, {timeout:8000});
  };

  /* ===== Joy Wheel (canvas) ===== */
  let wheelCanvas, wheelCtx;
  let wheelOptions = ["Chocolates","Flowers","Lamp","Book","Headphones","Soft Toy"];
  let wheelSpinning = false;
  function initJoyWheel(){
    wheelCanvas = qs("joywheel");
    if (!wheelCanvas) return;
    wheelCtx = wheelCanvas.getContext("2d");
    drawWheel(0);
    // spin button
    const spinBtn = qs("spinBtn");
    if (spinBtn) spinBtn.addEventListener("click", () => {
      if (wheelSpinning) return;
      spinWheel();
    });
  }

  function drawWheel(rotation) {
    if (!wheelCtx) return;
    const cx = wheelCanvas.width / 2;
    const cy = wheelCanvas.height / 2;
    const radius = Math.min(cx, cy) - 4;
    const num = wheelOptions.length;
    const arc = (2 * Math.PI) / num;
    wheelCtx.clearRect(0,0,wheelCanvas.width,wheelCanvas.height);
    for (let i=0;i<num;i++){
      const start = i * arc + rotation;
      wheelCtx.beginPath();
      wheelCtx.moveTo(cx,cy);
      wheelCtx.arc(cx,cy,radius, start, start + arc);
      wheelCtx.closePath();
      wheelCtx.fillStyle = i%2===0? '#ffb6c1' : '#cdeffd';
      wheelCtx.fill();
      // text
      wheelCtx.save();
      wheelCtx.translate(cx,cy);
      const mid = start + arc/2;
      wheelCtx.rotate(mid);
      wheelCtx.fillStyle = "#222";
      wheelCtx.font = "bold 14px Poppins";
      wheelCtx.textAlign = "right";
      wheelCtx.fillText(wheelOptions[i], radius - 10, 6);
      wheelCtx.restore();
    }
    // pointer triangle top
    wheelCtx.fillStyle = "#111";
    wheelCtx.beginPath();
    wheelCtx.moveTo(cx - 8, cy - radius - 8);
    wheelCtx.lineTo(cx + 8, cy - radius - 8);
    wheelCtx.lineTo(cx, cy - radius + 6);
    wheelCtx.closePath();
    wheelCtx.fill();
  }

  function spinWheel() {
    wheelSpinning = true;
    const total = 360 * (Math.floor(Math.random()*3)+3) + Math.floor(Math.random()*360);
    const duration = 3600; // ms
    const start = performance.now();
    const startRot = 0;
    const animate = (now) => {
      const t = Math.min(1, (now - start) / duration);
      // easeOutCubic
      const ease = 1 - Math.pow(1 - t, 3);
      const rotDeg = startRot + total * ease;
      const rotRad = rotDeg * Math.PI / 180;
      drawWheel(rotRad);
      if (t < 1) requestAnimationFrame(animate);
      else {
        wheelSpinning = false;
        // determine winner
        const deg = (total % 360);
        const per = 360 / wheelOptions.length;
        const index = Math.floor(((360 - deg + per/2) % 360) / per) % wheelOptions.length;
        qs("wheel-result").innerHTML = `✨ The Joy Wheel chose: <strong>${wheelOptions[index]}</strong>`;
      }
    };
    requestAnimationFrame(animate);
  }

  /* ===== helpers: escape for HTML injection safety ===== */
  function escapeHtml(str){
    return String(str||'').replace(/[&<>"']/g, (m) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":"&#39;"}[m]));
  }
  function escapeAttr(s){ return (s||'').replace(/"/g,'&quot;'); }

  /* ===== results clearing helper ===== */
  function clearResults(){
    const r = qs("results");
    if (r) r.innerHTML = "";
  }
  window.clearResults = clearResults; // make global for button

  /* ===== export minimal functions used inline ===== */
  window.suggestGift = handleGetSuggestions;
  window.openNearby = window.openNearby;
  window.addToFavorites = (title, link) => addFavorite({ title, link });

})(); // IIFE end
