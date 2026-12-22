import {WeekPreference} from "./WeekPreference.tsx";
import {EventTypeGroupPreference} from "./EventTypeGroupPreference.tsx";
import {EventTypePreference} from "./EventTypePreference.tsx";
import {useVisitIntentState} from "../state/Intent/useVisitIntentState.ts";
import {useConfigState} from "../state/Config/useConfigState.ts";
import {getVisitIntentStep} from "../domain/intent/getVisitIntentStep.ts";
import type {Venue} from "../types/domain/types.ts";
import {HostPreference} from "./HostPreference.tsx";
import {activity} from "../activity";

export function InitFilter() {
    const { config } = useConfigState();
    const { setWeekIntent, setEventTypeGroup, setEventType, setEventHost, visitIntent } = useVisitIntentState()

    const visitIntentStep = getVisitIntentStep(visitIntent)
    const venue = config?.venue as Venue

    activity('init-filter', 'Init Filter',{visitIntentStep});

    return (
        <div className="booking-init">
            <h2 className="booking-title">
                Let&apos;s make this booking easy
            </h2>

            {visitIntentStep === 'Host' && (
                <div className="booking-row">
                    <h3>
                        {`Who do you want to meet at ${venue?.name}`}
                    </h3>
                    <HostPreference
                        onSelect={(host) => {
                            setEventHost(host)
                        }}
                    />
                </div>
            )}

            {visitIntentStep === 'Week' && (
                <div className="booking-row">
                  <h3>
                    {`When do you need your visit at ${venue?.name}`}
                  </h3>
                    <WeekPreference
                        onSelect={(week) => {
                            setWeekIntent(week)
                        }}
                    />
                </div>
            )}

            {visitIntentStep === 'EventTypeGroup' && (
                <div className="booking-row">
                  <h3>
                    Select a category that matches your appointment
                  </h3>
                    <EventTypeGroupPreference
                        onSelect={(group) => {
                            setEventTypeGroup(group)
                        }}
                    />
                </div>
            )}

            {visitIntentStep === 'EventType' && (
                <div className="booking-row">
                  <h3>
                    What type of visit do you need?
                  </h3>
                    <EventTypePreference
                        onSelect={(eventType) => {
                            setEventType(eventType)
                        }}
                    />
                </div>
            )}
        </div>
    )
}
