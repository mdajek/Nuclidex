
const tooltipDefinitions = new Map<string, string>([
  // Chart controls

  [
    "chart.zoomOut",
    "Decrease the zoom level of the nuclide chart."
  ],
  [
    "chart.zoomIn",
    "Increase the zoom level of the nuclide chart."
  ],
  [
    "chart.zoomReset",
    "Reset the chart zoom level to 100%."
  ],
  [
    "chart.zoomFit",
    "Fit the entire nuclide chart into the available viewport."
  ],
  [
    "chart.clearSelection",
    "Clear the current nuclide selection."
  ],

  // Nuclear physics terminology

  [
    "physics.atomicNumber",
    "Atomic number (Z)\nThe number of protons in the atomic nucleus."
  ],
  [
    "physics.neutronNumber",
    "Neutron number (N)\nThe number of neutrons in the atomic nucleus."
  ],
  [
    "physics.massNumber",
    "Mass number (A)\nThe total number of protons and neutrons in the nucleus.\nA = Z + N"
  ],
  [
    "physics.halfLife",
    "Half-life\nThe time required for half of a population of radioactive nuclei to decay, on average."
  ],
  [
    "physics.branchingRatio",
    "Branching ratio\nThe probability that an unstable nuclear state decays through a particular decay mode or channel."
  ],
  [
    "physics.excitationEnergy",
    "Excitation energy\nThe energy of a nuclear state relative to the nuclear ground state."
  ],
  [
    "physics.isomer",
    "Nuclear isomer\nA metastable excited state of an atomic nucleus."
  ],
  [
    "physics.qValue",
    "Q-value\nThe energy released or absorbed in a nuclear reaction or decay."
  ]
]);


// Additional nuclear physics definitions

const additionalDefinitions: [string, string][] = [
  [
    "physics.symbol",
    "Chemical symbol\nThe abbreviation identifying a chemical element."
  ],
  [
    "physics.stateIndex",
    "Nuclear state index\nAn identifier used to distinguish nuclear states.\n0 = ground state.\nPositive indices identify additional nuclear states in the nuclide model."
  ],
  [
    "physics.stability",
    "Nuclear stability\nIndicates whether a nuclear state is classified as stable or radioactive."
  ],
  [
    "physics.spinParity",
    "Spin and parity (J\u03C0)\nSpin describes the total angular momentum of a nuclear state. Parity describes its symmetry under spatial inversion."
  ],
  [
    "physics.isospin",
    "Isospin\nA quantum number associated with the approximate symmetry between protons and neutrons in nuclear interactions."
  ],
  [
    "physics.decayModes",
    "Decay modes\nThe processes through which an unstable nuclear state can transform."
  ],
  [
    "physics.decayCoverage",
    "Decay data coverage\nIndicates whether the available decay information is classified as complete, partial or unknown."
  ],
  [
    "physics.daughterNuclide",
    "Daughter nuclide\nA nuclide produced by the decay of a parent nuclear state."
  ],
  [
    "physics.atomicMass",
    "Atomic mass\nThe mass of a neutral atom in the specified nuclear state, expressed in unified atomic mass units (u)."
  ],
  [
    "physics.massExcess",
    "Mass excess\nThe difference between the atomic mass and the mass number expressed in atomic mass units, converted into energy.\n\u0394 = (M - A u)c\u00B2"
  ],
  [
    "physics.bindingEnergy",
    "Binding energy per nucleon\nThe total nuclear binding energy divided by the number of nucleons.\nIt describes the average binding energy per proton or neutron."
  ],
  [
    "physics.neutronSeparationEnergy",
    "Neutron separation energy\nThe energy required to remove one neutron from a nucleus."
  ],
  [
    "physics.protonSeparationEnergy",
    "Proton separation energy\nThe energy required to remove one proton from a nucleus."
  ],
  [
    "physics.chargeRadius",
    "Nuclear charge radius\nThe root-mean-square radius of the nuclear charge distribution, expressed in femtometres (fm)."
  ],
  [
    "physics.magneticMoment",
    "Magnetic dipole moment\nA quantity describing the magnetic dipole properties of a nuclear state.\nExpressed in nuclear magnetons."
  ],
  [
    "physics.quadrupoleMoment",
    "Electric quadrupole moment\nA quantity describing the quadrupole component of the nuclear charge distribution."
  ],
  [
    "physics.naturalAbundance",
    "Natural isotopic abundance\nThe relative abundance of an isotope in naturally occurring samples of its chemical element."
  ],
  [
    "physics.discoveryYear",
    "Discovery year\nThe reported year in which the nuclide was discovered or identified."
  ],
  [
    "physics.levelIndex",
    "Energy level index\nAn identifier distinguishing individual nuclear energy levels in the dataset."
  ],
  [
    "data.source",
    "Data source\nThe database or evaluation from which the nuclear data originates."
  ],
  [
    "data.recordId",
    "Record identifier\nAn identifier associated with a record in the original data source."
  ],
  [
    "data.extractionDate",
    "Extraction date\nThe date associated with the extraction of data from its source."
  ],
  [
    "data.version",
    "Data version\nThe reported version of the source dataset or evaluation."
  ],
  [
    "data.originalReport",
    "Original report\nThe original representation of information reported by the nuclear data source."
  ]
];

for (const [key, definition] of additionalDefinitions) {
  tooltipDefinitions.set(key, definition);
}


// Decay mode and color legend definitions

const decayDefinitions: [string, string][] = [
  [
    "decay.alpha",
    "Alpha decay (α)\n\nThe nucleus emits an alpha particle consisting of two protons and two neutrons.\n\nΔZ = −2\nΔN = −2\nΔA = −4"
  ],
  [
    "decay.beta-minus",
    "Beta-minus decay (β⁻)\n\nA neutron transforms into a proton, emitting an electron and an electron antineutrino.\n\nn → p + e⁻ + ν̄ₑ\n\nΔZ = +1\nΔN = −1\nΔA = 0"
  ],
  [
    "decay.beta-plus",
    "Positron emission (β⁺)\n\nA proton transforms into a neutron, emitting a positron and an electron neutrino.\n\np → n + e⁺ + νₑ\n\nΔZ = −1\nΔN = +1\nΔA = 0"
  ],
  [
    "decay.electron-capture",
    "Electron capture (EC)\n\nThe nucleus captures an atomic electron. A proton transforms into a neutron, emitting an electron neutrino.\n\np + e⁻ → n + νₑ\n\nΔZ = −1\nΔN = +1\nΔA = 0"
  ],
  [
    "decay.double-beta-minus",
    "Double beta-minus decay (2β⁻)\n\nTwo neutrons transform into two protons with the emission of two electrons. In the conventional two-neutrino mode, two electron antineutrinos are also emitted.\n\nΔZ = +2\nΔN = −2\nΔA = 0"
  ],
  [
    "decay.double-beta-plus",
    "Double beta-plus decay (2β⁺)\n\nTwo protons transform into two neutrons with the emission of two positrons. In the two-neutrino mode, two electron neutrinos are also emitted.\n\nΔZ = −2\nΔN = +2\nΔA = 0"
  ],
  [
    "decay.double-electron-capture",
    "Double electron capture (2EC)\n\nTwo atomic electrons are captured, transforming two nuclear protons into two neutrons.\n\nΔZ = −2\nΔN = +2\nΔA = 0"
  ],
  [
    "decay.double-beta-plus-family",
    "Double beta-plus decay family\n\nA category of nuclear transformations involving the conversion of two protons into two neutrons, including double positron emission and double electron capture.\n\nΔZ = −2\nΔN = +2\nΔA = 0"
  ],
  [
    "decay.electron-capture-beta-plus",
    "Electron capture and positron emission\n\nThe nuclear data source reports a combined decay rate. Individual branching ratios may not be available."
  ],
  [
    "decay.electron-capture-beta-plus-combined",
    "Combined EC / β⁺ color category\n\nA visualization category grouping electron capture and positron emission.\n\nFor either individual decay mode:\nΔZ = −1\nΔN = +1\nΔA = 0"
  ],
  [
    "decay.proton-emission",
    "Proton emission (p / 2p)\n\nThe nucleus emits one or two protons.\n\nSingle proton emission:\nΔZ = −1, ΔN = 0, ΔA = −1\n\nTwo-proton emission:\nΔZ = −2, ΔN = 0, ΔA = −2"
  ],
  [
    "decay.neutron-emission",
    "Neutron emission (n / 2n)\n\nThe nucleus emits one or two neutrons.\n\nSingle neutron emission:\nΔZ = 0, ΔN = −1, ΔA = −1\n\nTwo-neutron emission:\nΔZ = 0, ΔN = −2, ΔA = −2"
  ],
  [
    "decay.beta-delayed-neutron",
    "Beta-delayed neutron emission (β⁻n / β⁻2n)\n\nBeta-minus decay populates an excited daughter nucleus that subsequently emits one or two neutrons.\n\nOne neutron:\nΔZ = +1, ΔN = −2, ΔA = −1\n\nTwo neutrons:\nΔZ = +1, ΔN = −3, ΔA = −2"
  ],
  [
    "decay.beta-delayed-proton",
    "Beta-delayed proton emission (β⁺p)\n\nBeta-plus decay populates an excited daughter nucleus that subsequently emits a proton.\n\nΔZ = −2\nΔN = +1\nΔA = −1"
  ],
  [
    "decay.electron-capture-delayed-proton",
    "Electron-capture-delayed proton emission (ECp)\n\nElectron capture populates an excited daughter nucleus that subsequently emits a proton.\n\nΔZ = −2\nΔN = +1\nΔA = −1"
  ],
  [
    "decay.isomeric-transition",
    "Isomeric transition (IT)\n\nA metastable nuclear state transitions to a lower energy state through gamma emission or internal conversion.\n\nΔZ = 0\nΔN = 0\nΔA = 0"
  ],
  [
    "decay.spontaneous-fission",
    "Spontaneous fission (SF)\n\nA nucleus spontaneously splits into lighter nuclear fragments, usually accompanied by neutron emission and the release of energy.\n\nThe resulting nuclear products depend on the fission channel."
  ],
  [
    "decay.cluster-decay",
    "Cluster decay (CD)\n\nThe nucleus emits a nuclear fragment heavier than an alpha particle.\n\nThe changes in Z, N and A depend on the emitted cluster."
  ],
  [
    "decay.unknown",
    "Unknown decay mode\n\nA decay mode is reported, but its classification is unknown or unsupported."
  ],
  [
    "decay.unallocated",
    "Unallocated probability\n\nThe portion of decay probability not assigned to a known decay color category.\n\nThis is a visualization category, not a physical decay mode."
  ],
  [
    "decay.stable",
    "Stable nuclide\n\nNo radioactive decay has been established for this nuclear state in the available data."
  ],
  [
    "decay.unavailable",
    "Decay proportions unavailable\n\nThe available nuclear data do not allow decay probabilities to be represented reliably."
  ],
  [
    "decay.reported",
    "Reported or incomplete decay proportions\n\nThe displayed colors are based on reported decay information whose completeness or proportions have not been fully established."
  ],
  [
    "decay.basic",
    "Detailed data not loaded\n\nOnly basic nuclide identification data are currently available."
  ]
];

for (const [key, definition] of decayDefinitions) {
  tooltipDefinitions.set(key, definition);
}


// Decay chain explorer definitions

const decayChainDefinitions: [string, string][] = [
  [
    "decayChain.open",
    "Open the decay chain explorer for the selected nuclear state."
  ],
  [
    "decayChain.addMore",
    "Keep existing decay chains when selecting another nuclide."
  ],
  [
    "decayChain.clearAll",
    "Remove all displayed decay chains."
  ],
  [
    "decayChain.remove",
    "Remove this decay chain from the explorer."
  ],
  [
    "decayChain.showMode",
    "Show or hide decay mode labels."
  ],
  [
    "decayChain.showRatio",
    "Show or hide decay branching ratios."
  ],
  [
    "decayChain.showHalfLife",
    "Show or hide half-life labels."
  ],
  [
    "decayChain.zoomIn",
    "Increase the zoom level of the decay chains."
  ],
  [
    "decayChain.zoomOut",
    "Decrease the zoom level of the decay chains."
  ],
  [
    "decayChain.fit",
    "Fit all displayed decay chains into the available viewport."
  ],
  [
    "decayChain.close",
    "Close the decay chain explorer."
  ]
];

for (const [key, definition] of decayChainDefinitions) {
  tooltipDefinitions.set(key, definition);
}

export function getTooltipDefinition(
  key: string
): string | undefined {
  return tooltipDefinitions.get(key);
}
