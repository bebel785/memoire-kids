(() => {
  const D = window.FN;
  const $ = (s, el = document) => el.querySelector(s);
  const eur = n => n.toFixed(2).replace(".", ",") + " €";
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const allItems = {};
  D.categories.forEach(c => c.items.forEach(i => (allItems[i.id] = { ...i, cat: c })));

  // ---- état (sauvegardé sur l'appareil) ----
  const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
  let cart = load("fn-cart", []);          // [{key, id, option, qty}]
  let client = load("fn-client", { name: "", phone: "", address: "", city: "", notes: "", pay: "Espèces" });
  const save = () => { localStorage.setItem("fn-cart", JSON.stringify(cart)); localStorage.setItem("fn-client", JSON.stringify(client)); };

  // ---- horaires ----
  function status(now = new Date()) {
    const h = now.getHours() + now.getMinutes() / 60;
    const today = D.hours[now.getDay()];
    const yest = D.hours[(now.getDay() + 6) % 7];
    if (yest && yest[1] > 24 && h < yest[1] - 24) return { open: true, until: yest[1] - 24 };
    if (today && h >= today[0] && h < today[1]) return { open: true, until: today[1] % 24 };
    // prochaine ouverture
    for (let d = 0; d < 8; d++) {
      const day = (now.getDay() + d) % 7, slot = D.hours[day];
      if (!slot) continue;
      if (d === 0 && h >= slot[0]) continue;
      const names = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];
      return { open: false, next: d === 0 ? "aujourd'hui à 19h" : d === 1 ? "demain à 19h" : names[day] + " à 19h" };
    }
    return { open: false };
  }
  const fmtH = x => { const hh = Math.floor(x), mm = Math.round((x - hh) * 60); return hh + "h" + (mm ? String(mm).padStart(2, "0") : "00"); };

  // ---- rendu du menu ----
  function renderMenu() {
    $("#tabs").innerHTML = D.categories.map(c => `<a href="#cat-${c.id}" data-cat="${c.id}">${c.icon} ${c.name}</a>`).join("");
    $("#menu").innerHTML = D.categories.map(c => `
      <section class="cat" id="cat-${c.id}">
        <h2><span>${c.icon}</span> ${c.name}</h2>
        <div class="items">
          ${c.items.map(i => `
            <article class="item${i.star ? " star" : ""}">
              <div class="info">
                <h3>${esc(i.name)}${i.star ? ' <em>Signature</em>' : ""}</h3>
                ${i.desc ? `<p>${esc(i.desc)}</p>` : ""}
                <strong class="price">${eur(i.price)}</strong>
              </div>
              <div class="ctrl" data-id="${i.id}"></div>
            </article>`).join("")}
        </div>
      </section>`).join("");
    renderCtrls();
  }
  const qtyOf = id => cart.filter(l => l.id === id).reduce((s, l) => s + l.qty, 0);
  function renderCtrls() {
    document.querySelectorAll(".ctrl").forEach(el => {
      const id = el.dataset.id, q = qtyOf(id), it = allItems[id];
      el.innerHTML = q && !it.groups
        ? `<button class="round minus" data-act="dec" aria-label="Retirer">−</button><span class="q">${q}</span><button class="round" data-act="add" aria-label="Ajouter">+</button>`
        : `<button class="add" data-act="add">${q ? `<span class="badge">${q}</span>` : ""}+ Ajouter</button>`;
    });
  }

  // ---- panier ----
  function addLine(id, option, unit) {
    const key = id + "|" + (option || "");
    const l = cart.find(x => x.key === key);
    l ? l.qty++ : cart.push({ key, id, option: option || "", qty: 1, unit: unit ?? allItems[id].price });
    save(); refresh(); toast(`${allItems[id].name}${option ? " · " + option : ""} ajouté`);
    bump();
  }
  function changeLine(key, d) {
    const l = cart.find(x => x.key === key); if (!l) return;
    l.qty += d; if (l.qty <= 0) cart = cart.filter(x => x !== l);
    save(); refresh();
  }
  const unitOf = l => l.unit ?? allItems[l.id].price;
  const lineTotal = l => unitOf(l) * l.qty;
  const total = () => cart.reduce((s, l) => s + lineTotal(l), 0);
  const count = () => cart.reduce((s, l) => s + l.qty, 0);

  function refresh() {
    renderCtrls();
    const n = count();
    $("#cartbar").hidden = n === 0;
    $("#cartbar .n").textContent = n;
    $("#cartbar .t").textContent = eur(total());
    renderCart();
  }
  function renderCart() {
    const box = $("#lines");
    if (!cart.length) { box.innerHTML = `<p class="empty">Ton panier est vide.<br>Ajoute un burger, une pizza… 🍔🍕</p>`; }
    else box.innerHTML = cart.map(l => { const it = allItems[l.id]; return `
      <div class="line">
        <div><b>${esc(it.name)}</b>${l.option ? `<small>${esc(l.option)}</small>` : ""}<span class="lp">${eur(lineTotal(l))}</span></div>
        <div class="qty"><button class="round minus" data-line="${l.key}" data-d="-1">−</button><span>${l.qty}</span><button class="round" data-line="${l.key}" data-d="1">+</button></div>
      </div>`; }).join("");
    $("#sum").textContent = eur(total());
    $("#checkout").disabled = !cart.length;
  }

  // ---- personnalisation (menu, suppléments, options) ----
  const C = c => (typeof c === "string" ? { name: c, price: 0 } : { price: 0, ...c });
  let cfg = null; // { id, sel: {groupId: name | Set} }
  function openConfig(id) {
    const it = allItems[id];
    cfg = { id, sel: {} };
    it.groups.forEach(g => { cfg.sel[g.id] = g.type === "many" ? new Set() : (g.choices.length && C(g.choices[0]).hide ? C(g.choices[0]).name : null); });
    $("#opt-title").textContent = it.name;
    renderConfig();
    open("#opt");
  }
  const visible = g => !g.showIf || cfg.sel[g.showIf[0]] === g.showIf[1];
  function cfgPrice() {
    const it = allItems[cfg.id];
    return it.price + it.groups.filter(visible).reduce((s, g) => s + g.choices.map(C)
      .filter(c => g.type === "many" ? cfg.sel[g.id].has(c.name) : cfg.sel[g.id] === c.name)
      .reduce((a, c) => a + c.price, 0), 0);
  }
  function renderConfig() {
    const it = allItems[cfg.id];
    $("#opt-list").innerHTML = it.groups.filter(visible).map(g => `
      <div class="grp">
        <h4>${esc(g.label)}${g.type === "one" && !C(g.choices[0]).hide ? ' <span class="req">obligatoire</span>' : g.type === "many" ? ' <span class="opt">facultatif</span>' : ""}</h4>
        <div class="choices${g.type === "many" ? " multi" : ""}">
          ${g.choices.map(C).map(c => {
            const on = g.type === "many" ? cfg.sel[g.id].has(c.name) : cfg.sel[g.id] === c.name;
            return `<button class="choice${on ? " on" : ""}" data-g="${g.id}" data-c="${esc(c.name)}">
              <span>${esc(c.name)}${c.note ? `<small>${esc(c.note)}</small>` : ""}</span>${c.price ? `<em>+${eur(c.price)}</em>` : ""}</button>`;
          }).join("")}
        </div>
      </div>`).join("");
    const missing = it.groups.filter(visible).some(g => g.type === "one" && !cfg.sel[g.id]);
    const btn = $("#opt-add");
    btn.disabled = missing;
    btn.textContent = missing ? "Fais ton choix" : `Ajouter · ${eur(cfgPrice())}`;
  }
  function pickChoice(gid, name) {
    const g = allItems[cfg.id].groups.find(x => x.id === gid);
    if (g.type === "many") { const s = cfg.sel[gid]; s.has(name) ? s.delete(name) : s.add(name); }
    else cfg.sel[gid] = name;
    renderConfig();
  }
  function confirmConfig() {
    const it = allItems[cfg.id], parts = [];
    it.groups.filter(visible).forEach(g => {
      const chosen = g.choices.map(C).filter(c => g.type === "many" ? cfg.sel[g.id].has(c.name) : cfg.sel[g.id] === c.name);
      chosen.forEach(c => { if (c.hide) return; parts.push(g.id === "supp" ? "+ " + c.name : c.name + (c.note ? " (" + c.note + ")" : "")); });
    });
    addLine(cfg.id, parts.join(" · "), cfgPrice());
    close("#opt");
  }

  // ---- feuilles (panier / commande / option) ----
  function open(sel) { $(sel).classList.add("on"); document.body.classList.add("lock"); }
  function close(sel) { $(sel).classList.remove("on"); if (!document.querySelector(".sheet.on")) document.body.classList.remove("lock"); }

  // ---- message de commande ----
  function message() {
    const lines = cart.map(l => { const it = allItems[l.id]; return `• ${l.qty} x ${it.name}${l.option ? " (" + l.option + ")" : ""} — ${eur(lineTotal(l))}`; });
    return [
      "🍔 NOUVELLE COMMANDE — Food Night",
      "",
      ...lines,
      "",
      `TOTAL : ${eur(total())}`,
      `Paiement : ${client.pay}`,
      "",
      `Nom : ${client.name}`,
      `Tél : ${client.phone}`,
      `Adresse : ${client.address}, ${client.city}`,
      client.notes ? `Remarques : ${client.notes}` : null
    ].filter(x => x !== null).join("\n");
  }
  function validate() {
    const f = $("#form");
    client = Object.fromEntries(new FormData(f).entries());
    save();
    if (!f.reportValidity()) return false;
    return true;
  }
  function send(kind) {
    if (!validate()) return;
    const body = encodeURIComponent(message());
    const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent);
    const url = kind === "wa"
      ? `https://wa.me/${D.phoneIntl}?text=${body}`
      : `sms:${D.phone}${isIOS ? "&" : "?"}body=${body}`;
    window.location.href = url;
    setTimeout(() => {
      close("#order"); close("#cart");
      $("#done-total").textContent = eur(total());
      open("#done");
    }, 600);
  }

  // ---- petits effets ----
  let tt;
  function toast(t) { const el = $("#toast"); el.textContent = t; el.classList.add("on"); clearTimeout(tt); tt = setTimeout(() => el.classList.remove("on"), 1600); }
  function bump() { const b = $("#cartbar"); b.classList.remove("bump"); void b.offsetWidth; b.classList.add("bump"); }

  function renderStatus() {
    const s = status(), el = $("#status");
    el.className = "status " + (s.open ? "open" : "closed");
    el.innerHTML = s.open ? `<i></i> Ouvert · livraison jusqu'à ${fmtH(s.until)}` : `<i></i> Fermé · ouvre ${s.next || "bientôt"}`;
    $("#closed-warn").hidden = s.open;
  }

  // ---- événements ----
  document.addEventListener("click", e => {
    const t = e.target.closest("button, [data-close], a[data-cat]");
    if (!t) return;
    if (t.dataset.act) {
      const id = t.closest(".ctrl").dataset.id;
      if (t.dataset.act === "add") allItems[id].groups ? openConfig(id) : addLine(id);
      else { const l = [...cart].reverse().find(x => x.id === id); if (l) changeLine(l.key, -1); }
    }
    if (t.dataset.g) pickChoice(t.dataset.g, t.dataset.c);
    if (t.id === "opt-add") confirmConfig();
    if (t.dataset.line) changeLine(t.dataset.line, +t.dataset.d);
    if (t.dataset.close !== undefined) close("#" + t.closest(".sheet").id);
    if (t.id === "cartbar") open("#cart");
    if (t.id === "checkout") { fillForm(); open("#order"); }
    if (t.id === "send-sms") send("sms");
    if (t.id === "send-wa") send("wa");
    if (t.id === "clear") { if (confirm("Vider le panier ?")) { cart = []; save(); refresh(); } }
    if (t.id === "new-order") { cart = []; save(); refresh(); close("#done"); window.scrollTo({ top: 0, behavior: "smooth" }); }
  });
  function fillForm() {
    const f = $("#form");
    Object.entries(client).forEach(([k, v]) => { if (f.elements[k]) { if (f.elements[k].length && f.elements[k][0]?.type === "radio") { [...f.elements[k]].forEach(r => (r.checked = r.value === v)); } else f.elements[k].value = v; } });
    $("#order-sum").textContent = eur(total());
    $("#recap").innerHTML = cart.map(l => `<li><span>${l.qty} × ${esc(allItems[l.id].name)}${l.option ? " · " + esc(l.option) : ""}</span><span>${eur(lineTotal(l))}</span></li>`).join("");
  }
  $("#form").addEventListener("input", () => { client = Object.fromEntries(new FormData($("#form")).entries()); save(); });

  // onglet actif selon le défilement
  const obs = new IntersectionObserver(es => es.forEach(en => {
    if (en.isIntersecting) document.querySelectorAll("#tabs a").forEach(a => {
      const on = a.dataset.cat === en.target.id.slice(4);
      a.classList.toggle("on", on);
      if (on) a.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" });
    });
  }), { rootMargin: "-45% 0px -50% 0px" });

  // ---- init ----
  $("#zones").textContent = D.zones.join(" · ");
  $("#city").innerHTML = `<option value="">Choisis ta ville</option>` + D.zones.map(z => `<option>${z}</option>`).join("");
  document.querySelectorAll("[data-tel]").forEach(a => { a.href = "tel:" + D.phone; });
  document.querySelectorAll("[data-tel-text]").forEach(a => { a.textContent = D.phoneDisplay; });
  renderMenu(); refresh(); renderStatus(); setInterval(renderStatus, 60000);
  document.querySelectorAll(".cat").forEach(s => obs.observe(s));

  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
})();
