import type {Venue} from "../types/domain/types.ts";

const translations: Record<string, Record<string, string>> = {
    "date-mate": {
        "What eventType type do you need?": "What date type do you fancy?",
        "appointment": "date",
        "EventType": "Date style",
        "EventHost": "Date Host",
        "Not a working day": "No availability"
    },
    "rachelle-hairdressing": {
        "What eventType type do you need?": "What haircut type do you fancy?",
        "EventType": "Haircut style",
        "EventHost": "Hairdresser",
        "Not a working day": "No availability"
    },
    "paddington-hairdressing": {
        "What eventType type do you need?": "What haircut type do you fancy?",
        "EventType": "Haircut style",
        "EventHost": "Hairdresser",
        "Not a working day": "No availability"
    },
    "poole-rugby": {
        "What eventType type do you need?": "What event type do you fancy?",
        "EventType": "Event Type",
        "EventHost": "Trainer",
        "Not a working day": "No event",
        "Book": "Call team"
    },
    "digital-rise-dorset": {
        "What eventType type do you need?": "How do you want to meet?",
        "EventType": "Meeting Type",
        "eventType": "Appointment",
        "EventHost": "Appointment Host",
        "Not a working day": "No availability",
        "In Cart!": "Invite Sent"
    },
    "southern-solar": {
        "Appointment type": "What can we help you with?",
        "Event type": "Choose your appointment",
        "Presenter": "Your solar specialist"
    },
    "green-edge": {
        "Appointment type": "What type of care does your garden needs?",
        "Event type": "Choose your appointment",
        "Presenter": "Your gardener specialist"
    },
    "stocking-filler": {
        "Appointment": "Treat",
        "Week": "Minute"
    },
    "qichen-restaurant": {
        "Let's set your appointment details": "Let's organise your party",
        "Appointment": "Party",
        "What eventType type do you need?": "What haircut type do you fancy?",
        "EventType": "Number of guests",
        "EventHost": "Waiter / Waitress",
        "Not a working day": "No availability"
    }
};

export function tr(text: string, venue: Venue | undefined) {
    const labels = venue && translations[venue.code];
    return labels && Object.hasOwn(labels, text) ? labels[text] ?? text : text;
}
