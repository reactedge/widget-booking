import type {AuthenticatedUser} from "../../types/domain/user.type.ts";

export interface UserInfoState {
    user?: AuthenticatedUser | undefined;
    loading: boolean;
    error?: Error | null | undefined;
}

export interface UserState {
    user?: AuthenticatedUser | undefined;
    loading: boolean;
    error?: Error | null | undefined;
    refreshUser: () => Promise<void>;
    config: UserConfig
}

export interface UserConfig {
    auth: string;
}