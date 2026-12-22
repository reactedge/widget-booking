import {useCallback, useEffect, useMemo, useState} from "react";

const WINDOW_MS = 1000 * 90;

export function useHumanVerification() {
    const [token, setToken] = useState<string | null>(null);
    const [verifiedAt, setVerifiedAt] = useState<number | null>(null);

    const onToken = useCallback((newToken: string | null) => {
        setToken(newToken);
        setVerifiedAt(newToken ? Date.now() : null);
    }, []);

    const isHumanVerified = useMemo(() => {
        if (!token || !verifiedAt) return false;
        return Date.now() - verifiedAt < WINDOW_MS;
    }, [token, verifiedAt]);


    useEffect(() => {
        const onSuccess = (e: CustomEvent) => {
            onToken(e.detail.token);
        };

        const onExpired = () => {
            onToken(null);
        };

        window.addEventListener("booking:security-success", onSuccess as EventListener);
        window.addEventListener("booking:security-expired", onExpired);

        return () => {
            window.removeEventListener("booking:security-success", onSuccess as EventListener);
            window.removeEventListener("booking:security-expired", onExpired);
        };
    }, [onToken]);

    const requireVerification = () => {
        window.dispatchEvent(new CustomEvent("booking:security-required"));
    };

    const expireVerification = () => {
        onToken(null);
        window.dispatchEvent(new CustomEvent("booking:security-expired"));
    };

    return {
        token,
        onToken,
        isHumanVerified,
        requireVerification,
        expireVerification
    };
}

