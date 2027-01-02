const ts = require("typescript");

// Jest runs CommonJS, so transpile our TypeScript (and ESM-only dependencies)
// with the compiler we already have. Types are checked by the build, not here.
module.exports = {
    process(source, fileName) {
        const { outputText } = ts.transpileModule(source, {
            fileName,
            compilerOptions: {
                allowJs: true,
                esModuleInterop: true,
                inlineSourceMap: true,
                inlineSources: true,
                module: ts.ModuleKind.CommonJS,
                target: ts.ScriptTarget.ES2022,
            },
        });
        return { code: outputText };
    },
};
