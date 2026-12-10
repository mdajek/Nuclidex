
import type {
    BasicNuclide
} from "./types/basicNuclide.js";

interface GridPosition {
    column: number;
    row: number;
}

// Calculate the grid position of a nuclide

function getNuclidePosition(
    nuclide: BasicNuclide,
    maxAtomicNumber: number
): GridPosition {

    return {
        column: nuclide.neutronNumber + 1,
        row: maxAtomicNumber - nuclide.atomicNumber + 1
    };
}

// Create an individual nuclide tile

function createNuclideTile(
    nuclide: BasicNuclide
): HTMLDivElement {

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

// Render the complete nuclide chart

export function renderNuclideChart(
    nuclides: readonly BasicNuclide[]
): void {

    const chart = document.getElementById("nuclide-chart");

    if (!chart) {
        throw new Error("Nuclide chart container not found.");
    }

    console.log("Rendering nuclide chart...");

    console.log(
        "Nuclides available:",
        nuclides.length
    );

    // Determine the maximum atomic number

    const maxAtomicNumber = nuclides.reduce(
        (max, nuclide) => Math.max(
            max,
            nuclide.atomicNumber
        ),
        0
    );

    console.log(
        "Maximum atomic number:",
        maxAtomicNumber
    );

    // Create a document fragment

    const fragment = document.createDocumentFragment();

    // Generate and position nuclide tiles

    for (const nuclide of nuclides) {

        const tile = createNuclideTile(nuclide);

        const position = getNuclidePosition(
            nuclide,
            maxAtomicNumber
        );

        tile.style.gridColumnStart = String(position.column);
        tile.style.gridRowStart = String(position.row);

        fragment.appendChild(tile);
    }

    // Insert the tiles into the chart

    chart.replaceChildren(fragment);

    // Set the initial viewport position

    const viewport = document.getElementById("chart-viewport");

    if (viewport) {

        viewport.scrollLeft = 0;
        viewport.scrollTop = viewport.scrollHeight;
    }

    console.log(
        "Nuclide tiles rendered:",
        nuclides.length
    );
}
