import { initializeApp } from
"https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";

import {
  getDatabase,
  ref,
  onValue
} from
"https://www.gstatic.com/firebasejs/10.7.1/firebase-database.js";

const firebaseConfig = {
  apiKey: "AIzaSyBBToRSf1El5qwKC6etBdPHpZDQWyVvGDY",
  databaseURL:
  "https://eyantra-pi-default-rtdb.asia-southeast1.firebasedatabase.app"
};

const app = initializeApp(firebaseConfig);
const db = getDatabase(app);

const basePath = "plots/plot_1/nodes/1";
const historyRef = ref(db, basePath + "/history");

const tableBody =
  document.querySelector("#historyTable tbody");

onValue(historyRef, (snapshot) => {

  tableBody.innerHTML = "";

  const data = snapshot.val();
  if (!data) return;

  const records = [];

  Object.keys(data).forEach(key => {

    if (isNaN(Number(key))) return;

    records.push({
      time: Number(key),
      level: data[key].waterLevel,
      gate: data[key].gateStatus
    });
  });

  records.sort((a,b) => b.time - a.time);

  records.forEach(record => {

    const row =
      document.createElement("tr");

    const formattedTime =
      new Date(record.time * 1000)
      .toLocaleString();

    row.innerHTML = `
      <td>${formattedTime}</td>
      <td>${record.level}</td>
      <td>${record.gate}</td>
    `;

    tableBody.appendChild(row);
  });

});