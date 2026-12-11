## Inspiration

Buying a gift for someone you like is a small optimisation problem with no data: what they are into, what they already own, what you can afford, and how much you are willing to be ridiculous. Asking one AI for "gift ideas for my sister who likes music" gets you a list of things that are the same for everyone.

So we built the version we actually wanted: three elves with different priorities arguing over a real catalogue, and Santa making a final call he has to justify in numbers.

**Team:** 한지유 (Jiyu Han) — working solo.

## What it does

Santa's Workshop Gift Finder takes a brief — who the gift is for, up to five interests (or free text like "plays guitar badly, loves her cat"), and a budget from $10 to $200 — and returns a small council:

* **Pip, the Practical Elf** argues for durability and use in a normal week. "It costs 95% of the budget and it gets used most days."
* **Maren, the Sentimental Elf** argues for fit and memory. "That is a memory with a receipt."
* **Ziggy, the Chaotic Elf** argues for delight, and is suspicious of anything sensible. "It is 12% ridiculous and that is the correct amount."
* Each elf names a *different* gift with its real price, jabs at the other elves' choices, and then **Santa** picks one, explains the price as a share of the budget, says which of the recipient's interests it speaks to — or admits it is a wildcard — and names a sensible runner-up.

You can ask the elves again for a different argument, save a pick per person to a gift list that lives in the browser, or copy the whole shortlist.

## How we built it

Vanilla HTML, CSS and JavaScript. No framework, no build step, no backend, no API key.

* `js/catalog.js` — a shelf of 80 gifts, each with a price, tags and four trait scores (practical, sentimental, fun, unique). The elves can only argue with numbers that exist.
* `js/elves.js` — the brief parser (interests → tags, free text → a small synonym map), three weighted utility functions, a diversity rule (an elf cannot champion an item another elf already claimed), Santa's final scoring, and the text generation for the debate.
* `js/app.js` — the interface: chips, budget slider, elf cards, verdict, shortlist, saved list in localStorage.
* Deterministic: the same brief and re-roll number always produce the same council, which makes the behaviour testable.

## Challenges

* **Making them disagree.** Our first build had all three elves pick the same item. Adding the "claimed items are off the table" rule, and shifting Pip's weights much further toward practicality, produced genuine arguments.
* **Not making things up.** The bake off between "novelty socks" and "a mixtape" was decided by scores, but the first version of Santa's reason claimed any gift "spoke to music and coffee" even when it did not. We now compute which of the selected interests a gift actually touches and fall back to an honest wildcard line when it touches none.
* **Budget honesty.** Every elf and Santa are filtered by the budget, and the test fails the build if any pick's price is above it.

## What we learned about AI

One model answering a question gives you an output you can only take or leave. Three differently weighted agents, a rule that forces them to disagree, and a final decision that has to explain itself using the same numbers the agents used — that gives something you can audit. The disagreement is not decoration; it is where the reasoning becomes visible.

We also learned to treat the model's language as a claim to verify: the "speaks to music and coffee" line above was fluent, confident and wrong.

## What's next

* A "why not this one?" panel showing each elf's rejected shortlist.
* Age-appropriate filter and a charity-gift option.
* Real prices pulled from an open catalogue with an explicit, visible source per item.
* A shareable link that encodes the brief, so two people can compare councils.

## Built with

`javascript`, `html`, `css`, `localstorage`, `github-pages`
