import { centerChartOnNuclide } from "../../interaction/centerChartOnNuclide.js";
import { dispatchNuclideSelection } from "../../interaction/dispatchNuclideSelection.js";

import type { NuclideSelection } from "../../types/nuclideSelection.js";
import type { DecayChainGraph } from "../decayChainTypes.js";
import { createDecayChainNode } from "../resolveDaughterNuclides.js";
import { renderDecayChain } from "./decayChainRenderer.js";
import type {
    NuclearDataRepository
} from "../../data/nuclearDataRepository.js";

import {
    getCurrentSelection
} from "../../interaction/selectionState.js";

import {
    buildDecayChain
} from "../decayChainBuilder.js";

import {
    analyzeDecayChain
} from "../decayChainAnalysis.js";


function getElement<T extends HTMLElement>(
    selector: string
): T {

    const element = document.querySelector<T>(selector);

    if (element === null) {
        throw new Error(
            `Required element not found: ${selector}`
        );
    }

    return element;
}


export function initializeDecayChainWindow(
    repository: NuclearDataRepository
): void {

    const explorer = getElement<HTMLElement>(
        "#decay-chain-window"
    );

    const title = getElement<HTMLElement>(
        "#decay-chain-title"
    );

    const openButton = getElement<HTMLButtonElement>(
        "#decay-chain-open"
    );

    const closeButton = getElement<HTMLButtonElement>(
        "#decay-chain-close"
    );

    const statusbar = getElement<HTMLElement>(
        "#decay-chain-statusbar"
    );

    const chart = getElement<HTMLElement>(
        "#nuclide-chart"
    );


    const viewport = getElement<HTMLElement>("#decay-chain-viewport");
    const addMore = getElement<HTMLInputElement>("#decay-chain-add-more");

    const clearAll = getElement<HTMLButtonElement>(
        "#decay-chain-clear-all"
    );
    const showMode = getElement<HTMLInputElement>("#decay-chain-show-mode");
    const showRatio = getElement<HTMLInputElement>("#decay-chain-show-ratio");
    const showHalfLife = getElement<HTMLInputElement>("#decay-chain-show-half-life");

    const zoomIn = getElement<HTMLButtonElement>("#decay-chain-zoom-in");
    const zoomOut = getElement<HTMLButtonElement>("#decay-chain-zoom-out");

    const zoomFit = getElement<HTMLButtonElement>("#decay-chain-fit");

    const MIN_CHAIN_ZOOM = 0.05;
    const MAX_CHAIN_ZOOM = 4;
    const ZOOM_FACTOR = 1.2;
    let chainZoom = 1;

    function setChainZoom(value: number): void {
        chainZoom = Math.max(MIN_CHAIN_ZOOM, Math.min(MAX_CHAIN_ZOOM, value));

        for (const stage of viewport.querySelectorAll<HTMLElement>(".decay-chain-stage")) {
            stage.style.setProperty("zoom", String(chainZoom));
        }

        zoomIn.disabled = chainZoom >= MAX_CHAIN_ZOOM;
        zoomOut.disabled = chainZoom <= MIN_CHAIN_ZOOM;
    }

    function fitChainLayout(): void {
        const sections = viewport.querySelectorAll<HTMLElement>(".decay-chain-list-item");
        let widest = 0;
        let totalHeight = 0;
        let fixedHeight = 0;

        for (const section of sections) {
            const stage = section.querySelector<HTMLElement>(".decay-chain-stage");
            if (stage === null) continue;

            // offsetWidth and offsetHeight are unscaled CSS dimensions.
            widest = Math.max(widest, stage.offsetWidth);
            totalHeight += stage.offsetHeight;
            const heading = section.querySelector<HTMLElement>(".decay-chain-list-heading");
            fixedHeight += (heading?.offsetHeight ?? 0) + 1;
        }

        if (widest <= 0 || totalHeight <= 0) return;

        const widthScale = Math.max(1, viewport.clientWidth - 2) / widest;
        const heightScale = Math.max(1, viewport.clientHeight - fixedHeight - 2) / totalHeight;

        setChainZoom(Math.min(1, widthScale, heightScale));
        viewport.scrollLeft = 0;
        viewport.scrollTop = 0;
    }

    zoomIn.addEventListener("click", () => setChainZoom(chainZoom * ZOOM_FACTOR));
    zoomOut.addEventListener("click", () => setChainZoom(chainZoom / ZOOM_FACTOR));

    zoomFit.addEventListener("click", fitChainLayout);


    // V.8.5: Pointer panning and wheel zoom

    let panPointer: number | null = null;

    let panX = 0;
    let panY = 0;

    let scrollX = 0;
    let scrollY = 0;


    // Disable the browser context menu inside the graph

    viewport.addEventListener("contextmenu", event => {

        event.preventDefault();
    });


    // Start panning

    viewport.addEventListener("pointerdown", event => {

        if (
            event.button !== 2 ||
            panPointer !== null
        ) {
            return;
        }

        event.preventDefault();

        panPointer = event.pointerId;

        panX = event.clientX;
        panY = event.clientY;

        scrollX = viewport.scrollLeft;
        scrollY = viewport.scrollTop;

        viewport.setPointerCapture(event.pointerId);

        viewport.classList.add("is-panning");
    });


    // Stop panning

    function stopPan(event: PointerEvent): void {

        if (event.pointerId !== panPointer) {
            return;
        }

        panPointer = null;

        viewport.classList.remove("is-panning");

        if (viewport.hasPointerCapture(event.pointerId)) {

            viewport.releasePointerCapture(
                event.pointerId
            );
        }
    }


    // Move the graph

    viewport.addEventListener("pointermove", event => {

        if (event.pointerId !== panPointer) {
            return;
        }

        if ((event.buttons & 2) === 0) {

            stopPan(event);
            return;
        }

        viewport.scrollLeft =
            scrollX - (event.clientX - panX);

        viewport.scrollTop =
            scrollY - (event.clientY - panY);
    });


    viewport.addEventListener("pointerup", stopPan);

    viewport.addEventListener("pointercancel", stopPan);

    viewport.addEventListener(
        "lostpointercapture",
        stopPan
    );


    // Mouse wheel zoom

    viewport.addEventListener("wheel", event => {

        const unit = event.deltaMode === 1
            ? 16
            : event.deltaMode === 2
                ? viewport.clientHeight
                : 1;

        const delta = event.deltaY * unit;


        // Shift + wheel: vertical scrolling

        if (event.shiftKey) {

            event.preventDefault();

            viewport.scrollTop +=
                delta || event.deltaX * unit;

            return;
        }

        if (delta === 0) {
            return;
        }

        event.preventDefault();

        if (panPointer !== null) {
            return;
        }


        // Find the graph nearest to the mouse cursor

        let nearest: HTMLElement | undefined;

        let distance = Infinity;

        for (const stage of viewport.querySelectorAll<HTMLElement>(
            ".decay-chain-stage"
        )) {

            const rect = stage.getBoundingClientRect();

            if (
                rect.width <= 0 ||
                rect.height <= 0
            ) {
                continue;
            }

            const gap = Math.max(
                rect.top - event.clientY,
                event.clientY - rect.bottom,
                0
            );

            if (gap < distance) {

                nearest = stage;
                distance = gap;
            }
        }

        if (nearest === undefined) {
            return;
        }


        // Calculate the cursor position before zooming

        const before = nearest.getBoundingClientRect();

        const x = Math.max(
            0,
            Math.min(
                1,
                (event.clientX - before.left) / before.width
            )
        );

        const y = Math.max(
            0,
            Math.min(
                1,
                (event.clientY - before.top) / before.height
            )
        );


        // Calculate the new zoom

        const factor = Math.exp(
            -Math.max(-120, Math.min(120, delta)) * 0.002
        );

        setChainZoom(chainZoom * factor);


        // Preserve the graph position under the cursor

        const after = nearest.getBoundingClientRect();

        viewport.scrollLeft +=
            after.left + x * after.width -
            (before.left + x * before.width);

        viewport.scrollTop +=
            after.top + y * after.height -
            (before.top + y * before.height);

    }, { passive: false });


    function updateEdgeLabels(): void {
        const labels = viewport.querySelectorAll<SVGTextElement>("[data-edge-mode][data-edge-ratio]");

        for (const label of labels) {
            const parts: string[] = [];

            if (showMode.checked) {
                parts.push(label.getAttribute("data-edge-mode") ?? "");
            }
            if (showRatio.checked) {
                parts.push(label.getAttribute("data-edge-ratio") ?? "");
            }

            label.textContent = parts.join(" | ");
            label.style.display = parts.length === 0 ? "none" : "";
        }

        for (const label of viewport.querySelectorAll<SVGTextElement>(".decay-chain-edge-half-life")) {
            label.style.display = showHalfLife.checked ? "" : "none";
        }
    }

    for (const control of [showMode, showRatio, showHalfLife]) {
        control.checked = true;
        control.addEventListener("change", updateEdgeLabels);
    }

    const chains = new Map<string, {
        graph: DecayChainGraph;
        section: HTMLElement;
        label: string;
    }>();


    // Window controls

    const minimizeButton = getElement<HTMLButtonElement>(
        "#decay-chain-minimize"
    );

    const maximizeButton = getElement<HTMLButtonElement>(
        "#decay-chain-maximize"
    );

    let isMinimized = false;
    let isMaximized = false;

    let savedScrollLeft = 0;
    let savedScrollTop = 0;


    function updateWindowControls(): void {

        minimizeButton.textContent =
            isMinimized ? "+" : "\u2212";

        maximizeButton.textContent =
            isMaximized ? "\u2750" : "\u25A1";


        const minimizeLabel =
            isMinimized ? "Restore" : "Minimize";

        const maximizeLabel =
            isMaximized ? "Restore size" : "Maximize";


        minimizeButton.title = minimizeLabel;
        maximizeButton.title = maximizeLabel;

        minimizeButton.setAttribute(
            "aria-label",
            minimizeLabel
        );

        maximizeButton.setAttribute(
            "aria-label",
            maximizeLabel
        );

        minimizeButton.setAttribute(
            "aria-expanded",
            String(!isMinimized)
        );

        maximizeButton.setAttribute(
            "aria-pressed",
            String(isMaximized)
        );
    }


    function setMinimized(value: boolean): void {

        if (value === isMinimized) {
            return;
        }

        if (value) {

            savedScrollLeft = viewport.scrollLeft;
            savedScrollTop = viewport.scrollTop;
        }

        isMinimized = value;

        explorer.classList.toggle(
            "is-minimized",
            isMinimized
        );

        if (!isMinimized) {

            viewport.scrollLeft = savedScrollLeft;
            viewport.scrollTop = savedScrollTop;
        }

        moveWindow(
            explorer.offsetLeft,
            explorer.offsetTop
        );

        updateWindowControls();
    }


    function setMaximized(value: boolean): void {

        isMaximized = value;

        explorer.classList.toggle(
            "is-maximized",
            isMaximized
        );

        if (!isMaximized) {

            moveWindow(
                explorer.offsetLeft,
                explorer.offsetTop
            );
        }

        updateWindowControls();
    }


    minimizeButton.addEventListener("click", () => {

        setMinimized(!isMinimized);
    });


    maximizeButton.addEventListener("click", () => {

        if (isMinimized) {

            setMinimized(false);
            setMaximized(true);

            return;
        }

        setMaximized(!isMaximized);
    });


    title.addEventListener("dblclick", () => {

        if (isMinimized) {

            setMinimized(false);

            return;
        }

        setMaximized(!isMaximized);
    });


    minimizeButton.disabled = false;
    maximizeButton.disabled = false;

    updateWindowControls();


    function updateButton(): void {

        const selection = getCurrentSelection();

        openButton.disabled =
            selection === null;
    }


    function moveWindow(
        left: number,
        top: number
    ): void {

        if (isMaximized) {
            return;
        }

        const maxLeft = Math.max(
            0,
            window.innerWidth - explorer.offsetWidth
        );

        const maxTop = Math.max(
            0,
            window.innerHeight - explorer.offsetHeight
        );

        explorer.style.left =
            `${Math.max(0, Math.min(left, maxLeft))}px`;

        explorer.style.top =
            `${Math.max(0, Math.min(top, maxTop))}px`;
    }


    function updateStatistics(): void {

        const chainWord = chains.size === 1
            ? "chain"
            : "chains";

        title.textContent =
            `Decay chain explorer (${chains.size} ${chainWord} selected)`;

        clearAll.disabled = chains.size === 0;
        let nodeCount = 0;
        let edgeCount = 0;
        let stableCount = 0;
        let unresolvedCount = 0;
        let warningCount = 0;

        for (const { graph } of chains.values()) {
            const analysis = analyzeDecayChain(graph);
            nodeCount += graph.nodes.length;
            edgeCount += graph.edges.length;
            stableCount += graph.nodes.filter(node => node.status === "stable").length;
            unresolvedCount += analysis.terminations.filter(item => item.reason !== "stable").length;
            warningCount += analysis.coverageWarnings.length;
        }

        statusbar.textContent = [
            `${chains.size} chain(s)`,
            `${nodeCount} nodes`,
            `${edgeCount} decays`,
            `${stableCount} stable`,
            `${unresolvedCount} unresolved endings`,
            `${warningCount} coverage warnings`
        ].join(" | ");
    }

    function clearChains(): void {

        chains.clear();

        viewport.replaceChildren();

        viewport.scrollTop = 0;
        viewport.scrollLeft = 0;

        updateStatistics();
    }

    clearAll.addEventListener("click", clearChains);

    updateStatistics();


    function showSelection(selection: NuclideSelection): void {
        const suffix = selection.stateIndex > 0 ? `m${selection.stateIndex}` : "";
        const label = `${selection.symbol}-${selection.massNumber}${suffix}`;
        const id = `${selection.atomicNumber}:${selection.massNumber}:${selection.stateIndex}`;

        if (addMore.checked) {
            const existing = chains.get(id);
            if (existing !== undefined) {
                viewport.scrollTop = existing.section.offsetTop;
                viewport.scrollLeft = 0;
                return;
            }
        } else {
            clearChains();
        }

        let graph: DecayChainGraph;
        if (selection.nuclearState !== undefined) {
            graph = buildDecayChain(selection.nuclearState, repository);
        } else {
            // The index knows the nuclide, but detailed nuclear data is absent.
            const node = createDecayChainNode({
                atomicNumber: selection.atomicNumber,
                massNumber: selection.massNumber,
                stateIndex: selection.stateIndex
            }, selection.basicNuclide, undefined);
            graph = { rootId: node.id, nodes: [node], edges: [] };
        }

        const section = document.createElement("section");
        section.className = "decay-chain-list-item";
        const heading = document.createElement("div");
        heading.className = "decay-chain-list-heading";
        const headingLabel = document.createElement("h3");

        headingLabel.textContent = label;

        const removeButton = document.createElement("button");

        removeButton.type = "button";
        removeButton.className = "decay-chain-remove";
        removeButton.textContent = "Remove";

        removeButton.setAttribute(
            "aria-label",
            `Remove chain ${label}`
        );

        removeButton.addEventListener("click", () => {

            chains.delete(graph.rootId);

            section.remove();

            updateStatistics();
        });

        heading.append(headingLabel, removeButton);
        const body = document.createElement("div");
        section.append(heading, body);
        renderDecayChain(body, graph);
        viewport.appendChild(section);
        setChainZoom(chainZoom);
        updateEdgeLabels();
        chains.set(graph.rootId, { graph, section, label });


        updateStatistics();
        viewport.scrollTop = section.offsetTop;
        viewport.scrollLeft = 0;
    }

    openButton.addEventListener("click", () => {
        const selection = getCurrentSelection();
        if (selection === null) return;

        const wasHidden = explorer.hidden;
        explorer.hidden = false;

        if (isMinimized) {
            setMinimized(false);
        }
        showSelection(selection);

        if (wasHidden) {
            moveWindow(
                (window.innerWidth - explorer.offsetWidth) / 2,
                (window.innerHeight - explorer.offsetHeight) / 2
            );
            closeButton.focus();
        }
    });

    closeButton.addEventListener("click", () => {

        explorer.hidden = true;

        if (!openButton.disabled) {
            openButton.focus();
        }
    });


    let activePointer: number | null = null;

    let startX = 0;
    let startY = 0;

    let startLeft = 0;
    let startTop = 0;


    title.addEventListener("pointerdown", event => {

        if (isMaximized) {
            return;
        }


        if (
            event.button !== 0 ||
            activePointer !== null
        ) {
            return;
        }

        event.preventDefault();

        activePointer = event.pointerId;

        startX = event.clientX;
        startY = event.clientY;

        startLeft = explorer.offsetLeft;
        startTop = explorer.offsetTop;

        title.setPointerCapture(event.pointerId);
    });


    title.addEventListener("pointermove", event => {

        if (event.pointerId !== activePointer) {
            return;
        }

        moveWindow(
            startLeft + event.clientX - startX,
            startTop + event.clientY - startY
        );
    });


    function stopDragging(
        event: PointerEvent
    ): void {

        if (event.pointerId === activePointer) {
            activePointer = null;
        }
    }

    title.addEventListener("pointerup", stopDragging);
    title.addEventListener("pointercancel", stopDragging);
    title.addEventListener("lostpointercapture", stopDragging);


    window.addEventListener("resize", () => {

        if (!explorer.hidden) {

            moveWindow(
                explorer.offsetLeft,
                explorer.offsetTop
            );
        }
    });


    
    // V.9: Navigate from a decay chain to the chart

    let navigatingFromChain = false;


    function navigationMessage(message: string): void {

        updateStatistics();

        statusbar.textContent += ` | ${message}`;
    }


    function navigateFromChain(
        tile: HTMLElement
    ): void {

        const atomicNumber =
            Number(tile.dataset.atomicNumber);

        const massNumber =
            Number(tile.dataset.massNumber);

        const unresolvedState =
            tile.dataset.stateIndex === "?";

        const stateIndex = unresolvedState
            ? 0
            : Number(tile.dataset.stateIndex);


        // Validate the nuclear state identification

        if (
            !Number.isInteger(atomicNumber) ||
            !Number.isInteger(massNumber) ||
            !Number.isInteger(stateIndex) ||
            atomicNumber < 0 ||
            massNumber < 1 ||
            atomicNumber > massNumber ||
            stateIndex < 0
        ) {
            return;
        }


        const basicNuclide =
            repository.getBasicNuclide(
                atomicNumber,
                massNumber
            );

        if (basicNuclide === undefined) {

            navigationMessage(
                "Nuclide not available on the chart."
            );

            return;
        }


        const nuclearState =
            repository.getNuclide(
                atomicNumber,
                massNumber,
                stateIndex
            );


        if (stateIndex > 0) {

            const isomer = chart.querySelector(
                `.nuclide-tile` +
                `[data-atomic-number="${atomicNumber}"]` +
                `[data-mass-number="${massNumber}"] ` +
                `.nuclide-isomer` +
                `[data-state-index="${stateIndex}"]`
            );

            if (
                nuclearState === undefined ||
                isomer === null
            ) {

                navigationMessage(
                    "Isomer not available on the chart."
                );

                return;
            }
        }


        // Create the application selection

        const selection: NuclideSelection = {

            atomicNumber: basicNuclide.atomicNumber,

            neutronNumber: basicNuclide.neutronNumber,

            massNumber: basicNuclide.massNumber,

            symbol: basicNuclide.symbol,

            stateIndex,

            stateType: stateIndex === 0
                ? "ground-state"
                : "isomer",

            dataStatus: nuclearState !== undefined
                ? "detailed"
                : "basic-only",

            basicNuclide,

            nuclearState
        };


        // Locate and select the nuclide

        if (!centerChartOnNuclide(selection)) {

            navigationMessage(
                "Unable to locate the nuclide."
            );

            return;
        }


        navigatingFromChain = true;

        try {

            dispatchNuclideSelection(selection);

        } finally {

            navigatingFromChain = false;
        }


        if (unresolvedState) {

            navigationMessage(
                "Ground state shown for reference only."
            );

        } else {

            updateStatistics();
        }
    }


    // Find a chain tile from an interaction event

    function findChainTile(
        target: EventTarget | null
    ): HTMLElement | null {

        if (!(target instanceof Element)) {
            return null;
        }

        const tile = target.closest<HTMLElement>(
            ".decay-chain-tile"
        );

        if (
            tile === null ||
            !viewport.contains(tile)
        ) {
            return null;
        }

        return tile;
    }


    // Mouse interaction

    viewport.addEventListener("click", event => {

        if (event.button !== 0) {
            return;
        }

        const tile = findChainTile(event.target);

        if (tile !== null) {

            navigateFromChain(tile);
        }
    });


    // Keyboard interaction

    viewport.addEventListener("keydown", event => {

        if (
            event.key !== "Enter" &&
            event.key !== " "
        ) {
            return;
        }

        const tile = findChainTile(event.target);

        if (tile === null) {
            return;
        }

        event.preventDefault();

        navigateFromChain(tile);
    });


chart.addEventListener("nuclide-selected", event => {

        if (navigatingFromChain) {

            updateButton();

            return;
        }

        updateButton();
        if (!explorer.hidden) {
            showSelection(event.detail);
        }
    });

    chart.addEventListener(
        "nuclide-selection-cleared",
        updateButton
    );

    updateButton();
}


