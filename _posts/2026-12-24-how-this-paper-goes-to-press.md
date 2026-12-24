---
title: How this paper goes to press
description: >-
  This site is a newspaper made of Markdown, a few YAML files and no build
  pipeline of its own.
date: 2026-12-24
published: false
tags:
  - jekyll
  - css
  - github pages
---
The site you are reading replaces a single 1,200-line HTML page. Every change to that page, even a new job title, meant finding the right `div` in the right nest of `div`s. This version keeps the words in one place and the layout in another.

## Words in data, layout in templates

The front page is one Jekyll template. The jobs, skills, awards and figures it prints live in small YAML files, so adding an award is one line:

```yaml
awards:
  - { what: "Champion", where: "APU Battle of Hackers", when: "2019" }
```

For everyday edits there is no need to open those files. [Pages CMS](https://pagescms.org/) reads one configuration file in the repository, turns the data into forms, and commits each save to GitHub.

Blog posts are Markdown files in a `_posts` folder. GitHub Pages runs Jekyll itself when it sees a push, so the site needs no Node toolchain and no generated CSS checked in. The old site needed Tailwind, jQuery and several other libraries. This one loads nothing from another domain.

## Setting a newspaper in CSS grid

A newspaper page is a grid with rules between the columns. CSS Grid gives you the columns but has no property for a line down the middle of a gap, so each column after the first draws its own:

```css
.work > * + *::before {
  content: "";
  position: absolute;
  inset: 0 auto 0 calc(var(--gap) * -1);
  border-left: 1px solid var(--hair);
}
```

The offset is half the gap, so the rule sits exactly between two stories. On a phone the columns stack and the same rule turns into a line above each story.

The photographs are plain greyscale JPEGs. `mix-blend-mode: multiply` lets the paper colour show through their highlights, which is roughly what happens when black ink lands on newsprint. The night edition switches the blending off, because multiplying onto a dark page would make the photos vanish.

## The crossword

The crossword on the front page is another YAML file: ten words with a position, a direction and a clue each. A short script tried 4,000 random layouts and kept the most compact one that fitted every word. In the browser, about 150 lines of plain JavaScript draw the grid and handle typing, arrow keys and checking.

## A contact form with no address

A static site has no server to receive a form. This one posts to FormSubmit, using an alias instead of an email address, so the page never contains an address for a scraper to collect.
