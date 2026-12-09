---
title: How I redesigned my portfolio in 2026
description: "The yearly tradition continues"
date: 2026-12-09
---

In November 2026 I redesigned this site. The old one worked, but it could have belonged to anyone: a profile header, a list of links and a timeline. I wanted something that felt like mine, and that I could keep adding to without it falling apart.

## What I wanted

- **Recognizable.** You should be able to tell it's my site from a screenshot.
- **Accessible.** If someone can't use it, it hasn't done its job.
- **Lasting.** Plain structure first, effects second.
- **Alive.** A place for what I'm doing now, not only what I did years ago.

## A grid made of hairlines

The whole site is one column held between two vertical rails. Sections, rows and tiles are separated by 1px lines, with small crosses where some of them meet, like registration marks on a print proof.

```css
.site {
  width: min(70rem, 100% - 2rem);
  margin-inline: auto;
  border-inline: 1px solid var(--line);
}
```

It didn't work on the first try. Section edges used the same line as the grids inside them, so the page read as one big grid. The fix was a 1rem strip of diagonal lines at the top of every section:

```css
.rail::before {
  content: '';
  height: 1rem;
  background: repeating-linear-gradient(
    55deg,
    color-mix(in oklab, var(--ink) 14%, transparent) 0 1px,
    transparent 1px 4px
  );
}
```

### One typeface, two themes

Text is [Geist](https://vercel.com/font), with Geist Mono for dates and labels. Colors are declared once with `light-dark()`, so light and dark mode share one set of variables:

```css
:root {
  --paper: light-dark(#fafafa, #0c0c0d);
  --ink: light-dark(#0b0b0b, #f1f1ee);
  --line: light-dark(#e4e4e2, #242427);
}
```

## The foil

The black and white base needed one thing that wasn't so serious. On the [About page](/about) there is now an all-access ticket hanging from a lanyard, with holographic foil and a slight 3D tilt. Its colors carry over to the map on [Places](/places) and the music pieces in the header.

I also tried it on the home page, as five colors in evenly spaced bands. It read as a pride flag, which wasn't what I was going for, so the hero now only goes from violet to cyan.

## Things that move

- **Header island:** shows what I'm listening to, from Last.fm.
- **Journey:** a line that fills as you scroll through the years.
- **Map:** lights travel from home to every place I've written about.
- **Open source:** star counts, fetched live from GitHub.
- **Command palette:** jump anywhere from the keyboard.

## Under the hood

I moved from a Nuxt 4 app to a Nuxt 5 nightly with [ViteHub](https://vitehub.dev), deployed as a Cloudflare Worker. Every page is prerendered, and the Worker only handles the small amount that has to be live.

Writing is just Markdown files in the repository. I can edit them locally or from a CMS in the browser, where drafts are commits and publishing is a commit to `main`.

Living on a nightly has a price. At one point every `@font-face` pointed at the wrong file, and my body text rendered in Geist Mono. I now check that after every upgrade.

## What I learned

1. Pick a few rules and apply them everywhere.
2. Keep the structure quiet enough that one loud thing can stand out.
3. Ship it, look at it for a few days, then fix what bothers you.

---

The site is not finished, and I don't think it should be. If something is broken or hard to use, [tell me](/about).

Check before publishing: the facts about the build come from your commits and code. The motivations ("could have belonged to anyone", "Alive") and the "What I learned" list are my own wording, so change anything you wouldn't say.

Syntax: I stuck to standard Markdown. The site doesn't enable Comark's components plugin, and :br came out as plain text when I parsed a draft. Tables parse, but the site has no styles for them, so I used a list. Code highlighting works for HTML, CSS and JavaScript only.
