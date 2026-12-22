import {activity} from "./activity";
import {loadContract} from "./widget-runtime/lib/contractLoader.ts";
import {resolveBookingConfig, type ResolvedBookingConfig} from "./bootstrap/config/Config.ts";
import {parseConfig, type SchemaWidgetConfig} from "./bootstrap/config/ConfigSchema.ts";
import {parseRuntimeConfig, type SchemaRuntimeConfig} from "./bootstrap/config/ConfigSchemaRuntime.ts";

export {resolveWidgetConfig} from "./bootstrap/config/Config.ts";
export type {BookingWidgetConfig, ResolvedBookingConfig} from "./bootstrap/config/Config.ts";

export async function readWidgetConfig(hostElement: HTMLElement): Promise<ResolvedBookingConfig> {
    const contract = await loadContract(hostElement).then(
        parseConfig,
        () => readFallbackWidgetConfig(hostElement)
    );
    const resolved = resolveBookingConfig(contract, readIntegrationConfig());
    activity('bootstrap', 'Widget config', {venueId: resolved.booking.venueId});
    return resolved;
}

function readJson(script: Element, name: string): unknown {
    try {
        return JSON.parse(script.textContent ?? "");
    } catch {
        throw new Error(`BookingWidget: ${name} contains invalid JSON`);
    }
}

export function readFallbackWidgetConfig(hostElement: HTMLElement): SchemaWidgetConfig {
    const script = hostElement.querySelector<HTMLScriptElement>(
        'script[type="application/json"][boking-data-config]'
    );
    if (!script) {
        throw new Error("Booking widget requires a <script boking-data-config> block.");
    }
    return parseConfig(readJson(script, "reactedge-config"));
}

export function readIntegrationConfig(): SchemaRuntimeConfig {
    const script = document.getElementById('reactedge-runtime');
    if (!script) {
        throw new Error("Booking widget requires a <script id='reactedge-runtime'> block.");
    }
    return parseRuntimeConfig(readJson(script, "reactedge-runtime"));
}
