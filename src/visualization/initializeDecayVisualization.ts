import type {
    NuclearDataRepository
} from "../data/nuclearDataRepository.js";

import type {
    NuclideSelection
} from "../types/nuclideSelection.js";

import type {
    DecayArrowTarget
} from "./decayArrowLayer.js";

import { getDecayTargets } from "./getDecayTargets.js";
import { createDecayArrowLayer } from "./decayArrowLayer.js";
import { formatDecayArrowLabel } from "./formatDecayArrowLabel.js";
import { formatHalfLife } from "../utils/formatHalfLife.js";

export function initializeDecayVisualization(
    repository: NuclearDataRepository
): void {

    const chart = document.getElementById("nuclide-chart");

    if (!chart) {
        throw new Error("Nuclide chart not found.");
    }

    const highlightedTiles = new Set<HTMLElement>();

    const arrowLayer = createDecayArrowLayer(chart);

    function clearDecayVisualization(): void {

        for (const tile of highlightedTiles) {
            tile.classList.remove(
                "nuclide-tile--decay-target"
            );
        }

        highlightedTiles.clear();
        arrowLayer.clear();
    }

    function visualizeDecayTargets(
        selection: NuclideSelection
    ): void {

        clearDecayVisualization();

        const parent = selection.nuclearState;

        if (parent === undefined) {
            return;
        }

        const targets = getDecayTargets(
            parent,
            repository
        );

        const arrowTargets =
            new Map<HTMLElement, DecayArrowTarget>();

        for (const target of targets) {

            const daughter = target.daughter;

            if (daughter === undefined) {
                continue;
            }

            // Isomeric transitions will be handled separately

            if (
                daughter.atomicNumber === parent.atomicNumber &&
                daughter.massNumber === parent.massNumber
            ) {
                continue;
            }

            const tile = chart!.querySelector<HTMLElement>(
                `.nuclide-tile` +
                `[data-atomic-number="${daughter.atomicNumber}"]` +
                `[data-mass-number="${daughter.massNumber}"]`
            );

            if (tile === null) {
                continue;
            }

            tile.classList.add(
                "nuclide-tile--decay-target"
            );

            highlightedTiles.add(tile);

            const label = formatDecayArrowLabel(
                parent,
                target.decay
            );

            const existing = arrowTargets.get(tile);

            if (existing !== undefined) {

                if (!existing.labels.includes(label)) {
                    existing.labels.push(label);
                }

            } else {

                arrowTargets.set(tile, {
                    tile,
                    labels: [label],
                    halfLife: formatHalfLife(parent)
                });
            }
        }

        const parentTile = chart!.querySelector<HTMLElement>(
            `.nuclide-tile` +
            `[data-atomic-number="${parent.atomicNumber}"]` +
            `[data-mass-number="${parent.massNumber}"]`
        );

        if (parentTile !== null) {

            arrowLayer.render(
                parentTile,
                arrowTargets.values()
            );
        }

        console.log("Decay targets:", targets);
    }

    chart.addEventListener(
        "nuclide-selected",
        event => {
            visualizeDecayTargets(event.detail);
        }
    );

    chart.addEventListener(
        "nuclide-selection-cleared",
        clearDecayVisualization
    );
}