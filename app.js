"use strict";
const data = window.PORTFOLIOS;
function attachSpyFallback(target, extra) {
  for (const [key, value] of Object.entries(extra)) {
    if (key === "spyFallback") target[key] = value;
    else if (target[key]) attachSpyFallback(target[key], value);
  }
}
attachSpyFallback(data, window.PORTFOLIO_SPY_FALLBACK ?? {});
const $ = id => document.getElementById(id);
let books = data.books;
const world6040 = window.PORTFOLIO_WORLD_6040;
const strategies = [
  ["SPY buy & hold", "--spy"],
  ["Cramer top 1,000", "--top", "top", "direct"],
  ["Cramer all calls", "--all", "all", "direct"],
  ["Inverse top 1,000", "--inverse-top", "top", "inverse"],
  ["Inverse all calls", "--inverse-all", "all", "inverse"],
  ["Global 60/40", "--world", null, "world"]
].map(([name, color, book, side]) => ({name, color, book, side, visible: true}));
const money = new Intl.NumberFormat("en-US", {style:"currency", currency:"USD", maximumFractionDigits:2});
const count = n => n.toLocaleString("en-US");
const percent = n => (n * 100).toFixed(2) + "%";
const signedPercent = n => (n > 0 ? "+" : "") + percent(n);
const fmtDate = d => new Date(d).toLocaleDateString("en-US", {month:"short",day:"numeric",year:"numeric",timeZone:"UTC"});
let start = 0, hover = null, pinned = false;
const last = data.dates.length - 1;
const plot = $("plot"), canvas = plot.querySelector("canvas");
let geometry;
function metrics(levels) {
  if (!levels || levels[start] === 0) return null;
  const total = levels[last] / levels[start] - 1;
  const years = (Date.parse(data.dates[last])-Date.parse(data.dates[start]))/(86400000*365.2425);
  const returns = [];
  let up = 0, down = 0, flat = 0;
  let peak = levels[start], maxDrawdown = 0, underwater = 0, longestDrawdown = 0;
  for (let i=start+1; i<=last; i++) {
    const level = levels[i];
    if (level >= peak) {
      peak = level;
      underwater = 0;
    } else {
      underwater++;
      longestDrawdown = Math.max(longestDrawdown, underwater);
      maxDrawdown = Math.min(maxDrawdown, level / peak - 1);
    }
    const change = level - levels[i - 1];
    if (change>0) up++; else if (change<0) down++; else flat++;
    if (levels[i-1]>0) returns.push(change/levels[i-1]);
  }
  const n=returns.length;
  const mean=returns.reduce((a,b)=>a+b,0)/n;
  const sd = Math.sqrt(returns.reduce((s, r) => s + (r - mean) ** 2, 0) / (n - 1));
  const cagr = (1 + total) ** (1 / years) - 1;
  const volatility = n > 1 && n === last - start ? sd * Math.sqrt(252) : null;
  return {
    total, cagr, volatility, maxDrawdown, longestDrawdown, up, down, flat,
    sharpe: volatility > 0 ? mean * 252 / volatility : null,
    calmar: maxDrawdown < 0 ? cagr / -maxDrawdown : null
  };
}
function dot(s) {
  const d=document.createElement("i");
  d.className=s.side === "inverse" ? "swatch inverse" : "swatch"; d.style.setProperty("--color",`var(${s.color})`); d.setAttribute("aria-hidden","true");
  return d;
}
function setLegend() {
  const legend = $("legend");
  legend.replaceChildren();
  for (const strategy of strategies) {
    const button = document.createElement("button");
    button.type = "button";
    const name = document.createElement("span");
    name.className = "legend-name";
    name.append(dot(strategy), strategy.name);
    const total = document.createElement("strong");
    total.className = "legend-return";
    button.append(name, total);
    button.onclick = () => {
      strategy.visible = !strategy.visible;
      button.setAttribute("aria-pressed", String(strategy.visible));
      draw();
    };
    strategy.legendButton = button;
    strategy.legendReturn = total;
    legend.append(button);
  }
}

function updateLegend(strategy, total) {
  const available = total !== undefined;
  const button = strategy.legendButton;
  button.disabled = !available;
  button.title = available ? "" : "Portfolio returns unavailable for this selection";
  button.setAttribute("aria-pressed", String(available && strategy.visible));
  strategy.legendReturn.textContent = available ? signedPercent(total) : "—";
}

function summarizeExposure(strategy) {
  if (!strategy.book && strategy.levels) return ["100.0%", "+100.0%", "0"];
  const exposure = strategy.exposure;
  if (!exposure) return ["—", "—", "—"];
  const sessions = last - start;
  const gross = (exposure.gross[last] - exposure.gross[start]) / sessions * 100;
  const net = (exposure.net[last] - exposure.net[start]) / sessions * 100;
  const cash = exposure.cash ? exposure.cash[last] - exposure.cash[start] : 0;
  return [gross.toFixed(1) + "%", (net > 0 ? "+" : "") + net.toFixed(1) + "%", count(cash)];
}

function coverageFor(book, mode) {
  if (mode === "matched") return book.matchedUsesCovered ? book.covered : book.matched ?? (!book.missing ? book : null);
  if (mode === "covered") return book.covered ?? book;
  return book;
}

function refresh() {
  const capital=Number($("capital").value);
  const tbody = $("rows");
  tbody.replaceChildren();
  const benchmark = metrics(data.spy);
  const showCosts = $("costs").value !== "gross";
  $("return-heading").textContent = showCosts ? "Net return" : "Return";
  $("metrics-table").classList.toggle("gross-only", !showCosts);
  for (const s of strategies) {
    const m=metrics(s.levels), tr=tbody.insertRow();
    const name=document.createElement("th"); name.scope="row"; name.append(dot(s),s.name); tr.append(name);
    if (!m) tr.className="unavailable";
    const difference = m && benchmark && s.color !== "--spy" ? m.total - benchmark.total : null;
    const comparison = difference === null ? "—" : (difference > 0 ? "+" : "") + (difference * 100).toFixed(2) + " pp";
    const [grossExposure, netExposure, cashDays] = summarizeExposure(s);
    const cells = [
      m ? money.format(capital * (1 + m.total)) : "—",
      m ? signedPercent(m.total) : "—",
      s.grossLevels?.[start] > 0 ? signedPercent(s.grossLevels[last] / s.grossLevels[start] - 1) : "—",
      comparison,
      m ? percent(m.cagr) : "—",
      m?.volatility != null ? percent(m.volatility) : "—",
      m?.sharpe?.toFixed(2) ?? "—",
      m?.calmar?.toFixed(2) ?? "—",
      m ? percent(m.maxDrawdown) : "—",
      m ? count(m.longestDrawdown) + " days" : "—",
      grossExposure,
      netExposure,
      m ? count(m.up) : "—",
      m ? count(m.down) : "—",
      m ? count(m.flat) : "—",
      cashDays
    ];
    for (const [index, value] of cells.entries()) {
      const cell = tr.insertCell();
      cell.textContent = value;
      cell.classList.toggle("extra-metric", index >= 2);
      cell.classList.toggle("cost-only", index === 2);
      const performance = index === 1 ? m?.total : index === 3 ? difference : null;
      if (performance > 0) cell.classList.add("positive");
      if (performance < 0) cell.classList.add("negative");
    }
    updateLegend(s, m?.total);
  }
  $("period").textContent=fmtDate(data.dates[start])+" – "+fmtDate(data.dates[last]);
  updateSelection();
  clearHover();
}
function updateSelection() {
  const label = id => $(id).selectedOptions[0].textContent;
  const scenario = data.costScenarios?.[$("costs").value];
  const costLabel = scenario ? `${scenario.tradeBps} bps on trade value · ${scenario.borrowPct}% annual borrow` : "No costs";
  const cashLabel = $("cash-fill").getAttribute("aria-pressed") === "true" ? "SPY fills cash days" : "";
  $("chart-selection").textContent = [label("capital") + " start", label("universe"), label("unit"), costLabel, cashLabel].filter(Boolean).join(" · ");
}
function chartValue(s,i) {
  const ratio=s.levels[i]/s.levels[start];
  switch ($("unit").value) {
    case "value": return ratio*Number($("capital").value);
    case "index": return ratio*100;
    default: return (ratio-1)*100;
  }
}
function label(value,compact=false) {
  if ($("unit").value==="return") return value.toLocaleString("en-US",{maximumFractionDigits:compact?1:2})+"%";
  if ($("unit").value==="value" && !compact) return money.format(value);
  return ($("unit").value==="value"?"$":"")+value.toLocaleString("en-US",{notation:compact?"compact":"standard",maximumFractionDigits:compact?1:2});
}
function drawEndLabels(ctx, portfolios, xEnd, y, top, bottom, color) {
  const endpoints = portfolios.map(strategy => ({
    strategy, target: y(chartValue(strategy, last))
  })).sort((a, b) => a.target - b.target);
  const gap = 21;
  let floor = top;
  for (const entry of endpoints) {
    entry.position = Math.max(entry.target, floor);
    floor = entry.position + gap;
  }
  let ceiling = bottom;
  for (const entry of endpoints.reverse()) {
    entry.position = Math.min(entry.position, ceiling);
    ceiling = entry.position - gap;
  }
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.lineWidth = 1;
  for (const {strategy, target, position} of endpoints) {
    ctx.strokeStyle = color(strategy.color);
    ctx.beginPath();
    ctx.moveTo(xEnd, target);
    ctx.lineTo(xEnd + 10, position);
    ctx.lineTo(xEnd + 16, position);
    ctx.stroke();
    ctx.fillStyle = color("--ink");
    const total = strategy.levels[last] / strategy.levels[start] - 1;
    ctx.fillText(strategy.name + "  " + signedPercent(total), xEnd + 20, position);
  }
  ctx.textBaseline = "alphabetic";
}

function visibleStrategies() {
  return strategies.filter(strategy => strategy.visible && strategy.levels?.[start] > 0);
}

function chartColors() {
  const styles = getComputedStyle(document.documentElement);
  return token => styles.getPropertyValue(token).trim();
}

function renderChart(ctx, w, h, active, color) {
  ctx.font = "12px Arial, sans-serif";
  const directLabels = w >= 740;
  const pad = {l:52, r:directLabels ? 205 : 10, t:14, b:27};
  let lo=Infinity,hi=-Infinity;
  for (const s of active) for (let i=start;i<=last;i++) {
    const v=chartValue(s,i); lo=Math.min(lo,v);hi=Math.max(hi,v);
  }
  const raw=(hi-lo||Math.max(1,Math.abs(hi)*.04))/4;
  const magnitude=10**Math.floor(Math.log10(raw));
  const step=([1,2,2.5,5,10].find(n=>n>=raw/magnitude)??10)*magnitude;
  lo=Math.floor(lo/step)*step;hi=Math.ceil(hi/step)*step;if(hi===lo)hi+=step;
  const x=i=>pad.l+(i-start)/(last-start)*(w-pad.l-pad.r);
  const y=v=>pad.t+(hi-v)/(hi-lo)*(h-pad.t-pad.b);
  ctx.lineWidth=1;
  const baseline = chartValue(active[0], start);
  for(let v=lo;v<=hi+step*.001;v+=step) {
    ctx.beginPath();ctx.moveTo(pad.l,y(v));ctx.lineTo(w-pad.r,y(v));ctx.strokeStyle=color(Math.abs(v-baseline)<step*.001 ? "--chart-baseline" : "--chart-grid");ctx.stroke();
    ctx.fillStyle=color("--muted");ctx.textAlign="right";ctx.fillText(label(v,true),pad.l-8,y(v)+4);
  }
  const ticks=w<490?3:6;
  for(let k=0;k<ticks;k++) {
    const i=Math.round(start+(last-start)*k/(ticks-1));
    ctx.textAlign=k===0?"left":k===ticks-1?"right":"center";
    ctx.fillText(new Date(data.dates[i]).toLocaleDateString("en-US",{month:"short",year:"2-digit",timeZone:"UTC"}),x(i),h-7);
  }
  for(const s of active) {
    ctx.beginPath();
    for(let i=start;i<=last;i++) { const v=chartValue(s,i); if(i===start)ctx.moveTo(x(i),y(v));else ctx.lineTo(x(i),y(v)); }
    ctx.strokeStyle = color(s.color);
    ctx.lineWidth = s.book ? 1.4 : 2;
    ctx.setLineDash(s.side === "inverse" ? [5, 3] : []);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  if (directLabels) drawEndLabels(ctx, active, x(last), y, pad.t, h - pad.b, color);
  return {x, y, pad};
}

function draw() {
  const w = plot.clientWidth, h = plot.clientHeight, dpr = window.devicePixelRatio || 1;
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  const ctx = canvas.getContext("2d");
  ctx.scale(dpr, dpr);
  const active = visibleStrategies();
  const color = chartColors();
  $("tip").hidden = true;
  $("export-chart").disabled = active.length === 0;
  if (!active.length) {
    ctx.font = "12px Arial, sans-serif";
    ctx.fillStyle = color("--muted");
    ctx.textAlign = "center";
    ctx.fillText("Select an available portfolio below.", w / 2, h / 2);
    geometry = null;
    return;
  }
  const {x, y, pad} = renderChart(ctx, w, h, active, color);
  geometry = {left: pad.l, right: w - pad.r};
  if(hover===null)return;
  const xpos=x(hover);ctx.beginPath();ctx.setLineDash([3,3]);ctx.strokeStyle=color("--crosshair");ctx.lineWidth=1;ctx.moveTo(xpos,pad.t);ctx.lineTo(xpos,h-pad.b);ctx.stroke();ctx.setLineDash([]);
  const tip = $("tip");
  const date = document.createElement("p");
  date.className = "tip-date";
  date.textContent = fmtDate(data.dates[hover]) + (pinned ? " · Pinned" : "");
  tip.replaceChildren(date);
  const ranked = active.map(strategy => ({strategy, value: chartValue(strategy, hover)}))
    .sort((a, b) => b.value - a.value);
  for (const {strategy, value} of ranked) {
    ctx.beginPath();
    ctx.arc(xpos, y(value), 3.5, 0, 2 * Math.PI);
    ctx.fillStyle = color(strategy.color);
    ctx.fill();
    const row = document.createElement("div");
    row.className = "tip-row";
    const name = document.createElement("span");
    name.textContent = strategy.name;
    const stat = document.createElement("strong");
    stat.textContent = label(value);
    row.append(dot(strategy), name, stat);
    tip.append(row);
  }
  tip.hidden = false;
  tip.style.left=Math.max(0,Math.min(w-tip.offsetWidth,xpos>w*.55?xpos-tip.offsetWidth-9:xpos+9))+"px";
  tip.style.top="9px";
}
function exportChart() {
  const active = visibleStrategies();
  if (!active.length) return;
  const status = $("export-status");
  status.hidden = true;
  const output = document.createElement("canvas");
  const width = 1200, height = 540, margin = 28;
  output.width = width * 2;
  output.height = height * 2;
  const ctx = output.getContext("2d");
  const color = chartColors();
  ctx.scale(2, 2);
  ctx.fillStyle = color("--paper");
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = color("--ink");
  ctx.font = "bold 28px Arial, sans-serif";
  ctx.fillText("Jim Cramer Analysis", margin, 44);
  ctx.fillStyle = color("--muted");
  ctx.font = "14px Arial, sans-serif";
  ctx.fillText($("chart-title").textContent + " · " + $("period").textContent, margin, 70);
  ctx.font = "12px Arial, sans-serif";
  const holding = $("holding").selectedOptions[0].textContent;
  ctx.fillText(holding + " · " + $("chart-selection").textContent, margin, 94);
  ctx.translate(margin, 110);
  renderChart(ctx, width - 2 * margin, height - 110 - margin, active, color);
  const filename = `jim-cramer-analysis-${data.dates[start]}-to-${data.dates[last]}.png`;
  output.toBlob(blob => {
    if (!blob) {
      status.textContent = "The chart could not be exported. Try again.";
      status.hidden = false;
      return;
    }
    const url = URL.createObjectURL(blob);
    const download = document.createElement("a");
    download.href = url;
    download.download = filename;
    document.body.append(download);
    download.click();
    download.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30_000);
  }, "image/png");
}

for(const b of $("ranges").querySelectorAll("button")) {
  b.onclick=()=>{
    const years=Number(b.dataset.years), cutoff=new Date(data.dates[last]);
    cutoff.setUTCFullYear(cutoff.getUTCFullYear()-years);
    start=years?data.dates.findIndex(d=>d>=cutoff.toISOString().slice(0,10)):0;
    for(const other of b.parentNode.children)other.setAttribute("aria-pressed",String(other===b));
    refresh();
  };
}
function dateAtPointer(event) {
  const x = event.clientX - plot.getBoundingClientRect().left;
  const index = Math.round(start + (x - geometry.left) / (geometry.right - geometry.left) * (last - start));
  return Math.min(last, Math.max(start, index));
}
plot.addEventListener("pointermove", event => {
  if (!geometry || pinned || event.pointerType === "touch") return;
  const next = dateAtPointer(event);
  if (next !== hover) { hover = next; draw(); }
});
plot.addEventListener("click", event => {
  if (!geometry || event.pointerType !== "touch") return;
  if (pinned) { clearHover(); return; }
  pinned = true;
  hover = dateAtPointer(event);
  draw();
});
function clearHover() { pinned = false; hover = null; draw(); }
function clearTransientHover() { if (!pinned) clearHover(); }
plot.addEventListener("pointerleave", clearTransientHover);
plot.addEventListener("blur", clearTransientHover);
plot.addEventListener("keydown",e=>{
  if(!["ArrowLeft","ArrowRight","Home","End","Escape"].includes(e.key))return;
  e.preventDefault();
  if(e.key==="Escape"){clearHover();return;}
  hover=e.key==="Home"?start:e.key==="End"?last:Math.max(start,Math.min(last,(hover??start)+(e.key==="ArrowRight"?1:-1)));draw();
});
$("tip").setAttribute("role","status");
$("export-chart").onclick = exportChart;
$("capital").onchange=refresh;
$("unit").onchange = () => { updateSelection(); draw(); };
$("metrics-toggle").onclick = event => {
  const button = event.currentTarget;
  const expanded = button.getAttribute("aria-expanded") === "false";
  button.setAttribute("aria-expanded", String(expanded));
  button.textContent = expanded ? "Fewer metrics" : "All metrics";
  $("metrics-table").classList.toggle("expanded", expanded);
  $("metrics-scroll-hint").hidden = !expanded;
  if (!expanded) $("metrics-table").scrollLeft = 0;
};
const defaultHolding = String(data.defaultHolding ?? 20);
function selectHoldingPeriod() {
  const sessions = $("holding").value;
  books = sessions === defaultHolding ? data.books : data.alternatives[sessions];
  const mode = $("universe").value;
  const costs = $("costs").value;
  const fillCash = $("cash-fill").getAttribute("aria-pressed") === "true";
  for (const s of strategies) {
    if (s.side === "world") {
      s.grossLevels = world6040?.gross;
      s.levels = world6040?.[costs];
      continue;
    }
    const priced = s.book ? coverageFor(books[s.book], mode) : null;
    const selected = costs === "gross" ? priced : priced?.costs?.[costs];
    const scenario = fillCash ? selected?.spyFallback ?? selected : selected;
    const gross = fillCash ? priced?.spyFallback ?? priced : priced;
    s.grossLevels = s.book ? gross?.[s.side] : data.spy;
    s.levels = s.book ? scenario?.[s.side] : data.spy;
    s.exposure = scenario?.exposure?.[s.side];
  }
  $("metric-hold").textContent = [sessions + "-session hold", $("universe").selectedOptions[0].textContent,
    $("costs").selectedOptions[0].textContent].join(" · ");
  refresh();
}
const holdingPeriods = [defaultHolding, ...Object.keys(data.alternatives ?? {})].map(Number);
$("holding").replaceChildren(...holdingPeriods.sort((a, b) => a - b).map(sessions =>
  new Option(sessions + (sessions === 1 ? " session" : " sessions"), sessions, false, String(sessions) === defaultHolding)
));

const systemTheme = matchMedia("(prefers-color-scheme: dark)");
const theme = $("theme");
try {
  theme.value = localStorage.getItem("portfolio-theme") ?? "system";
} catch {
  theme.value = "system";
}
if (!theme.value) theme.value = "system";
function applyTheme() {
  const selected = theme.value;
  document.documentElement.dataset.theme = selected === "system"
    ? (systemTheme.matches ? "dark" : "light")
    : selected;
  draw();
}
theme.onchange = () => {
  try {
    localStorage.setItem("portfolio-theme", theme.value);
  } catch {
    // The selected theme still applies if browser storage is unavailable.
  }
  applyTheme();
};
systemTheme.addEventListener("change", applyTheme);

const hasSubset = [data.books, ...Object.values(data.alternatives ?? {})]
  .some(group => Object.values(group).some(book => book.covered));
$("universe").options[1].disabled = !hasSubset;
$("universe").options[2].disabled = !data.costScenarios;
if (!hasSubset) $("universe").value = "full";
if (!data.costScenarios) $("costs").value = "gross";
const cashFill = $("cash-fill");
cashFill.disabled = ![data.books, ...Object.values(data.alternatives ?? {})].some(group =>
  Object.values(group).some(book => [book, book.covered, book.matched].some(path => path?.spyFallback))
);
cashFill.onclick = () => {
  cashFill.setAttribute("aria-pressed", String(cashFill.getAttribute("aria-pressed") === "false"));
  selectHoldingPeriod();
};
$("costs").onchange = selectHoldingPeriod;
$("universe").onchange = selectHoldingPeriod;
$("holding").onchange = selectHoldingPeriod;
setLegend();
applyTheme();
selectHoldingPeriod();
new ResizeObserver(draw).observe(plot);
