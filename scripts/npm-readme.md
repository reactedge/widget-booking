# ReactEdge Booking

Import `Widget` from `@reactedge/booking` and call
`Widget({ container, contract, bootstrap: undefined, runtime })`.
The contract contains `data.venue` and `integration.requires` with `api` and
`cloudflare`. The host provides `integrations.api.graphql`,
`integrations.api.auth` and `integrations.cloudflare.siteKey` in the runtime.

For a service-free preview, import `WidgetComponent` from
`@reactedge/booking/ssr` and render it with the `contract` prop.
