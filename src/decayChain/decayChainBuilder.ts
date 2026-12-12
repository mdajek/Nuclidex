
import type { Nuclide } from "../types/nuclide.js";

import type {
    NuclearDataRepository
} from "../data/nuclearDataRepository.js";

import type {
    DecayChainNode,
    DecayChainEdge,
    DecayChainGraph
} from "./decayChainTypes.js";

import {
    createDecayChainNode,
    resolveDaughterNuclides
} from "./resolveDaughterNuclides.js";


export function buildDecayChain(
    root: Nuclide,
    repository: NuclearDataRepository
): DecayChainGraph {

    const nodes = new Map<string, DecayChainNode>();

    const edges: DecayChainEdge[] = [];

    const visited = new Set<string>();


    const rootNode = createDecayChainNode(
        {
            atomicNumber: root.atomicNumber,
            massNumber: root.massNumber,
            stateIndex: root.stateIndex
        },
        repository.getBasicNuclide(
            root.atomicNumber,
            root.massNumber
        ),
        root
    );


    nodes.set(rootNode.id, rootNode);


    function visit(node: DecayChainNode): void {

        if (visited.has(node.id)) {
            return;
        }

        visited.add(node.id);


        if (node.status === "stable") {
            return;
        }

        if (node.nuclearState === undefined) {
            return;
        }


        const daughters = resolveDaughterNuclides(
            node.nuclearState,
            repository
        );


        daughters.forEach((daughter, index) => {

            const edge: DecayChainEdge = {
                id: `${node.id}:${index}`,
                sourceId: node.id,
                decay: daughter.decay
            };


            if (daughter.node !== undefined) {

                const targetNode = daughter.node;

                edge.targetId = targetNode.id;


                if (!nodes.has(targetNode.id)) {

                    nodes.set(
                        targetNode.id,
                        targetNode
                    );
                }


                edges.push(edge);

                visit(targetNode);

            } else {

                edges.push(edge);
            }
        });
    }


    visit(rootNode);


    return {
        rootId: rootNode.id,
        nodes: Array.from(nodes.values()),
        edges
    };
}
