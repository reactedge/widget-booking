import { WidgetView } from "../view/WidgetView.tsx";

export function WidgetComponent({ contract }: { contract: unknown }) {
    return (
        <div className="reactedge-booking">
            <WidgetView contract={contract} />
        </div>
    );
}
