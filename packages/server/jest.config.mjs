import base from "../../jest.config.base.mjs";

/** @type {import('jest').Config} */
const config = {
    ...base,
    displayName: "@droppyjs/server",
    roots: ["<rootDir>/src", "<rootDir>/tests"],
    testEnvironment: "node",
    transform: {
        "\\.[jt]s$": "<rootDir>/tests/transform.cjs",
    },
    // rrdir is only published as ESM, so it has to be transformed too.
    transformIgnorePatterns: ["/node_modules/(?!rrdir/)"],
    // Sources import "./foo.js" where the file on disk is "./foo.ts".
    moduleNameMapper: {
        "^(\\.{1,2}/.*)\\.js$": ["$1.ts", "$1.js"],
    },
};

export default config;
