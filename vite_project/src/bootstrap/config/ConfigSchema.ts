import {z} from "zod";

const endpoint = z.string().trim().pipe(z.union([
    z.url({protocol: /^https?$/}),
    z.string().regex(/^\/(?![/\\])[^\s\\]*$/),
]));

export const WidgetConfigSchema = z.object({
    runtime: z.object({venue: z.string().trim().min(1)}),
    integrations: z.object({
        api: z.object({graphql: endpoint, auth: endpoint}),
        requires: z.tuple([z.literal("cloudflare")]),
    }),
});

export type SchemaWidgetConfig = z.infer<typeof WidgetConfigSchema>;

export function parseConfig(input: unknown): SchemaWidgetConfig {
    return WidgetConfigSchema.parse(input);
}
