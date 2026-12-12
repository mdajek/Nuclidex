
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
