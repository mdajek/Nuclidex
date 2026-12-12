import type {
    DecayChainGraph
} from "../decayChainTypes.js";


export const DECAY_CHAIN_TILE_SIZE = 64;

const HORIZONTAL_GAP = 120;
const VERTICAL_GAP = 64;
const PADDING = 24;


export interface DecayChainNodePosition {

    nodeId: string;

    column: number;
    row: number;

    x: number;
    y: number;
}


export interface DecayChainLayout {

    width: number;
    height: number;

    hasCycles: boolean;

    positions: DecayChainNodePosition[];
}


export function layoutDecayChain(
    graph: DecayChainGraph
): DecayChainLayout {

    const columns = new Map<string, number>();

    const incoming = new Map<string, number>();

    const outgoing = new Map<string, string[]>();


    // Initialize nodes

    for (const node of graph.nodes) {

        columns.set(node.id, 0);
        incoming.set(node.id, 0);
        outgoing.set(node.id, []);
    }


    // Index graph connections

    for (const edge of graph.edges) {

        if (
            edge.targetId === undefined ||
            !columns.has(edge.sourceId) ||
            !columns.has(edge.targetId)
        ) {
            continue;
        }

        outgoing.get(edge.sourceId)?.push(
            edge.targetId
        );

        incoming.set(
            edge.targetId,
            (incoming.get(edge.targetId) ?? 0) + 1
        );
    }


    // Topological layout

    const queue = graph.nodes
        .filter(node => incoming.get(node.id) === 0)
        .map(node => node.id);

    let processed = 0;


    for (const sourceId of queue) {

        processed++;

        const sourceColumn =
            columns.get(sourceId) ?? 0;

        for (const targetId of outgoing.get(sourceId) ?? []) {

            const targetColumn =
                columns.get(targetId) ?? 0;

            columns.set(
                targetId,
                Math.max(
                    targetColumn,
                    sourceColumn + 1
                )
            );

            const remaining =
                (incoming.get(targetId) ?? 0) - 1;

            incoming.set(targetId, remaining);

            if (remaining === 0) {
                queue.push(targetId);
            }
        }
    }


    // Fallback for cyclic graphs

    const hasCycles =
        processed !== graph.nodes.length;

    if (hasCycles) {

        columns.clear();

        columns.set(graph.rootId, 0);

        const pending = [graph.rootId];

        for (const sourceId of pending) {

            const sourceColumn =
                columns.get(sourceId) ?? 0;

            for (const targetId of outgoing.get(sourceId) ?? []) {

                if (columns.has(targetId)) {
                    continue;
                }

                columns.set(
                    targetId,
                    sourceColumn + 1
                );

                pending.push(targetId);
            }
        }
    }


    // Group nodes into columns

    const groups = new Map<number, string[]>();

    for (const node of graph.nodes) {

        const column = columns.get(node.id) ?? 0;

        const group = groups.get(column) ?? [];

        group.push(node.id);

        groups.set(column, group);
    }


    // Calculate layout dimensions

    let maxColumn = 0;
    let maxRows = 1;

    for (const [column, group] of groups) {

        maxColumn = Math.max(
            maxColumn,
            column
        );

        maxRows = Math.max(
            maxRows,
            group.length
        );
    }

    const horizontalStep =
        DECAY_CHAIN_TILE_SIZE + HORIZONTAL_GAP;

    const verticalStep =
        DECAY_CHAIN_TILE_SIZE + VERTICAL_GAP;


    // Assign node coordinates

    const positions: DecayChainNodePosition[] = [];

    for (const [column, group] of groups) {

        const verticalOffset =
            (maxRows - group.length) *
            verticalStep / 2;

        group.forEach((nodeId, row) => {

            positions.push({

                nodeId,

                column,
                row,

                x: PADDING + column * horizontalStep,

                y: PADDING + verticalOffset +
                    row * verticalStep
            });
        });
    }


    return {

        width:
            PADDING * 2 +
            maxColumn * horizontalStep +
            DECAY_CHAIN_TILE_SIZE,

        height:
            PADDING * 2 +
            (maxRows - 1) * verticalStep +
            DECAY_CHAIN_TILE_SIZE,

        hasCycles,

        positions
    };
}
