import {expect, test as base, type Locator, type Page, type Route} from "@playwright/test";

const venue = {id: "venue-1", code: "studio", name: "Riverside Studio"};
const groups = [{id: "design", name: "Design"}, {id: "care", name: "Maintenance"}];
const consultation = {id: "plan", name: "Planning", description: "Plan your garden", duration: 30};
const services = [consultation, {id: "survey", name: "Survey", description: "Inspect the site", duration: 45}];
const hosts = [
    {id: "ada", name: "Ada", eventTypes: [consultation]},
    {id: "sam", name: "Sam", eventTypes: services},
];
const visitor = {id: "user-1", name: "Alex Smith", email: "alex@example.test"};
const password = "SampleOnly123";

function slot(id: string, day: string, start: string, host: number) {
    return {
        id, day, status: "open", venue, eventHost: hosts[host]!, orderItem: null,
        startTime: start + ":00.000Z",
        endTime: new Date(Date.parse(start + ":00Z") + 30 * 60000).toISOString(),
    };
}

const slots = [
    slot("a", "monday", "2026-01-12T10:00", 0),
    slot("b", "monday", "2026-01-12T14:00", 1),
    slot("c", "wednesday", "2026-01-14T11:00", 0),
    slot("d", "tuesday", "2026-01-20T09:00", 1),
];

type Filter = {
    id?: {in: string[]};
    eventHost: {id: {in: string[]}};
    startTime: {gte: string};
    endTime: {lte: string};
};

function matchingEvents(where: Filter) {
    if (where.id) return slots.filter(event => where.id?.in.includes(event.id));
    return slots.filter(event => event.startTime >= where.startTime.gte &&
        event.endTime <= where.endTime.lte && where.eventHost.id.in.includes(event.eventHost.id));
}

class BookingService {
    calls = new Map<string, unknown>();
    searches: Filter[] = [];
    bookings: unknown[] = [];
    verified = "";
    signedIn = false;
    inCart = false;
    fail = "";
    pending = Promise.resolve();
    presentersFirst = false;
    private releaseHosts!: () => void;
    private categoriesLoaded = Promise.resolve();

    async venueData(route: Route, operation: string) {
        const page = route.request().frame().page();
        if (operation === "Venues") {
            this.categoriesLoaded = new Promise<void>(resolve => { this.releaseHosts = resolve; });
            return route.fulfill({json: {data: {venues: [venue]}}});
        }
        if (operation === "Query") {
            if (!this.presentersFirst) await this.categoriesLoaded;
            return route.fulfill({json: {data: {eventHosts: hosts}}});
        }
        if (this.presentersFirst) {
            await page.getByText("Select a category that matches your appointment").waitFor();
        }
        await route.fulfill({json: {data: {venueEventTypeGroups: groups}}});
        await page.evaluate(() => new Promise<void>(resolve =>
            requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
        this.releaseHosts();
    }

    private async addToCart(route: Route, variables: unknown) {
        this.bookings.push(variables);
        await this.pending;
        return route.fulfill({json: {data: {addToCart: "cart-1"}}});
    }

    private events(route: Route, where: Filter) {
        if (!where.id) this.searches.push(where);
        return route.fulfill({json: {data: {events: matchingEvents(where)}}});
    }

    async respond(route: Route) {
        const {query, variables} = route.request().postDataJSON();
        const operation = /(?:query|mutation)\s+(\w+)/.exec(query)?.[1] ?? "";
        this.calls.set(operation, variables);
        if (["Venues", "VenueEventTypeGroups", "Query"].includes(operation)) {
            return this.venueData(route, operation);
        }
        if (operation === this.fail) return route.fulfill({status: 503});
        if (operation === "Events") return this.events(route, variables.where);
        if (operation === "AddToCart") return this.addToCart(route, variables);
        const responses: Record<string, object> = {
            EventTypes: {eventTypes: variables.where?.group?.id.equals === "design" ? services :
                [{id: "trim", name: "Pruning", duration: 30}]},
            EventType: {eventType: services.find(type => type.id === variables.where?.id)},
            CalculateEventDuration: {calculateEventDuration: slots.find(event => event.id === variables.eventId)?.endTime},
            CheckUser: {users: []},
            RegisterUser: {createUser: {id: visitor.id}},
        };
        return route.fulfill({json: {data: responses[operation]}});
    }

    async install(page: Page) {
        await page.route("**/default.json", route => route.fulfill({json: {
            data: {venue: venue.code},
            integration: {requires: ["api", "cloudflare"]},
        }}));
        await page.route("**/reactedge-runtime.json", route => route.fulfill({json: {
            integrations: {
                api: {graphql: "/test/graphql", auth: "/test"},
                cloudflare: {siteKey: "1x00000000000000000000AA"},
            },
        }}));
        await page.route("**/graphql", route => this.respond(route));
        await page.route("**/auth/refresh-session", route => {
            const cartItems = this.inCart ? [{id: "line", quantity: 1, event: slots[0]}] : [];
            const user = this.signedIn ? {...visitor, cartItems} : null;
            return route.fulfill({json: {user}});
        });
        await page.route("**/auth/login", route => {
            this.signedIn = route.request().postDataJSON().email === visitor.email;
            return route.fulfill({status: this.signedIn ? 200 : 401, json: {}});
        });
        await page.route("**/security/verify-human", route => {
            this.verified = route.request().postDataJSON().token;
            return route.fulfill({json: {success: true}});
        });
        await page.route("https://challenges.cloudflare.com/**", route => route.fulfill({
            contentType: "application/javascript",
            body: `window.turnstile = {
                render(element, options) {
                    element.dataset.key = options.sitekey;
                    options.callback("test-verification");
                    return "test-widget";
                },
                remove() {}
            };`,
        }));
    }
}

const test = base.extend<{session: "guest" | "member" | "cart"}>({
    session: ["guest", {option: true}],
});
test.use({timezoneId: "UTC", locale: "en-GB"});

let service: BookingService;
let widget: Locator;
let drawer: Locator;
let book: Locator;
let cards: Locator;

function button(name: string | RegExp) {
    return widget.getByRole("button", {name, exact: true});
}

test.beforeEach(async ({page, session}) => {
    service = new BookingService();
    service.signedIn = session !== "guest";
    service.inCart = session === "cart";
    await service.install(page);
    await page.clock.setFixedTime(new Date("2026-01-05T09:00:00Z"));
    await page.goto("/?reactedge_debug=eager");
    widget = page.locator("booking-widget").first();
    await expect(widget).toBeAttached();
    await expect(button("Design")).toBeVisible({timeout: 4000});
    cards = widget.locator(".event-card");
    drawer = widget.locator(".booking-drawer");
    book = drawer.getByRole("button", {name: /^Book(ing)? appointment/});
});

async function chooseService() {
    await button("Design").click();
    await button(/^Planning/).click();
}

async function search(week = "Next week") {
    await chooseService();
    await button(week).click();
}

async function selectAppointment() {
    await search();
    await cards.filter({hasText: "10:00"}).getByRole("button", {name: "View details"}).click();
    await drawer.getByText("Ada", {exact: true}).click();
    await expect(book).toBeEnabled();
}

test("Load the appointment categories, services and presenters associated with the configured venue.", async ({page}) => {
    expect(service.calls.get("Venues")).toMatchObject({where: {code: {equals: venue.code}}});
    expect(service.calls.get("VenueEventTypeGroups")).toEqual({venueId: venue.id});
    expect(service.calls.get("Query")).toMatchObject({where: {venue: {id: {equals: venue.id}}}});
    await button("Design").click();
    await expect(button(/^Survey/)).toBeVisible();
    expect(service.calls.get("EventTypes")).toMatchObject({where: {group: {id: {equals: "design"}}}});
    await test.step("Presenters arrive before categories", async () => {
        service.presentersFirst = true;
        await page.evaluate(() => localStorage.removeItem("visitIntent"));
        await page.reload();
        await expect(button("Design")).toBeVisible();
        await expect(button("Maintenance")).toBeVisible();
    });
});

test("Activate Cloudflare Turnstile verification when enabled.", async ({page}) => {
    await expect(page.locator("#booking-turnstile")).toHaveAttribute("data-key", "1x00000000000000000000AA");
    await expect.poll(() => service.verified).toBe("test-verification");
});

test("Allow visitors to select an appointment category.", async () => {
    await button("Maintenance").click();
    await expect(button(/^Pruning/)).toBeVisible();
    await expect(button(/^Planning/)).toHaveCount(0);
});

test("Allow visitors to select an appointment type associated with their chosen category.", async () => {
    await button("Design").click();
    await expect(button(/^Survey/)).toBeVisible();
    await expect(button(/^Pruning/)).toHaveCount(0);
    await button(/^Planning/).click();
    await expect(widget.getByRole("group", {name: "Preferred week"})).toBeVisible();
    await button("Next week").click();
    await expect(widget.getByRole("heading", {name: "Planning"})).toBeVisible();
    expect(service.calls.get("EventType")).toMatchObject({where: {id: consultation.id}});
});

test("Allow visitors to select the week in which they wish to book an appointment.", async () => {
    await search("in 2 weeks");
    await expect(cards).toHaveCount(1);
    expect(service.searches.at(-1)).toMatchObject({
        startTime: {gte: expect.stringMatching(/^2026-01-19/)},
        endTime: {lte: expect.stringMatching(/^2026-01-25/)},
    });
});

test("Allow visitors to select a preferred presenter or any available presenter when multiple presenters are available.", async () => {
    await search();
    await expect(cards).toHaveCount(3);
    await button("Edit Presenter").click();
    await button("Ada").click();
    await expect(cards).toHaveCount(2);
    await expect(cards.locator(".event-host-label")).toHaveText(["Ada", "Ada"]);
    await button("Edit Presenter").click();
    await expect(button(/any/i)).toBeVisible();
    await button(/any/i).click();
    await expect(cards).toHaveCount(3);
});

test("Display the selected appointment type, description and corresponding week dates.", async () => {
    await search();
    const context = widget.locator(".booking-context");
    await expect(context.getByRole("heading")).toHaveText("Planning");
    await expect(context).toContainText(consultation.description);
    await expect(context).toContainText("12 Jan – 18 Jan");
});

test("Display appointments matching the visitor's selections, grouped by day.", async () => {
    await search();
    await expect(cards).toHaveCount(3);
    const monday = widget.locator(".week-event-day").filter({hasText: "Monday"});
    const wednesday = widget.locator(".week-event-day").filter({hasText: "Wednesday"});
    await expect(monday.locator(".event-card__time")).toHaveText(["10:00", "14:00"]);
    await expect(wednesday.locator(".event-card__time")).toHaveText(["11:00"]);
    expect(service.searches.at(-1)).toMatchObject({venue: {id: {equals: venue.id}}, status: {equals: "open"}});
});

test("Display the appointment time and associated presenter for each available appointment.", async () => {
    await search();
    await expect(cards.locator(".event-card__time")).toHaveText(["10:00", "14:00", "11:00"]);
    await expect(cards.locator(".event-host-label")).toHaveText(["Ada", "Sam", "Ada"]);
});

test("Allow visitors to change their search preferences and refresh the matching appointments.", async () => {
    await search();
    await expect(cards).toHaveCount(3);
    await button("Edit Week").click();
    await button("in 2 weeks").click();
    await expect(cards).toHaveCount(1);
    await expect(cards.locator(".event-card__time")).toHaveText("09:00");
    await expect(cards.locator(".event-host-label")).toHaveText("Sam");
    await button("Edit Week").click();
    await button("Next week").click();
    await expect(cards).toHaveCount(3);
    await button("Edit Event type").click();
    await button("Survey").click();
    await expect(widget.getByRole("heading", {name: "Survey"})).toBeVisible();
    // Only Sam offers surveys, so Ada's planning slots must disappear.
    await expect(cards.locator(".event-host-label")).toHaveText(["Sam"]);
});

test("Inform visitors when no appointments match their selections.", async () => {
    await search("in 3 weeks");
    await expect(widget.getByText("Not event found this week")).toBeVisible();
    await expect(cards).toHaveCount(0);
});

test("Allow visitors to select an appointment and review its booking details.", async () => {
    await selectAppointment();
    await expect(drawer.getByRole("heading", {name: "Set your appointment"})).toBeVisible();
    await expect(drawer).toContainText("Planning");
    await expect(drawer).toContainText("Monday 12 Jan 2026 at 10:00");
    await expect(drawer.getByRole("radio", {name: "Ada"})).toBeChecked();
    await expect(drawer).toContainText("10:30");
});

test("Allow visitors to sign in or register when authentication is required to proceed.", async () => {
    await selectAppointment();
    await book.click();
    await expect(drawer.getByText("Sign in to confirm your appointment")).toBeVisible();
    expect(service.bookings).toHaveLength(0);
    await button("Sign up").click();
    await drawer.getByLabel("Name", {exact: true}).fill(visitor.name);
    await drawer.getByLabel("Email").fill(visitor.email);
    await drawer.getByLabel("Password", {exact: true}).fill(password);
    await drawer.getByLabel("Confirm Password").fill(password);
    await button("Sign Up").click();
    await expect(book).toBeVisible();
    expect(service.calls.get("RegisterUser")).toMatchObject({
        data: {email: visitor.email, venue: {connect: {id: venue.id}}},
    });
    await book.click();
    await drawer.getByLabel("Email").fill(visitor.email);
    await drawer.getByLabel("Password").fill(password);
    await button("Sign in & continue").click();
    await expect(drawer.getByText("You are signed in as Alex Smith")).toBeVisible();
    await expect(book).toBeEnabled();
});

test.describe("Authenticated booking", () => {
    test.use({session: "member"});

    test("Allow authenticated visitors to request that their selected appointment be added to their booking cart.", async () => {
        await selectAppointment();
        await book.click();
        await expect.poll(() => service.bookings).toEqual([
            expect.objectContaining({eventId: "a", eventTypeId: consultation.id, userId: visitor.id}),
        ]);
        await expect.poll(() => service.searches.length).toBeGreaterThan(1);
    });

    test("Disable the booking button while a booking request is being processed.", async () => {
        await selectAppointment();
        let complete!: () => void;
        service.pending = new Promise<void>(resolve => { complete = resolve; });
        try {
            await book.click();
            await expect.poll(() => service.bookings.length).toBe(1);
            await expect(book).toBeDisabled();
        } finally {
            complete();
        }
        await expect.poll(() => service.searches.length).toBeGreaterThan(1);
    });

    test("Inform visitors when appointment retrieval or booking submission fails.", async ({page}) => {
        service.fail = "Events";
        await search();
        await expect(widget.locator(".booking-header")).toContainText(/\berror\b/i, {useInnerText: true});
        service.fail = "AddToCart";
        await page.reload();
        await cards.filter({hasText: "10:00"}).getByRole("button", {name: "View details"}).click();
        await drawer.getByText("Ada", {exact: true}).click();
        await book.click();
        await expect(drawer).toContainText(/\berror\b/i, {useInnerText: true});
    });
});

test.describe("Existing cart", () => {
    test.use({session: "cart"});

    test("Indicate when the selected appointment is already in the visitor's booking cart.", async () => {
        await search();
        const appointment = cards.filter({hasText: "10:00"});
        await expect(appointment.getByText("In cart")).toBeVisible();
        await expect(appointment.getByRole("button", {name: "View details"})).toHaveCount(0);
        await expect(button("View details")).toHaveCount(2);
    });
});
