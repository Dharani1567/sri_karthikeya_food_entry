// ============================================================
// STEP 1: Paste YOUR Firebase config here
// Get it from: console.firebase.google.com
//   → Project Settings → scroll down → Your apps → </> Web
// ============================================================
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyCgOacsAeJ_cSHlbKVP7RQyW_cXKlAjhpA",
  authDomain: "food-6b26b.firebaseapp.com",
  databaseURL: "https://food-6b26b-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "food-6b26b",
  storageBucket: "food-6b26b.firebasestorage.app",
  messagingSenderId: "317688051095",
  appId: "1:317688051095:web:fa13d69e46628c8710c0d2",
  measurementId: "G-VYLD7BHCSM"
};

// ============================================================
// INIT — Firebase compat SDK (loaded via <script> tag, no npm)
// ============================================================
firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();

const syncEl = document.getElementById("sync-status");

let rates     = { veg: 80, nonveg: 120, special: 100 };
let companies = [];
let entries   = [];

// ============================================================
// HELPERS
// ============================================================
const today = () => new Date().toISOString().split("T")[0];
const fmt   = (n) => "₹" + Number(n).toLocaleString("en-IN");

function calcCost(v, n, s) {
  return v * rates.veg + n * rates.nonveg + s * rates.special;
}

function showToast(msg) {
  const t = document.getElementById("toast");
  t.textContent = msg;
  t.classList.add("show");
  setTimeout(() => t.classList.remove("show"), 2500);
}

// ============================================================
// TAB NAVIGATION
// ============================================================
document.querySelectorAll(".nav-btn").forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".nav-btn").forEach(b => b.classList.remove("active"));
    document.querySelectorAll(".tab").forEach(t => t.classList.remove("active"));
    btn.classList.add("active");
    document.getElementById("tab-" + btn.dataset.tab).classList.add("active");
    if (btn.dataset.tab === "history")   renderHistory(entries);
    if (btn.dataset.tab === "companies") renderCompanies();
    if (btn.dataset.tab === "report") {
      const m = document.getElementById("report-month");
      if (!m.value) m.value = today().slice(0, 7);
    }
  });
});

// ============================================================
// RATES
// ============================================================
async function loadRates() {
  try {
    const snap = await db.collection("rates").get();
    snap.forEach(d => {
      const r = d.data();
      rates.veg     = r.veg     ?? 80;
      rates.nonveg  = r.nonveg  ?? 120;
      rates.special = r.special ?? 100;
    });
    document.getElementById("rate-veg").value     = rates.veg;
    document.getElementById("rate-nonveg").value  = rates.nonveg;
    document.getElementById("rate-special").value = rates.special;
  } catch (e) { console.error("loadRates", e); }
}

document.getElementById("save-rates-btn").addEventListener("click", async () => {
  rates.veg     = +document.getElementById("rate-veg").value     || 0;
  rates.nonveg  = +document.getElementById("rate-nonveg").value  || 0;
  rates.special = +document.getElementById("rate-special").value || 0;
  try {
    await db.collection("rates").doc("default").set(rates);
    const msg = document.getElementById("rate-saved-msg");
    msg.style.display = "inline";
    setTimeout(() => msg.style.display = "none", 2500);
    showToast("Rates saved!");
  } catch (e) { showToast("Error saving rates: " + e.message); }
});

// ============================================================
// COMPANIES — real-time listener
// ============================================================
function listenCompanies() {
  db.collection("companies").onSnapshot(snap => {
    companies = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    renderCompanies();
    populateCompanyDropdowns();
    syncEl.textContent = "🟢 Connected";
    syncEl.className   = "sync-status connected";
  }, err => {
    syncEl.textContent = "🔴 Error: " + err.message;
    syncEl.className   = "sync-status error";
  });
}

document.getElementById("add-company-btn").addEventListener("click", async () => {
  const name    = document.getElementById("co-name").value.trim();
  const contact = document.getElementById("co-contact").value.trim();
  const phone   = document.getElementById("co-phone").value.trim();
  if (!name) { showToast("Enter a company name"); return; }
  if (companies.find(c => c.name.toLowerCase() === name.toLowerCase())) {
    showToast("Company already exists"); return;
  }
  try {
    await db.collection("companies").add({ name, contact, phone });
    document.getElementById("co-name").value    = "";
    document.getElementById("co-contact").value = "";
    document.getElementById("co-phone").value   = "";
    showToast("Company added!");
  } catch (e) { showToast("Error: " + e.message); }
});

function deleteCompany(id) {
  if (!confirm("Delete this company?")) return;
  db.collection("companies").doc(id).delete()
    .then(() => showToast("Company deleted"))
    .catch(e => showToast("Error: " + e.message));
}

function renderCompanies() {
  const tb = document.querySelector("#companies-table tbody");
  if (!companies.length) {
    tb.innerHTML = `<tr><td colspan="6"><div class="empty-state">No companies yet. Add one above.</div></td></tr>`;
    return;
  }
  tb.innerHTML = companies.map(c => {
    const ces    = entries.filter(e => e.company === c.name);
    const total  = ces.reduce((a, e) => a + e.veg + e.nonveg + e.special, 0);
    const billed = ces.reduce((a, e) => a + e.cost, 0);
    return `<tr>
      <td><span class="badge badge-company">${c.name}</span></td>
      <td>${c.contact || "—"}</td>
      <td>${c.phone   || "—"}</td>
      <td>${total}</td>
      <td>${fmt(billed)}</td>
      <td><button class="btn-danger" onclick="deleteCompany('${c.id}')">🗑 Delete</button></td>
    </tr>`;
  }).join("");
}

function populateCompanyDropdowns() {
  const opts = companies.map(c => `<option value="${c.name}">${c.name}</option>`).join("");

  document.getElementById("entry-company").innerHTML =
    `<option value="">-- Select Company --</option>` + opts;

  document.getElementById("filter-company").innerHTML =
    `<option value="">All Companies</option>` + opts;

  const pdfSelect = document.getElementById("pdf-company");
  if (pdfSelect) {
    pdfSelect.innerHTML =
      `<option value="">All Companies</option>` + opts;
  }
}

// ============================================================
// ENTRIES — real-time listener
// ============================================================
function listenEntries() {
  db.collection("entries").orderBy("ts", "desc").onSnapshot(snap => {
    entries = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    renderTodayTable();
    updateDailySummary();
    renderCompanies();
  });
}

document.getElementById("add-entry-btn").addEventListener("click", async () => {
  const date    = document.getElementById("entry-date").value || today();
  const company = document.getElementById("entry-company").value;
  const meal    = document.getElementById("e-meal").value;
  const v       = +document.getElementById("e-veg").value     || 0;
  const n       = +document.getElementById("e-nonveg").value  || 0;
  const s       = +document.getElementById("e-special").value || 0;

  if (!company)        { showToast("Please select a company"); return; }
  if (v + n + s === 0) { showToast("Enter at least 1 member"); return; }

  const cost = calcCost(v, n, s);
  try {
    await db.collection("entries").add({
      date, company, meal,
      veg: v, nonveg: n, special: s, cost,
      ts: firebase.firestore.Timestamp.fromDate(new Date(date + "T12:00:00"))
    });
    document.getElementById("e-veg").value     = 0;
    document.getElementById("e-nonveg").value  = 0;
    document.getElementById("e-special").value = 0;
    updatePreview();
    showToast("Entry added!");
  } catch (e) { showToast("Error: " + e.message); console.error(e); }
});

function deleteEntry(id) {
  if (!confirm("Delete this entry?")) return;
  db.collection("entries").doc(id).delete()
    .then(() => showToast("Entry deleted"))
    .catch(e => showToast("Error: " + e.message));
}

function updatePreview() {
  const v = +document.getElementById("e-veg").value     || 0;
  const n = +document.getElementById("e-nonveg").value  || 0;
  const s = +document.getElementById("e-special").value || 0;
  document.getElementById("entry-preview").textContent = fmt(calcCost(v, n, s));
}
["e-veg","e-nonveg","e-special"].forEach(id =>
  document.getElementById(id).addEventListener("input", updatePreview)
);

function renderTodayTable() {
  const d   = document.getElementById("entry-date").value || today();
  const day = entries.filter(e => e.date === d);
  const tb  = document.querySelector("#today-table tbody");
  const tf  = document.querySelector("#today-table tfoot");

  if (!day.length) {
    tb.innerHTML = `<tr><td colspan="8"><div class="empty-state">No entries for this date yet.</div></td></tr>`;
    tf.innerHTML = "";
    return;
  }
  tb.innerHTML = day.map(e => `<tr>
    <td><span class="badge badge-company">${e.company}</span></td>
    <td>${e.meal}</td>
    <td>${e.veg}</td><td>${e.nonveg}</td><td>${e.special}</td>
    <td>${e.veg + e.nonveg + e.special}</td>
    <td>${fmt(e.cost)}</td>
    <td><button class="btn-danger" onclick="deleteEntry('${e.id}')">🗑</button></td>
  </tr>`).join("");

  const totV = day.reduce((a,e)=>a+e.veg,0);
  const totN = day.reduce((a,e)=>a+e.nonveg,0);
  const totS = day.reduce((a,e)=>a+e.special,0);
  const totC = day.reduce((a,e)=>a+e.cost,0);
  tf.innerHTML = `<tr>
    <td colspan="2">Total</td>
    <td>${totV}</td><td>${totN}</td><td>${totS}</td>
    <td>${totV+totN+totS}</td><td>${fmt(totC)}</td><td></td>
  </tr>`;
}

function updateDailySummary() {
  const d   = document.getElementById("entry-date").value || today();
  const day = entries.filter(e => e.date === d);
  document.getElementById("s-members").textContent = day.reduce((a,e)=>a+e.veg+e.nonveg+e.special,0);
  document.getElementById("s-veg").textContent     = day.reduce((a,e)=>a+e.veg,0);
  document.getElementById("s-nonveg").textContent  = day.reduce((a,e)=>a+e.nonveg,0);
  document.getElementById("s-cost").textContent    = fmt(day.reduce((a,e)=>a+e.cost,0));
}

document.getElementById("entry-date").addEventListener("change", () => {
  renderTodayTable();
  updateDailySummary();
});

// ============================================================
// HISTORY
// ============================================================
function renderHistory(data) {
  const list = data || entries;
  const tb   = document.querySelector("#history-table tbody");
  document.getElementById("h-entries").textContent  = list.length;
  document.getElementById("h-members").textContent  = list.reduce((a,e)=>a+e.veg+e.nonveg+e.special,0);
  document.getElementById("h-revenue").textContent  = fmt(list.reduce((a,e)=>a+e.cost,0));

  if (!list.length) {
    tb.innerHTML = `<tr><td colspan="9"><div class="empty-state">No entries found.</div></td></tr>`;
    return;
  }
  tb.innerHTML = list.map(e => `<tr>
    <td>${e.date}</td>
    <td><span class="badge badge-company">${e.company}</span></td>
    <td>${e.meal}</td>
    <td>${e.veg}</td><td>${e.nonveg}</td><td>${e.special}</td>
    <td>${e.veg+e.nonveg+e.special}</td>
    <td>${fmt(e.cost)}</td>
    <td><button class="btn-danger" onclick="deleteEntry('${e.id}')">🗑</button></td>
  </tr>`).join("");
}

document.getElementById("apply-filter-btn").addEventListener("click", () => {
  const co   = document.getElementById("filter-company").value;
  const from = document.getElementById("filter-from").value;
  const to   = document.getElementById("filter-to").value;
  let filtered = [...entries];
  if (co)   filtered = filtered.filter(e => e.company === co);
  if (from) filtered = filtered.filter(e => e.date >= from);
  if (to)   filtered = filtered.filter(e => e.date <= to);
  renderHistory(filtered);
});

document.getElementById("clear-filter-btn").addEventListener("click", () => {
  document.getElementById("filter-company").value = "";
  document.getElementById("filter-from").value    = "";
  document.getElementById("filter-to").value      = "";
  renderHistory(entries);
});

// ============================================================
// MONTHLY REPORT
// ============================================================
document.getElementById("gen-report-btn").addEventListener("click", () => {
  const month = document.getElementById("report-month").value;
  if (!month) { showToast("Select a month"); return; }

  const monthly = entries.filter(e => e.date.startsWith(month));
  const out = document.getElementById("report-output");

  if (!monthly.length) {
    out.innerHTML = `<div class="empty-state">No entries for ${month}</div>`;
    return;
  }

  const byCompany = {};
  monthly.forEach(e => {
    if (!byCompany[e.company]) byCompany[e.company] = [];
    byCompany[e.company].push(e);
  });

  let html = `<h2 style="margin-bottom:16px;font-size:18px">Report: ${month}</h2>`;
  Object.entries(byCompany).forEach(([co, ces]) => {
    const totV = ces.reduce((a,e)=>a+e.veg,0);
    const totN = ces.reduce((a,e)=>a+e.nonveg,0);
    const totS = ces.reduce((a,e)=>a+e.special,0);
    const totC = ces.reduce((a,e)=>a+e.cost,0);
    const days = [...new Set(ces.map(e=>e.date))].length;
    html += `<div class="report-company-card">
      <h3><span class="badge badge-company">${co}</span></h3>
      <div class="table-wrap"><table>
        <thead><tr><th>Date</th><th>Meal</th><th>Veg</th><th>Non-Veg</th><th>Special</th><th>Members</th><th>Cost</th></tr></thead>
        <tbody>${ces.map(e=>`<tr>
          <td>${e.date}</td><td>${e.meal}</td>
          <td>${e.veg}</td><td>${e.nonveg}</td><td>${e.special}</td>
          <td>${e.veg+e.nonveg+e.special}</td><td>${fmt(e.cost)}</td>
        </tr>`).join("")}</tbody>
      </table></div>
      <div class="report-totals">
        <div class="report-total-item">Days: <span>${days}</span></div>
        <div class="report-total-item">Veg: <span>${totV}</span></div>
        <div class="report-total-item">Non-Veg: <span>${totN}</span></div>
        <div class="report-total-item">Special: <span>${totS}</span></div>
        <div class="report-total-item">Members: <span>${totV+totN+totS}</span></div>
        <div class="report-total-item" style="color:var(--blue)">Subtotal: <span>${fmt(totC)}</span></div>
      </div>
    </div>`;
  });

  const grandTotal = monthly.reduce((a,e)=>a+e.cost,0);
  html += `<div class="report-grand">
    <div class="label">Grand Total for ${month}</div>
    <div class="val">${fmt(grandTotal)}</div>
  </div>`;
  out.innerHTML = html;
  document.getElementById('pdf-all-btn').style.display = 'inline-block';
});


// ============================================================
// PDF GENERATION
// ============================================================
// ============================================================
// PDF GENERATION
// ============================================================

function generatePDF(month, byCompany) {
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF();

  Object.entries(byCompany).forEach(([company, companyEntries], companyIndex) => {
    if (companyIndex > 0) doc.addPage();

    const pageW = doc.internal.pageSize.getWidth();

    // Header
    doc.setFont("helvetica", "bold");
    doc.setFontSize(16);
    doc.text("SRI KARTHIKEYA DELUXE MESS", pageW / 2, 15, { align: "center" });

    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.text("SOMAJIGUDA, HYDERABAD - 500082", pageW / 2, 22, { align: "center" });
    doc.text("PH: 9246193456", pageW / 2, 28, { align: "center" });

    // Better month title
    const prettyMonth = new Date(month + "-01")
      .toLocaleString("en-IN", {
        month: "long",
        year: "numeric"
      })
      .toUpperCase();

    doc.setFont("helvetica", "bold");
    doc.setFontSize(13);
    doc.text(`${prettyMonth} BILL - ${company}`, pageW / 2, 40, {
      align: "center"
    });

    // EXACT SAMPLE FORMAT GROUPING
    const grouped = {
      "VEG MEALS": {
        members: [],
        dates: new Set(),
        totalMeals: 0,
        rate: rates.veg,
        amount: 0
      },
      "EGG MEALS": {
        members: [],
        dates: new Set(),
        totalMeals: 0,
        rate: rates.nonveg,
        amount: 0
      },
      "SPECIAL": {
        members: [],
        dates: new Set(),
        totalMeals: 0,
        rate: rates.special,
        amount: 0
      }
    };

    companyEntries.forEach(e => {
      if (e.veg > 0) {
        grouped["VEG MEALS"].members.push(e.veg);
        grouped["VEG MEALS"].dates.add(e.date);
        grouped["VEG MEALS"].totalMeals += e.veg;
        grouped["VEG MEALS"].amount += e.veg * rates.veg;
      }

      if (e.nonveg > 0) {
        grouped["EGG MEALS"].members.push(e.nonveg);
        grouped["EGG MEALS"].dates.add(e.date);
        grouped["EGG MEALS"].totalMeals += e.nonveg;
        grouped["EGG MEALS"].amount += e.nonveg * rates.nonveg;
      }

      if (e.special > 0) {
        grouped["SPECIAL"].members.push(e.special);
        grouped["SPECIAL"].dates.add(e.date);
        grouped["SPECIAL"].totalMeals += e.special;
        grouped["SPECIAL"].amount += e.special * rates.special;
      }
    });

    let sl = 1;
    const rows = [];

    Object.entries(grouped).forEach(([label, data]) => {
      if (data.totalMeals === 0) return;

      const personsPerDay = Math.max(...data.members);
      const days = data.dates.size;

      rows.push([
        sl++,
        label,
        personsPerDay,
        days,
        data.totalMeals,
        data.rate,
        data.amount
      ]);
    });

    const total = rows.reduce((sum, row) => sum + row[6], 0);

    doc.autoTable({
      startY: 52,
      head: [[
        "Sl. No.",
        "Description",
        "No. of Persons (Per Day)",
        "Days",
        "Total Meals",
        "Rate",
        "Amount"
      ]],
      body: rows,
      foot: [[
        "",
        "Total",
        "",
        "",
        "",
        "",
        total
      ]],
      theme: "grid",
      styles: {
        fontSize: 10,
        halign: "center"
      },
      headStyles: {
        fillColor: [245, 245, 245],
        textColor: 0,
        fontStyle: "bold"
      },
      footStyles: {
        fillColor: [245, 245, 245],
        textColor: 0,
        fontStyle: "bold"
      }
    });
  });

  doc.save(`mess-bill-${month}.pdf`);
}
document.getElementById("pdf-all-btn").addEventListener("click", () => {
  const month = document.getElementById("report-month").value;
  const selectedCompany = document.getElementById("pdf-company").value;

  if (!month) {
    showToast("Select a month");
    return;
  }

  let monthly = entries.filter(e => e.date.startsWith(month));

  if (selectedCompany) {
    monthly = monthly.filter(e => e.company === selectedCompany);
  }

  if (!monthly.length) {
    showToast("No data found");
    return;
  }

  const byCompany = {};

  monthly.forEach(e => {
    if (!byCompany[e.company]) {
      byCompany[e.company] = [];
    }
    byCompany[e.company].push(e);
  });

  generatePDF(month, byCompany);
  showToast("PDF downloaded!");
});
 





// ============================================================
// EXPOSE globals for inline onclick handlers
// ============================================================
window.deleteEntry   = deleteEntry;
window.deleteCompany = deleteCompany;

// ============================================================
// BOOT
// ============================================================
document.getElementById("entry-date").value = today();
syncEl.textContent = "⚡ Connecting...";
loadRates().then(() => {
  listenCompanies();
  listenEntries();
});