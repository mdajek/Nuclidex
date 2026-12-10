import type { BasicNuclide } from "./types/basicNuclide.js";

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

    fragment.appendChild(label);
  }

  // Neutron number axis (N)

  for (let n = 0; n <= maxNeutronNumber; n++) {
    const label = createAxisLabel(n, n + 2, maxAtomicNumber + 2);

    label.classList.add("chart-axis-n");

    fragment.appendChild(label);
  }

  // Axis intersection

  const corner = createAxisLabel("Z/N", 1, maxAtomicNumber + 2);

  corner.classList.add("chart-axis-corner");

  fragment.appendChild(corner);
}

// Render the complete nuclide chart

export function renderNuclideChart(nuclides: readonly BasicNuclide[]): void {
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

  // Create a document fragment

  // Configure chart grid dimensions

  chart.style.gridTemplateRows = `repeat(${maxAtomicNumber + 1}, var(--nuclide-tile-size)) var(--chart-axis-height)`;

  // Create a document fragment

  const fragment = document.createDocumentFragment();

  // Generate chart axes

  renderChartAxes(fragment, maxAtomicNumber, maxNeutronNumber);

  // Generate and position nuclide tiles

  for (const nuclide of nuclides) {
    const tile = createNuclideTile(nuclide);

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

  console.log("Nuclide tiles rendered:", nuclides.length);
}
