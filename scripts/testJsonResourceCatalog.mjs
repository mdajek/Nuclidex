import { test } from "node:test";
import assert from "node:assert/strict";

import { JsonResourceCatalog }
    from "../dist/data/jsonResourceCatalog.js";

test("Loads independent resources on demand", async () => {
    const requests = [];

    const catalog = new JsonResourceCatalog(
        new Map([
            ["first", "./first.json"],
            ["second", "./second.json"]
        ]),
        data => data,
        async url => {
            requests.push(url);

            return Response.json({ url });
        }
    );

    assert.equal(requests.length, 0);

    await catalog.load("first");
    await catalog.load("first");

    assert.deepEqual(requests, ["./first.json"]);

    await catalog.load("second");
    await catalog.load("second");

    assert.deepEqual(requests, [
        "./first.json",
        "./second.json"
    ]);
});

test("Rejects unknown resource keys", async () => {
    const catalog = new JsonResourceCatalog(
        new Map(),
        data => data,
        async () => {
            throw new Error("Unexpected request");
        }
    );

    assert.equal(catalog.has("missing"), false);

    await assert.rejects(
        catalog.load("missing"),
        /Unknown resource/
    );
});
