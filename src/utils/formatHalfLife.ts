import type { Nuclide } from "../types/nuclide.js";

// Time unit definitions

const timeUnits = [
  { symbol: "y", seconds: 31557600 },
  { symbol: "d", seconds: 86400 },
  { symbol: "h", seconds: 3600 },
  { symbol: "min", seconds: 60 },
  { symbol: "s", seconds: 1 },
  { symbol: "ms", seconds: 1e-3 },
  { symbol: "µs", seconds: 1e-6 },
  { symbol: "ns", seconds: 1e-9 },
  { symbol: "ps", seconds: 1e-12 },
  { symbol: "fs", seconds: 1e-15 },
];

// Measurement qualifier symbols

const qualifierSymbols = {
  approximate: "≈",
  "greater-than": ">",
  "less-than": "<",
  "greater-than-or-equal": "≥",
  "less-than-or-equal": "≤",
};

// Format the half-life of a nuclide

export function formatHalfLife(nuclide: Nuclide): string {
  if (nuclide.stability === "stable") {
    return "Stable";
  }

  const measurement = nuclide.halfLifeSeconds;

  if (!measurement) {
    return "—";
  }

  const seconds = measurement.value;

  if (!Number.isFinite(seconds) || seconds <= 0) {
    return "—";
  }

  const qualifier = measurement.qualifier
    ? qualifierSymbols[measurement.qualifier]
    : "";

  const unit = timeUnits.find((unit) => seconds >= unit.seconds);

  if (!unit) {
    return `${qualifier}${formatScientificNotation(
      seconds.toExponential(2),
    )} s`;
  }

  const value = seconds / unit.seconds;

  const formattedValue = Number(value.toPrecision(3));

  return `${qualifier}${formatScientificNotation(
    String(formattedValue),
  )} ${unit.symbol}`;
}

// Format scientific notation using superscript exponents

function formatScientificNotation(value: string): string {
  const superscript: Record<string, string> = {
    "0": "⁰",
    "1": "¹",
    "2": "²",
    "3": "³",
    "4": "⁴",
    "5": "⁵",
    "6": "⁶",
    "7": "⁷",
    "8": "⁸",
    "9": "⁹",
    "-": "⁻",
    "+": "⁺",
  };

  return value.replace(
    /(\d+(?:\.\d+)?)e([+-]?\d+)/gi,
    (_match: string, mantissa: string, exponent: string) => {
      const normalizedExponent = String(Number(exponent));

      const formattedExponent = normalizedExponent
        .split("")
        .map((character) => superscript[character] ?? character)
        .join("");

      return `${mantissa} × 10${formattedExponent}`;
    },
  );
}
