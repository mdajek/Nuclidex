import type { NuclearDataRepository } from "./data/nuclearDataRepository.js";
import type { BasicNuclide } from "./types/basicNuclide.js";

import { applyDecayColor } from "./utils/applyDecayColor.js";
import { createIsomerStrip } from "./utils/createIsomerStrip.js";
import { formatDecayModes } from "./utils/formatDecayModes.js";
import { formatHalfLife } from "./utils/formatHalfLife.js";

interface GridPosition {
  column: number;
  row: number;
}

// Calculate the grid position of a nuclide

function getNuclidePosition(
  nuclide: BasicNuclide,
  maxAtomicNumber: number,
): GridPosition {
  return {
    column: nuclide.neutronNumber + 2,
    row: maxAtomicNumber - nuclide.atomicNumber + 1,
  };
}

// Create an individual nuclide tile

function createNuclideTile(nuclide: BasicNuclide): HTMLDivElement {
  const tile = document.createElement("div");

  tile.className = "nuclide-tile";

  // Store nuclide identification data

  tile.dataset.atomicNumber = String(nuclide.atomicNumber);
  tile.dataset.neutronNumber = String(nuclide.neutronNumber);
  tile.dataset.massNumber = String(nuclide.massNumber);
  tile.dataset.symbol = nuclide.symbol;

  const massNumber = document.createElement("span");

  massNumber.className = "nuclide-mass-number";
  massNumber.textContent = String(nuclide.massNumber);

  const symbol = document.createElement("span");

  symbol.className = "nuclide-symbol";
  symbol.textContent = nuclide.symbol;

  tile.append(massNumber, symbol);

  return tile;
}

// Create an individual axis label

function createAxisLabel(
  value: number | string,
  column: number,
  row: number,
): HTMLDivElement {
  const label = document.createElement("div");

  label.className = "chart-axis-label";
  label.textContent = String(value);

  label.style.gridColumnStart = String(column);
  label.style.gridRowStart = String(row);

  return label;
}

// Generate chart axes

function renderChartAxes(
  fragment: DocumentFragment,
  maxAtomicNumber: number,
  maxNeutronNumber: number,
): void {
  // Proton number axis (Z)

  for (let z = 0; z <= maxAtomicNumber; z++) {
    const label = createAxisLabel(z, 1, maxAtomicNumber - z + 1);

    label.classList.add("chart-axis-z");
    label.dataset.axisAtomicNumber = String(z);
    label.dataset.tooltip = `Proton number (Z): ${z}`;
    fragment.appendChild(label);
  }

  // Neutron number axis (N)

  for (let n = 0; n <= maxNeutronNumber; n++) {
    const label = createAxisLabel(n, n + 2, maxAtomicNumber + 2);

    label.classList.add("chart-axis-n");

    label.dataset.axisNeutronNumber = String(n);
    label.dataset.tooltip = `Neutron number (N): ${n}`;

    fragment.appendChild(label);
  }

  // Axis intersection

  const corner = createAxisLabel("Z/N", 1, maxAtomicNumber + 2);

  corner.classList.add("chart-axis-corner");

  fragment.appendChild(corner);
}

// Generate element row labels

function renderElementRowLabels(
  fragment: DocumentFragment,
  nuclides: readonly BasicNuclide[],
  maxAtomicNumber: number,
): void {
  const firstNuclides = new Map<number, BasicNuclide>();

  for (const nuclide of nuclides) {
    const current = firstNuclides.get(nuclide.atomicNumber);

    if (
      current === undefined ||
      nuclide.neutronNumber < current.neutronNumber
    ) {
      firstNuclides.set(nuclide.atomicNumber, nuclide);
    }
  }

  for (const nuclide of firstNuclides.values()) {
    // Use the axis when there is insufficient space

    if (nuclide.neutronNumber < 5) {
      const axisLabel = fragment.querySelector<HTMLDivElement>(
        `.chart-axis-z[data-axis-atomic-number="${nuclide.atomicNumber}"]`,
      );

      if (axisLabel) {
        axisLabel.dataset.rowSymbol = nuclide.symbol;
      }

      continue;
    }

    // Create the element row label

    const label = document.createElement("div");

    label.className = "chart-element-row-label";
    label.textContent = nuclide.symbol;
    label.dataset.rowSymbol = nuclide.symbol;

    label.title = `${nuclide.symbol} — Z = ${nuclide.atomicNumber}`;

    // Position five grid cells before the first nuclide

    label.style.gridColumnStart = String(nuclide.neutronNumber + 2 - 5);

    label.style.gridColumnEnd = String(nuclide.neutronNumber + 2);

    label.style.gridRowStart = String(
      maxAtomicNumber - nuclide.atomicNumber + 1,
    );

    fragment.appendChild(label);
  }
}

// Render the complete nuclide chart

export function renderNuclideChart(repository: NuclearDataRepository): void {
  const nuclides = repository.getAllBasicNuclides();

  const chart = document.getElementById("nuclide-chart");

  if (!chart) {
    throw new Error("Nuclide chart container not found.");
  }

  console.log("Rendering nuclide chart...");

  console.log("Nuclides available:", nuclides.length);

  // Determine chart boundaries

  const maxAtomicNumber = nuclides.reduce(
    (max, nuclide) => Math.max(max, nuclide.atomicNumber),
    0,
  );

  const maxNeutronNumber = nuclides.reduce(
    (max, nuclide) => Math.max(max, nuclide.neutronNumber),
    0,
  );

  console.log("Maximum atomic number:", maxAtomicNumber);

  console.log("Maximum neutron number:", maxNeutronNumber);

  // Configure chart grid dimensions

  chart.style.gridTemplateRows = `repeat(${maxAtomicNumber + 1}, var(--nuclide-tile-size)) var(--chart-axis-height)`;

  // Create a document fragment

  const fragment = document.createDocumentFragment();

  // Generate chart axes

  renderChartAxes(fragment, maxAtomicNumber, maxNeutronNumber);

  // Generate element row labels

  renderElementRowLabels(fragment, nuclides, maxAtomicNumber);

  // Generate and position nuclide tiles

  for (const nuclide of nuclides) {
    const tile = createNuclideTile(nuclide);

    // Check whether detailed nuclear data is available

    const groundState = repository.getGroundState(
      nuclide.atomicNumber,
      nuclide.massNumber,
    );

    if (groundState !== undefined) {
      tile.classList.add("nuclide-tile--detailed");

      // Create the atomic number label

      const atomicNumber = document.createElement("span");

      atomicNumber.className = "nuclide-atomic-number";
      atomicNumber.textContent = String(nuclide.atomicNumber);

      tile.appendChild(atomicNumber);

      // Create the half-life label

      const halfLife = document.createElement("span");

      halfLife.className = "nuclide-half-life";
      halfLife.textContent = formatHalfLife(groundState);

      tile.appendChild(halfLife);

      // Create the decay mode label

      const decayModes = document.createElement("span");

      decayModes.className = "nuclide-decay-modes";
      decayModes.textContent = formatDecayModes(groundState);

      tile.appendChild(decayModes);

      // Apply decay mode colors and tooltip

      // Apply decay mode colors and tooltip

      applyDecayColor(tile, groundState);

      // Retrieve nuclear isomers

      const isomers = repository.getIsomers(
        nuclide.atomicNumber,
        nuclide.massNumber,
      );

      tile.dataset.isomerCount = String(isomers.length);

      // Create the isomer strip

      if (isomers.length > 0) {
        tile.classList.add("nuclide-tile--has-isomers");

        const isomerStrip = createIsomerStrip(isomers);

        tile.appendChild(isomerStrip);
      }
    } else {
      tile.classList.add("nuclide-tile--basic");

      tile.dataset.tooltip = [
        `${nuclide.symbol}-${nuclide.massNumber}`,
        "",
        `Atomic number (Z): ${nuclide.atomicNumber}`,
        `Neutron number (N): ${nuclide.neutronNumber}`,
        `Mass number (A): ${nuclide.massNumber}`,
        "",
        "Detailed nuclear data unavailable.",
      ].join("\n");
    }

    // Calculate tile position

    const position = getNuclidePosition(nuclide, maxAtomicNumber);

    tile.style.gridColumnStart = String(position.column);
    tile.style.gridRowStart = String(position.row);

    fragment.appendChild(tile);
  }

  // Insert the tiles and axes into the chart

  chart.replaceChildren(fragment);

  // Set the initial viewport position

  const viewport = document.getElementById("chart-viewport");

  if (viewport) {
    viewport.scrollLeft = 0;
    viewport.scrollTop = viewport.scrollHeight;
  }

  // TODO: Remove temporary xenon centering
  // after implementing nuclide search and zoom.

  const initialNuclide = chart.querySelector(
    '[data-atomic-number="54"][data-mass-number="135"]',
  );

  initialNuclide?.scrollIntoView({
    block: "center",
    inline: "center",
    behavior: "instant",
  });

  console.log("Nuclide tiles rendered:", nuclides.length);
}
