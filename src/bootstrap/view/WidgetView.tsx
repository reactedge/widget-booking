import { readPreviewConfig } from "../config/Config.ts";

export function WidgetView({ contract }: { contract: unknown }) {
    const { data } = readPreviewConfig(contract);
    return (
        <section className="booking-init">
            <h2 className="booking-title">Book an appointment at {data.venue}</h2>
            <p>Choose a service and a week to see available appointments.</p>
        </section>
    );
}
