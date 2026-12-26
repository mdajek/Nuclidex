import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

import { createPreviewLevelLoader }
    from "../dist/data/previewLevelLoader.js";

test("Loads preview data only once and on demand", async () => {
    const index = JSON.parse(await readFile(
        "data/nuclide-index.json", "utf8"
    ));

    const core = JSON.parse(await readFile(
        "data/raw/lazy-preview/nuclidex.json", "utf8"
    ));

    const levels = JSON.parse(await readFile(
        "data/raw/lazy-preview/energy-levels.json", "utf8"
    ));

    const originalFetch = globalThis.fetch;

    let requests = 0;

    try {
        globalThis.fetch = async function (url) {
            assert.strictEqual(this, globalThis);
            assert.equal(
                url,
                "./data/raw/lazy-preview/energy-levels.json"
            );

            requests++;

            return Response.json(levels);
        };

        const loader = createPreviewLevelLoader(index, core);

        assert.equal(requests, 0);

        const first = await loader(54, 135);

        assert.equal(first.length, 38);
        assert.equal(requests, 1);

        await loader(54, 136);
        await loader(54, 135);

        assert.equal(requests, 1);

    } finally {
        globalThis.fetch = originalFetch;
    }
});
