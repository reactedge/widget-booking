import {z} from "zod";

const endpoint = z.string().trim().pipe(z.union([
    z.url({protocol: /^https?$/}),
    z.string().regex(/^\/(?![/\\])[^\s\\]*$/),
]));

export const SchemaRuntimeConfig = z.object({
    integrations: z.object({
        api: z.object({graphql: endpoint, auth: endpoint}),
        cloudflare: z.object({siteKey: z.string().trim().min(1)}),
    }),
});

export type SchemaRuntimeConfig = z.infer<typeof SchemaRuntimeConfig>;

export function parseRuntimeConfig(input: unknown): SchemaRuntimeConfig {
    return SchemaRuntimeConfig.parse(input);
}
