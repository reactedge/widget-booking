import {useActivityContext} from "../activity/Context/useActivityContext.ts";
import {BookingSystemWrapper} from "../components/BookingSystemWrapper.tsx";
import {SystemStateProvider} from "../state/System/SystemStateProvider.tsx";
import {UserStateProvider} from "../state/User/UserStateProvider.tsx";
import {readWidgetConfig} from "./config/Config.ts";

type Props = {contract: unknown; runtime: unknown};

export default function WidgetWrapper({contract, runtime}: Props) {
    const activity = useActivityContext();
    const {data, integrations} = readWidgetConfig(contract, runtime, activity);

    return (
        <SystemStateProvider config={integrations}>
            <UserStateProvider config={integrations.api}>
                <BookingSystemWrapper venueId={data.venue} />
            </UserStateProvider>
        </SystemStateProvider>
    );
}
