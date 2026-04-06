// =============================================================================
//  app.js  —  AutoCare Car Service Center
//  Polished version: spinner · inline validation · form reset · formatted bill
// =============================================================================

// Flask serves both the UI and the API on the same origin (port 5000).
// Using an empty string means all fetch() calls go to the same host automatically,
// so there are no CORS issues and no hardcoded IP addresses to worry about.
const API_URL = "";

// ── STATE ─────────────────────────────────────────────────────────────────────
const state = {
  vehicleId:        localStorage.getItem("vehicleId") || null,
  selectedServices: JSON.parse(localStorage.getItem("selectedServices") || "[]"),
  addedParts:       JSON.parse(localStorage.getItem("addedParts")       || "[]"),
  addedWashes:      JSON.parse(localStorage.getItem("addedWashes")      || "[]"),
};

function saveState() {
  localStorage.setItem("vehicleId",        state.vehicleId);
  localStorage.setItem("selectedServices", JSON.stringify(state.selectedServices));
  localStorage.setItem("addedParts",       JSON.stringify(state.addedParts));
  localStorage.setItem("addedWashes",      JSON.stringify(state.addedWashes));
}

function clearState() {
  state.vehicleId        = null;
  state.selectedServices = [];
  state.addedParts       = [];
  state.addedWashes      = [];
  ["vehicleId","selectedServices","addedParts","addedWashes"]
    .forEach(k => localStorage.removeItem(k));
}


// ── LOADING OVERLAY ───────────────────────────────────────────────────────────
function showLoading(text) {
  document.getElementById("spinnerText").textContent = text || "Please wait…";
  document.getElementById("loadingOverlay").classList.add("visible");
}
function hideLoading() {
  document.getElementById("loadingOverlay").classList.remove("visible");
}

// Puts a spinning ring inside a button and disables it
function setBtnLoading(btn, isLoading, originalHTML) {
  if (isLoading) {
    btn.dataset.origHtml = btn.innerHTML;
    btn.innerHTML = '<div class="btn-spinner"></div> Loading…';
    btn.classList.add("btn-loading");
  } else {
    btn.innerHTML = originalHTML || btn.dataset.origHtml || btn.innerHTML;
    btn.classList.remove("btn-loading");
  }
}


// ── TOAST ─────────────────────────────────────────────────────────────────────
let toastTimer;
function showToast(message, type) {
  type = type || "info";
  const toast  = document.getElementById("globalToast");
  const icon   = document.getElementById("toastIcon");
  const textEl = document.getElementById("toastMsg");
  const icons  = { success:"fa-check-circle", error:"fa-times-circle", info:"fa-info-circle" };
  icon.className   = "fas " + (icons[type] || icons.info);
  textEl.textContent = message;
  toast.className  = "global-toast " + type;
  toast.classList.remove("hidden");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.add("hidden"), 3500);
}

// Inline alert banner inside a card (above the form)
function showAlert(alertId, msgId, message) {
  document.getElementById(msgId).textContent = message;
  document.getElementById(alertId).classList.remove("hidden");
}
function hideAlert(alertId) {
  document.getElementById(alertId).classList.add("hidden");
}


// ── INLINE FIELD VALIDATION ───────────────────────────────────────────────────
// Mark an input as invalid with a shake + red border + error message below it.
function setFieldError(inputId, errorSpanId, message) {
  const input = document.getElementById(inputId);
  const span  = document.getElementById(errorSpanId);
  input.classList.add("input-error");
  input.classList.remove("input-valid");
  span.innerHTML  = '<i class="fas fa-exclamation-circle"></i> ' + message;
  span.classList.remove("hidden");
}

// Clear the error state for a field
function clearFieldError(inputId, errorSpanId) {
  const input = document.getElementById(inputId);
  const span  = document.getElementById(errorSpanId);
  input.classList.remove("input-error");
  span.classList.add("hidden");
}

// Mark an input as valid with a green border
function setFieldValid(inputId) {
  const input = document.getElementById(inputId);
  input.classList.remove("input-error");
  input.classList.add("input-valid");
}

// Clear error state as the user starts typing
function attachLiveValidation(inputId, errorSpanId) {
  document.getElementById(inputId).addEventListener("input", function () {
    if (this.value.trim()) {
      clearFieldError(inputId, errorSpanId);
      setFieldValid(inputId);
    } else {
      document.getElementById(inputId).classList.remove("input-valid");
    }
  });
}


// ── STEP NAVIGATION ───────────────────────────────────────────────────────────
function goToStep(n) {
  document.querySelectorAll(".section").forEach(s => {
    s.classList.remove("active");
    s.classList.add("hidden");
  });
  const target = document.getElementById("section-" + n);
  target.classList.remove("hidden");
  target.classList.add("active");

  document.querySelectorAll(".step").forEach((dot, i) => {
    dot.classList.remove("active", "done");
    const num = i + 1;
    if (num < n)       dot.classList.add("done");
    else if (num === n) dot.classList.add("active");
  });
  document.querySelectorAll(".step-line").forEach((line, i) => {
    line.classList.toggle("done", i < n - 1);
  });

  window.scrollTo({ top: 0, behavior: "smooth" });
}


// ── API HELPER ────────────────────────────────────────────────────────────────
async function postJSON(endpoint, body) {
  const res  = await fetch(API_URL + endpoint, {
    method:  "POST",
    headers: { "Content-Type": "application/json" },
    body:    JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Request failed");
  return data;
}


// ── PAGE LOAD ─────────────────────────────────────────────────────────────────
document.addEventListener("DOMContentLoaded", function () {
  document.getElementById("registerForm").addEventListener("submit", registerVehicle);
  document.getElementById("partForm").addEventListener("submit", addPart);

  // Live clear-on-type for all validated fields
  attachLiveValidation("custName",      "err-custName");
  attachLiveValidation("vehicleNumber", "err-vehicleNumber");
  attachLiveValidation("brand",         "err-brand");
  attachLiveValidation("partName",      "err-partName");
  attachLiveValidation("partPrice",     "err-partPrice");

  // Auto-uppercase vehicle number
  document.getElementById("vehicleNumber").addEventListener("input", function () {
    this.value = this.value.toUpperCase();
  });

  loadServices();

  if (state.vehicleId) restoreSession();
});

function restoreSession() {
  document.getElementById("regSuccessMsg").textContent =
    "Session restored  —  Vehicle ID: " + state.vehicleId;
  document.getElementById("regSuccess").classList.remove("hidden");
  renderServiceList();
  renderPartList();
  renderWashList();
  state.selectedServices.forEach(s => {
    const card = document.getElementById("svc-" + s.name.replace(/\s/g, "_"));
    if (card) card.classList.add("selected");
  });
  state.addedWashes.forEach(w => {
    const card = document.getElementById("wash-" + w.type);
    if (card) card.classList.add("selected");
  });
  showToast("Welcome back! Session restored.", "info");
}


// ── STEP 1: REGISTER  →  POST /register ──────────────────────────────────────
async function registerVehicle(e) {
  e.preventDefault();
  hideAlert("regAlert", "regAlertMsg");

  const nameVal   = document.getElementById("custName").value.trim();
  const numVal    = document.getElementById("vehicleNumber").value.trim().toUpperCase();
  const brandVal  = document.getElementById("brand").value.trim();

  // ── Validation ────────────────────────────────────────────────────────────
  let hasError = false;

  if (!nameVal) {
    setFieldError("custName", "err-custName", "Customer name is required.");
    hasError = true;
  } else if (nameVal.length < 2) {
    setFieldError("custName", "err-custName", "Name must be at least 2 characters.");
    hasError = true;
  } else {
    clearFieldError("custName", "err-custName");
    setFieldValid("custName");
  }

  if (!numVal) {
    setFieldError("vehicleNumber", "err-vehicleNumber", "Vehicle number is required.");
    hasError = true;
  } else if (!/^[A-Z0-9]{4,15}$/.test(numVal)) {
    setFieldError("vehicleNumber", "err-vehicleNumber",
      "Use letters & numbers only (e.g. MH12AB1234).");
    hasError = true;
  } else {
    clearFieldError("vehicleNumber", "err-vehicleNumber");
    setFieldValid("vehicleNumber");
  }

  if (!brandVal) {
    setFieldError("brand", "err-brand", "Brand is required.");
    hasError = true;
  } else {
    clearFieldError("brand", "err-brand");
    setFieldValid("brand");
  }

  if (hasError) return;

  // ── API call ──────────────────────────────────────────────────────────────
  const btn = document.getElementById("regBtn");
  setBtnLoading(btn, true);
  showLoading("Registering vehicle…");

  try {
    const data = await postJSON("/register", {
      name:           nameVal,
      vehicle_number: numVal,
      brand:          brandVal,
    });

    state.vehicleId = data.vehicle_id;
    saveState();

    // Show success banner
    document.getElementById("regSuccessMsg").textContent =
      "Registered successfully!  Vehicle ID: " + state.vehicleId;
    document.getElementById("regSuccess").classList.remove("hidden");

    // Reset form fields after success
    document.getElementById("registerForm").reset();
    ["custName","vehicleNumber","brand"].forEach(id => {
      document.getElementById(id).classList.remove("input-valid", "input-error");
    });

    showToast("Vehicle registered!", "success");
    setTimeout(() => goToStep(2), 1400);

  } catch (err) {
    showAlert("regAlert", "regAlertMsg", err.message);
    showToast(err.message, "error");
  } finally {
    setBtnLoading(btn, false);
    hideLoading();
  }
}


// ── STEP 2: SERVICES  →  GET /services  +  POST /add_service ─────────────────
async function loadServices() {
  try {
    const res  = await fetch(API_URL + "/services");
    const data = await res.json();
    renderServiceGrid(data.services);
  } catch {
    renderServiceGrid([
      { name: "Basic Service",   price: 2000 },
      { name: "Full Service",    price: 5000 },
      { name: "Premium Service", price: 8000 },
    ]);
  }
}

const SERVICE_ICONS = {
  "Basic Service":   "🔧",
  "Full Service":    "🛠️",
  "Premium Service": "⭐",
};

function renderServiceGrid(services) {
  const grid = document.getElementById("serviceGrid");
  grid.innerHTML = services.map(function (s) {
    const icon = SERVICE_ICONS[s.name] || "🔩";
    const id   = "svc-" + s.name.replace(/\s/g, "_");
    return `
      <div class="service-card" id="${id}"
           onclick="toggleService('${s.name}', ${s.price})">
        <div class="service-check"><i class="fas fa-check"></i></div>
        <div class="svc-icon">${icon}</div>
        <h3>${s.name}</h3>
        <div class="svc-price">₹${s.price.toLocaleString()}</div>
      </div>`;
  }).join("");

  state.selectedServices.forEach(s => {
    const card = document.getElementById("svc-" + s.name.replace(/\s/g, "_"));
    if (card) card.classList.add("selected");
  });
}

async function toggleService(name, price) {
  if (!state.vehicleId) {
    showToast("Please register a vehicle first.", "error");
    goToStep(1);
    return;
  }

  const card   = document.getElementById("svc-" + name.replace(/\s/g, "_"));
  const exists = state.selectedServices.findIndex(s => s.name === name);

  if (exists !== -1) {
    state.selectedServices.splice(exists, 1);
    card.classList.remove("selected");
    saveState();
    showToast(name + " removed.", "info");
  } else {
    card.style.pointerEvents = "none";
    showLoading("Adding " + name + "…");
    try {
      await postJSON("/add_service", { vehicle_id: state.vehicleId, service_name: name });
      state.selectedServices.push({ name, price });
      card.classList.add("selected");
      saveState();
      showToast(name + " added!", "success");
    } catch (err) {
      showToast(err.message, "error");
    } finally {
      card.style.pointerEvents = "";
      hideLoading();
    }
  }
  renderServiceList();
}

function renderServiceList() {
  const list = document.getElementById("serviceList");
  if (!state.selectedServices.length) {
    list.innerHTML = '<li class="empty-msg">No services selected yet.</li>';
    return;
  }
  list.innerHTML = state.selectedServices.map(s =>
    `<li>${s.name}
       <span style="margin-left:auto;font-weight:700;color:#2563eb">
         ₹${s.price.toLocaleString()}
       </span>
     </li>`
  ).join("");
}


// ── STEP 3: PARTS  →  POST /add_part ─────────────────────────────────────────
async function addPart(e) {
  e.preventDefault();

  if (!state.vehicleId) {
    showToast("Please register a vehicle first.", "error");
    return;
  }

  const partName = document.getElementById("partName").value.trim();
  const price    = parseFloat(document.getElementById("partPrice").value);

  // ── Validation ────────────────────────────────────────────────────────────
  let hasError = false;

  if (!partName) {
    setFieldError("partName", "err-partName", "Part name is required.");
    hasError = true;
  } else if (partName.length < 2) {
    setFieldError("partName", "err-partName", "Part name is too short.");
    hasError = true;
  } else {
    clearFieldError("partName", "err-partName");
    setFieldValid("partName");
  }

  if (!document.getElementById("partPrice").value) {
    setFieldError("partPrice", "err-partPrice", "Price is required.");
    hasError = true;
  } else if (isNaN(price) || price <= 0) {
    setFieldError("partPrice", "err-partPrice", "Enter a price greater than ₹0.");
    hasError = true;
  } else if (price > 500000) {
    setFieldError("partPrice", "err-partPrice", "Price seems too high. Please check.");
    hasError = true;
  } else {
    clearFieldError("partPrice", "err-partPrice");
    setFieldValid("partPrice");
  }

  if (hasError) return;

  const btn = document.getElementById("addPartBtn");
  setBtnLoading(btn, true);
  showLoading("Adding part…");

  try {
    await postJSON("/add_part", {
      vehicle_id: state.vehicleId,
      part_name:  partName,
      price:      price,
    });

    state.addedParts.push({ name: partName, price });
    saveState();

    // Reset the part form fields
    document.getElementById("partName").value  = "";
    document.getElementById("partPrice").value = "";
    ["partName","partPrice"].forEach(id =>
      document.getElementById(id).classList.remove("input-valid","input-error")
    );

    renderPartList();
    showToast("'" + partName + "' added!", "success");

  } catch (err) {
    showToast(err.message, "error");
  } finally {
    setBtnLoading(btn, false);
    hideLoading();
  }
}

function renderPartList() {
  const list = document.getElementById("partList");
  if (!state.addedParts.length) {
    list.innerHTML = '<li class="empty-msg">No parts added yet.</li>';
    return;
  }
  list.innerHTML = state.addedParts.map(p =>
    `<li>${p.name}
       <span style="margin-left:auto;font-weight:700;color:#f97316">
         ₹${p.price.toLocaleString()}
       </span>
     </li>`
  ).join("");
}


// ── STEP 4: WASH  →  POST /add_wash ──────────────────────────────────────────
const WASH_PRICES = { interior: 500, exterior: 300, engine: 700 };

async function addWash(type) {
  if (!state.vehicleId) {
    showToast("Please register a vehicle first.", "error");
    goToStep(1);
    return;
  }

  const card = document.getElementById("wash-" + type);
  if (card.classList.contains("selected")) {
    showToast(capitalize(type) + " wash is already added.", "info");
    return;
  }

  card.style.pointerEvents = "none";
  showLoading("Adding " + type + " wash…");

  try {
    await postJSON("/add_wash", { vehicle_id: state.vehicleId, type });
    state.addedWashes.push({ type, price: WASH_PRICES[type] });
    card.classList.add("selected");
    saveState();
    renderWashList();
    showToast(capitalize(type) + " wash added!", "success");
  } catch (err) {
    showToast(err.message, "error");
  } finally {
    card.style.pointerEvents = "";
    hideLoading();
  }
}

function renderWashList() {
  const list = document.getElementById("washList");
  if (!state.addedWashes.length) {
    list.innerHTML = '<li class="empty-msg">No wash selected yet.</li>';
    return;
  }
  list.innerHTML = state.addedWashes.map(w =>
    `<li>${capitalize(w.type)} Wash
       <span style="margin-left:auto;font-weight:700;color:#14b8a6">
         ₹${w.price.toLocaleString()}
       </span>
     </li>`
  ).join("");
}


// ── STEP 5: BILL  →  GET /bill/<vehicle_id> ──────────────────────────────────
async function loadBill() {
  if (!state.vehicleId) {
    showToast("No vehicle registered.", "error");
    return;
  }
  showLoading("Generating bill…");
  try {
    const res  = await fetch(API_URL + "/bill/" + state.vehicleId);
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Could not load bill");
    renderBill(data);
    goToStep(5);
    showToast("Bill generated!", "success");
  } catch (err) {
    showToast(err.message, "error");
  } finally {
    hideLoading();
  }
}

function renderBill(data) {

  // ── 1. Vehicle meta strip ─────────────────────────────────────────────────
  document.getElementById("billMeta").innerHTML = `
    <div class="bill-meta-item">
      <label>Customer</label>
      <span>${data.customer_name}</span>
    </div>
    <div class="bill-meta-item">
      <label>Vehicle No.</label>
      <span>${data.vehicle_number}</span>
    </div>
    <div class="bill-meta-item">
      <label>Brand</label>
      <span>${data.brand}</span>
    </div>`;

  // ── 2. Summary cards (subtotals per category) ─────────────────────────────
  const svcTotal  = data.services.reduce((a, s) => a + Number(s.price), 0);
  const partTotal = data.parts.reduce((a, p) => a + Number(p.price), 0);
  const washTotal = data.washes.reduce((a, w) => a + Number(w.price), 0);

  document.getElementById("billSummary").innerHTML = `
    <div class="bill-summary-card bsc-service">
      <div class="bsc-icon"><i class="fas fa-wrench"></i></div>
      <div>
        <div class="bsc-label">Services (${data.services.length})</div>
        <div class="bsc-value">₹${svcTotal.toLocaleString()}</div>
      </div>
    </div>
    <div class="bill-summary-card bsc-part">
      <div class="bsc-icon"><i class="fas fa-cogs"></i></div>
      <div>
        <div class="bsc-label">Parts (${data.parts.length})</div>
        <div class="bsc-value">₹${partTotal.toLocaleString()}</div>
      </div>
    </div>
    <div class="bill-summary-card bsc-wash">
      <div class="bsc-icon"><i class="fas fa-shower"></i></div>
      <div>
        <div class="bsc-label">Washes (${data.washes.length})</div>
        <div class="bsc-value">₹${washTotal.toLocaleString()}</div>
      </div>
    </div>`;

  // ── 3. Itemized table rows ────────────────────────────────────────────────
  const rows = [];
  let i = 1;

  data.services.forEach(s => {
    rows.push(`
      <tr>
        <td style="color:var(--gray-400);font-size:12px">${i++}</td>
        <td><strong>${s.name}</strong></td>
        <td><span class="category-badge badge-service"><i class="fas fa-wrench"></i> Service</span></td>
        <td><strong>₹${Number(s.price).toLocaleString()}</strong></td>
      </tr>`);
  });

  data.parts.forEach(p => {
    rows.push(`
      <tr>
        <td style="color:var(--gray-400);font-size:12px">${i++}</td>
        <td><strong>${p.name}</strong></td>
        <td><span class="category-badge badge-part"><i class="fas fa-cogs"></i> Part</span></td>
        <td><strong>₹${Number(p.price).toLocaleString()}</strong></td>
      </tr>`);
  });

  data.washes.forEach(w => {
    rows.push(`
      <tr>
        <td style="color:var(--gray-400);font-size:12px">${i++}</td>
        <td><strong>${capitalize(w.type)} Wash</strong></td>
        <td><span class="category-badge badge-wash"><i class="fas fa-shower"></i> Wash</span></td>
        <td><strong>₹${Number(w.price).toLocaleString()}</strong></td>
      </tr>`);
  });

  if (!rows.length) {
    rows.push(`
      <tr>
        <td colspan="4"
            style="text-align:center;color:var(--gray-400);font-style:italic;padding:24px">
          No items added to this job card.
        </td>
      </tr>`);
  }

  document.getElementById("billBody").innerHTML = rows.join("");
  document.getElementById("billTotal").textContent =
    "₹" + Number(data.total_price).toLocaleString();

  // ── 4. Bill footer: generated time + vehicle ID ───────────────────────────
  const now = new Date();
  const dateStr = now.toLocaleDateString("en-IN", {
    day: "2-digit", month: "short", year: "numeric"
  });
  const timeStr = now.toLocaleTimeString("en-IN", {
    hour: "2-digit", minute: "2-digit", hour12: true
  });

  document.getElementById("billFooter").innerHTML = `
    <div class="bill-footer-text">
      <i class="fas fa-calendar-alt"></i>
      Generated on <strong>${dateStr}</strong> at <strong>${timeStr}</strong>
    </div>
    <div class="bill-footer-id">ID: ${data.vehicle_id || state.vehicleId}</div>`;
}


// ── PRINT ─────────────────────────────────────────────────────────────────────
function printBill() {
  window.print();
}


// ── START NEW ─────────────────────────────────────────────────────────────────
function startNew() {
  clearState();
  document.getElementById("registerForm").reset();
  document.getElementById("regSuccess").classList.add("hidden");
  hideAlert("regAlert", "regAlertMsg");

  // Clear all valid/error styling
  ["custName","vehicleNumber","brand","partName","partPrice"].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.classList.remove("input-valid","input-error");
  });
  ["err-custName","err-vehicleNumber","err-brand","err-partName","err-partPrice"]
    .forEach(id => {
      const el = document.getElementById(id);
      if (el) el.classList.add("hidden");
    });

  document.getElementById("partName").value  = "";
  document.getElementById("partPrice").value = "";

  document.querySelectorAll(".service-card").forEach(c => c.classList.remove("selected"));
  document.querySelectorAll(".wash-card").forEach(c => c.classList.remove("selected"));

  renderServiceList();
  renderPartList();
  renderWashList();

  goToStep(1);
  showToast("Ready for a new vehicle!", "success");
}


// ── HELPERS ───────────────────────────────────────────────────────────────────
function capitalize(str) {
  return str.charAt(0).toUpperCase() + str.slice(1);
}
