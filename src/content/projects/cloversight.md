---
title: Cloversight
summary: I launched a monitoring service that lets site owners compare page screenshots across regions and screen sizes, then review and acknowledge changes in a portal.
role: Product owner and developer
years: Recent work
stack: [Node.js, Playwright, AWS, SQS, Lambda, S3, CloudFormation]
featured: true
order: 2
links:
  - label: Visit Cloversight
    url: https://cloversight.app/
  - label: View source on GitHub
    url: https://github.com/LiamJSP/cloversight-saas-platform-monorepo
problem: A page can change in one region or at one screen size. Site owners need to see where a change appeared and what their visitors saw.
results:
  - label: Coverage
    value: Regional browser checks
  - label: Screen sizes
    value: Three per check
  - label: Review
    value: Screenshot comparisons
draftContent: false
---

## From a check to an alert

I designed, built and operate Cloversight through Red Clover. Lambda workers take browser checks from SQS and save screenshots in S3. Site owners can compare captures in the portal, see the region and screen size involved, and acknowledge the alert after review.

## Operating the service

I defined regional workers and queues in CloudFormation. CloudWatch alarms flag delayed checks and messages in the dead-letter queue. In the portal, a failed monitoring job has a different status from an outage observed at a customer’s site.

## Setting subscription limits

One credit covers a page in one region at three screen sizes. I used the cost of that check to decide how frequently a subscription could run checks and how many locations it could cover.
