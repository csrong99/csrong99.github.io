# The Seong Rong Times

The source of [imseongrong.dev](https://imseongrong.dev): a portfolio and technical blog laid out as a newspaper.
It is a Jekyll site, and GitHub Pages rebuilds it on every push to `main`.

## Write a blog post

Add a Markdown file to `_posts`, named `YYYY-MM-DD-some-title.md`:

```markdown
---
title: The headline
description: One sentence that appears under the headline and in link previews.
tags: [java, concurrency]
---

The first paragraph.
```

Push it to `main` and it appears on the blog page, the front page and the RSS feed.
Files in `_drafts` are not published, but anyone can read them in this repository.
To publish one, move it to `_posts` and put the date in front of its name.

## Change the rest

| What | Where |
| --- | --- |
| Jobs, projects, skills, awards, figures | `_data/*.yml` |
| Lead story and page order | `index.html` |
| Crossword words and clues | `_data/crossword.yml` |
| Colours and type | `assets/css/paper.css` |

Do not add a phone number or an email address anywhere: this repository is public.
The contact form posts to the FormSubmit alias in `_config.yml`, which keeps the inbox address private.

## Preview locally

```bash
bundle install
bundle exec jekyll serve --drafts
```

## Fonts

UnifrakturCook, Libre Caslon Condensed, Newsreader and Libre Franklin, all under the SIL Open Font License.
