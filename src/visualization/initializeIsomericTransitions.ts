import type {
    NuclearDataRepository
} from "../data/nuclearDataRepository.js";

import type {
    Nuclide
} from "../types/nuclide.js";

import type {
    Measurement
} from "../types/measurement.js";

import type {
    NuclideSelection
} from "../types/nuclideSelection.js";

import {
    formatHalfLife
} from "../utils/formatHalfLife.js";

import {
    formatMeasurement
} from "../utils/formatMeasurement.js";

const SVG_NS = "http://www.w3.org/2000/svg";

const MIN_LABEL_TILE_SIZE = 40;

interface IsomericTransition {
    daughterState: number | undefined;
    branchingRatio: Measurement | undefined;
    possible: boolean;
}

// Retrieve isomeric transitions

function getIsomericTransitions(
    parent: Nuclide
): IsomericTransition[] {

    const transitions: IsomericTransition[] = [];

    if (parent.stateIndex === 0) {
        return transitions;
    }

    // Primary decay data

    for (const decay of parent.decays ?? []) {

        if (decay.mode !== "isomeric-transition") {
            continue;
        }

        const daughter = decay.daughter;

        const daughterState =
            daughter !== undefined &&
            daughter.atomicNumber === parent.atomicNumber &&
            daughter.massNumber === parent.massNumber &&
            daughter.stateIndex !== undefined &&
            daughter.stateIndex !== parent.stateIndex
                ? daughter.stateIndex
                : undefined;

        transitions.push({
            daughterState,
            branchingRatio: decay.branchingRatio,
            possible: false
        });
    }

    if (transitions.length > 0) {
        return transitions;
    }

    // Supplementary decay reports

    for (const report of parent.decayReports ?? []) {

        for (const entry of report.entries) {

            if (
                entry.kind !== "decay" ||
                entry.mode !== "isomeric-transition"
            ) {
                continue;
            }

            if (
                entry.status !== "reported" &&
                entry.status !== "unknown-intensity" &&
                entry.status !== "possible"
            ) {
                continue;
            }

            transitions.push({
                daughterState: undefined,
                branchingRatio: entry.intensity,
                possible: entry.status === "possible"
            });
        }
    }

    return transitions;
}

// Initialize isomeric transition visualization

export function initializeIsomericTransitions(
    repository: NuclearDataRepository
): void {

    const chartElement =
        document.getElementById("nuclide-chart");

    if (chartElement === null) {
        throw new Error("Nuclide chart not found.");
    }

    const chart: HTMLElement = chartElement;

    const layer = document.createElementNS(
        SVG_NS,
        "svg"
    );

    layer.classList.add(
        "decay-arrow-layer",
        "isomeric-transition-layer"
    );

    layer.setAttribute("aria-hidden", "true");

    chart.appendChild(layer);

    let currentSelection: NuclideSelection | null = null;

    let selectedTile: HTMLElement | null = null;

    // Format nuclear state designation

    function formatState(
        parent: Nuclide,
        stateIndex: number | undefined
    ): string {

        if (stateIndex === undefined) {
            return "?";
        }

        if (stateIndex === 0) {
            return "g.s.";
        }

        const isomers = repository.getIsomers(
            parent.atomicNumber,
            parent.massNumber
        );

        if (
            isomers.length === 1 &&
            stateIndex === 1
        ) {
            return "m";
        }

        return `m${stateIndex}`;
    }

    // Create a text line

    function createText(
        value: string,
        y: number,
        className: string
    ): SVGTextElement {

        const text = document.createElementNS(
            SVG_NS,
            "text"
        );

        text.classList.add(className);

        text.setAttribute("x", "0");
        text.setAttribute("y", String(y));

        text.textContent = value;

        return text;
    }

    // Redraw the transition label

    function redraw(): void {

        layer.replaceChildren();

        const selection = currentSelection;
        const tile = selectedTile;

        if (
            selection === null ||
            tile === null
        ) {
            return;
        }

        const parent = selection.nuclearState;

        if (parent === undefined) {
            return;
        }

        const transitions =
            getIsomericTransitions(parent);

        if (transitions.length === 0) {
            return;
        }

        const tileRect =
            tile.getBoundingClientRect();

        if (
            tileRect.width < MIN_LABEL_TILE_SIZE
        ) {
            return;
        }

        const matrix = layer.getScreenCTM();

        if (matrix === null) {
            return;
        }

        const inverseMatrix = matrix.inverse();

        const isomer =
            tile.querySelector<HTMLElement>(
                `.nuclide-isomer` +
                `[data-state-index="${parent.stateIndex}"]`
            );

        const isomerRect =
            isomer?.getBoundingClientRect();

        const anchorRect =
            isomerRect !== undefined &&
            isomerRect.width > 0 &&
            isomerRect.height > 0
                ? isomerRect
                : tileRect;

        const anchor = new DOMPoint(
            tileRect.left,
            anchorRect.top + anchorRect.height / 2
        ).matrixTransform(inverseMatrix);

        const rightAnchor = new DOMPoint(
            tileRect.right,
            anchorRect.top + anchorRect.height / 2
        ).matrixTransform(inverseMatrix);

        const group = document.createElementNS(
            SVG_NS,
            "g"
        );

        group.classList.add(
            "decay-arrow-label",
            "isomeric-transition-label"
        );

        const lineHeight = 15;
        const padding = 6;

        let lineIndex = 0;

        const parentState = formatState(
            parent,
            parent.stateIndex
        );

        const displayedTransitions =
            new Set<string>();

        for (const transition of transitions) {

            const ratio = formatMeasurement(
                transition.branchingRatio,
                "%",
                100
            );

            const mode = transition.possible
                ? "IT?"
                : "IT";

            const daughterState = formatState(
                parent,
                transition.daughterState
            );

            const transitionText =
                `${parentState} → ${daughterState}`;

            const modeText =
                `${mode} | ${ratio}`;

            const key =
                `${modeText}:${transitionText}`;

            if (displayedTransitions.has(key)) {
                continue;
            }

            displayedTransitions.add(key);

            group.appendChild(
                createText(
                    modeText,
                    lineIndex * lineHeight,
                    "decay-arrow-label-mode"
                )
            );

            lineIndex++;

            group.appendChild(
                createText(
                    transitionText,
                    lineIndex * lineHeight,
                    "decay-arrow-label-mode"
                )
            );

            lineIndex++;
        }

        group.appendChild(
            createText(
                `T½ = ${formatHalfLife(parent)}`,
                lineIndex * lineHeight,
                "decay-arrow-label-half-life"
            )
        );

        layer.appendChild(group);

        const bounds = group.getBBox();

        const boxX = bounds.x - padding;
        const boxY = bounds.y - padding;

        const boxWidth =
            bounds.width + padding * 2;

        const boxHeight =
            bounds.height + padding * 2;

        // Create the rectangular label background

        const background =
            document.createElementNS(
                SVG_NS,
                "rect"
            );

        background.classList.add(
            "decay-arrow-label-background"
        );

        background.setAttribute(
            "x",
            String(boxX)
        );

        background.setAttribute(
            "y",
            String(boxY)
        );

        background.setAttribute(
            "width",
            String(boxWidth)
        );

        background.setAttribute(
            "height",
            String(boxHeight)
        );

        group.insertBefore(
            background,
            group.firstChild
        );

        // Position the label outside the selected tile

        const gap = 6;

        const placeOnLeft =
            anchor.x >= boxWidth + gap;

        const labelX = placeOnLeft
            ? anchor.x - boxWidth - gap - boxX
            : rightAnchor.x + gap - boxX;

        const labelY =
            anchor.y -
            boxHeight / 2 -
            boxY;

        group.setAttribute(
            "transform",
            `translate(${labelX} ${labelY})`
        );
    }

    const resizeObserver =
        new ResizeObserver(redraw);

    // Clear the visualization

    function clear(): void {

        resizeObserver.disconnect();

        currentSelection = null;
        selectedTile = null;

        layer.replaceChildren();
    }

    // Handle nuclear state selection

    chart.addEventListener(
        "nuclide-selected",
        event => {

            clear();

            const selection = event.detail;

            if (
                selection.stateIndex === 0 ||
                selection.nuclearState === undefined
            ) {
                return;
            }

            const transitions =
                getIsomericTransitions(
                    selection.nuclearState
                );

            if (transitions.length === 0) {
                return;
            }

            selectedTile =
                chart.querySelector<HTMLElement>(
                    `.nuclide-tile` +
                    `[data-atomic-number="${selection.atomicNumber}"]` +
                    `[data-mass-number="${selection.massNumber}"]`
                );

            if (selectedTile === null) {
                return;
            }

            currentSelection = selection;

            resizeObserver.observe(chart);

            resizeObserver.observe(selectedTile);

            redraw();
        }
    );

    chart.addEventListener(
        "nuclide-selection-cleared",
        clear
    );
}