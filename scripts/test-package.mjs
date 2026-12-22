import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { checkNpmPackage } from "../../../packages/widget-build/shared-resources/widget-preset/testNpmPackage.mjs";
import { Widget } from "../dist/npm/index.js";
import { WidgetComponent } from "../dist/npm/ssr.js";
import contract from "../public/default.json" with { type: "json" };

const id = checkNpmPackage({ css: false });
assert.equal(typeof Widget, "function");

const html = renderToStaticMarkup(createElement(WidgetComponent, { contract }));
assert.ok(html.includes(`reactedge-${id}`));
assert.ok(html.includes(contract.data.venue));
assert.doesNotMatch(html, /graphql|cloudflare|<script/i);
assert.throws(() => renderToStaticMarkup(createElement(WidgetComponent, { contract: {} })));
