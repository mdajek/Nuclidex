import { test } from "node:test";
import assert from "node:assert/strict";

import { AsyncResourceCache }
    from "../dist/data/asyncResourceCache.js";

test("Caches loaded resources", async () => {
    const cache = new AsyncResourceCache();
    let calls = 0;

    const loader = async () => {
        calls++;
        return { value: 42 };
    };

    const first = await cache.get("resource", loader);
    const second = await cache.get("resource", loader);

    assert.strictEqual(first, second);
    assert.equal(calls, 1);
});

test("Deduplicates concurrent requests", async () => {
    const cache = new AsyncResourceCache();
    let calls = 0;

    const loader = async () => {
        calls++;
        return 42;
    };

    const first = cache.get("resource", loader);
    const second = cache.get("resource", loader);

    assert.strictEqual(first, second);
    assert.equal(await first, 42);
    assert.equal(await second, 42);
    assert.equal(calls, 1);
});

test("Allows retry after failed request", async () => {
    const cache = new AsyncResourceCache();

    await assert.rejects(
        cache.get("resource", async () => {
            throw new Error("Request failed");
        }),
        /Request failed/
    );

    const result = await cache.get(
        "resource",
        async () => 42
    );

    assert.equal(result, 42);
});

test("Clears cached resources", async () => {
    const cache = new AsyncResourceCache();

    await cache.get("resource", async () => 1);

    cache.clear();

    const result = await cache.get(
        "resource",
        async () => 2
    );

    assert.equal(result, 2);
});
