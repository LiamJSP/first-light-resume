---
title: Monitoring pages across regions
description: How I distinguish a failed Cloversight check from an outage at the monitored site.
publishDate: 2026-09-30
updatedDate: 2026-11-27
readTime: 1 min
topic: Web applications
featured: true
draftContent: false
---

## What the browser saw

A screenshot gives a site owner something concrete to investigate. Cloversight captures a page at three screen sizes in a selected region, so an owner can narrow a change down to the visitors who might have seen it.

## When the check itself fails

A browser check can fail inside the monitoring service. I gave that outcome its own status in the portal so customers can distinguish it from an outage observed at their site. On the operations side, CloudWatch alarms tell me about delayed checks and messages in the dead-letter queue.

[Cloversight project and source code](/work/cloversight/).
