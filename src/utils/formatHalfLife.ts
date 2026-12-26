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

export function formatHalfLife(nuclide: Nuclide, compact = false): string {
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
      compact,
    )} s`;
  }

  const value = seconds / unit.seconds;

  const roundedValue = Number(value.toPrecision(3));
  const formattedValue = roundedValue >= 10000
    ? roundedValue.toExponential()
    : String(roundedValue);

  return `${qualifier}${formatScientificNotation(
    formattedValue,
    compact,
  )} ${unit.symbol}`;
}

// Format scientific notation using superscript exponents

function formatScientificNotation(value: string, compact = false): string {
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

      return `${mantissa}${compact ? "\u00d7" : " \u00d7 "}10${formattedExponent}`;
    },
  );
}
