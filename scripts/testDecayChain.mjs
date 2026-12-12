import { analyzeDecayChain } from "../dist/decayChain/decayChainAnalysis.js";

import assert from "node:assert/strict";
import { test } from "node:test";

import {
    NuclearDataRepository
} from "../dist/data/nuclearDataRepository.js";

import {
    buildDecayChain
} from "../dist/decayChain/decayChainBuilder.js";


// Test nuclear states

const xe135m = {
    atomicNumber: 54,
    massNumber: 135,
    stateIndex: 1,
    stability: "radioactive",

    decays: [
        {
            mode: "isomeric-transition",
            branchingRatio: { value: 0.994 },

            daughter: {
                atomicNumber: 54,
                massNumber: 135,
                stateIndex: 0
            }
        },
        {
            mode: "beta-minus",
            branchingRatio: { value: 0.006 },

            daughter: {
                atomicNumber: 55,
                massNumber: 135,
                stateIndex: 0
            }
        }
    ]
};


const xe135 = {
    atomicNumber: 54,
    massNumber: 135,
    stateIndex: 0,
    stability: "radioactive",

    decays: [
        {
            mode: "beta-minus",
            branchingRatio: { value: 1 },

            daughter: {
                atomicNumber: 55,
                massNumber: 135,
                stateIndex: 0
            }
        }
    ]
};


const cs135 = {
    atomicNumber: 55,
    massNumber: 135,
    stateIndex: 0,
    stability: "radioactive",

    decays: [
        {
            mode: "beta-minus",
            branchingRatio: { value: 1 },

            daughter: {
                atomicNumber: 56,
                massNumber: 135,
                stateIndex: 0
            }
        }
    ]
};


const ba135 = {
    atomicNumber: 56,
    massNumber: 135,
    stateIndex: 0,
    stability: "stable",

    decays: []
};


// Test repository

const index = {
    schemaVersion: 1,
    sources: [],
    nuclides: [
        {
            atomicNumber: 54,
            neutronNumber: 81,
            massNumber: 135,
            symbol: "Xe"
        },
        {
            atomicNumber: 55,
            neutronNumber: 80,
            massNumber: 135,
            symbol: "Cs"
        },
        {
            atomicNumber: 56,
            neutronNumber: 79,
            massNumber: 135,
            symbol: "Ba"
        }
    ]
};


const dataset = {
    schemaVersion: 1,
    sources: [],
    elements: [],
    energyLevels: [],

    nuclides: [
        xe135m,
        xe135,
        cs135,
        ba135
    ]
};


const repository = new NuclearDataRepository(
    index,
    dataset
);

const graph = buildDecayChain(
    xe135m,
    repository
);


// Tests

test("Identifies the root node", () => {

    assert.equal(
        graph.rootId,
        "54:135:1"
    );
});


test("Builds all four nuclear states", () => {

    assert.equal(
        graph.nodes.length,
        4
    );
});


test("Preserves all four decay edges", () => {

    assert.equal(
        graph.edges.length,
        4
    );
});


test("Preserves decay branching ratios", () => {

    const branches = graph.edges.filter(
        edge => edge.sourceId === graph.rootId
    );

    assert.equal(
        branches.length,
        2
    );

    assert.deepEqual(
        branches.map(
            edge => edge.decay.branchingRatio?.value
        ),
        [0.994, 0.006]
    );
});


test("Does not duplicate shared daughter nodes", () => {

    const cesiumNodes = graph.nodes.filter(
        node => node.id === "55:135:0"
    );

    assert.equal(
        cesiumNodes.length,
        1
    );

    const incomingEdges = graph.edges.filter(
        edge => edge.targetId === "55:135:0"
    );

    assert.equal(
        incomingEdges.length,
        2
    );
});


test("Stops at a stable nuclide", () => {

    const stableNode = graph.nodes.find(
        node => node.id === "56:135:0"
    );

    assert.ok(stableNode);

    assert.equal(
        stableNode.status,
        "stable"
    );

    const outgoingEdges = graph.edges.filter(
        edge => edge.sourceId === stableNode.id
    );

    assert.equal(
        outgoingEdges.length,
        0
    );
});


console.table(
    graph.nodes.map(node => ({
        id: node.id,
        symbol: node.basicNuclide?.symbol,
        status: node.status
    }))
);


console.table(
    graph.edges.map(edge => ({
        source: edge.sourceId,
        target: edge.targetId,
        mode: edge.decay.mode,

        probability:
            edge.decay.branchingRatio?.value
    }))
);



test("Recognizes stable chain termination", () => {

    const analysis = analyzeDecayChain(graph);

    assert.deepEqual(
        analysis.terminations,
        [
            {
                nodeId: "56:135:0",
                reason: "stable"
            }
        ]
    );
});


test("Recognizes missing nuclear data", () => {

    const root = {
        ...xe135,

        decays: [
            {
                mode: "beta-minus",

                daughter: {
                    atomicNumber: 55,
                    massNumber: 135,
                    stateIndex: 99
                }
            }
        ]
    };

    const analysis = analyzeDecayChain(
        buildDecayChain(root, repository)
    );

    assert.deepEqual(
        analysis.terminations,
        [
            {
                nodeId: "55:135:99",
                reason: "missing-data"
            }
        ]
    );
});


test("Recognizes unresolved nuclear states", () => {

    const root = {
        ...xe135,

        decays: [
            {
                mode: "beta-minus",

                daughter: {
                    atomicNumber: 55,
                    massNumber: 135
                }
            }
        ]
    };

    const analysis = analyzeDecayChain(
        buildDecayChain(root, repository)
    );

    assert.deepEqual(
        analysis.terminations,
        [
            {
                nodeId: "55:135:?",
                reason: "unresolved-state"
            }
        ]
    );
});


test("Recognizes unknown decay products", () => {

    const root = {
        ...xe135,

        decays: [
            {
                mode: "spontaneous-fission"
            }
        ]
    };

    const analysis = analyzeDecayChain(
        buildDecayChain(root, repository)
    );

    assert.deepEqual(
        analysis.terminations,
        [
            {
                nodeId: "54:135:0",
                edgeId: "54:135:0:0",
                reason: "unknown-decay-product"
            }
        ]
    );
});


test("Recognizes unavailable decay data", () => {

    const root = {
        ...xe135,
        decays: []
    };

    const analysis = analyzeDecayChain(
        buildDecayChain(root, repository)
    );

    assert.deepEqual(
        analysis.terminations,
        [
            {
                nodeId: "54:135:0",
                reason: "decay-data-unavailable"
            }
        ]
    );
});


test("Recognizes unknown nuclear stability", () => {

    const root = {
        atomicNumber: 54,
        massNumber: 135,
        stateIndex: 0
    };

    const analysis = analyzeDecayChain(
        buildDecayChain(root, repository)
    );

    assert.deepEqual(
        analysis.terminations,
        [
            {
                nodeId: "54:135:0",
                reason: "unknown-stability"
            }
        ]
    );
});


test("Detects incomplete decay coverage", () => {

    const root = {
        ...xe135,
        decayCoverage: "partial"
    };

    const analysis = analyzeDecayChain(
        buildDecayChain(root, repository)
    );

    assert.ok(
        analysis.coverageWarnings.some(
            warning =>
                warning.nodeId === "54:135:0" &&
                warning.coverage === "partial"
        )
    );
});


test("Rejects isomeric self-transitions", () => {

    const root = {
        ...xe135m,

        decays: [
            {
                mode: "isomeric-transition",

                daughter: {
                    atomicNumber: 54,
                    massNumber: 135,
                    stateIndex: 1
                }
            }
        ]
    };

    const result = buildDecayChain(
        root,
        repository
    );

    assert.equal(result.nodes.length, 2);

    assert.equal(
        result.edges[0].targetId,
        "54:135:?"
    );
});


test("Preserves unresolved isomeric transitions", () => {

    const root = {
        ...xe135m,

        decays: [
            {
                mode: "isomeric-transition"
            }
        ]
    };

    const result = buildDecayChain(
        root,
        repository
    );

    assert.equal(
        result.edges[0].targetId,
        "54:135:?"
    );

    assert.equal(
        result.nodes[1].status,
        "unresolved-state"
    );
});


test("Rejects isomeric transitions from ground states", () => {

    const root = {
        ...xe135,

        decays: [
            {
                mode: "isomeric-transition"
            }
        ]
    };

    const result = buildDecayChain(
        root,
        repository
    );

    assert.equal(result.nodes.length, 1);

    assert.equal(
        result.edges[0].targetId,
        undefined
    );
});


test("Does not promote possible supplementary IT to confirmed decay", () => {

    const root = {
        ...xe135m,
        decays: [],

        decayReports: [
            {
                entries: [
                    {
                        kind: "decay",
                        mode: "isomeric-transition",
                        sourceMode: "IT",
                        status: "possible"
                    }
                ]
            }
        ]
    };

    const result = buildDecayChain(
        root,
        repository
    );

    assert.equal(result.edges.length, 0);
});


test("Loads supplementary IT from real xenon data", async () => {

    const { readFile } = await import(
        "node:fs/promises"
    );

    const realIndex = JSON.parse(
        await readFile(
            "data/nuclide-index.json",
            "utf8"
        )
    );

    const realDataset = JSON.parse(
        await readFile(
            "data/nuclidex.json",
            "utf8"
        )
    );

    const realRepository =
        new NuclearDataRepository(
            realIndex,
            realDataset
        );

    const root = realRepository.getNuclide(
        54,
        133,
        2
    );

    assert.ok(root);

    const result = buildDecayChain(
        root,
        realRepository
    );

    const transitions = result.edges.filter(
        edge =>
            edge.decay.mode === "isomeric-transition"
    );

    assert.equal(transitions.length, 1);

    assert.equal(
        transitions[0].targetId,
        "54:133:?"
    );

    assert.equal(
        transitions[0].decay.branchingRatio?.value,
        1
    );
});


test("Prefers primary IT over supplementary reports", async () => {

    const { readFile } = await import(
        "node:fs/promises"
    );

    const realIndex = JSON.parse(
        await readFile(
            "data/nuclide-index.json",
            "utf8"
        )
    );

    const realDataset = JSON.parse(
        await readFile(
            "data/nuclidex.json",
            "utf8"
        )
    );

    const realRepository =
        new NuclearDataRepository(
            realIndex,
            realDataset
        );

    const root = realRepository.getNuclide(
        54,
        135,
        1
    );

    assert.ok(root);

    const result = buildDecayChain(
        root,
        realRepository
    );

    const transitions = result.edges.filter(
        edge =>
            edge.sourceId === result.rootId &&
            edge.decay.mode === "isomeric-transition"
    );

    assert.equal(transitions.length, 1);

    assert.ok(
        Math.abs(
            transitions[0].decay.branchingRatio.value -
            0.994
        ) < 1e-10
    );
});


const {
    layoutDecayChain,
    DECAY_CHAIN_TILE_SIZE
} = await import(
    "../dist/decayChain/ui/decayChainLayout.js"
);


test("Places daughter nodes after their parents", () => {

    const layout = layoutDecayChain(graph);

    assert.equal(layout.positions.length, 4);

    const columns = new Map(
        layout.positions.map(
            position => [
                position.nodeId,
                position.column
            ]
        )
    );

    assert.equal(columns.get("54:135:1"), 0);
    assert.equal(columns.get("54:135:0"), 1);
    assert.equal(columns.get("55:135:0"), 2);
    assert.equal(columns.get("56:135:0"), 3);

    assert.equal(layout.hasCycles, false);
});


test("Places parallel branches in separate rows", () => {

    const branchingGraph = {
        ...graph,

        nodes: graph.nodes.filter(
            node => node.id !== "56:135:0"
        ),

        edges: graph.edges.filter(
            edge => edge.sourceId === graph.rootId
        )
    };

    const layout = layoutDecayChain(branchingGraph);

    const branches = layout.positions.filter(
        position => position.column === 1
    );

    assert.equal(branches.length, 2);

    assert.notEqual(
        branches[0].y,
        branches[1].y
    );

    assert.equal(
        branches[0].x,
        branches[1].x
    );
});


test("Preserves the original chart tile size", () => {

    assert.equal(
        DECAY_CHAIN_TILE_SIZE,
        64
    );

    const layout = layoutDecayChain(graph);

    for (const position of layout.positions) {

        assert.ok(position.x >= 0);
        assert.ok(position.y >= 0);

        assert.ok(
            position.x + DECAY_CHAIN_TILE_SIZE
            <= layout.width
        );

        assert.ok(
            position.y + DECAY_CHAIN_TILE_SIZE
            <= layout.height
        );
    }
});


test("Handles cyclic graphs without infinite loops", () => {

    const cyclicGraph = {
        ...graph,

        edges: [
            ...graph.edges,

            {
                id: "test-cycle",
                sourceId: "56:135:0",
                targetId: graph.rootId,

                decay: {
                    mode: "unknown"
                }
            }
        ]
    };

    const layout = layoutDecayChain(cyclicGraph);

    assert.equal(layout.hasCycles, true);

    assert.equal(
        layout.positions.length,
        graph.nodes.length
    );
});


console.table(
    layoutDecayChain(graph).positions
);
