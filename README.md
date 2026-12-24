# The Seong Rong Times

The source of [imseongrong.dev](https://imseongrong.dev): a portfolio and technical blog laid out as a newspaper.
It is a Jekyll site, and GitHub Pages rebuilds it on every push to `main`.

## Edit the site

Sign in to [Pages CMS](https://app.pagescms.org) with GitHub and open this repository. Every save is a commit to
`main`, and the site republishes itself a minute or so later. The forms are defined in `.pages.yml`.

| In Pages CMS | File |
| --- | --- |
| Blog posts | `_posts/*.md` |
| Lead story, motto, links and short intros | `_data/front.yml` |
| Market report, Work, Recommendations, Projects, Skills, On the record | `_data/*.yml` |
| Crossword clues | `_data/crossword.yml` |
| Site name and search description | `_config.yml` |

A post shows on the site only when **Published** is on and its date is not in the future.

This repository is public, so unpublished posts can still be read here. Do not put a phone number, an email address
or a private photo in any field. The one exception, chosen by the owner, is the resume in `assets/doc`, which is published
exactly as supplied. The contact form posts to the FormSubmit alias in `_config.yml`, which keeps the
inbox address private.

Colours and type are in `assets/css/paper.css`. Page order is in `index.html`.

## Preview locally

```bash
bundle install
bundle exec jekyll serve --unpublished
```

## Fonts

UnifrakturCook, Libre Caslon Condensed, Newsreader and Libre Franklin, all under the SIL Open Font License.
