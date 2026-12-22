import assert from "node:assert/strict";
import test from "node:test";
import contract from "../public/default.json" with {type: "json"};
import runtime from "../public/reactedge-runtime.json" with {type: "json"};
import {readPreviewConfig, readWidgetConfig} from "../src/bootstrap/config/Config.ts";
import {renderHtml} from "../src/bootstrap/ssr/render.tsx";

const api = {graphql: "/api/graphql", auth: "/auth"};
const cloudflare = {siteKey: "test-key"};

test("only the browser receives the host integrations", () => {
    const preview = readPreviewConfig(contract);
    const browser = readWidgetConfig(contract, runtime);
    assert.ok(Object.isFrozen(preview) && Object.isFrozen(browser));
    assert.deepEqual(preview, contract);
    assert.deepEqual(browser, {...preview, integrations: runtime.integrations});
});

test("root-relative service paths work and unrelated host data stays out", () => {
    const config = readWidgetConfig(contract, {integrations: {api, cloudflare, unrelated: {}}});
    assert.deepEqual(config.integrations, {api, cloudflare});
});

test("both readers reject invalid venues and missing or duplicate integrations", () => {
    const declarations = [undefined, [], ["other"], ["cloudflare"], ["api"], ["api", "api"]];
    const invalid = declarations.map(requires => ({...contract, integration: {requires}}));
    for (const input of [...invalid, {...contract, data: {}}, {...contract, data: {venue: " "}}]) {
        assert.throws(() => readPreviewConfig(input));
        assert.throws(() => readWidgetConfig(input, runtime));
    }
});

test("the browser rejects missing or malformed service endpoints", () => {
    for (const endpoint of [undefined, "", "//example.test", "ftp://example.test"]) {
        for (const field of ["graphql", "auth"]) {
            const integrations = {api: {...api, [field]: endpoint}, cloudflare};
            assert.throws(() => readWidgetConfig(contract, {integrations}));
        }
    }
});

test("the browser requires the host Cloudflare site key", () => {
    assert.throws(() => readWidgetConfig(contract, undefined));
    assert.throws(() => readWidgetConfig(contract, {integrations: {api}}));
    assert.throws(() => readWidgetConfig(contract, {integrations: {api, cloudflare: {siteKey: " "}}}));
});

test("SSR escapes venue text without service configuration", () => {
    const html = renderHtml({...contract, data: {venue: "Coast & <Garden>"}});
    assert.match(html, /reactedge-booking/);
    assert.match(html, /Coast &amp; &lt;Garden&gt;/);
    assert.doesNotMatch(html, /<Garden>|<script|graphql|cloudflare/i);
});
