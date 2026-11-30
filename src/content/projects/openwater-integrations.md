---
title: OpenWater systems onboarding
summary: I connected client sign-in and member data to OpenWater and adapted a dashboard so administrators could maintain their integration after launch.
role: Associate Integrations Consultant
years: 2023–2025
stack: [SAML, REST APIs, "C#", ".NET 8"]
featured: true
order: 3
problem: Clients needed to use their own identity providers and bring current records from external systems into OpenWater.
results:
  - label: Identity
    value: SAML single sign-on
  - label: Data
    value: Client-specific caching
  - label: Handoff
    value: Self-service exports
draftContent: false
---

## Connecting client systems

After initial platform onboarding, I worked with each client’s technical team on sign-in and data feeds. I configured SAML so people could sign in with their existing accounts and connected APIs to bring records such as association memberships into OpenWater.

## Giving administrators control

Clients had different requirements for how long their records could stay cached. I adapted C#/.NET 8 reference integrations to match those rules. For one integration, I tailored an existing dashboard template so client staff could clear cached data or export a report without opening a support ticket.

## Working in the integration editor

Editors sometimes needed to copy fields from a large integration form to a new one. I built a browser extension that used accessibility APIs to perform those actions through the editor’s existing controls.
