import assert from "node:assert/strict";
import test from "node:test";
import contract from "../public/cdn/default.json" with {type: "json"};
import {readPreviewConfig, resolveWidgetConfig} from "../src/bootstrap/config/Config.ts";
import {renderHtml} from "../src/bootstrap/ssr/render.tsx";

const runtime = {integrations: {cloudflare: {siteKey: "test-key"}, unrelated: {}}};
const api = {graphql: "/api/graphql", auth: "/auth"};
const local = {
    runtime: {venue: "  Coast & <Garden>  "},
    integrations: {...contract.integrations, api},
};

test("the public booking contract resolves to a frozen venue-only preview", () => {
    const preview = readPreviewConfig(contract);
    assert.ok(Object.isFrozen(preview));
    assert.deepEqual(preview, {runtime: {venue: contract.runtime.venue}});
});

test("root-relative service paths stay in browser configuration and both readers trim the venue", () => {
    const browser = resolveWidgetConfig(local, runtime);
    assert.ok(Object.isFrozen(browser));
    assert.deepEqual(browser, {
        booking: {api: api.graphql, venueId: "Coast & <Garden>", cloudflareKey: "test-key"},
        user: {auth: api.auth},
    });
    assert.deepEqual(readPreviewConfig(local), {runtime: {venue: browser.booking.venueId}});
});

test("both readers reject missing or blank venues and invalid integration declarations", () => {
    const declarations = [undefined, [], ["other"], ["cloudflare", "cloudflare"]];
    const invalid = declarations.map(requires => ({...local, integrations: {api, requires}}));
    for (const input of [...invalid, {...local, runtime: {}}, {...local, runtime: {venue: "  "}}]) {
        assert.throws(() => readPreviewConfig(input));
        assert.throws(() => resolveWidgetConfig(input, runtime));
    }
});

test("both readers reject missing or malformed service endpoints", () => {
    for (const endpoint of [undefined, "", "//example.test", "ftp://example.test"]) {
        for (const field of ["graphql", "auth"]) {
            const integrations = {...local.integrations, api: {...api, [field]: endpoint}};
            const input = {...local, integrations};
            assert.throws(() => readPreviewConfig(input));
            assert.throws(() => resolveWidgetConfig(input, runtime));
        }
    }
});

test("only the browser requires a Cloudflare site key", () => {
    assert.throws(() => resolveWidgetConfig(contract, undefined));
    assert.throws(() => resolveWidgetConfig(contract, {integrations: {}}));
    assert.throws(() => resolveWidgetConfig(contract, {integrations: {cloudflare: {siteKey: " "}}}));
});

test("SSR escapes venue text and omits booking and authentication endpoints", () => {
    const html = renderHtml(local);
    assert.match(html, /reactedge-booking/);
    assert.match(html, /Coast &amp; &lt;Garden&gt;/);
    assert.doesNotMatch(html, /<Garden>|<script|\/api\/graphql|\/auth|cloudflare/i);
});
