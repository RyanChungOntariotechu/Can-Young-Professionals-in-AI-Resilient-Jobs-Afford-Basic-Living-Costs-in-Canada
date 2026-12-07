//This file is used for the interactions on the website so for example selecting the characters, scrolling for the game, retrieving receipt, everyones results and etc


// Each stage if no one clicks on a character
const stages = [
  { name: "Payday",
     text: "Everyone starts with their total money for the month. Now work down the bills." 
    },
  { name: "Food",
     key: "food",
      die: 3, text: "Groceries come first. The shared die nudges prices up for everyone." 
    },
  { name: "Clothing",
    key: "clothing",
    die: 2,
    text: "Work clothes and winter gear. A low roll keeps prices close to normal."
   },
  { name: "Shelter",
    key: "shelter",
    die: 1,
    text: "Rent is due. A roll of 1 means no increase, but it’s usually the biggest bill." 
  },
  { name: "Communication",
    key: "communication",
    die: 4,
    text: "Phone and internet. A roll of 4 pushes this bill up."
   },
  { name: "Other Expenses",
    key: "other",
    die: 6,
    text: "A roll of 6 pushes this bill up."
   },
  { name: "Month-end",
    text: "" 
  }
];

// The data from the characters are taken from my notebook (A4.ipynb)
// Uses 2025 monthly wages for both job and province
// It also uses the Market Basket Measure for 2025 to pull components such as food, clothing, shelter, communication and other expenses
const characters = [
  { 
    name: "Diana", 
    noc: "72106", 
    ai: -1.1976, 
    job: "Welder",
    city: "Calgary, Alberta",
    start: 6643,
    hair: "#1e2a16",
    skin:"#5a3825",
    shirt: "#2f6fd0",
    costs: { 
      food: 725,
      clothing: 107,
      shelter: 902,
      communication: 62,
      other: 414 
    } 
  },

  { 
    name: "Vitor",
    noc: "72310",
    ai: -1.3236,
    job: "Carpenter",
    city: "Vancouver, British Columbia",
    start: 5138,
    hair: "#a98c5f",
    skin:"#f0c8a0",
    shirt: "#e07a1f",
    costs: 
    { food: 625, 
      clothing: 128,
      shelter: 1116,
      communication: 64,
      other: 408 
    } 
  },

  { 
    name: "Teddy",
    noc: "72300",
    ai: -1.1212,
    job: "Plumber",
    city: "Winnipeg, Manitoba",
    start: 5813,
    hair: "#1e2a16",
    skin:"#8d5524",
    shirt: "#c0398f",
    costs:
    { food: 680,
      clothing: 132,
      shelter: 815,
      communication: 67,
      other: 402
     } 
    },
  { name: "Pierre",
    noc: "72100",
    ai: -0.8676,
    job: "Machinist",
    city: "Montréal, Québec",
    start: 4790,
    hair: "#1e2a16",
    skin:"#794d34",
    shirt: "#7c46c9",
    costs: 
    { food: 683,
      clothing: 134,
      shelter: 591,
      communication: 65,
      other: 417 
    } 
  },
  { 
    name: "Ryan",
    noc: "72201",
    ai: -0.4632,
    job: "Industrial Electrician",
    city: "Toronto, Ontario",
    start: 7052,
    hair: "#1e2a16",
    skin:"#c68642",
    shirt: "#1f9a8a",
    costs: 
    { food: 625,
      clothing: 128,
      shelter: 1116,
      communication: 61,
       other: 379 
      } 
    }
];

// Work out every balance up front. Also added Index which is the stage number, so scrolling back up works.
function simulate(c) {
  let money = c.start;
  let outStage = null;
  const balances = stages.map((s, i) => {
    if (s.key && outStage === null) {
      money -= Math.round(c.costs[s.key] * (100 + (s.die - 1) * 5) / 100);
      if (money < 0) outStage = i;
    }
    return outStage === null ? money : 0;
  });
  return { balances, outStage };
}

const results = characters.map(simulate);

// Captions are built from the data so they always match the numbers.
const aiText = c => c.ai === null ? "N/A" : c.ai.toFixed(2);
const fmt = n => "$" + n.toLocaleString();
characters.forEach((c, ci) => {
  const r = results[ci];
  let prev = c.start;
  c.captions = stages.map((s, i) => {
    if (i === 0) return `${c.name} earns ${fmt(c.start)} this month as a ${c.job.toLowerCase()} in ${c.city}.`;
    let text;
    if (s.key) {
      const cost = Math.round(c.costs[s.key] * (100 + (s.die - 1) * 5) / 100);
      if (r.outStage !== null && i > r.outStage) text = `${c.name} is already out of money, so this bill goes unpaid.`;
      else if (r.outStage === i) text = `${s.name} costs ${fmt(cost)}, but ${c.name} only has ${fmt(prev)}. ${c.name} is ${fmt(cost - prev)} short and runs out.`;
      else text = `${s.name} costs ${fmt(cost)}. ${c.name} has ${fmt(r.balances[i])} left.`;
    } else {
      text = r.outStage === null
        ? `${c.name} finishes the month with ${fmt(r.balances[i])} left.`
        : `${c.name} ran out of money at ${stages[r.outStage].name}.`;
    }
    prev = r.balances[i];
    return text;
  });
});
const lastStage = stages[stages.length - 1];
const made = characters.filter((c, i) => results[i].outStage === null).map(c => c.name);
const broke = characters.filter((c, i) => results[i].outStage !== null).map(c => c.name);
lastStage.text = (made.length ? `${made.join(", ")} made it through the month.` : "Nobody made it through the month.") + (broke.length ? ` ${broke.join(", ")} did not.` : "");

// Created a layout for the character design called sprite. Allowing me to be able to have customizable characters
const SPRITE = [
  "..HHHH..",
  ".HHHHHH.",
  ".HSSSSH.",
  ".SESSES.",
  ".SSSSSS.",
  "..SSSS..",
  ".BBBBBB.",
  "BBBWWBBB",
  "BBBBBBBB",
  ".BB..BB."
];

//This pulls the characters colors (from the characters variable and the variable above sprite)
function sprite(c) {
  const colors = { H: c.hair, S: c.skin, E: "#1e2a16", B: c.shirt, W: "#eef5d4" };
  const squares = SPRITE.map((row, y) =>
    [...row].map((ch, x) => colors[ch] ? `<rect x="${x}" y="${y}" width="1" height="1" fill="${colors[ch]}"/>` : "").join("")
  ).join("");
  return `<svg class="sprite" viewBox="0 0 8 10" shape-rendering="crispEdges">${squares}</svg>`;
}

// The cast of characters on the Home page 
document.getElementById("cast").innerHTML = characters.map(c =>
  `<div class="who">${sprite(c)}<span>${c.name}</span></div>`
).join("");

// Character selection
const picksEl = document.getElementById("picks"), goBtn = document.getElementById("go"), pickInfo = document.getElementById("pick-info");
picksEl.innerHTML = characters.map((c, i) =>
  `<button type="button" class="pick" aria-pressed="false" data-i="${i}" style="--tint:${c.shirt}">
     <div class="portrait">${sprite(c)}</div>
     <div class="plate"><span class="pname">${c.name}</span><span class="prole">${c.job}</span></div>
   </button>`
).join("");
picksEl.addEventListener("click", e => {
  const b = e.target.closest(".pick");
  if (!b) return;
  you = +b.dataset.i;
  picksEl.querySelectorAll(".pick").forEach(p => p.setAttribute("aria-pressed", String(p === b)));
  const c = characters[you];
  pickInfo.innerHTML = `
    <h3>${c.name}</h3>
    <h4>Profile</h4>
    <div class="stat"><span>City</span><span>${c.city}</span></div>
    <div class="stat"><span>Job</span><span>${c.job}</span></div>
    <div class="stat"><span>Monthly Income</span><span>${money$(c.start)}</span></div>
    <div class="stat"><span>AIOE</span><span>${aiText(c)}</span></div>`;
  goBtn.disabled = false;
  showStage(current);
  renderReceipt();
  renderAllResults();
});
goBtn.addEventListener("click", () =>
  document.getElementById("stage").scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }));

// Build the pieces that never change
document.getElementById("steps").innerHTML = stages.map(() => `<div class="step"></div>`).join("");
document.getElementById("char-list").innerHTML = characters.map((c, i) =>
  `<div class="char" id="char${i}">
     <div class="char-name">${sprite(c)}${c.name}</div>
     <div class="city">${c.job}, ${c.city}</div>
     <div class="city">AIOE: ${aiText(c)}</div>
     <div class="label-text">Total money:</div>
     <div class="amount" id="amt${i}"></div>
     <div class="bar"><div class="bar-fill" id="bar${i}"></div></div>
   </div>`
).join("");

// One tile per stage. Tokens sit on the current tile, or on the tile where a character ran out.
function drawTiles(stage) {
  document.getElementById("tiles").innerHTML = stages.map((s, t) => {
    const tokens = characters.map((c, i) => {
      if (you !== null && i !== you) return "";
      const stopTile = results[i].outStage === null ? Infinity : results[i].outStage;
      if (Math.min(stage, stopTile) !== t) return "";
      return `<span class="token${stopTile <= stage ? " out" : ""}${i === you ? " you" : ""}" title="${c.name}">${sprite(c)}</span>`;
    }).join("");
    return `<div class="tile${s.key ? " expense" : ""}${t === stage ? " current" : ""}"><span class="label">${s.name}</span><span class="tokens">${tokens}</span></div>`;
  }).join("");
}

let current = 0, you = null;
function showStage(stage) {
  current = stage;
  const s = stages[stage];
  document.getElementById("card-title").textContent = s.name;
  let extra = "";
  if (you !== null && stage === stages.length - 1) {
    const r = results[you], n = characters[you].name;
    extra = r.outStage === null ? ` You followed ${n}, who finished with $${r.balances[stage].toLocaleString()}.` : ` You followed ${n}, who ran out at ${stages[r.outStage].name}.`;
  }
  document.getElementById("card-text").textContent = you !== null ? characters[you].captions[stage] : s.text + extra;
  document.getElementById("die").textContent = s.die || "";
  results.forEach((r, i) => {
    const isOut = r.outStage !== null && stage >= r.outStage;
    document.getElementById("char" + i).classList.toggle("out", isOut);
    document.getElementById("char" + i).classList.toggle("you", i === you);
    document.getElementById("char" + i).hidden = you !== null && i !== you;
    document.getElementById("amt" + i).textContent = isOut ? "OUT" : "$" + r.balances[stage].toLocaleString();
    document.getElementById("bar" + i).style.width = (r.balances[stage] / characters[i].start * 100) + "%";
  });
  document.getElementById("char-list").classList.toggle("solo", you !== null);
  drawTiles(stage);
}

const money$ = n => "$" + n.toLocaleString();

// Everyone's results, shown under the receipt. Same maths as simulate().
function summarize(c) {
  let money = c.start, billsTotal = 0, brokeAt = null, shortBy = 0;
  stages.filter(s => s.key).forEach(s => {
    if (brokeAt) return;
    const cost = Math.round(c.costs[s.key] * (100 + (s.die - 1) * 5) / 100);
    money -= cost;
    billsTotal += cost;
    if (money < 0) { brokeAt = s.name; shortBy = -money; }
  });
  return { billsTotal, brokeAt, shortBy, left: money };
}

// Pulls all the results together for each character
function renderAllResults() {
  let box = document.getElementById("all-results");
  if (!box) {
    box = document.createElement("div");
    box.id = "all-results";
    document.getElementById("receipt-slip").insertAdjacentElement("afterend", box);
  }
  box.innerHTML = `<div class="r-head">EVERYONE’S RESULTS</div>` + characters.map((c, i) => {
    const r = summarize(c);
    return `<div class="r-rule"></div>
      <div class="r-row"><span>${c.name}${i === you ? " (you)" : ""}</span><span>${r.brokeAt ? "OUT" : money$(r.left)}</span></div>
      <div class="r-bar${r.brokeAt ? " out" : ""}"><div class="r-bar-fill" style="width:${r.brokeAt ? 0 : Math.round(r.left / c.start * 100)}%"></div></div>
      <div class="r-sub">${c.job} · ${c.city}</div>
      <div class="r-sub">AIOE ${aiText(c)}</div>`;
  }).join("");
}

// Creates a receipt for the character that you chose
function renderReceipt() {
  const el = document.getElementById("receipt-slip");
  if (you === null) {
    el.innerHTML = `<p class="r-note">No character yet. <a href="#select">Choose one</a> to see their receipt.</p>`;
    return;
  }
  const c = characters[you];
  let money = c.start, broke = false, shortBy = 0, brokeAt = "", billsTotal = 0;
  const rows = stages.filter(s => s.key).map(s => {
    if (broke) return `<div class="r-row unpaid"><span>${s.name}</span><span>UNPAID</span></div>`;
    const base = c.costs[s.key], pct = (s.die - 1) * 5, cost = Math.round(base * (100 + pct) / 100);
    money -= cost;
    billsTotal += cost;
    if (money < 0) { broke = true; shortBy = -money; brokeAt = s.name; }
    return `<div class="r-row"><span>${s.name}</span><span>${money$(cost)}</span></div>`;
  }).join("");
  el.innerHTML = `
    <div class="r-head">SURVIVE THE MONTH</div>
    <div class="r-who">${c.name} · ${c.job} · ${c.city}</div>
    <div class="r-sub">AIOE ${aiText(c)}</div>
    <div class="r-rule"></div>
    <div class="r-row"><span>Payday</span><span>${money$(c.start)}</span></div>
    <div class="r-rule"></div>
    ${rows}
    <div class="r-rule"></div>
    <div class="r-row"><span>Bills paid</span><span>${money$(billsTotal)}</span></div>
    <div class="r-rule"></div>
    ${broke
      ? `<div class="r-total bad"><span>SHORT BY</span><span>${money$(shortBy)}</span></div><div class="r-sub">Ran out at ${brokeAt}.</div>`
      : `<div class="r-total"><span>LEFT OVER</span><span>${money$(money)}</span></div>`}
    <div class="r-foot">${broke ? "Better luck next month!" : "Thank you, come again!"}</div>`;
}

showStage(0);
renderReceipt();
renderAllResults();
// Implements the scrollama github
scrollama()
  .setup({ step: ".step", offset: 0.6 })
  .onStepEnter(({ index }) => showStage(index));