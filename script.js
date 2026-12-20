const MAX_N = 25;
const TARGET_MOVES = 200000;
const EDUCATION_N = 6;

const PRESET_REPORT = "1,5,6,10,15,18,20,22";
const PRESET_EDUCATION = "1,2,3,4,5,6";

const sizesInput = document.getElementById("sizes-input");
const runButton = document.getElementById("run-button");
const statusText = document.getElementById("status");
const resultBody = document.getElementById("result-body");
const chartLinear = document.getElementById("chart-linear");
const chartLog = document.getElementById("chart-log");

let results = [];


function createPegs(n) {
  const pegs = [[], [], []];
  for (let disk = n; disk >= 1; disk--) {
    pegs[0].push(disk);
  }
  return pegs;
}

function moveDisk(pegs, from, to) {
  pegs[to].push(pegs[from].pop());
}

function hanoiRecursive(n) {
  const pegs = createPegs(n);
  let moves = 0;

  function solve(count, from, to, helper) {
    if (count === 0) return;
    solve(count - 1, from, helper, to);
    moveDisk(pegs, from, to);
    moves++;
    solve(count - 1, helper, to, from);
  }

  solve(n, 0, 2, 1);
  return moves;
}

function hanoiIterative(n) {
  const pegs = createPegs(n);
  const totalMoves = 2 ** n - 1;
  let moves = 0;

  const source = 0;
  const target = n % 2 === 0 ? 1 : 2;
  const helper = n % 2 === 0 ? 2 : 1;

  for (let step = 1; step <= totalMoves; step++) {
    const rule = step % 3;
    let pegA, pegB;

    if (rule === 1) {
      pegA = source;
      pegB = target;
    } else if (rule === 2) {
      pegA = source;
      pegB = helper;
    } else {
      pegA = helper;
      pegB = target;
    }

    moveSmallerDisk(pegs, pegA, pegB);
    moves++;
  }
  return moves;
}

function moveSmallerDisk(pegs, pegA, pegB) {
  const topA = pegs[pegA][pegs[pegA].length - 1];
  const topB = pegs[pegB][pegs[pegB].length - 1];
  const aIsSmaller = topA !== undefined && (topB === undefined || topA < topB);

  if (aIsSmaller) moveDisk(pegs, pegA, pegB);
  else moveDisk(pegs, pegB, pegA);
}


function measureTime(algorithm, n) {
  const moves = 2 ** n - 1;
  const repeats = Math.max(1, Math.floor(TARGET_MOVES / moves));

  if (moves < 1e6) algorithm(n);

  const start = performance.now();
  for (let i = 0; i < repeats; i++) {
    algorithm(n);
  }
  const end = performance.now();

  return (end - start) / repeats;
}


function formatTime(ms) {
  if (ms === null) return "-";
  if (ms < 0.01) return ms.toExponential(2);
  return ms.toFixed(3);
}

function formatSize(n) {
  return n === EDUCATION_N ? `${n} (Preset Pendidikan)` : `${n}`;
}

function renderTable() {
  resultBody.innerHTML = results.map(row => `
    <tr>
      <td>${formatSize(row.n)}</td>
      <td>${(2 ** row.n - 1).toLocaleString("id-ID")}</td>
      <td>${formatTime(row.iterative)}</td>
      <td>${formatTime(row.recursive)}</td>
    </tr>
  `).join("");
}


function renderChart(container, useLog) {
  const width = 640;
  const height = 300;
  const margin = { left: 56, right: 12, top: 14, bottom: 34 };
  const plotWidth = width - margin.left - margin.right;
  const plotHeight = height - margin.top - margin.bottom;

  const lines = [
    { key: "iterative", label: "Iteratif", color: "var(--iterative)" },
    { key: "recursive", label: "Rekursif", color: "var(--recursive)" },
  ].filter(line => results.some(row => row[line.key] !== null));

  const allTimes = results
    .flatMap(row => lines.map(line => row[line.key]))
    .filter(time => time !== null);

  if (allTimes.length === 0) {
    container.innerHTML = "";
    return;
  }

  const scaleValue = time => (useLog ? Math.log10(Math.max(time, 1e-4)) : time);

  let yMin = useLog ? Math.floor(scaleValue(Math.min(...allTimes))) : 0;
  let yMax = scaleValue(Math.max(...allTimes));
  if (useLog) yMax = Math.ceil(yMax);
  if (yMax <= yMin) yMax = yMin + 1;

  const sizes = results.map(row => row.n);
  const nMin = Math.min(...sizes);
  const nMax = Math.max(...sizes);

  const xPos = n => nMax === nMin
    ? margin.left + plotWidth / 2
    : margin.left + ((n - nMin) / (nMax - nMin)) * plotWidth;

  const yPos = time =>
    margin.top + (1 - (scaleValue(time) - yMin) / (yMax - yMin)) * plotHeight;

  let svg = `<svg viewBox="0 0 ${width} ${height}" role="img">`;

  for (let i = 0; i <= 4; i++) {
    const level = yMin + ((yMax - yMin) * i) / 4;
    const y = margin.top + (1 - i / 4) * plotHeight;
    const value = useLog ? 10 ** level : level;
    const label = useLog
      ? (value < 0.01 ? value.toExponential(0) : +value.toPrecision(2))
      : value.toFixed(1);

    svg += `<line class="grid" x1="${margin.left}" x2="${width - margin.right}" y1="${y}" y2="${y}"/>`;
    svg += `<text x="${margin.left - 6}" y="${y + 4}" text-anchor="end">${label}</text>`;
  }

  results.forEach(row => {
    svg += `<text x="${xPos(row.n)}" y="${height - 16}" text-anchor="middle">${row.n}</text>`;
  });
  svg += `<text x="${margin.left + plotWidth / 2}" y="${height - 3}" text-anchor="middle">n (jumlah cakram)</text>`;
  svg += `<text x="12" y="${height / 2}" transform="rotate(-90 12 ${height / 2})" text-anchor="middle">waktu (ms)</text>`;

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

  container.innerHTML = svg + "</svg>";
}

function renderCharts() {
  renderChart(chartLinear, false);
  renderChart(chartLog, true);
}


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
      iterative: mode !== "recursive" ? measureTime(hanoiIterative, n) : null,
      recursive: mode !== "iterative" ? measureTime(hanoiRecursive, n) : null,
    });

    renderTable();
    renderCharts();
  }

  statusText.textContent = "Selesai.";
  runButton.disabled = false;
}


runButton.addEventListener("click", runExperiment);

document.getElementById("preset-report").addEventListener("click", () => {
  sizesInput.value = PRESET_REPORT;
});

document.getElementById("preset-education").addEventListener("click", () => {
  sizesInput.value = PRESET_EDUCATION;
});
