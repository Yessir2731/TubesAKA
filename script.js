/* =====================================================
   Menara Hanoi: perbandingan algoritma iteratif vs rekursif
   Bagian file ini:
   1. Konstanta & elemen HTML
   2. Algoritma Menara Hanoi (iteratif & rekursif)
   3. Pengukuran waktu
   4. Menampilkan tabel
   5. Menggambar grafik
   6. Tombol & alur utama
   ===================================================== */


/* ---------- 1. Konstanta & elemen HTML ---------- */

const MAX_N = 25;              // batas n supaya browser tidak hang
const TARGET_MOVES = 200000;   // total langkah per pengukuran (untuk n kecil diulang)

const sizesInput  = document.getElementById("sizes-input");
const runButton   = document.getElementById("run-button");
const logCheckbox = document.getElementById("log-scale");
const statusText  = document.getElementById("status");
const resultBody  = document.getElementById("result-body");
const chartBox    = document.getElementById("chart");

let results = [];  // isi: { n, iterative, recursive } (waktu dalam ms, null jika tidak dijalankan)


/* ---------- 2. Algoritma Menara Hanoi ---------- */

// Membuat 3 tiang. Tiang 0 berisi n cakram (n paling bawah, 1 paling atas).
function createPegs(n) {
  const pegs = [[], [], []];
  for (let disk = n; disk >= 1; disk--) {
    pegs[0].push(disk);
  }
  return pegs;
}

// Memindahkan satu cakram dari tiang "from" ke tiang "to".
function moveDisk(pegs, from, to) {
  pegs[to].push(pegs[from].pop());
}

// --- Versi REKURSIF ---
// Pindahkan n cakram: (n-1) ke tiang bantu, 1 ke tujuan, lalu (n-1) ke tujuan.
function hanoiRecursive(n) {
  const pegs = createPegs(n);
  let moves = 0;

  function solve(count, from, to, helper) {
    if (count === 0) return;               // basis rekursi
    solve(count - 1, from, helper, to);    // 1) (n-1) cakram ke tiang bantu
    moveDisk(pegs, from, to);              // 2) cakram terbesar ke tujuan
    moves++;
    solve(count - 1, helper, to, from);    // 3) (n-1) cakram ke tujuan
  }

  solve(n, 0, 2, 1);
  return moves;
}

// --- Versi ITERATIF ---
// Aturan siklik: untuk langkah ke-i, lihat sisa i mod 3:
//   1 -> pindah antara tiang asal dan tiang tujuan
//   2 -> pindah antara tiang asal dan tiang bantu
//   0 -> pindah antara tiang bantu dan tiang tujuan
// Jika n genap, peran tiang tujuan dan tiang bantu ditukar.
// "Pindah antara dua tiang" = cakram yang lebih kecil selalu pindah ke tiang lain.
function hanoiIterative(n) {
  const pegs = createPegs(n);
  const totalMoves = 2 ** n - 1;
  let moves = 0;

  const source = 0;
  const target = (n % 2 === 0) ? 1 : 2;
  const helper = (n % 2 === 0) ? 2 : 1;

  for (let step = 1; step <= totalMoves; step++) {
    let pegA, pegB;
    const rule = step % 3;

    if (rule === 1)      { pegA = source; pegB = target; }
    else if (rule === 2) { pegA = source; pegB = helper; }
    else                 { pegA = helper; pegB = target; }

    moveSmallerDisk(pegs, pegA, pegB);
    moves++;
  }
  return moves;
}

// Memindahkan cakram yang lebih kecil di antara dua tiang (selalu legal).
function moveSmallerDisk(pegs, pegA, pegB) {
  const topA = pegs[pegA][pegs[pegA].length - 1];  // undefined jika tiang kosong
  const topB = pegs[pegB][pegs[pegB].length - 1];

  const aIsSmaller = (topA !== undefined) && (topB === undefined || topA < topB);

  if (aIsSmaller) moveDisk(pegs, pegA, pegB);
  else            moveDisk(pegs, pegB, pegA);
}


/* ---------- 3. Pengukuran waktu ---------- */

// Mengukur rata-rata waktu (ms) satu kali eksekusi algoritma.
// Untuk n kecil, algoritma diulang beberapa kali agar waktunya terukur.
function measureTime(algorithm, n) {
  const moves = 2 ** n - 1;
  const repeats = Math.max(1, Math.floor(TARGET_MOVES / moves));

  if (moves < 1e6) algorithm(n);   // pemanasan, tidak dihitung

  const start = performance.now();
  for (let i = 0; i < repeats; i++) {
    algorithm(n);
  }
  const end = performance.now();

  return (end - start) / repeats;
}


/* ---------- 4. Menampilkan tabel ---------- */

function formatTime(ms) {
  if (ms === null) return "-";
  if (ms < 0.01)   return ms.toExponential(2);
  return ms.toFixed(3);
}

function renderTable() {
  resultBody.innerHTML = results.map(row => `
    <tr>
      <td>${row.n}</td>
      <td>${(2 ** row.n - 1).toLocaleString("id-ID")}</td>
      <td>${formatTime(row.iterative)}</td>
      <td>${formatTime(row.recursive)}</td>
    </tr>
  `).join("");
}


/* ---------- 5. Menggambar grafik (SVG) ---------- */

function renderChart() {
  const width = 640, height = 300;
  const margin = { left: 56, right: 12, top: 14, bottom: 34 };
  const useLog = logCheckbox.checked;

  // Garis yang digambar (hanya yang punya data)
  const lines = [
    { key: "iterative", label: "Iteratif", color: "var(--iterative)" },
    { key: "recursive", label: "Rekursif", color: "var(--recursive)" },
  ].filter(line => results.some(row => row[line.key] !== null));

  const allTimes = results
    .flatMap(row => lines.map(line => row[line.key]))
    .filter(t => t !== null);

  if (allTimes.length === 0) { chartBox.innerHTML = ""; return; }

  // Mengubah waktu ke nilai sumbu Y (linear atau log10)
  const scaleValue = t => useLog ? Math.log10(Math.max(t, 1e-4)) : t;

  let yMin = useLog ? Math.floor(scaleValue(Math.min(...allTimes))) : 0;
  let yMax = scaleValue(Math.max(...allTimes));
  if (useLog) yMax = Math.ceil(yMax);
  if (yMax <= yMin) yMax = yMin + 1;

  const sizes = results.map(row => row.n);
  const nMin = Math.min(...sizes);
  const nMax = Math.max(...sizes);

  // Posisi piksel
  const plotWidth  = width - margin.left - margin.right;
  const plotHeight = height - margin.top - margin.bottom;

  const xPos = n => nMax === nMin
    ? margin.left + plotWidth / 2
    : margin.left + (n - nMin) / (nMax - nMin) * plotWidth;

  const yPos = t => margin.top + (1 - (scaleValue(t) - yMin) / (yMax - yMin)) * plotHeight;

  let svg = `<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="Grafik running time">`;

  // Garis bantu & label sumbu Y
  for (let i = 0; i <= 4; i++) {
    const level = yMin + (yMax - yMin) * i / 4;
    const y = margin.top + (1 - i / 4) * plotHeight;
    const value = useLog ? 10 ** level : level;
    const label = useLog
      ? (value < 0.01 ? value.toExponential(0) : +value.toPrecision(2))
      : value.toFixed(1);

    svg += `<line class="grid" x1="${margin.left}" x2="${width - margin.right}" y1="${y}" y2="${y}"/>`;
    svg += `<text x="${margin.left - 6}" y="${y + 4}" text-anchor="end">${label}</text>`;
  }

  // Label sumbu X
  results.forEach(row => {
    svg += `<text x="${xPos(row.n)}" y="${height - 16}" text-anchor="middle">${row.n}</text>`;
  });
  svg += `<text x="${margin.left + plotWidth / 2}" y="${height - 3}" text-anchor="middle">n (jumlah cakram)</text>`;
  svg += `<text x="12" y="${height / 2}" transform="rotate(-90 12 ${height / 2})" text-anchor="middle">waktu (ms)</text>`;

  // Garis data + titik + legenda
  lines.forEach((line, index) => {
    const points = results.filter(row => row[line.key] !== null);
    const pointList = points.map(row => `${xPos(row.n)},${yPos(row[line.key])}`).join(" ");

    svg += `<polyline fill="none" stroke="${line.color}" stroke-width="2" points="${pointList}"/>`;
    points.forEach(row => {
      svg += `<circle cx="${xPos(row.n)}" cy="${yPos(row[line.key])}" r="3" fill="${line.color}"/>`;
    });

    const legendX = margin.left + 10 + index * 90;
    svg += `<rect x="${legendX}" y="${margin.top + 2}" width="10" height="10" fill="${line.color}"/>`;
    svg += `<text x="${legendX + 14}" y="${margin.top + 11}">${line.label}</text>`;
  });

  chartBox.innerHTML = svg + "</svg>";
}


/* ---------- 6. Tombol & alur utama ---------- */

// Membaca input "1,5,10" menjadi daftar angka yang valid (1..MAX_N, tanpa duplikat, terurut).
function readSizes() {
  const numbers = sizesInput.value
    .split(",")
    .map(text => parseInt(text.trim()))
    .filter(n => n >= 1 && n <= MAX_N);

  return [...new Set(numbers)].sort((a, b) => a - b);
}

function getSelectedMode() {
  return document.querySelector("input[name='mode']:checked").value;
}

// Memberi jeda agar tampilan sempat diperbarui di antara pengukuran.
function pause() {
  return new Promise(resolve => setTimeout(resolve, 20));
}

async function runExperiment() {
  const sizes = readSizes();
  if (sizes.length === 0) {
    statusText.textContent = `Masukkan n antara 1 dan ${MAX_N}.`;
    return;
  }

  const mode = getSelectedMode();
  runButton.disabled = true;
  results = [];

  for (const n of sizes) {
    statusText.textContent = `Menghitung n = ${n}...`;
    await pause();

    results.push({
      n: n,
      iterative: (mode !== "recursive") ? measureTime(hanoiIterative, n) : null,
      recursive: (mode !== "iterative") ? measureTime(hanoiRecursive, n) : null,
    });

    renderTable();
    renderChart();
  }

  statusText.textContent = "Selesai.";
  runButton.disabled = false;
}

// Menghubungkan tombol dengan fungsi
runButton.addEventListener("click", runExperiment);
logCheckbox.addEventListener("change", renderChart);

document.getElementById("preset-education").addEventListener("click", () => {
  sizesInput.value = "1,2,3,4,5,6";
});
document.getElementById("preset-large").addEventListener("click", () => {
  sizesInput.value = "1,5,10,15,18,20,22";
});
