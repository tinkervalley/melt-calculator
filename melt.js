"use strict";

const acidMass = { anhydrous: 192.124, monohydrate: 210.139 };
const presets = [50, 75, 93];
const byId = (id) => document.getElementById(id);
const cheese = byId("cheese");
const citrate = byId("citrate");
const acid = byId("acid");
const texture = byId("texture");
const liquid = byId("liquid");
const water = byId("water");

const decimalFormat = new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 });
const powderFormat = new Intl.NumberFormat(undefined, {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2
});

function measure(value, unit = "g", fixed = false) {
  if (!Number.isFinite(value)) return "—";
  const format = fixed ? powderFormat : decimalFormat;
  if (value > 0 && value < 0.01) return `<${format.format(0.01)} ${unit}`;
  return `${format.format(value)} ${unit}`;
}

function batchAmounts(cheeseGrams, citratePercent, acidType, totalPercent, mixingWater) {
  const citrateGrams = cheeseGrams * (citratePercent / 100);
  const moles = citrateGrams / 294.10;
  const rawTotal = cheeseGrams * (totalPercent / 100);
  const total = Number.isFinite(rawTotal) && rawTotal >= 0.01 ? Number(rawTotal.toFixed(2)) : rawTotal;
  const measuredWater = mixingWater >= 0.01 ? Number(mixingWater.toFixed(2)) : mixingWater;
  // At kitchen scale precision, 1 mL of plain water counts as 1 g.
  const mixing = Math.min(total, measuredWater);
  const remainder = total - mixing;
  return {
    acid: moles * acidMass[acidType],
    soda: moles * (3 * 84.007),
    citrate: citrateGrams,
    total,
    water: mixing,
    remainder: mixing >= 0.01 ? Number(remainder.toFixed(2)) : remainder
  };
}

function positiveNumber(input) {
  const value = input.valueAsNumber;
  const valid = Number.isFinite(value) && value > 0;
  input.setAttribute("aria-invalid", String(!valid));
  return valid ? value : NaN;
}

function update() {
  const cheeseGrams = positiveNumber(cheese);
  const totalPercent = positiveNumber(liquid);
  const mixingWater = positiveNumber(water);
  const batch = batchAmounts(cheeseGrams, citrate.valueAsNumber, acid.value, totalPercent, mixingWater);
  const validTotal = Number.isFinite(batch.total);
  const citrateText = `${decimalFormat.format(citrate.valueAsNumber)}%`;
  byId("citrate-percent").textContent = citrateText;
  citrate.setAttribute("aria-valuetext", citrateText);
  byId("acid-result").textContent = measure(batch.acid, "g", true);
  byId("soda-result").textContent = measure(batch.soda, "g", true);
  byId("citrate-result").textContent = measure(batch.citrate, "g", true);
  byId("total-result").textContent = measure(batch.total);
  byId("water-result").textContent = measure(validTotal ? batch.water : NaN, "mL");
  byId("liquid-result").textContent = measure(validTotal ? batch.remainder : NaN);

  const setStep = (id, amount, fallback, unit, fixed) => {
    byId(id).textContent = Number.isFinite(amount) ? measure(amount, unit, fixed) : fallback;
  };
  setStep("step-cheese", cheeseGrams, "your cheese");
  setStep("step-acid", batch.acid, "the citric acid", "g", true);
  setStep("step-soda", batch.soda, "the baking soda", "g", true);
  setStep("step-water", validTotal ? batch.water : NaN, "the mixing water", "mL");
  setStep("step-liquid", batch.remainder, "the remaining liquid");
  const hasLaterAddition = batch.remainder !== 0;
  byId("step-weigh-liquid").hidden = !hasLaterAddition;
  byId("step-addition").hidden = !hasLaterAddition;
  byId("step-no-addition").hidden = hasLaterAddition;
  byId("step-heat-heading").textContent = hasLaterAddition ? "Add liquid & warm" : "Warm the mixture";

  let message = "";
  if (!Number.isFinite(cheeseGrams)) message = "Enter a cheese weight above zero.";
  else if (!Number.isFinite(totalPercent)) message = "Enter a liquid percentage above zero.";
  else if (!Number.isFinite(mixingWater)) message = "Enter a mixing water amount above zero.";
  else if (!validTotal) message = "The liquid amount is too large to display.";
  else if (batch.remainder === 0) message = "All the liquid for this batch is used as mixing water.";
  byId("message").textContent = message;
  byId("message").hidden = !message;
}

[cheese, citrate, water].forEach((input) => input.addEventListener("input", update));
acid.addEventListener("change", update);
texture.addEventListener("change", () => {
  if (texture.value === "custom") liquid.focus();
  else liquid.value = texture.value;
  update();
});
liquid.addEventListener("input", () => {
  const percentage = liquid.valueAsNumber;
  texture.value = presets.includes(percentage) ? String(percentage) : "custom";
  update();
});

update();
