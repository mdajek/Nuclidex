
import type { Measurement } from "../types/measurement.js";

const qualifierSymbols = {
  approximate: "≈",
  "greater-than": ">",
  "less-than": "<",
  "greater-than-or-equal": "≥",
  "less-than-or-equal": "≤",
};

// Format a numerical measurement

export function formatMeasurement(
  measurement: Measurement | undefined,
  unit: string = "",
  multiplier: number = 1,
): string {
  if (
    measurement === undefined ||
    !Number.isFinite(measurement.value)
  ) {
    return "—";
  }

  function formatNumber(value: number): string {
    return String(
      Number((value * multiplier).toPrecision(12)),
    );
  }

  const qualifier = measurement.qualifier
    ? qualifierSymbols[measurement.qualifier]
    : "";

  let result =
    qualifier + formatNumber(measurement.value);

  const uncertainty = measurement.uncertainty;

  if (uncertainty?.kind === "symmetric") {
    result +=
      ` ± ${formatNumber(uncertainty.value)}`;
  }

  if (uncertainty?.kind === "asymmetric") {
    result +=
      ` (+${formatNumber(uncertainty.plus)}` +
      `/−${formatNumber(uncertainty.minus)})`;
  }

  if (unit.length > 0) {
    result += ` ${unit}`;
  }

  if (measurement.estimated) {
    result += " (estimated)";
  }

  return result;
}
