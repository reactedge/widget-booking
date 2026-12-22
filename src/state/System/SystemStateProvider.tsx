import {type ReactNode, useMemo} from "react";
import {LocalSystemStateContext} from "./SystemState.tsx";
import {createGraphqlClient} from "../../lib/graphql.ts";
import type {WidgetConfig} from "../../bootstrap/config/Config.ts";

interface SystemStateProviderProps {
    children: ReactNode;
    config: WidgetConfig["integrations"];
}

export function SystemStateProvider({children, config}: SystemStateProviderProps) {
    const {api, cloudflare} = config;
    const graphqlClient = useMemo(() => createGraphqlClient(api.graphql), [api.graphql]);

    return (
        <LocalSystemStateContext.Provider
            value={{
                cloudflareKey: cloudflare.siteKey,
                graphqlClient,
                isTurnstileEnabled: () => Boolean(cloudflare.siteKey),
            }}
        >
            {children}
        </LocalSystemStateContext.Provider>
    );
}
