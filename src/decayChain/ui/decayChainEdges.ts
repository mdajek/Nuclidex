import type { DecayChainGraph } from "../decayChainTypes.js";
import type { DecayChainLayout } from "./decayChainLayout.js";
import { DECAY_CHAIN_TILE_SIZE } from "./decayChainLayout.js";
import { formatDecayModes } from "../../utils/formatDecayModes.js";
import { formatBranchingRatio } from "../../utils/formatBranchingRatio.js";
import { formatHalfLife } from "../../utils/formatHalfLife.js";

const SVG_NS = "http://www.w3.org/2000/svg";
let markerCounter = 0;

export function renderDecayChainEdges(
    stage: HTMLDivElement,
    graph: DecayChainGraph,
    layout: DecayChainLayout
): void {
    const layer = document.createElementNS(SVG_NS, "svg");
    layer.classList.add("decay-chain-edge-layer");
    layer.setAttribute("aria-hidden", "true");

    const markerId = `decay-chain-arrow-${++markerCounter}`;
    const defs = document.createElementNS(SVG_NS, "defs");
    const marker = document.createElementNS(SVG_NS, "marker");
    marker.setAttribute("id", markerId);
    marker.setAttribute("viewBox", "0 0 8 8");
    marker.setAttribute("markerWidth", "8");
    marker.setAttribute("markerHeight", "8");
    marker.setAttribute("markerUnits", "userSpaceOnUse");
    marker.setAttribute("refX", "8");
    marker.setAttribute("refY", "4");
    marker.setAttribute("orient", "auto");
    const arrow = document.createElementNS(SVG_NS, "path");
    arrow.setAttribute("d", "M 0 0 L 8 4 L 0 8 Z");
    arrow.setAttribute("fill", "#ffe000");
    marker.appendChild(arrow);
    defs.appendChild(marker);
    layer.appendChild(defs);

    const positions = new Map(layout.positions.map(p => [p.nodeId, p]));
    const nodes = new Map(graph.nodes.map(n => [n.id, n]));
    const tile = DECAY_CHAIN_TILE_SIZE;
    const baseHeight = layout.height;
    const connectionCounts = new Map<string, number>();
    let lane = 0;
    let width = layout.width;
    let height = layout.height;

    function addText(value: string, x: number, y: number, className: string): SVGTextElement {
        const text = document.createElementNS(SVG_NS, "text");
        text.classList.add(className);
        text.setAttribute("x", String(x));
        text.setAttribute("y", String(y));
        text.textContent = value;
        layer.appendChild(text);
        return text;
    }

    for (const edge of graph.edges) {
        const source = positions.get(edge.sourceId);
        const parent = nodes.get(edge.sourceId)?.nuclearState;
        if (source === undefined || parent === undefined) continue;

        const target = edge.targetId === undefined
            ? undefined : positions.get(edge.targetId);
        const connectionKey = JSON.stringify([edge.sourceId, edge.targetId]);
        const previousConnections = connectionCounts.get(connectionKey) ?? 0;
        connectionCounts.set(connectionKey, previousConnections + 1);
        const sx = source.x + tile;
        const sy = source.y + tile / 2;
        let d: string;
        let labelX: number;
        let labelY: number;

        if (target === undefined) {
            // No uniquely identified product: a dashed arrow to a question mark.
            const tx = sx + 86;
            const routeY = previousConnections === 0
                ? sy : baseHeight + 20 + lane++ * 44;
            d = routeY === sy
                ? `M ${sx} ${sy} H ${tx}`
                : `M ${sx} ${sy} H ${sx + 18} V ${routeY} H ${tx}`;
            labelX = sx + 48;
            labelY = routeY - 9;
            addText("?", tx + 10, routeY + 4, "decay-chain-edge-label");
            if (routeY !== sy) height = Math.max(height, routeY + 28);
            width = Math.max(width, tx + 64);
        } else {
            const tx = target.x;
            const ty = target.y + tile / 2;
            if (target.column === source.column + 1 && previousConnections === 0) {
                const mid = (sx + tx) / 2;
                d = sy === ty
                    ? `M ${sx} ${sy} H ${tx}`
                    : `M ${sx} ${sy} H ${mid} V ${ty} H ${tx}`;
                labelX = mid;
                labelX = mid;
                labelY = ty - 9;
            } else {
                // Skip a column, return to an earlier column, or handle a cycle.
                const routeY = baseHeight + 20 + lane++ * 44;
                const exitX = sx + 18;
                const entryX = tx - 18;
                d = `M ${sx} ${sy} H ${exitX} V ${routeY} H ${entryX} V ${ty} H ${tx}`;
                labelX = (exitX + entryX) / 2;
                labelY = routeY - 9;
                height = Math.max(height, routeY + 28);
                width = Math.max(width, exitX + 24);
            }
        }

        const path = document.createElementNS(SVG_NS, "path");
        path.setAttribute("d", d);
        path.setAttribute("fill", "none");
        path.setAttribute("stroke", "#ffe000");
        path.setAttribute("stroke-width", "1.8");
        path.setAttribute("stroke-linejoin", "round");
        path.setAttribute("marker-end", `url(#${markerId})`);
        if (target === undefined) path.setAttribute("stroke-dasharray", "5 3");
        layer.appendChild(path);

        const mode = formatDecayModes({ ...parent, decays: [edge.decay] });
const ratio = formatBranchingRatio(parent, edge.decay);
const halfLife = formatHalfLife(parent);

const tooltipContent = [
    "Nuclear decay",
    "",
    `Decay mode: ${mode}`,
    `Branching ratio: ${ratio}`,
    `Parent half-life: ${halfLife}`,
    "",
    target === undefined
        ? "Daughter nuclear state not uniquely identified."
        : "The arrow connects the parent and daughter nuclear states."
].join("\n");

path.setAttribute("data-tooltip", tooltipContent);

const label = addText(
    `${mode} | ${ratio}`,
    labelX,
    labelY,
    "decay-chain-edge-label"
);

label.setAttribute("data-edge-mode", mode);
label.setAttribute("data-edge-ratio", ratio);
label.setAttribute("data-tooltip", tooltipContent);

const halfLifeLabel = addText(
    `T\u00bd = ${halfLife}`,
    labelX,
    labelY + 24,
    "decay-chain-edge-half-life"
);

halfLifeLabel.setAttribute("data-tooltip", tooltipContent);
    }

    // Reserve room for the additional routing lanes and unresolved products.
    layout.width = width;
    layout.height = height;
    stage.style.width = `${width}px`;
    stage.style.height = `${height}px`;
    layer.setAttribute("width", String(width));
    layer.setAttribute("height", String(height));
    layer.setAttribute("viewBox", `0 0 ${width} ${height}`);
    stage.prepend(layer);
}