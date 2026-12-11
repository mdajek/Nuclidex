const SVG_NS = "http://www.w3.org/2000/svg";

const CHEVRON_COLOR = "#ffe000";
const CHEVRON_OUTLINE = "#101010";

const MIN_LABEL_TILE_SIZE = 40;

export interface DecayArrowTarget {
    tile: HTMLElement;
    labels: string[];
    halfLife: string;
}

export function createDecayArrowLayer(
    chart: HTMLElement
) {
    const layer = document.createElementNS(
        SVG_NS,
        "svg"
    );

    layer.classList.add("decay-arrow-layer");
    layer.setAttribute("aria-hidden", "true");

    const arrows = document.createElementNS(
        SVG_NS,
        "g"
    );

    const labels = document.createElementNS(
        SVG_NS,
        "g"
    );

    layer.append(arrows, labels);
    chart.appendChild(layer);

    let parentTile: HTMLElement | null = null;
    let targets: DecayArrowTarget[] = [];

    // Create an individual chevron

    function createChevron(
        x: number,
        y: number,
        angle: number,
        size: number
    ): SVGGElement {

        const chevron = document.createElementNS(
            SVG_NS,
            "g"
        );

        chevron.setAttribute(
            "transform",
            `translate(${x} ${y}) rotate(${angle})`
        );

        const width = size * 0.9;
        const height = size * 0.65;

        const pathData =
            `M ${-width / 2} ${-height} ` +
            `L ${width / 2} 0 ` +
            `L ${-width / 2} ${height}`;

        const outline = document.createElementNS(
            SVG_NS,
            "path"
        );

        outline.setAttribute("d", pathData);
        outline.setAttribute("fill", "none");
        outline.setAttribute("stroke", CHEVRON_OUTLINE);

        outline.setAttribute(
            "stroke-width",
            String(size * 0.42)
        );

        outline.setAttribute("stroke-linecap", "square");
        outline.setAttribute("stroke-linejoin", "miter");

        const foreground = document.createElementNS(
            SVG_NS,
            "path"
        );

        foreground.setAttribute("d", pathData);
        foreground.setAttribute("fill", "none");
        foreground.setAttribute("stroke", CHEVRON_COLOR);

        foreground.setAttribute(
            "stroke-width",
            String(size * 0.22)
        );

        foreground.setAttribute("stroke-linecap", "square");
        foreground.setAttribute("stroke-linejoin", "miter");

        chevron.append(outline, foreground);

        return chevron;
    }

    // Create decay information label

    function createLabel(
        target: DecayArrowTarget,
        x: number,
        y: number,
        ux: number,
        uy: number,
        size: number
    ): void {

        const group = document.createElementNS(
            SVG_NS,
            "g"
        );

        group.classList.add("decay-arrow-label");

        const lineHeight = 15;
        const padding = 6;

        target.labels.forEach((value, index) => {

            const text = document.createElementNS(
                SVG_NS,
                "text"
            );

            text.classList.add(
                "decay-arrow-label-mode"
            );

            text.setAttribute("x", "0");

            text.setAttribute(
                "y",
                String(index * lineHeight)
            );

            text.textContent = value;

            group.appendChild(text);
        });

        const halfLife = document.createElementNS(
            SVG_NS,
            "text"
        );

        halfLife.classList.add(
            "decay-arrow-label-half-life"
        );

        halfLife.setAttribute("x", "0");

        halfLife.setAttribute(
            "y",
            String(target.labels.length * lineHeight)
        );

        halfLife.textContent =
            `T½ = ${target.halfLife}`;

        group.appendChild(halfLife);
        labels.appendChild(group);

        const bounds = group.getBBox();

        const boxX = bounds.x - padding;
        const boxY = bounds.y - padding;

        const boxWidth = bounds.width + padding * 2;
        const boxHeight = bounds.height + padding * 2;

        const background = document.createElementNS(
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

        let nx = -uy;
        let ny = ux;

        if (nx < 0 || (nx === 0 && ny > 0)) {

            nx = -nx;
            ny = -ny;
        }

        const offset =
            Math.abs(nx) * boxWidth / 2 +
            Math.abs(ny) * boxHeight / 2 +
            size + 8;

        const labelX =
            x + nx * offset -
            (boxX + boxWidth / 2);

        const labelY =
            y + ny * offset -
            (boxY + boxHeight / 2);

        group.setAttribute(
            "transform",
            `translate(${labelX} ${labelY})`
        );
    }

    // Redraw decay visualization

    function redraw(): void {

        arrows.replaceChildren();
        labels.replaceChildren();

        if (parentTile === null) {
            return;
        }

        const matrix = layer.getScreenCTM();

        if (matrix === null) {
            return;
        }

        const inverseMatrix = matrix.inverse();

        // Retrieve tile coordinates

        function getTileBounds(
            tile: HTMLElement
        ) {

            const rect =
                tile.getBoundingClientRect();

            const topLeft = new DOMPoint(
                rect.left,
                rect.top
            ).matrixTransform(inverseMatrix);

            const bottomRight = new DOMPoint(
                rect.right,
                rect.bottom
            ).matrixTransform(inverseMatrix);

            return {
                x: (topLeft.x + bottomRight.x) / 2,
                y: (topLeft.y + bottomRight.y) / 2,

                width:
                    bottomRight.x - topLeft.x,

                height:
                    bottomRight.y - topLeft.y
            };
        }

        const parent =
            getTileBounds(parentTile);

        for (const target of targets) {

            const daughter =
                getTileBounds(target.tile);

            const dx =
                daughter.x - parent.x;

            const dy =
                daughter.y - parent.y;

            const distance =
                Math.hypot(dx, dy);

            if (distance === 0) {
                continue;
            }

            const ux = dx / distance;
            const uy = dy / distance;

            const angle =
                Math.atan2(dy, dx) *
                180 / Math.PI;

            // Calculate safe parent tile boundary

            const startOffset =
                Math.abs(ux) * parent.width / 2 +
                Math.abs(uy) * parent.height / 2;

            // Calculate safe daughter tile boundary

            const endOffset =
                Math.abs(ux) * daughter.width / 2 +
                Math.abs(uy) * daughter.height / 2;

            // Calculate available arrow distance

            const availableDistance = Math.max(
                0,
                distance -
                startOffset -
                endOffset
            );

            const centerOffset =
                startOffset +
                availableDistance / 2;

            // Handle adjacent nuclides

            const gapX =
                Math.abs(dx) -
                (parent.width + daughter.width) / 2;

            const gapY =
                Math.abs(dy) -
                (parent.height + daughter.height) / 2;

            const sameRow =
                Math.abs(dy) < 0.5;

            const sameColumn =
                Math.abs(dx) < 0.5;

            const nearX =
                gapX >= -0.5 &&
                gapX <= parent.width * 0.12;

            const nearY =
                gapY >= -0.5 &&
                gapY <= parent.height * 0.12;

            const adjacent =
                (nearX && nearY) ||
                (sameRow && nearX) ||
                (sameColumn && nearY);

            if (adjacent) {

                const x =
                    (parent.x + daughter.x) / 2;

                const y =
                    (parent.y + daughter.y) / 2;

                const size = Math.min(
                    14,
                    parent.width * 0.16,
                    daughter.width * 0.16
                );

                const group = document.createElementNS(
                    SVG_NS,
                    "g"
                );

                group.classList.add("decay-arrow");

                group.appendChild(
                    createChevron(
                        x,
                        y,
                        angle,
                        size
                    )
                );

                arrows.appendChild(group);

                if (
                    parent.width >= MIN_LABEL_TILE_SIZE
                ) {

                    createLabel(
                        target,
                        x,
                        y,
                        ux,
                        uy,
                        size
                    );
                }

                continue;
            }

// Scale chevrons to the available space

            const size = Math.min(
                14,
                parent.width * 0.16,
                availableDistance / 1.8
            );

            if (size > 0) {

                // Chevron spacing

                const spacing = size * 1.38;

                // Prevent overlap with endpoint tiles

                const margin = size * 0.9;

                const firstPosition =
                    startOffset + margin;

                const lastPosition =
                    distance -
                    endOffset -
                    margin;

                const usableDistance = Math.max(
                    0,
                    lastPosition -
                    firstPosition
                );

                // Calculate the number of chevrons

                const count = Math.max(
                    1,
                    Math.floor(
                        usableDistance / spacing
                    ) + 1
                );

                const group = document.createElementNS(
                    SVG_NS,
                    "g"
                );

                group.classList.add(
                    "decay-arrow"
                );

                // Generate a straight chevron sequence

                for (
                    let index = 0;
                    index < count;
                    index++
                ) {

                    const position =
                        count === 1
                            ? centerOffset
                            : firstPosition +
                              index *
                              usableDistance /
                              (count - 1);

                    const x =
                        parent.x + ux * position;

                    const y =
                        parent.y + uy * position;

                    group.appendChild(
                        createChevron(
                            x,
                            y,
                            angle,
                            size
                        )
                    );
                }

                arrows.appendChild(group);
            }

            // Display decay information

            if (
                parent.width >= MIN_LABEL_TILE_SIZE
            ) {

                const labelX =
                    parent.x +
                    ux * centerOffset;

                const labelY =
                    parent.y +
                    uy * centerOffset;

                createLabel(
                    target,
                    labelX,
                    labelY,
                    ux,
                    uy,
                    Math.max(size, 8)
                );
            }
        }
    }

    const resizeObserver =
        new ResizeObserver(redraw);

    resizeObserver.observe(chart);

    // Clear decay visualization

    function clear(): void {

        resizeObserver.disconnect();

        resizeObserver.observe(chart);

        parentTile = null;
        targets = [];

        arrows.replaceChildren();
        labels.replaceChildren();
    }

    // Render decay visualization

    function render(
        parent: HTMLElement,
        decayTargets: Iterable<DecayArrowTarget>
    ): void {

        clear();

        parentTile = parent;

        targets = Array.from(
            decayTargets
        );

        resizeObserver.observe(parentTile);

        for (const target of targets) {

            resizeObserver.observe(
                target.tile
            );
        }

        redraw();
    }

    return {
        render,
        clear,
        redraw
    };
}