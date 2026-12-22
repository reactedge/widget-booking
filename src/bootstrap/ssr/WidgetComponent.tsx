import { WIDGET_ID } from "../config/Config.ts";
import type { PreviewProps } from "../../../api/types/ssr.js";
import { WidgetView } from "../view/WidgetView.tsx";

export function WidgetComponent({ contract }: PreviewProps) {
    return (
        <div className={`reactedge-${WIDGET_ID}`}>
            <WidgetView contract={contract} />
        </div>
    );
}
