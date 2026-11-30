---
title: Dealership website launch recovery
summary: I traced a retired site that kept reappearing after launch to a stale service worker. The dealership confirmed recovery on all known affected machines within days.
role: Technical consultant
years: Recent work
stack: [JavaScript, Service workers, Browser developer tools]
featured: true
order: 4
problem: DNS had updated, yet some returning visitors still saw a broken version of the old dealership website.
results:
  - label: Scope
    value: Returning visitors
  - label: Cause
    value: Stale service worker
  - label: Confirmation
    value: Within days
draftContent: false
---

## Preserving the symptom

A fresh visit could miss the problem altogether. I worked with the dealership’s IT team to capture an affected workstation with its browser state intact. That gave me a copy on which I could reproduce what returning visitors saw.

## Recovery

In the browser’s developer tools, I traced the retired pages to a service worker from the previous site. I wrote a removal script and handed it to the dealership’s developers. Within days, the client confirmed that all the machines it knew were affected were loading the new site.
