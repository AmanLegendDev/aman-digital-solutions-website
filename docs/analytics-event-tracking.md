# Website analytics event tracking

ADS emits consent-aware custom events to Google Tag Manager's dataLayer only after a visitor's optional consent has been saved and verified in browser storage.

## Events

- **page_view**: public-page views, including client-side route changes.
- **service_view**, **project_view**, **blog_view**: detail-page views with a content slug.
- **start_project_click**: clicks to the Start a Project flow.
- **project_request_submitted**: successfully accepted project requests.
- **service_card_click**: clicks to an individual service page.
- **phone_click**, **whatsapp_click**, **email_click**: clicks on contact links, not completed calls/messages/emails.
- **ami_open**, **ami_close**, **ami_message_sent**, **ami_action_click**: AMI interactions. Message text is never sent.
- **contact_enquiry_submitted**: successfully stored contact enquiries.
- **navigation_click**, **outbound_click**, **file_download**: navigation and outbound actions.
- **scroll_depth**: 25%, 50%, 75% and 90% page-depth milestones.

## Google Tag Manager / GA4 setup

The application pushes objects with an event key and allow-listed parameters to dataLayer. In GTM:

1. Confirm the Google tag for the configured GA4 Measurement ID is present and published.
2. Configure the Google tag not to send an automatic page view (send_page_view: false) if using the application's explicit page_view event, to avoid duplicate page views.
3. Configure each GA4 and advertising tag with the appropriate GTM consent requirements. Analytics tags must require analytics consent; advertising tags must require advertising consent. Do not rely only on the fact that the container was loaded.
4. Create a Custom Event trigger that matches the events above (or use one trigger per event).
5. Create a GA4 Event tag using the built-in {{Event}} variable as the event name and pass only the required allow-listed data-layer variables as event parameters.
6. Preview the container, test analytics-only, advertising-only, both accepted, both rejected and consent revocation. Verify the events in GTM Preview / GA4 DebugView before publishing.

The code alone cannot configure or publish the GTM container. The GA4 Event tags and triggers must exist in GTM for the events to appear in GA4 reports. GTM consent checks must be configured on the individual tags.

## Privacy and scope

The browser storage value is the source of truth. Consent-change events are notifications only; analytics consumers re-read and validate saved preferences. If storage is blocked or preferences cannot be verified, optional tracking remains disabled.

The code sends only allow-listed event dimensions. It does not send arbitrary link text, AMI message content, names, email addresses, phone numbers, project descriptions, budget answers or other submitted form values. Admin, login and the Google Reviews Lab paths are excluded from page-view and scroll tracking.

Calls, WhatsApp conversations and email delivery are not observable from a click event; those events mean only that the corresponding link was pressed. Meta Pixel is controlled by advertising consent, independently of analytics consent.

## First-party MongoDB analytics

In addition to the GTM dataLayer, consented events are posted to `/api/analytics/events`. The browser creates a random visitor ID in localStorage and a session ID in sessionStorage only after validated analytics consent. A session expires after 30 minutes of inactivity. When analytics consent is absent or revoked, the browser-side IDs are cleared and no further first-party events are sent.

The ingestion endpoint:
- accepts same-origin JSON only, with an 8 KB body limit and a best-effort per-instance rate limit;
- validates event names, UUID identifiers, event-specific property allowlists and URL-free page paths;
- strips query strings and fragments from page paths and referrers;
- stores no IP address, full user-agent, form values, message text, names, email addresses or phone numbers;
- uses the server receipt time and MongoDB TTL index to remove event documents after 180 days.

The protected `/api/admin/analytics` endpoint aggregates consented events for up to 90 days. The admin dashboard is available at `/admin/analytics` and shows unique visitors, page views, sessions, enquiry events, daily page views, top pages, event counts and UTM sources.

The in-memory rate limiter is only a best-effort control on serverless infrastructure. Before public launch, configure a Vercel Firewall rate-limit rule for `/api/analytics/events`. The first-party dashboard remains separate from CRM/contact records. Conversion counts represent successful events received by the analytics endpoint; they are not deduplicated by form submission ID.
