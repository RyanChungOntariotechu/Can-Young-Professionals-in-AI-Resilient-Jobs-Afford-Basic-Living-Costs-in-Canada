// Charts section, rebuilt from Charts.ipynb with Plotly.js.
// Three charts: 1) job projections, 2) wage vs. MBM threshold, 3) wage change arrows.


// ---------- Settings ----------

const dataFolder = "../data/";   // folder with the cleaned CSVs

const projectionYears = [2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033, 2034, 2035];
const wageYears = [2023, 2024, 2025];

const wageLevels = { low: "Low", median: "Median", high: "High" };
const households = { "1_PERSON": "1 person", "2_PERSON": "2 people", "3_PERSON": "3 people", "4_PERSON": "4 people" };

// MBM locations are cities, wages are provincial, so each location needs a province code
const provinceCodes = {
  "newfoundland and labrador": "NL", "prince edward island": "PEI", "nova scotia": "NS",
  "new brunswick": "NB", "quebec": "QC", "ontario": "ON", "manitoba": "MB",
  "saskatchewan": "SK", "alberta": "AB", "british columbia": "BC"
};

const colors = { wage: "#2563eb", threshold: "#dc2626", up: "#16a34a", down: "#dc2626",
                 yes: "#15803d", no: "#b91c1c", warning: "#b45309", text: "#1e2a16" };

// Layout options shared by all three charts (transparent so the paper card shows through)
const baseLayout = { paper_bgcolor: "rgba(0,0,0,0)", plot_bgcolor: "rgba(0,0,0,0)", font: { color: colors.text } };
const plotConfig = { responsive: true, displaylogo: false };


// ---------- Data (filled in by start) ----------

let projections = [];   // one row per job, one column per year
let wages = [];         // one row per job and province
let mbm = [];           // one row per location, component and year
let locations = [];     // every MBM location, sorted
let jobs = [];          // { code, title } for every job in the wage data

let wageLevel = "low";
let household = "1_PERSON";


// ---------- Helpers ----------

const byId = id => document.getElementById(id);
const money = n => "$" + Math.round(n).toLocaleString();

// CSV values are text. Empty cells become NaN instead of 0.
function toNumber(value) {
  return value === "" || value == null ? NaN : Number(value);
}

// "Québec" -> "quebec" so it matches the province names above
function simplify(text) {
  return text.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").trim().toLowerCase();
}

// "Calgary, Alberta" -> "AB"   |   "Nova Scotia, rural" -> "NS"
function getProvince(location) {
  const parts = location.split(",").map(simplify);
  const name = parts.reverse().find(part => provinceCodes[part])   // province is usually last
            || parts.find(part => provinceCodes[part]);            // otherwise try the others
  return provinceCodes[name] || null;
}

function removeDuplicates(list) {
  return [...new Set(list)];
}

// Load one CSV. Rejects with a clear message if the file or its columns are wrong.
function loadCsv(fileName, requiredColumns) {
  return new Promise((resolve, reject) => {
    Papa.parse(dataFolder + fileName, {
      download: true,
      header: true,
      skipEmptyLines: true,
      error: () => reject(`Could not load ${dataFolder + fileName} (file missing or wrong path).`),
      complete: result => {
        const firstRow = result.data[0] || {};
        const missing = requiredColumns.find(column => !(column in firstRow));
        if (missing) reject(`${dataFolder + fileName} is missing the column "${missing}". The path may be wrong.`);
        else resolve(result.data);
      }
    });
  });
}


// ---------- Controls ----------

// Builds a group of radio buttons inside `container`
function makeRadios(container, name, options, selected, onChange) {
  container.innerHTML = Object.entries(options).map(([value, label]) =>
    `<label><input type="radio" name="${name}" value="${value}"${value === selected ? " checked" : ""}> ${label}</label>`
  ).join("");
  container.addEventListener("change", event => onChange(event.target.value));
}

function setupControls() {
  // Chart 1: job checkboxes (all ticked) and the view toggle
  const jobNames = removeDuplicates(projections.map(row => row.Occupation_Name)).sort();
  byId("projJobs").innerHTML = jobNames.map(name =>
    `<label><input type="checkbox" value="${name}" checked> ${name}</label>`
  ).join("");
  byId("projJobs").addEventListener("change", drawProjections);
  document.querySelectorAll('input[name="projView"]').forEach(radio =>
    radio.addEventListener("change", drawProjections));

  // Chart 2 (and 3): job and location dropdowns
  byId("job").innerHTML = jobs.map(job => `<option value="${job.code}">${job.title}</option>`).join("");
  byId("location").innerHTML = locations.map(location => `<option>${location}</option>`).join("");
  byId("location").value = locations.includes("Toronto, Ontario") ? "Toronto, Ontario" : locations[0];

  byId("job").addEventListener("change", drawMbm);
  byId("location").addEventListener("change", () => { drawMbm(); drawArrows(); });

  // Household size only affects chart 2
  makeRadios(byId("household"), "household", households, household, value => {
    household = value;
    drawMbm();
  });

  // Wage level affects charts 2 and 3. Only offer levels that exist in the data.
  const availableLevels = {};
  for (const level in wageLevels) {
    if (`${level}_wages_2025` in wages[0]) availableLevels[level] = wageLevels[level];
  }
  wageLevel = "low" in availableLevels ? "low" : "median";
  makeRadios(byId("wageLevel"), "wageLevel", availableLevels, wageLevel, value => {
    wageLevel = value;
    drawMbm();
    drawArrows();
  });
}


// ---------- Chart 1: job projections ----------

function drawProjections() {
  const view = document.querySelector('input[name="projView"]:checked').value;   // "index" or "level"
  const selectedJobs = [...byId("projJobs").querySelectorAll("input:checked")].map(box => box.value);

  // One line per selected job
  const lines = selectedJobs.map(jobName => {
    const row = projections.find(r => r.Occupation_Name === jobName);
    const employment = projectionYears.map(year => toNumber(row[year]));
    const growthIndex = employment.map(value => value / employment[0] * 100);   // first year = 100

    return {
      x: projectionYears,
      y: view === "index" ? growthIndex : employment,
      customdata: employment,   // lets the hover text show people even in index view
      mode: "lines+markers",
      name: jobName,
      hovertemplate: "%{x}: %{customdata:,.0f} people"
                   + (view === "index" ? "<br>Index %{y:.1f}" : "")
                   + `<extra>${jobName}</extra>`
    };
  });

  Plotly.react("projChart", lines, {
    ...baseLayout,
    height: 460,
    margin: { t: 20 },
    legend: { orientation: "h", y: -0.25 },
    xaxis: { dtick: 1, title: "Year" },
    yaxis: { title: view === "index" ? "Index (2026 = 100)" : "Projected employment" }
  }, plotConfig);
}


// ---------- Chart 2: wage vs. MBM threshold ----------

function showMessage(text, color) {
  byId("message").textContent = text;
  byId("message").style.color = color;
}

function drawMbm() {
  const jobCode = byId("job").value;
  const location = byId("location").value;
  const province = getProvince(location);
  const jobTitle = jobs.find(job => job.code === jobCode).title;
  const layout = { ...baseLayout, height: 380, margin: { t: 30 } };

  // Wages for this job in this province (the data may not have them)
  const wageRow = wages.find(row => row.NOC_CNP === jobCode && row.prov === province);
  const wageValues = wageRow ? wageYears.map(year => toNumber(wageRow[`${wageLevel}_wages_${year}`])) : [];

  if (!wageRow) {
    showMessage(`No complete 2023–2025 wage data for ${jobTitle} in ${province || "this location"}.`, colors.warning);
    Plotly.react("mbmChart", [], layout, plotConfig);
    return;
  }
  if (wageValues.some(isNaN)) {
    showMessage(`No ${wageLevel}-wage data for ${jobTitle} in ${province}.`, colors.warning);
    Plotly.react("mbmChart", [], layout, plotConfig);
    return;
  }

  // MBM threshold for this location and household size, one value per year
  const thresholdValues = wageYears.map(year => {
    const row = mbm.find(r => r.GEO === location && r.Component === "Total threshold" && Number(r.REF_DATE) === year);
    return toNumber(row[household]);
  });

  // Grouped bars: wage next to threshold, one pair per year
  const wageBars = {
    type: "bar", x: wageYears, y: wageValues, name: `${wageLevels[wageLevel]} monthly wage`,
    marker: { color: colors.wage }, text: wageValues.map(money), textposition: "outside"
  };
  const thresholdBars = {
    type: "bar", x: wageYears, y: thresholdValues, name: "MBM threshold",
    marker: { color: colors.threshold }, text: thresholdValues.map(money), textposition: "outside"
  };
  const tallestBar = Math.max(...wageValues, ...thresholdValues);

  Plotly.react("mbmChart", [wageBars, thresholdBars], {
    ...layout,
    barmode: "group",
    legend: { orientation: "h", y: 1.1 },
    xaxis: { dtick: 1 },
    yaxis: { title: "Dollars per month", tickprefix: "$", range: [0, tallestBar * 1.15] }
  }, plotConfig);

  // Yes/no message, based on 2025
  const gap = wageValues[2] - thresholdValues[2];
  const householdText = households[household];
  if (gap >= 0) {
    showMessage(`Yes: in 2025 this ${wageLevel} wage covers the MBM for a ${householdText} household, with ${money(gap)} a month to spare.`, colors.yes);
  } else {
    showMessage(`No: in 2025 this ${wageLevel} wage falls ${money(-gap)} a month short of the MBM for a ${householdText} household.`, colors.no);
  }
}


// ---------- Chart 3: wage change arrows ----------

function drawArrows() {
  const province = getProvince(byId("location").value);
  const firstColumn = `${wageLevel}_wages_2023`;
  const lastColumn = `${wageLevel}_wages_2025`;

  // Jobs in this province with a wage in both years, sorted by size of change
  const rows = wages
    .filter(row => row.prov === province)
    .map(row => ({ title: row.NOC_Title_eng, from: toNumber(row[firstColumn]), to: toNumber(row[lastColumn]) }))
    .filter(row => !isNaN(row.from) && !isNaN(row.to))
    .map(row => ({ ...row, change: row.to - row.from }))
    .sort((a, b) => a.change - b.change);

  const positions = rows.map((row, index) => index);   // vertical position of each job

  // One arrow per job: green if the wage rose, red if it fell
  const arrows = rows.map((row, index) => ({
    x: row.to, y: index,         // arrow tip
    ax: row.from, ay: index,     // arrow start
    xref: "x", yref: "y", axref: "x", ayref: "y",
    showarrow: true, arrowhead: 2, arrowsize: 1.3, arrowwidth: 3,
    arrowcolor: row.change >= 0 ? colors.up : colors.down
  }));

  // Invisible points at each arrow tip: they give the hover text
  const tips = {
    type: "scatter", mode: "markers", x: rows.map(r => r.to), y: positions,
    marker: { size: 14, opacity: 0 },
    text: rows.map(r => r.title),
    customdata: rows.map(r => [r.from, r.to, r.change]),
    hovertemplate: "<b>%{text}</b><br>2023: $%{customdata[0]:,.0f}/month"
                 + "<br>2025: $%{customdata[1]:,.0f}/month"
                 + "<br>Change: $%{customdata[2]:+,.0f}<extra></extra>"
  };
  // Invisible points at each arrow start, so the x axis range includes them too
  const starts = {
    type: "scatter", mode: "markers", x: rows.map(r => r.from), y: positions,
    marker: { size: 1, opacity: 0 }, hoverinfo: "skip"
  };

  Plotly.react("arrowChart", [tips, starts], {
    ...baseLayout,
    height: Math.max(400, 32 * rows.length + 120),   // taller when there are more jobs
    showlegend: false,
    annotations: arrows,
    margin: { t: 20, l: 260 },                       // room for the job names
    xaxis: { title: `Monthly ${wageLevel} wage`, tickprefix: "$" },
    yaxis: { tickmode: "array", tickvals: positions, ticktext: rows.map(r => r.title), range: [-0.7, rows.length - 0.3] }
  }, plotConfig);
}


// ---------- Start ----------

async function start() {
  try {
    projections = await loadCsv("cleaned-employment-projections.csv", ["Occupation_Name", "2026", "2035"]);
    wages = await loadCsv("cleaned-wages-23-25.csv", ["NOC_CNP", "NOC_Title_eng", "prov"]);
    mbm = await loadCsv("cleaned-MBM-23-25.csv", ["GEO", "Component", "REF_DATE", "1_PERSON"]);
  } catch (message) {
    byId("charts").insertAdjacentHTML("beforeend", `<p class="chart-message">Charts couldn't load: ${message}</p>`);
    return;
  }

  locations = removeDuplicates(mbm.map(row => row.GEO)).sort();
  jobs = removeDuplicates(wages.map(row => row.NOC_CNP))
    .map(code => ({ code, title: wages.find(row => row.NOC_CNP === code).NOC_Title_eng }))
    .sort((a, b) => a.title.localeCompare(b.title));

  setupControls();
  drawProjections();
  drawMbm();
  drawArrows();
}

start();