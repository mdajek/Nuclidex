
import type {
    DecayChainGraph,
    DecayChainNode
} from "./decayChainTypes.js";


export type DecayChainTerminationReason =
    | "stable"
    | "missing-data"
    | "unresolved-state"
    | "decay-data-unavailable"
    | "unknown-decay-product"
    | "unknown-stability";


export interface DecayChainTermination {

    nodeId: string;

    edgeId?: string;

    reason: DecayChainTerminationReason;
}


export interface DecayChainCoverageWarning {

    nodeId: string;

    coverage: "partial" | "unknown";
}


export interface DecayChainAnalysis {

    terminations: DecayChainTermination[];

    coverageWarnings: DecayChainCoverageWarning[];
}


function getTerminationReason(
    node: DecayChainNode
): DecayChainTerminationReason {

    switch (node.status) {

        case "stable":
            return "stable";

        case "missing-data":
            return "missing-data";

        case "unresolved-state":
            return "unresolved-state";

        case "unknown-stability":
            return "unknown-stability";

        default:
            return "decay-data-unavailable";
    }
}


export function analyzeDecayChain(
    graph: DecayChainGraph
): DecayChainAnalysis {

    const terminations: DecayChainTermination[] = [];

    const coverageWarnings:
        DecayChainCoverageWarning[] = [];

    const nodesWithOutgoingEdges =
        new Set<string>();


    for (const edge of graph.edges) {

        nodesWithOutgoingEdges.add(
            edge.sourceId
        );

        if (edge.targetId === undefined) {

            terminations.push({
                nodeId: edge.sourceId,
                edgeId: edge.id,
                reason: "unknown-decay-product"
            });
        }
    }


    for (const node of graph.nodes) {

        if (!nodesWithOutgoingEdges.has(node.id)) {

            terminations.push({
                nodeId: node.id,
                reason: getTerminationReason(node)
            });
        }


        if (
            node.status !== "stable" &&
            node.nuclearState !== undefined
        ) {

            const coverage =
                node.nuclearState.decayCoverage
                ?? "unknown";

            if (coverage !== "complete") {

                coverageWarnings.push({
                    nodeId: node.id,
                    coverage
                });
            }
        }
    }


    return {
        terminations,
        coverageWarnings
    };
}
