
import type { ChangelogRelease } from "./changelogTypes.js";

export const changelog: ChangelogRelease[] = [
  {
    version: "0.0.0",
    title: "Project Initialization",
    changes: [
      {
        category: "Added",
        items: [
          "Initial Nuclidex project concept.",
          "GitHub repository.",
          "Development environment.",
          "Project architecture and development roadmap.",
          "Coding and version control conventions.",
          "Selection of IAEA LiveChart as the primary nuclear data source.",
          "Selection of xenon as the prototype element.",
        ],
      },
    ],
  },
  {
    version: "0.1.0",
    title: "Application Setup and Nuclear Data Model",
    changes: [
      {
        category: "Added",
        items: [
          "TypeScript and Node.js project configuration.",
          "Initial application architecture.",
          "HTML and CSS application scaffold.",
          "Nuclear data model.",
          "IAEA LiveChart API integration.",
          "CSV data parsing and validation.",
          "Nuclear data import and mapping utilities.",
          "Nuclide and nuclear decay data structures.",
          "Nuclear energy level and isomer data structures.",
          "Nuclear data repository.",
          "Automated data processing tests.",
          "Initial detailed xenon nuclear dataset.",
        ],
      },
    ],
  },
  {
    version: "0.2.0",
    title: "Chart of Nuclides",
    changes: [
      {
        category: "Added",
        items: [
          "Interactive chart containing 3383 nuclides.",
          "Proton and neutron number axes.",
          "Individual nuclide tiles.",
          "Atomic number and mass number labels.",
          "Half-life and decay mode labels.",
          "Decay mode color coding.",
          "Decay mode and nuclear state legends.",
          "Nuclear isomer indicators.",
          "Nuclide details panel.",
          "Nuclide search functionality.",
          "Interactive chart zoom and panning.",
          "Automatic initial centering on xenon.",
          "Application footer with nuclear data source information.",
          "Public demonstration deployment through GitHub Pages.",
        ],
      },
    ],
  },
  {
    version: "0.3.0",
    title: "Nuclear Decay Visualization",
    changes: [
      {
        category: "Added",
        items: [
          "Identification of decay daughter nuclides.",
          "Directional decay visualization on the chart.",
          "Chevron-based decay path indicators.",
          "Horizontal, vertical and diagonal decay paths.",
          "Decay mode and half-life labels.",
          "Scientific notation formatting.",
          "Nuclear decay equations.",
          "Isomeric transition visualization.",
        ],
      },
      {
        category: "Changed",
        items: [
          "Improved decay path geometry and readability.",
          "Improved integration of decay visualization with the nuclide chart.",
        ],
      },
    ],
  },
  {
    version: "0.4.0",
    title: "Decay Chain Explorer",
    changes: [
      {
        category: "Added",
        items: [
          "Interactive decay chain explorer.",
          "Automatic identification of daughter nuclides.",
          "Support for branching decay chains.",
          "Support for isomeric nuclear states.",
          "Visualization of multiple decay chains.",
          "Dedicated decay chain explorer window.",
          "Decay mode, branching ratio and half-life labels.",
          "Individual decay chain removal.",
          "Controls for adding and clearing decay chains.",
          "Decay chain zoom and layout controls.",
        ],
      },
    ],
  },
  {
    version: "0.5.0",
    title: "Global Tooltip System and Module Navigation",
    changes: [
      {
        category: "Added",
        items: [
          "Global tooltip management system.",
          "Centralized nuclear physics terminology dictionary.",
          "Support for contextual tooltips.",
          "Support for dynamic nuclear data tooltips.",
          "Tooltip visibility toggle.",
          "Application module navigation.",
        ],
      },
      {
        category: "Changed",
        items: [
          "Unified tooltip appearance across the application.",
        ],
      },
      {
        category: "Fixed",
        items: [
          "Chart zoom-out behavior.",
        ],
      },
    ],
  },
  {
    version: "0.6.0",
    title: "Application Changelog",
    releaseDate: "2026-12-12",
    changes: [
      {
        category: "Added",
        items: [
          "Application version history.",
          "Interactive changelog dialog.",
          "Changelog access from the application footer.",
          "Categorized release notes.",
          "Automatic current version indicator.",
          "Centralized changelog data model.",
        ],
      },
      {
        category: "Changed",
        items: [
          "Improved nuclear dataset metadata descriptions.",
        ],
      },
      {
        category: "Removed",
        items: [
          "Dataset schema version from the application footer.",
        ],
      },
      {
        category: "Fixed",
        items: [
          "Incorrect display of the author's name.",
        ],
      },
    ],
  },
  {
    version: "0.6.1",
    title: "Nuclide Information Refinement",
    releaseDate: "2026-12-26",
    changes: [
      {
        category: "Changed",
        items: [
          "Improved decay branching fraction terminology.",
          "Distinguished unknown decay modes from unavailable decay data.",
          "Improved scientific notation for large half-life values.",
        ],
      },
      {
        category: "Removed",
        items: [
          "Redundant nuclear identification data from nuclide tooltips.",
          "Redundant decay arrow descriptions.",
        ],
      },
      {
        category: "Fixed",
        items: [
          "Overflow of long half-life labels on nuclide tiles.",
          "Incorrect display of the additional isomeric states symbol.",
        ],
      },
    ],
  },
];
