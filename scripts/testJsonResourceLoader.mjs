import { test } from "node:test";
import assert from "node:assert/strict";

import { JsonResourceLoader }
    from "../dist/data/jsonResourceLoader.js";

test("Loads and caches JSON resources", async () => {
    let calls = 0;

    const loader = new JsonResourceLoader(
        data => data,
        async () => {
            calls++;

            return Response.json({ value: 42 });
        }
    );

    const first = await loader.load("example.json");
    const second = await loader.load("example.json");

    assert.deepEqual(first, { value: 42 });
    assert.strictEqual(first, second);
    assert.equal(calls, 1);
});

test("Handles HTTP errors and allows retry", async () => {
    let calls = 0;

    const loader = new JsonResourceLoader(
        data => data,
        async () => {
            calls++;

            if (calls === 1) {
                return new Response(null, { status: 503 });
            }

            return Response.json({ value: 42 });
        }
    );

    await assert.rejects(
        loader.load("example.json"),
        /HTTP 503/
    );

    assert.deepEqual(
        await loader.load("example.json"),
        { value: 42 }
    );

    assert.equal(calls, 2);
});

test("Rejects invalid JSON", async () => {
    const loader = new JsonResourceLoader(
        data => data,
        async () => new Response("Invalid JSON")
    );

    await assert.rejects(
        loader.load("example.json"),
        SyntaxError
    );
});

test("Does not cache rejected data", async () => {
    let calls = 0;

    const loader = new JsonResourceLoader(
        data => {
            if (typeof data.value !== "number") {
                throw new Error("Invalid resource");
            }

            return data;
        },
        async () => Response.json({
            value: ++calls === 1 ? "invalid" : 42
        })
    );

    await assert.rejects(
        loader.load("example.json"),
        /Invalid resource/
    );

    assert.deepEqual(
        await loader.load("example.json"),
        { value: 42 }
    );

    assert.equal(calls, 2);
});
