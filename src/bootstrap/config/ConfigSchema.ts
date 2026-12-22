import {z} from "zod";

export const WidgetConfigSchema = z.strictObject({
    data: z.strictObject({venue: z.string().trim().min(1)}),
    integration: z.strictObject({
        requires: z.array(z.enum(["api", "cloudflare"])).length(2)
            .refine(names => new Set(names).size === 2, "Declare api and cloudflare once each."),
    }),
});

export type SchemaWidgetConfig = z.infer<typeof WidgetConfigSchema>;

export function parseConfig(input: unknown): SchemaWidgetConfig {
    return WidgetConfigSchema.parse(input);
}
