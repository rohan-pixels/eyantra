import { initializeApp } from
"https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";

import {
  getDatabase,
  ref,
  onValue,
  update,
  get,
  set,
  query,
  limitToLast
} from
"https://www.gstatic.com/firebasejs/10.7.1/firebase-database.js";

/* =========================
   FIREBASE CONFIG
========================= */

const firebaseConfig = {
  apiKey: "AIzaSyBBToRSf1El5qwKC6etBdPHpZDQWyVvGDY",
  databaseURL:
  "https://eyantra-pi-default-rtdb.asia-southeast1.firebasedatabase.app"
};

const app = initializeApp(firebaseConfig);
const db = getDatabase(app);

const basePath = "plots/plot_1/nodes/1";

const liveRef = ref(db, basePath + "/liveData");
const historyBaseRef = ref(db, basePath + "/history");
const historyQuery = query(historyBaseRef, limitToLast(20));
const settingsRef = ref(db, basePath + "/settings");

let lastLoggedLevel = null;

document.addEventListener("DOMContentLoaded", () => {

  const waterEl = document.getElementById("waterLevel");
  const gateEl = document.getElementById("gateStatus");
  const statusEl = document.getElementById("status");

  const targetInput = document.getElementById("targetInput");
  const updateBtn = document.getElementById("updateBtn");

  const toast = document.getElementById("toast");

  /* =========================
     TOAST FUNCTION
  ========================= */

  function showToast(message) {
    toast.innerText = message;
    toast.classList.add("show");

    setTimeout(() => {
      toast.classList.remove("show");
    }, 2500);
  }

  /* =========================
     LIVE DATA LISTENER
  ========================= */

  onValue(liveRef, async (snapshot) => {

    const data = snapshot.val();
    if (!data) return;

    statusEl.innerText = "LIVE";

    const level = Number(data.waterLevel);
    const gate = data.gateStatus;

    waterEl.innerText = level.toFixed(2) + " cm";
    gateEl.innerText = gate;

    gateEl.style.color =
      gate === "OPEN"
        ? "#00F5A0"
        : "#FF3B30";

    if (level === lastLoggedLevel) return;

    lastLoggedLevel = level;

    const realTimestamp =
      Math.floor(Date.now() / 1000);

    await set(
      ref(db, basePath + "/history/" + realTimestamp),
      {
        waterLevel: level,
        gateStatus: gate
      }
    );

  });

  /* =========================
     CHART
  ========================= */

  const ctx = document.getElementById("chart").getContext("2d");

  const chart = new Chart(ctx, {
    type: "line",
    data: {
      labels: [],
      datasets: [{
        label: "Water Level (cm)",
        data: [],
        borderColor: "#00F5A0",
        backgroundColor: "rgba(0,245,160,0.15)",
        borderWidth: 3,
        tension: 0.4,
        fill: true,
        pointRadius: 3
      }]
    },
    options: {
      responsive: true,
      animation: false
    }
  });

  onValue(historyQuery, (snapshot) => {

    const data = snapshot.val();
    if (!data) return;

    const records = [];

    Object.keys(data).forEach(key => {

      if (isNaN(Number(key))) return;

      records.push({
        time: Number(key),
        level: Number(data[key].waterLevel)
      });
    });

    records.sort((a, b) => a.time - b.time);

    chart.data.labels = [];
    chart.data.datasets[0].data = [];

    records.forEach(record => {

      const formattedTime =
        new Date(record.time * 1000)
        .toLocaleTimeString();

      chart.data.labels.push(formattedTime);
      chart.data.datasets[0].data.push(record.level);
    });

    chart.update();
  });

  /* =========================
     UPDATE TARGET BUTTON
  ========================= */

  updateBtn.addEventListener("click", async () => {

    const target = parseFloat(targetInput.value);

    if (isNaN(target)) {
      showToast("Enter valid number");
      return;
    }

    const snap = await get(settingsRef);
    const currentCommand = snap.val()?.commandId || 0;

    await update(settingsRef, {
      targetLevel: target,
      commandId: currentCommand + 1
    });

    showToast("Target Updated");
  });

});