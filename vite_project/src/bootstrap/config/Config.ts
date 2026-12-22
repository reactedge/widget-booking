import {parseConfig, type SchemaWidgetConfig} from "./ConfigSchema.ts";
import {parseRuntimeConfig, type SchemaRuntimeConfig} from "./ConfigSchemaRuntime.ts";

export type PreviewWidgetConfig = Readonly<Pick<SchemaWidgetConfig, "runtime">>;

export function readPreviewConfig(contract: unknown): PreviewWidgetConfig {
    const {runtime} = parseConfig(contract);
    return Object.freeze({runtime});
}

export function resolveBookingConfig(contract: SchemaWidgetConfig, runtime: SchemaRuntimeConfig) {
    const {graphql, auth} = contract.integrations.api;
    return Object.freeze({
        booking: {
            api: graphql,
            venueId: contract.runtime.venue,
            cloudflareKey: runtime.integrations.cloudflare.siteKey,
        },
        user: {auth},
    });
}

export type ResolvedBookingConfig = ReturnType<typeof resolveBookingConfig>;
export type BookingWidgetConfig = ResolvedBookingConfig["booking"];

export function resolveWidgetConfig(contract: unknown, runtime: unknown): ResolvedBookingConfig {
    return resolveBookingConfig(parseConfig(contract), parseRuntimeConfig(runtime));
}
