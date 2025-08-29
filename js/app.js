
/* Orchid Desserts MVP - Vanilla JS SPAish */
/* Color system is declared in css/styles.css */
const $ = (sel, ctx=document) => ctx.querySelector(sel);
const $$ = (sel, ctx=document) => Array.from(ctx.querySelectorAll(sel));

const state = {
  products: [],
  schedules: null,
  classics: [],
  weekly: [],
  cart: [],
  boxSize: null,
  zone: null
};

const money = n => n.toFixed(2);
function saveLS(){ localStorage.setItem("orchid_cart", JSON.stringify(state.cart)); localStorage.setItem("orchid_zone", state.zone?JSON.stringify(state.zone):""); }
function loadLS(){
  try{
    const c = JSON.parse(localStorage.getItem("orchid_cart")||"[]"); state.cart = Array.isArray(c)?c:[];
  }catch{ state.cart=[]; }
  try{
    const z = JSON.parse(localStorage.getItem("orchid_zone")||""); state.zone = z||null;
  }catch{ state.zone=null; }
}

async function init(){
  loadLS();
  // Load data
  const [prodRes, schedRes, zoneRes] = await Promise.all([
    fetch("data/products.json"), fetch("data/menu_schedules.json"), fetch("data/delivery_zones.json")
  ]);
  state.products = await prodRes.json();
  state.schedules = await schedRes.json();
  const zones = await zoneRes.json();
  renderZones(zones);
  // Build lookup
  const byId = Object.fromEntries(state.products.map(p => [p.id, p]));
  state.classics = state.schedules.classics.map(id => byId[id]).filter(Boolean);
  // Weekly by rotation rule based on ISO week mod 4
  const now = luxon.DateTime.now().setZone("Pacific/Auckland");
  const isoWeek = now.weekNumber;
  const rot = String(isoWeek % 4);
  state.weekly = (state.schedules.rotation[rot] || []).map(id => byId[id]).filter(Boolean);
  renderMenu();
  renderCartBadge();
  setupCountdown();
  bindUI();
}

function renderZones(zones){
  const wrap = $("#zones");
  wrap.innerHTML = "";
  zones.forEach(z => {
    const card = document.createElement("div");
    card.className = "card";
    card.style.padding = "12px";
    card.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center">
      <div>
        <strong>${z.name}</strong>
        <div class="small">Fee $${money(z.fee)} • ${z.eta}</div>
      </div>
      <button class="btn btn-secondary">Select</button>
    </div>`;
    card.querySelector("button").onclick = () => {
      state.zone = z;
      saveLS();
      $("#modalLocation").classList.remove("active");
      showToast(`Location set: ${z.name}`);
    };
    wrap.appendChild(card);
  });
}

function renderMenu(){
  const prodWrap = $("#products");
  const classicWrap = $("#classics");
  prodWrap.innerHTML = "";
  classicWrap.innerHTML = "";

  const buildCard = (p) => {
    const div = document.createElement("div");
    div.className = "card";
    div.innerHTML = `
      <img src="${p.image}" alt="${p.name}" class="product-img" />
      <div style="padding:12px">
        <div class="kicker">${p.tagline}</div>
        <h3 style="margin:.25em 0 .4em">${p.name}</h3>
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px">
          ${(p.allergens||[]).map(a=>`<span class="badge" title="Contains ${a}">${a}</span>`).join("")}
        </div>
        <div class="small">${p.description}</div>
        <div style="margin-top:10px;display:flex;justify-content:space-between;align-items:center">
          <strong>$${money(p.price)}</strong>
          <button class="btn btn-primary" data-id="${p.id}">Add</button>
        </div>
      </div>`;
    div.querySelector("button").onclick = () => addToCart(p.id);
    return div;
  };

  state.weekly.forEach(p => prodWrap.appendChild(buildCard(p)));
  state.classics.forEach(p => classicWrap.appendChild(buildCard(p)));
}

function addToCart(id, qty=1){
  const item = state.cart.find(i => i.id === id);
  if(item) item.qty += qty;
  else state.cart.push({id, qty});
  saveLS();
  renderCartBadge();
  showToast("Added to cart");
}

function renderCartBadge(){
  const count = state.cart.reduce((sum, i) => sum + i.qty, 0);
  const total = cartTotal();
  $("#cartCount").textContent = count;
  $("#cartTotal").textContent = money(total);
  $("#stickyCart").style.display = count>0 ? "flex" : "none";
}

function cartTotal(){
  const byId = Object.fromEntries(state.products.map(p => [p.id, p]));
  let total = 0;
  state.cart.forEach(i => { const p = byId[i.id]; if(p) total += p.price * i.qty; });
  // Box discount: 4/6/12 -> 5%/8%/12%
  const qty = state.cart.reduce((s,i)=>s+i.qty,0);
  let disc = 0;
  if(qty>=12) disc = .12;
  else if(qty>=6) disc = .08;
  else if(qty>=4) disc = .05;
  return total * (1 - disc);
}

function openCart(){
  const byId = Object.fromEntries(state.products.map(p => [p.id, p]));
  const wrap = $("#cartItems");
  wrap.innerHTML = "";
  state.cart.forEach(i => {
    const p = byId[i.id]; if(!p) return;
    const row = document.createElement("div");
    row.style.display = "grid";
    row.style.gridTemplateColumns = "1fr auto auto auto";
    row.style.gap = "8px";
    row.style.alignItems = "center";
    row.style.margin = "8px 0";
    row.innerHTML = `
      <div><strong>${p.name}</strong> <div class="small">$${money(p.price)} each</div></div>
      <div class="badge" style="justify-self:center">
        <button aria-label="minus" class="btn btn-secondary" data-act="minus">-</button>
        <span style="min-width:2ch;text-align:center">${i.qty}</span>
        <button aria-label="plus" class="btn btn-secondary" data-act="plus">+</button>
      </div>
      <div style="justify-self:end">$${money(p.price * i.qty)}</div>
      <button class="btn btn-secondary" data-act="remove">Remove</button>
    `;
    row.querySelector('[data-act="minus"]').onclick = ()=>{ if(i.qty>1) i.qty--; else state.cart=state.cart.filter(x=>x!==i); saveLS(); openCart(); renderCartBadge(); };
    row.querySelector('[data-act="plus"]').onclick = ()=>{ i.qty++; saveLS(); openCart(); renderCartBadge(); };
    row.querySelector('[data-act="remove"]').onclick = ()=>{ state.cart=state.cart.filter(x=>x!==i); saveLS(); openCart(); renderCartBadge(); };
    wrap.appendChild(row);
  });
  const total = cartTotal();
  let fee = state.zone? state.zone.fee : 0;
  const grand = total + fee;
  $("#cartSummary").innerHTML = `Subtotal $${money(total)} ${state.zone?`+ Delivery $${money(fee)} (${state.zone.name})`:""} = <strong>$${money(grand)}</strong>`;
  // Points: 1 point per NZ$1; multipliers can be layered in future
  $("#pointsEarned").textContent = Math.floor(grand);
  $("#modalCart").classList.add("active");
}

function bindUI(){
  $("#scrollToMenu").onclick = ()=> document.getElementById("menu").scrollIntoView({behavior:"smooth"});
  $("#openHowItWorks").onclick = ()=> $("#modalHow").classList.add("active");
  $("#closeHow").onclick = ()=> $("#modalHow").classList.remove("active");
  $("#btnChooseLocation").onclick = ()=> $("#modalLocation").classList.add("active");
  $("#closeLocation").onclick = ()=> $("#modalLocation").classList.remove("active");
  $("#btnLoyalty").onclick = ()=> alert("Loyalty tiers (demo): Sweet Starter, Cookie Connoisseur, Dessert VIP.");
  $("#btnAdmin").onclick = ()=> window.location.href = "admin/index.html";
  $("#openCart").onclick = openCart;
  $("#closeCart").onclick = ()=> $("#modalCart").classList.remove("active");
  $("#gift").onchange = (e)=> { $("#notes").style.display = e.target.checked? "block":"none"; };
  $$("button[data-box]").forEach(b=> b.onclick = () => { state.boxSize = parseInt(b.dataset.box,10); showToast(`${state.boxSize}-pack selected (auto-discount applied)`)});
  $('input[name="fulfil"][value="delivery"]').onchange = ()=> { if(!state.zone){ $("#modalLocation").classList.add("active"); } };
  $("#placeOrder").onclick = placeOrderDemo;
}

function placeOrderDemo(){
  if(state.cart.length===0){ alert("Your cart is empty."); return; }
  const name = $("#name").value.trim();
  const email = $("#email").value.trim();
  const phone = $("#phone").value.trim();
  if(!name || !email){ alert("Please enter your name and email."); return; }
  const orderId = "CHC"+Date.now().toString().slice(-6);
  const total = cartTotal() + (state.zone? state.zone.fee:0);
  const points = Math.floor(total);
  // Persist a simple order history + loyalty points (local only for demo)
  const hist = JSON.parse(localStorage.getItem("orchid_orders")||"[]");
  hist.push({orderId, ts: Date.now(), total, items: state.cart, zone: state.zone});
  localStorage.setItem("orchid_orders", JSON.stringify(hist));
  const pts = parseInt(localStorage.getItem("orchid_points")||"0",10);
  localStorage.setItem("orchid_points", String(pts + points));
  // Reset cart
  state.cart = []; saveLS(); renderCartBadge();
  $("#modalCart").classList.remove("active");
  alert(`Thank you ${name}! Order ${orderId} placed (demo). You earned ${points} points.`);
}

function showToast(msg){
  const t = $("#toast"); t.textContent = msg; t.classList.add("show");
  setTimeout(()=> t.classList.remove("show"), 1600);
}

function setupCountdown(){
  function nextSundayMidnightNZ(dt){
    // Calculate next Sunday 00:00 in Pacific/Auckland
    let d = dt.setZone("Pacific/Auckland");
    const weekday = d.weekday; // 1=Mon..7=Sun
    let addDays = (7 - weekday + 7) % 7; // days until Sunday
    if(addDays === 0){
      // If it's already Sunday, set to next week's Sunday
      addDays = 7;
    }
    const target = d.plus({days: addDays}).startOf("day"); // midnight of that Sunday
    return target;
  }
  function tick(){
    const now = luxon.DateTime.now().setZone("Pacific/Auckland");
    const target = nextSundayMidnightNZ(now);
    const diff = target.diff(now, ["days","hours","minutes","seconds"]).toObject();
    $("#cd-days").textContent = Math.max(0, Math.floor(diff.days||0));
    $("#cd-hours").textContent = Math.max(0, Math.floor(diff.hours||0));
    $("#cd-mins").textContent = Math.max(0, Math.floor(diff.minutes||0));
    $("#cd-secs").textContent = Math.max(0, Math.floor(diff.seconds||0));
    requestAnimationFrame(()=>setTimeout(tick, 1000));
  }
  tick();
}

// Modal close on backdrop click
["modalLocation","modalCart","modalHow"].forEach(id=>{
  const m = document.getElementById(id);
  m.addEventListener("click", e=>{ if(e.target===m) m.classList.remove("active"); });
});

window.addEventListener("load", init);
