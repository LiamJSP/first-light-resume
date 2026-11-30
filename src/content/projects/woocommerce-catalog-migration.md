---
title: WooCommerce catalog migration
summary: I moved thousands of entries from a live WordPress catalog into WooCommerce so staff could maintain them in the standard product editor.
role: Full-stack developer
years: Recent work
stack: [WordPress, WooCommerce, PHP, Python]
featured: true
order: 1
problem: The catalog served visitors worldwide. The transfer had to leave bandwidth for them, and the new product pages needed to preserve the original text and images.
results:
  - label: Volume
    value: Thousands of entries
  - label: Editing
    value: Standard product editor
  - label: Validation
    value: Python and manual review
draftContent: false
---

## Choosing the editor

The original site kept its catalog in a custom WordPress post type. Through Red Clover, I designed the new site around WooCommerce’s product editor. After the move, staff could use that editor to maintain the catalog themselves.

## Moving a live catalog

I wrote a PHP plugin to transfer records between the two sites. I limited the rate of transfer because the original catalog still had to serve its visitors during the migration.

## Checking what visitors would see

The old and new templates displayed the same material in different layouts. At the client’s request, I wrote a separate Python utility to map the corresponding parts of each page and compare their text and images. It flagged uncertain matches so I could review them by hand.
