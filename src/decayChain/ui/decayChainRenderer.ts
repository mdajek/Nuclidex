import { renderDecayChainEdges } from "./decayChainEdges.js";
import type {
    DecayChainGraph,
    DecayChainNode
} from "../decayChainTypes.js";

import {
    layoutDecayChain,
    DECAY_CHAIN_TILE_SIZE
} from "./decayChainLayout.js";

import type {
    DecayChainLayout
} from "./decayChainLayout.js";

import {
    applyDecayColor
} from "../../utils/applyDecayColor.js";

import {
    formatHalfLife
} from "../../utils/formatHalfLife.js";

import {
    formatDecayModes
} from "../../utils/formatDecayModes.js";


export interface RenderedDecayChain {

    stage: HTMLDivElement;

    layout: DecayChainLayout;
}


function createLabel(
    className: string,
    value: string
): HTMLSpanElement {

    const label = document.createElement("span");

    label.className = className;
    label.textContent = value;

    return label;
}


function formatStateLabel(
    node: DecayChainNode
): string {

    const stateIndex = node.reference.stateIndex;

    if (stateIndex === undefined) {
        return "?";
    }

    if (stateIndex === 0) {
        return "";
    }

    return `m${stateIndex}`;
}


function createDecayChainTile(
    node: DecayChainNode
): HTMLDivElement {

    const tile = document.createElement("div");

    tile.className =
        "nuclide-tile decay-chain-tile";

    tile.dataset.nodeId = node.id;
    tile.dataset.nodeStatus = node.status;

    tile.dataset.atomicNumber =
        String(node.reference.atomicNumber);

    tile.dataset.massNumber =
        String(node.reference.massNumber);

    tile.dataset.stateIndex =
        String(node.reference.stateIndex ?? "?");


    const stateLabel = formatStateLabel(node);

    const symbol =
        node.basicNuclide?.symbol ?? "?";

    const nuclearState = node.nuclearState;


    const massNumber = createLabel(
        "nuclide-mass-number",
        `${node.reference.massNumber}${stateLabel}`
    );

    const atomicNumber = createLabel(
        "nuclide-atomic-number",
        String(node.reference.atomicNumber)
    );

    const symbolLabel = createLabel(
        "nuclide-symbol",
        symbol
    );


    let halfLifeText = "No data";
    let decayText = "?";


    if (nuclearState !== undefined) {

        tile.classList.add(
            "nuclide-tile--detailed"
        );

        halfLifeText = formatHalfLife(
            nuclearState
        );

        decayText = formatDecayModes(
            nuclearState
        );

        applyDecayColor(tile, nuclearState);

    } else {

        tile.dataset.decayColorStatus =
            "unavailable";

        if (node.status === "unresolved-state") {
            halfLifeText = "State ?";
        }
    }


    const halfLife = createLabel(
        "nuclide-half-life",
        halfLifeText
    );

    const decayModes = createLabel(
        "nuclide-decay-modes",
        decayText
    );


    tile.append(
        massNumber,
        atomicNumber,
        symbolLabel,
        halfLife,
        decayModes
    );


    if (tile.title === "") {

        tile.title =
            `${symbol}-${node.reference.massNumber}` +
            `${stateLabel} | ${node.status}`;
    }


    tile.tabIndex = 0;

    tile.setAttribute("role", "button");

    const navigationLabel =
        node.reference.stateIndex === undefined
            ? "Show ground state for reference"
            : "Locate nuclear state on the chart";

    tile.setAttribute(
        "aria-label",
        `${symbol}-${node.reference.massNumber}${stateLabel}: ${navigationLabel}`
    );

    tile.title += ` | ${navigationLabel}`;

    return tile;
}


export function renderDecayChain(
    viewport: HTMLElement,
    graph: DecayChainGraph
): RenderedDecayChain {

    const layout = layoutDecayChain(graph);

    const stage = document.createElement("div");

    stage.className = "decay-chain-stage";

    stage.style.width = `${layout.width}px`;
    stage.style.height = `${layout.height}px`;


    const nodes = new Map(
        graph.nodes.map(node => [
            node.id,
            node
        ])
    );


    for (const position of layout.positions) {

        const node = nodes.get(
            position.nodeId
        );

        if (node === undefined) {
            continue;
        }

        const tile = createDecayChainTile(node);

        tile.style.left = `${position.x}px`;
        tile.style.top = `${position.y}px`;

        tile.style.width =
            `${DECAY_CHAIN_TILE_SIZE}px`;

        tile.style.height =
            `${DECAY_CHAIN_TILE_SIZE}px`;


        if (node.id === graph.rootId) {

            tile.classList.add(
                "decay-chain-tile--root"
            );
        }

        stage.appendChild(tile);
    }


    renderDecayChainEdges(stage, graph, layout);

    viewport.replaceChildren(stage);


    return {
        stage,
        layout
    };
}
