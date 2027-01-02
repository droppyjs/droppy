import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";

// Runs the real SEARCH handler against the real storage provider, so that the
// arguments passed between the two are covered.

let filesDir: string;
let search: any;

const mockLog = { error: jest.fn(), info: jest.fn(), debug: jest.fn() };

beforeAll(async () => {
    filesDir = await fs.realpath(
        await fs.mkdtemp(path.join(os.tmpdir(), "droppy-search-")),
    );
    await fs.mkdir(path.join(filesDir, "docs/old-reports"), {
        recursive: true,
    });
    for (const file of [
        "report.txt",
        "notes.txt",
        "docs/report2.txt",
        "docs/old-reports/report3.txt",
        "docs/old-reports/misc.txt",
    ]) {
        await fs.writeFile(path.join(filesDir, file), "");
    }

    // paths relies on import.meta, and the package entry starts the server.
    const paths = { get: () => ({ files: filesDir }) };
    jest.doMock("../src/services/paths/index.js", () => ({
        __esModule: true,
        default: paths,
    }));
    jest.doMock("../src/services/log/index.js", () => ({
        __esModule: true,
        default: mockLog,
    }));
    jest.doMock("../src/index.js", () => ({
        utils: jest.requireActual("../src/utils/index.js").utils,
    }));

    const { default: storage } = await import(
        "../src/services/storage/index.js"
    );
    await storage.init({ watch: false, ignorePatterns: [] } as any);

    ({ default: search } = await import("../src/commands/search.js"));
});

afterAll(async () => {
    await fs.rm(filesDir, { recursive: true, force: true });
});

async function runSearch(query: string, dir: string, pathsValid = true) {
    const sendObj = jest.fn();
    await search.handler({
        validatePaths: () => pathsValid,
        sendObj,
        sid: "sid",
        vId: 0,
        ws: {},
        msg: { type: "SEARCH", data: { query, dir } },
    });
    return sendObj;
}

async function searchNames(query: string, dir: string) {
    const sendObj = await runSearch(query, dir);
    expect(sendObj).toHaveBeenCalledTimes(1);
    const [sid, message] = sendObj.mock.calls[0];
    expect(sid).toBe("sid");
    expect(message).toMatchObject({
        type: "SEARCH_RESULTS",
        vId: 0,
        folder: dir,
    });
    return message.results.map((entry: any) => entry.name).sort();
}

describe("SEARCH", () => {
    it("finds files and folders from the root, including in subfolders", async () => {
        expect(await searchNames("report", "/")).toEqual([
            "docs/old-reports",
            "docs/old-reports/report3.txt",
            "docs/report2.txt",
            "report.txt",
        ]);
    });

    it("returns paths relative to the searched folder", async () => {
        expect(await searchNames("report", "/docs")).toEqual([
            "old-reports",
            "old-reports/report3.txt",
            "report2.txt",
        ]);
    });

    it("returns an empty list when nothing matches", async () => {
        expect(await searchNames("missing", "/")).toEqual([]);
    });

    it("sends nothing when the path is rejected", async () => {
        expect(await runSearch("report", "/", false)).not.toHaveBeenCalled();
    });
});
