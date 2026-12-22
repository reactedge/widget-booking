import { WidgetActivity } from "@reactedge/framework/activity";
import { WIDGET_ID } from "../bootstrap/config/Config.ts";

const logger = new WidgetActivity(WIDGET_ID);
export const activity = logger.log.bind(logger);
