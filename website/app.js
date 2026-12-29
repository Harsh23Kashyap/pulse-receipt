"use strict";
const $ = (id) => document.getElementById(id),
  format = (x) => Number(x).toPrecision(7),
  rules = {
    endpoint: "Final state",
    mean8: "Eight-read mean",
    fit8: "Guarded fit",
  },
  colors = {
    endpoint: "var(--amber)",
    mean8: "var(--mean)",
    fit8: "var(--fit)",
  };
let index = null,
  cell = null,
  cache = new Map(),
  epoch = 0,
  state = {
    device: "D01",
    den: 64,
    sigma: 0,
    phase: 1,
    replicate: 0,
    budget: 512,
    reading: -1,
  },
  note = "",
  timer = null;
const tabValues = new Map();
const storage = {
  get(key) {
    if (tabValues.has(key)) return tabValues.get(key);
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  set(key, value) {
    try {
      localStorage.setItem(key, value);
      tabValues.delete(key);
      return true;
    } catch {
      tabValues.set(key, value);
      return false;
    }
  },
};
const reasons = {
  accepted:
    "Both phase maps pass the registered guards. The fit uses only the eight saved readings.",
  insufficient_excitation:
    "The recent states vary too little for an identifiable fit. Use the eight-read mean.",
  noncontractive_fit:
    "A fitted phase map is outside the allowed contraction range. Use the eight-read mean.",
  inconsistent_polarity:
    "A fitted intercept conflicts with its pulse polarity. Use the eight-read mean.",
  near_zero_balance_denominator:
    "The fitted balance equation is nearly singular. Use the eight-read mean.",
  outside_device_bounds:
    "The inferred reference lies outside the device bounds. Use the eight-read mean.",
  insufficient_transitions:
    "The window has too few transitions of a pulse polarity. Use the eight-read mean.",
};
function selected() {
  const run = cell.runs.find(
    (r) =>
      r.delta_denominator === state.den &&
      r.sigma === state.sigma &&
      r.first_polarity === state.phase &&
      r.replicate === state.replicate,
  );
  return { run, row: run.rows.find((r) => r.budget === state.budget) };
}
function plot(points, xmax, ymin, ymax, lines, active = -1) {
  const width = innerWidth <= 560 ? 360 : innerWidth <= 850 ? 720 : 1080;
  const right = width - 22;
  const x = (v) => 55 + (v / xmax) * (right - 55);
  const y = (v) => 240 - ((v - ymin) / (ymax - ymin)) * 205;
  const ticks =
    xmax === 7
      ? Array.from({ length: 8 }, (_, i) => i)
      : [0, 0.25, 0.5, 0.75, 1].map((t) => xmax * t);
  return `<div class="plot" style="--plot-width:${width}px" role="region" tabindex="0" aria-label="${xmax === 7 ? "Last eight readings" : "Pulse history"}; scroll to inspect the full scale"><svg viewBox="0 0 ${width} 285" role="img" aria-label="Saved pulse states; x range 0 to ${xmax}${xmax === 7 ? ", window offsets 0 through 7 correspond to readings 1 through 8" : ""}; y range ${format(ymin)} to ${format(ymax)}. ${lines.map((l) => l.name + " " + format(l.value)).join("; ")}"><path d="M55 25V240H${right}" fill="none" stroke="var(--line)"/>${[ymin, (ymin + ymax) / 2, ymax].map((v) => `<text x="45" y="${y(v) + 5}" text-anchor="end" fill="var(--muted)" font-size="14">${v.toFixed(3)}</text>`).join("")}${ticks.map((t) => `<text x="${x(t)}" y="267" text-anchor="middle" fill="var(--muted)" font-size="14">${t}</text>`).join("")}${lines.map((l) => `<line x1="55" x2="${right}" y1="${y(l.value)}" y2="${y(l.value)}" stroke="${l.color}" stroke-dasharray="${l.dash || "5 5"}" stroke-width="1.5"/>`).join("")}<polyline points="${points.map((p) => `${x(p[0])},${y(p[1])}`).join(" ")}" fill="none" stroke="var(--amber)" stroke-width="2"/>${points.length <= 8 ? points.map((p, i) => `<circle cx="${x(p[0])}" cy="${y(p[1])}" r="${i === active ? 7 : 4}" fill="${i === active ? "var(--ink)" : "var(--amber)"}"/>`).join("") : ""}</svg></div>`;
}
function renderReadings() {
  const { run, row } = selected();
  const nums = [...row.window, run.true_sp, ...Object.values(row.estimates)],
    lo = Math.min(...nums),
    hi = Math.max(...nums),
    pad = Math.max((hi - lo) * 0.15, 0.002);
  $("detail").innerHTML =
    plot(
      row.window.map((w, i) => [i, w]),
      7,
      lo - pad,
      hi + pad,
      [
        {
          name: "True SP (simulation oracle)",
          value: run.true_sp,
          color: "var(--ink)",
        },
        ...Object.entries(row.estimates).map(([p, v]) => ({
          name: rules[p],
          value: v,
          color: colors[p],
        })),
      ],
      state.reading,
    ) +
    `<div class="plot-legend"><span>True SP: dashed pale line, simulation oracle</span><span class="endpoint">Final state</span><span class="mean">Eight-read mean</span><span class="fit">Guarded fit (overlaps mean on fallback)</span></div>`;
  $("readings").innerHTML =
    `<table><caption class="small">Last eight saved readings, shown to 8 significant figures.</caption><thead><tr><th scope="col">Reading</th><th scope="col">After pulse</th><th scope="col">Incoming pulse</th><th scope="col">Saved state</th></tr></thead><tbody>${row.window.map((w, i) => `<tr class="${i === state.reading ? "current" : ""}"><th scope="row">${i + 1}</th><td>${row.window_start_pulse + i}</td><td>${i === 0 ? "Window start" : row.transition_polarities[i - 1] > 0 ? "Up +" : "Down −"}</td><td>${w.toPrecision(8)}</td></tr>`).join("")}</tbody></table>`;
}
function render() {
  if (!cell) return;
  const focusedPlot = document.activeElement?.closest(
    "#overview .plot, #detail .plot",
  );
  const focusHost = focusedPlot?.parentElement;
  const plotScroll = focusedPlot?.scrollLeft;
  const { run, row } = selected();
  $("device").value = state.device;
  for (const [id, key] of [
    ["delta", "den"],
    ["noise", "sigma"],
    ["phase", "phase"],
    ["budgets", "budget"],
  ])
    document
      .querySelectorAll("#" + id + " button")
      .forEach((b) =>
        b.setAttribute(
          "aria-pressed",
          String(Number(b.dataset.value) === state[key]),
        ),
      );
  if ($("replicate").dataset.noise !== String(state.sigma)) {
    $("replicate").innerHTML = Array.from(
      { length: state.sigma ? 4 : 1 },
      (_, i) =>
        `<option value="${i}">${state.sigma ? "Stream " + (i + 1) : "Noiseless · one run"}</option>`,
    ).join("");
    $("replicate").dataset.noise = String(state.sigma);
  }
  $("replicate").value = state.replicate;
  $("fit-badge").textContent = row.fit.accepted
    ? "Fit accepted"
    : "Fallback to mean";
  $("fit-badge").classList.toggle("fallback", !row.fit.accepted);
  $("run-title").textContent =
    `${run.id} / ${state.budget.toLocaleString()} pulses / ${state.sigma ? "noisy" : "noiseless"}`;
  $("fit-reason").textContent = reasons[row.fit.reason];
  $("model-label").textContent =
    `Authored ${cell.cell.id} · a=${cell.cell.a_quarters}/4 · b=${cell.cell.b_quarters}/4\nTrue SP=${format(run.true_sp)} (scoring oracle)`;
  $("scores").innerHTML = Object.entries(row.estimates)
    .map(
      ([p, v]) =>
        `<div class="score"><p>${rules[p]} · ${p === "endpoint" ? "1 read" : "8 reads"}</p><strong style="color:${colors[p]}">${format(v)}</strong><span>Squared error ${row.squared_errors[p].toExponential(5)}</span></div>`,
    )
    .join("");
  $("overview").innerHTML =
    plot(
      run.overview.filter((p) => p[0] <= state.budget),
      state.budget,
      -1,
      1,
      [
        {
          name: "True SP (simulation oracle)",
          value: run.true_sp,
          color: "var(--ink)",
        },
      ],
    ) +
    '<p class="small">Fixed vertical range [−1,1]. Overview sampling can hide alternating-pulse oscillations; use the complete eight-read window below.</p>';
  renderReadings();
  $("fit-table").innerHTML =
    `<table><caption>Registered guard outcome: ${row.fit.reason.replaceAll("_", " ")}</caption><thead><tr><th>Phase map</th><th>Slope</th><th>Intercept</th><th>Input variation</th></tr></thead><tbody>${Object.entries(
      row.fit.maps,
    )
      .map(
        ([p, m]) =>
          `<tr><th scope="row">${p}</th><td>${m.slope === null ? "Unidentified" : format(m.slope)}</td><td>${m.intercept === null ? "Unidentified" : format(m.intercept)}</td><td>${m.x_ss.toExponential(4)}</td></tr>`,
      )
      .join(
        "",
      )}</tbody></table><p class="small">Unprotected inferred reference: ${row.fit.unprotected_estimate === null ? "unavailable" : format(row.fit.unprotected_estimate)}. Guarded output: ${format(row.fit.estimate)}. All rejected windows remain in scoring.</p>`;
  if (focusHost) {
    const plot = focusHost.querySelector(".plot");
    plot.scrollLeft = plotScroll;
    plot.focus({ preventScroll: true });
  }
}
function study() {
  const p = index.summary.primary,
    max = p.mse.endpoint;
  $("primary-chart").innerHTML =
    `<div class="primary-bars">${["endpoint", "mean8", "fit8"].map((k) => `<div><span>${rules[k]} · ${k === "endpoint" ? "1 read" : "8 reads"}</span><div class="track"><i style="width:${(100 * p.mse[k]) / max}%;background:${colors[k]}"></i></div><strong>${p.mse[k].toExponential(6)}</strong></div>`).join("")}<p>Primary mean squared reference error; lower is better. Same 2,048-pulse budget, different read costs. ${p.accepted}/${p.rows} fits accepted; ${p.fallbacks} fallbacks retained.</p></div>`;
  $("strata").innerHTML =
    `<table><caption>All registered strata; positive gain favors the guarded fit.</caption><thead><tr><th>Noise</th><th>Pulses</th><th>Accepted</th><th>MSE gain vs mean</th></tr></thead><tbody>${index.summary.strata.map((s) => `<tr><td>${s.sigma}</td><td>${s.budget}</td><td>${s.accepted}/${s.rows}</td><td>${s.mean_device_gain.mean8.toExponential(5)}</td></tr>`).join("")}</tbody></table>`;
}
function stop(message = "Static view; fit uses all eight readings.") {
  if (timer) clearInterval(timer);
  timer = null;
  $("play").disabled = !cell;
  $("play").hidden = matchMedia("(prefers-reduced-motion: reduce)").matches;
  $("stop").disabled = true;
  $("motion-status").textContent = message;
}
function step() {
  if (!cell) return;
  state.reading = (state.reading + 1) % 8;
  const circles = [...document.querySelectorAll("#detail circle")];
  circles.forEach((circle, i) => {
    circle.setAttribute("r", i === state.reading ? "7" : "4");
    circle.setAttribute(
      "fill",
      i === state.reading ? "var(--ink)" : "var(--amber)",
    );
  });
  document.querySelectorAll("#readings tbody tr").forEach((row, i) => {
    row.classList.toggle("current", i === state.reading);
  });
  const pane = $("detail").querySelector(".plot"),
    svg = pane.querySelector("svg"),
    x =
      (Number(circles[state.reading].getAttribute("cx")) *
        svg.getBoundingClientRect().width) /
      svg.viewBox.baseVal.width;
  if (x < pane.scrollLeft + 16 || x > pane.scrollLeft + pane.clientWidth - 16) {
    pane.scrollLeft = x - pane.clientWidth / 2;
  }
  $("motion-status").textContent =
    `Saved reading ${state.reading + 1} highlighted; fit still uses all eight.`;
}
async function loadCell(restoreFocus = false) {
  if (!index) return;
  const returnToDevice =
    restoreFocus ||
    document.activeElement === $("device") ||
    document.activeElement === $("retry");
  const ticket = ++epoch;
  stop();
  cell = null;
  availability(false);
  $("loaded").hidden = true;
  $("loading").hidden = false;
  $("failure").hidden = true;
  try {
    const name = state.device;
    if (!cache.has(name)) {
      const meta = index.cell_files[name],
        r = await fetch(meta.path, { cache: "no-cache" });
      if (!r.ok) throw Error("No cell evidence");
      const body = await r.text(),
        digest = Array.from(
          new Uint8Array(
            await crypto.subtle.digest(
              "SHA-256",
              new TextEncoder().encode(body),
            ),
          ),
        )
          .map((b) => b.toString(16).padStart(2, "0"))
          .join("");
      if (digest !== meta.sha256) throw Error("Evidence mismatch");
      const value = JSON.parse(body);
      if (value.cell.id !== name || value.runs.length !== 30)
        throw Error("Unexpected evidence");
      cache.set(name, value);
    }
    if (ticket !== epoch) return;
    cell = cache.get(name);
    state.reading = -1;
    render();
    $("loaded").hidden = false;
    availability(true);
    stop();
    if (returnToDevice && document.activeElement === document.body) {
      $("device").focus({ preventScroll: true });
    }
  } catch (e) {
    if (ticket === epoch) {
      cell = null;
      availability(false);
      stop("Saved readings unavailable");
      $("failure").hidden = false;
    }
  } finally {
    if (ticket === epoch) $("loading").hidden = true;
  }
}
function segments(id, choices, key) {
  $(id).innerHTML = choices
    .map(
      ([v, label]) =>
        `<button data-value="${v}" aria-pressed="false">${label}</button>`,
    )
    .join("");
  document.querySelectorAll("#" + id + " button").forEach(
    (b) =>
      (b.onclick = () => {
        stop();
        state[key] = Number(b.dataset.value);
        if (key === "sigma") state.replicate = 0;
        state.reading = -1;
        render();
      }),
  );
}
async function load(restoreFocus = false) {
  ++epoch;
  stop("Loading saved results");
  index = cell = null;
  cache.clear();
  availability(false);
  $("loaded").hidden = true;
  $("failure").hidden = true;
  $("loading").hidden = false;
  $("primary-chart").replaceChildren();
  $("strata").replaceChildren();
  try {
    const r = await fetch("data.json", { cache: "no-cache" });
    if (!r.ok) throw Error("No index");
    const candidate = await r.json();
    if (
      candidate.schema !== 1 ||
      !Array.isArray(candidate.cells) ||
      candidate.cells.length !== 24 ||
      !candidate.cell_files ||
      !candidate.summary
    )
      throw Error("Unexpected index");
    index = candidate;
    $("device").innerHTML = index.cells
      .map(
        (c) =>
          `<option value="${c.id}">${c.id} · ${c.a_quarters}/4 up, ${c.b_quarters}/4 down</option>`,
      )
      .join("");
    segments(
      "delta",
      [
        [16, "1/16"],
        [64, "1/64"],
        [256, "1/256"],
      ],
      "den",
    );
    segments(
      "noise",
      [
        [0, "0 · ideal"],
        [0.2, "0.2 · noisy"],
      ],
      "sigma",
    );
    segments(
      "phase",
      [
        [1, "Up +"],
        [-1, "Down −"],
      ],
      "phase",
    );
    segments(
      "budgets",
      [
        [128, "128"],
        [512, "512"],
        [2048, "2,048"],
      ],
      "budget",
    );
    study();
    await loadCell(restoreFocus);
  } catch (e) {
    // Cell-only retry would skip initialization after a rejected index.
    index = cell = null;
    cache.clear();
    availability(false);
    stop("Saved results unavailable");
    $("primary-chart").replaceChildren();
    $("strata").replaceChildren();
    $("loading").hidden = true;
    $("loaded").hidden = true;
    $("failure").hidden = false;
  }
}
$("device").onchange = (e) => {
  state.device = e.target.value;
  loadCell();
};
$("replicate").onchange = (e) => {
  stop();
  state.replicate = Number(e.target.value);
  state.reading = -1;
  render();
};
$("retry").onclick = () => (index ? loadCell(true) : load(true));
$("reset").onclick = () => {
  stop();
  state = {
    device: "D01",
    den: 64,
    sigma: 0,
    phase: 1,
    replicate: 0,
    budget: 512,
    reading: -1,
  };
  if (index) loadCell();
};
$("next").onclick = () => {
  stop();
  step();
};
$("play").onclick = () => {
  stop();
  if (!cell) return;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
    $("motion-status").textContent = "Reduced motion: use Next reading.";
    return;
  }
  state.reading = -1;
  let count = 0;
  $("play").disabled = true;
  $("stop").disabled = false;
  $("motion-status").textContent = "Replaying eight saved readings";
  timer = setInterval(() => {
    step();
    if (++count === 8)
      stop(
        "Replay complete; all eight saved readings highlighted in sequence.",
      );
  }, 900);
};
$("stop").onclick = () => stop("Replay stopped");
document.addEventListener("visibilitychange", () => {
  if (document.hidden && timer) stop("Paused while hidden");
});
new IntersectionObserver((e) => {
  if (!e[0].isIntersecting && timer) stop("Paused outside the review");
}).observe($("bench"));
matchMedia("(prefers-reduced-motion: reduce)").addEventListener(
  "change",
  (e) => {
    stop(
      e.matches
        ? "Reduced motion: use Next reading."
        : "Static view; fit uses all eight readings.",
    );
  },
);
try {
  note = storage.get("pulse-receipt-note") || "";
} catch {}
function preview() {
  $("note-preview").textContent = note || "No saved note.";
}
preview();
$("edit").onclick = () => {
  stop();
  $("note").value = note;
  $("editor").hidden = false;
  $("edit").hidden = true;
  $("note").focus();
};
$("cancel").onclick = () => {
  stop();
  $("editor").hidden = true;
  $("edit").hidden = false;
  $("edit").focus();
};
$("save").onclick = () => {
  stop();
  note = $("note").value;
  try {
    if (!storage.set("pulse-receipt-note", note))
      throw Error("Storage unavailable");
    $("note-status").textContent = "Note saved in this browser.";
  } catch {
    $("note-status").textContent =
      "Storage unavailable. Export to keep this note.";
  }
  preview();
  $("cancel").click();
};
$("export").onclick = () => {
  stop();
  if (!cell) return;
  const { run, row } = selected(),
    receipt = {
      application: "Pulse Receipt",
      scope:
        "Authored scalar simulation; ideal readouts; no physical or training-quality certification",
      protocol_sha256: index.protocol_sha256,
      freeze_commit: index.freeze_commit,
      collections: index.collections,
      cell: cell.cell,
      configuration: { ...run, rows: undefined, overview: undefined },
      read_costs: { endpoint: 1, mean8: 8, fit8: 8 },
      selected_readout: row,
      note,
    };
  const url = URL.createObjectURL(
      new Blob([JSON.stringify(receipt, null, 2) + "\n"], {
        type: "application/json",
      }),
    ),
    a = document.createElement("a");
  a.href = url;
  a.download = `pulse-receipt-${run.id}-N${row.budget}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  $("note-status").textContent =
    "Your browser should download a JSON file with these saved readings, fit details and your saved note.";
};
function preferences() {
  const light = storage.get("pulse-receipt-theme") === "light";
  const large = storage.get("pulse-receipt-font") === "large";
  document.body.classList.toggle("light", light);
  document.body.classList.toggle("larger", large);
  $("theme").setAttribute(
    "aria-label",
    `Switch to ${light ? "dark" : "light"} appearance`,
  );
  $("theme").setAttribute("aria-pressed", String(light));
  $("font").textContent = large ? "Standard text" : "Larger text";
  $("font").setAttribute("aria-pressed", String(large));
}
$("theme").onclick = () => {
  storage.set(
    "pulse-receipt-theme",
    document.body.classList.contains("light") ? "dark" : "light",
  );
  preferences();
};
$("font").onclick = () => {
  storage.set(
    "pulse-receipt-font",
    document.body.classList.contains("larger") ? "standard" : "large",
  );
  preferences();
};
function availability(ready) {
  for (const control of document.querySelectorAll(
    "#loaded button,#loaded select,#loaded textarea",
  ))
    control.disabled = !ready;
  $("reset").disabled = !index;
}
preferences();
load();

window.addEventListener("resize", () => {
  if (cell) render();
});
