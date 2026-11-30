// Render dollar amounts already calculated by the Python model.
// Visual layer only: scale, tween, hover read-out. No financial arithmetic beyond unit conversion.
const tickFormat = new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 });
const states = new WeakMap();
const reduceMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const ease = (t) => 1 - (1 - t) ** 3;

export function drawTrajectory(canvas, opening, rows, endYear, reserve, { animate = false } = {}) {
  const state = states.get(canvas) ?? {};
  states.set(canvas, state);
  const reference = [opening, ...rows.map((row) => row.reference)].map((value) => Number(value) / 1e6);
  const scenario = [opening, ...rows.map((row) => row.closing)].map((value) => Number(value) / 1e6);
  Object.assign(state, {
    endYear,
    reserve: Number(reserve) / 1e6,
    years: [rows[0].year - 1, ...rows.map((row) => row.year)],
  });
  cancelAnimationFrame(state.frame);
  state.animating = false;
  const from = state.shown;
  if (animate && from && from.scenario.length === scenario.length && !reduceMotion()) {
    const start = performance.now();
    state.animating = true;
    const step = (now) => {
      const t = Math.min(1, (now - start) / 360);
      const k = ease(t);
      const mix = (a, b) => b.map((value, i) => a[i] + (value - a[i]) * k);
      state.shown = { reference: mix(from.reference, reference), scenario: mix(from.scenario, scenario) };
      render(canvas, state, state.shown.reference, state.shown.scenario);
      if (t < 1) state.frame = requestAnimationFrame(step);
      else state.animating = false;
    };
    state.frame = requestAnimationFrame(step);
    return;
  }
  state.shown = { reference, scenario };
  render(canvas, state, reference, scenario);
}

export function bindTrajectoryHover(canvas, onSelect) {
  const indexAt = (event) => {
    const state = states.get(canvas);
    if (!state?.layout) return null;
    const { left, right, count } = state.layout;
    const x = event.clientX - canvas.getBoundingClientRect().left;
    const index = Math.round(((x - left) / (right - left)) * count - 0.5);
    return Math.max(0, Math.min(count - 1, index));
  };
  const show = (hover) => {
    const state = states.get(canvas);
    if (!state?.shown || state.hover === hover) return;
    state.hover = hover;
    if (!state.animating) render(canvas, state, state.shown.reference, state.shown.scenario);
  };
  canvas.addEventListener("pointermove", (event) => show(indexAt(event)));
  canvas.addEventListener("pointerdown", (event) => show(indexAt(event)));
  canvas.addEventListener("pointerleave", () => show(null));
  canvas.addEventListener("pointercancel", () => show(null));
  canvas.addEventListener("click", (event) => {
    const state = states.get(canvas);
    const index = indexAt(event);
    if (state && index !== null && index >= 1) onSelect(state.years[index]);
  });
}

function render(canvas, state, reference, scenario) {
  const { width, height } = canvas.getBoundingClientRect();
  if (width < 1 || height < 1) return;
  const pixelRatio = window.devicePixelRatio || 1;
  canvas.width = Math.round(width * pixelRatio);
  canvas.height = Math.round(height * pixelRatio);
  const context = canvas.getContext("2d");
  if (!context) return;
  context.scale(pixelRatio, pixelRatio);
  const palette = getComputedStyle(canvas);
  const color = (name) => palette.getPropertyValue(name).trim();
  const font = (size, weight = 500) => `${weight} ${size}px ${palette.fontFamily}`;
  const compact = width < 520;
  const narrow = width < 330;
  const left = narrow ? 36 : compact ? 42 : 52;
  const rightPad = narrow ? 44 : compact ? 52 : 74;
  canvas.parentElement?.style.setProperty("--plot-left", `${left}px`);
  canvas.parentElement?.style.setProperty("--plot-right", `${rightPad}px`);

  const { endYear, reserve: reserveMillions, years } = state;
  const min = Math.min(0, ...reference, ...scenario);
  const max = Math.max(reserveMillions, ...reference, ...scenario);
  const spacing = Math.max((max - min) / 4, 0.01);
  const unit = 10 ** Math.floor(Math.log10(spacing));
  const step = [1, 2, 5, 10].find((factor) => factor * unit >= spacing) * unit;
  const lower = Math.floor(min / step) * step;
  const upper = Math.max(Math.ceil(max / step) * step, lower + step);
  const right = width - rightPad;
  const top = 18;
  const bottom = height - 10;
  const count = scenario.length;
  const x = (index) => left + (index + 0.5) * (right - left) / count;
  const y = (value) => bottom - (value - lower) * (bottom - top) / (upper - lower);
  state.layout = { left, right, count };

  context.clearRect(0, 0, width, height);
  context.lineCap = "round";
  context.lineJoin = "round";

  // Negative territory
  if (lower < 0) {
    context.fillStyle = color("--chart-risk");
    context.globalAlpha = 0.07;
    context.fillRect(left, y(0), right - left, bottom - y(0));
    context.globalAlpha = 1;
  }

  // Grid and axis
  context.font = font(11.5);
  context.textAlign = "right";
  context.textBaseline = "middle";
  context.lineWidth = 1;
  for (let tick = 0; tick <= Math.round((upper - lower) / step); tick++) {
    const value = lower + tick * step;
    const zero = Math.abs(value) < step / 100;
    const at = Math.round(y(value)) + 0.5;
    context.strokeStyle = zero ? color("--chart-zero") : color("--chart-grid");
    context.setLineDash(zero ? [] : [2, 4]);
    context.beginPath();
    context.moveTo(left, at);
    context.lineTo(right, at);
    context.stroke();
    context.fillStyle = color("--muted");
    context.fillText(tickFormat.format(zero ? 0 : value), left - 9, at);
  }
  context.setLineDash([]);

  // Reserve
  if (reserveMillions > 0) {
    const at = y(reserveMillions);
    context.strokeStyle = color("--chart-reserve");
    context.lineWidth = 1.5;
    context.setLineDash([7, 5]);
    context.beginPath();
    context.moveTo(left, at);
    context.lineTo(right, at);
    context.stroke();
    context.setLineDash([]);
    context.fillStyle = color("--chart-reserve");
    context.font = font(10.5, 600);
    context.textAlign = "left";
    context.fillText("RESERVE", left + 6, at - 9);
  }

  // Gap between reference and scenario
  const gapTone = scenario.reduce((sum, value, i) => sum + value - reference[i], 0) < 0 ? "--chart-risk" : "--chart-scenario";
  context.fillStyle = color(gapTone);
  context.globalAlpha = 0.14;
  for (let i = 0; i < count - 1; i++) {
    context.beginPath();
    context.moveTo(x(i), y(reference[i]));
    context.lineTo(x(i + 1), y(reference[i + 1]));
    context.lineTo(x(i + 1), y(scenario[i + 1]));
    context.lineTo(x(i), y(scenario[i]));
    context.closePath();
    context.fill();
  }
  context.globalAlpha = 1;

  // Area under the scenario
  const gradient = context.createLinearGradient(0, top, 0, y(0));
  gradient.addColorStop(0, color("--chart-scenario") + "38");
  gradient.addColorStop(1, color("--chart-scenario") + "00");
  context.fillStyle = gradient;
  context.beginPath();
  context.moveTo(x(0), y(0));
  scenario.forEach((value, i) => context.lineTo(x(i), y(value)));
  context.lineTo(x(count - 1), y(0));
  context.closePath();
  context.fill();

  // Selected horizon marker
  const selected = Math.max(0, years.indexOf(endYear));
  context.strokeStyle = color("--chart-marker");
  context.lineWidth = 1;
  context.setLineDash([3, 4]);
  context.beginPath();
  context.moveTo(Math.round(x(selected)) + 0.5, top);
  context.lineTo(Math.round(x(selected)) + 0.5, bottom);
  context.stroke();
  context.setLineDash([]);

  function line(values, stroke, widthPx, dash) {
    context.strokeStyle = stroke;
    context.lineWidth = widthPx;
    context.setLineDash(dash);
    context.beginPath();
    values.forEach((value, i) => (i === 0 ? context.moveTo(x(i), y(value)) : context.lineTo(x(i), y(value))));
    context.stroke();
    context.setLineDash([]);
  }
  function dots(values, fill) {
    const surface = color("--surface");
    values.forEach((value, i) => {
      if (i === selected) {
        context.fillStyle = fill;
        context.globalAlpha = 0.18;
        context.beginPath();
        context.arc(x(i), y(value), 10, 0, 2 * Math.PI);
        context.fill();
        context.globalAlpha = 1;
      }
      context.fillStyle = fill;
      context.strokeStyle = surface;
      context.lineWidth = 2;
      context.beginPath();
      context.arc(x(i), y(value), i === selected ? 5.5 : 3.5, 0, 2 * Math.PI);
      context.fill();
      context.stroke();
    });
  }
  line(reference, color("--chart-reference"), 2, [6, 5]);
  line(scenario, color("--chart-scenario"), 3.25, []);
  dots(reference, color("--chart-reference"));
  dots(scenario, color("--chart-scenario"));

  // Direct labels at the end of both series
  const last = count - 1;
  let yRef = y(reference[last]);
  let yScn = y(scenario[last]);
  if (Math.abs(yRef - yScn) < 16) {
    const mid = (yRef + yScn) / 2;
    if (yScn <= yRef) { yScn = mid - 8; yRef = mid + 8; } else { yRef = mid - 8; yScn = mid + 8; }
  }
  context.textAlign = "left";
  context.textBaseline = "middle";
  context.font = font(12, 700);
  context.fillStyle = color("--chart-scenario");
  context.fillText(tickFormat.format(scenario[last]), x(last) + 12, yScn);
  context.font = font(12, 500);
  context.fillStyle = color("--chart-reference");
  context.fillText(tickFormat.format(reference[last]), x(last) + 12, yRef);

  // Hover read-out
  if (state.hover !== null && state.hover !== undefined && state.hover < count) {
    const h = state.hover;
    const hx = x(h);
    context.strokeStyle = color("--ink");
    context.globalAlpha = 0.35;
    context.lineWidth = 1;
    context.beginPath();
    context.moveTo(Math.round(hx) + 0.5, top);
    context.lineTo(Math.round(hx) + 0.5, bottom);
    context.stroke();
    context.globalAlpha = 1;
    const diff = scenario[h] - reference[h];
    const rowsText = [
      [h === 0 ? "Opening" : "Scenario", tickFormat.format(scenario[h]), "#d7f36a"],
      ...(h === 0 ? [] : [["Reference", tickFormat.format(reference[h]), "#a4b8b3"]]),
      ...(h === 0 ? [] : [["Difference", `${diff > 0 ? "+" : diff < 0 ? "−" : ""}${tickFormat.format(Math.abs(diff))}`, diff < 0 ? "#ffb4a3" : "#eaf1ee"]]),
    ];
    const boxW = 150;
    const boxH = 30 + rowsText.length * 19;
    let bx = hx + 14;
    if (bx + boxW > width - 4) bx = hx - 14 - boxW;
    bx = Math.max(4, bx);
    const by = Math.max(top, Math.min(bottom - boxH, Math.min(y(scenario[h]), y(reference[h])) - boxH / 2));
    context.fillStyle = "#0d1a1dee";
    context.beginPath();
    context.roundRect(bx, by, boxW, boxH, 10);
    context.fill();
    context.textBaseline = "alphabetic";
    context.textAlign = "left";
    context.font = font(10.5, 600);
    context.fillStyle = "#a4b8b3";
    context.fillText(`${years[h]} YEAR-END · USD M`, bx + 12, by + 19);
    rowsText.forEach(([label, value, tone], i) => {
      const ty = by + 40 + i * 19;
      context.font = font(12, 500);
      context.fillStyle = "#a4b8b3";
      context.textAlign = "left";
      context.fillText(label, bx + 12, ty);
      context.font = font(12.5, 700);
      context.fillStyle = tone;
      context.textAlign = "right";
      context.fillText(value, bx + boxW - 12, ty);
    });
  }
}
