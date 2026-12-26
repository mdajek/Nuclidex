import { JsonResourceLoader } from "./jsonResourceLoader.js";

export class JsonResourceCatalog<T> {

    private readonly resources: ReadonlyMap<string, string>;

    private readonly loader: JsonResourceLoader<T>;

    public constructor(
        resources: ReadonlyMap<string, string>,
        decode: (data: unknown) => T,
        request: typeof fetch = fetch.bind(globalThis)
    ) {
        this.resources = new Map(resources);

        this.loader = new JsonResourceLoader(
            decode,
            request
        );
    }

    public has(key: string): boolean {
        return this.resources.has(key);
    }

    public load(key: string): Promise<T> {
        const url = this.resources.get(key);

        if (url === undefined) {
            return Promise.reject(
                new Error(`Unknown resource: ${key}`)
            );
        }

        return this.loader.load(url);
    }

    public clear(): void {
        this.loader.clear();
    }
}
