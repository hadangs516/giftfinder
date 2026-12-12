# Santa's Workshop Gift Finder

A gift finder that argues with itself. Tell it who the present is for, what they are into and what you
can spend; three elves — Practical, Sentimental and Chaotic — each put forward a different gift and
explain why, and Santa makes one final call with his reasons.

Play: https://hadangs516.github.io/giftfinder/ · Built for the **AI Sprouts Winter Hackathon 2026**.

## What it does

1. **The brief** — recipient, relationship, up to five interests (or free text like "plays guitar
   badly, loves her cat"), and a budget from $10 to $200.
2. **The council** — three elf cards, each with a speech bubble that names a real gift, its real price
   and the reason *that* elf cares about it:
   * **Pip, the Practical Elf** — durability, use in a normal week, value per dollar.
   * **Maren, the Sentimental Elf** — fit with what the person talks about, keepsakes, the story an
     object carries.
   * **Ziggy, the Chaotic Elf** — surprise, delight, "it is 12% ridiculous and that is the correct
     amount".
3. **Santa's decision** — one gift, its price and share of the budget, why it fits the interests (or,
   honestly, why it is a wildcard), plus a sensible runner-up on the sleigh.
4. **Ask the elves again** — same brief, different argument; **Save to the gift list** keeps a pick
   per person; **Copy the shortlist** puts the whole thing on the clipboard.

## How the elves actually work

No API key is required or used, which also means nothing in this repository needs a secret.

* **Shelf**: `js/catalog.js` — 85 gifts with price, tags and four trait scores (practical,
  sentimental, fun, unique). Every number is data the elves can argue with.
* **Understanding the brief**: `js/elves.js` turns interests into tags and matches free text against a
  small synonym map ("guitar" → music, "cat" → animals).
* **Three agents**: each elf is a weighted utility function over the same shelf. Pip weights
  practicality and value; Maren weights interest fit and keepsakes; Ziggy weights fun and novelty and
  *penalises* practicality.
* **Diversity**: an elf may not champion an item another elf already claimed, which is what produces
  three different arguments instead of three copies of the same answer.
* **Santa**: a final weighted score (interest fit 42 %, sentiment 18 %, practicality 18 %, fun 12 %,
  value 10 %) with the budget as a hard filter, and a reason generated from the numbers that were
  actually used — the reason never claims an interest the gift does not match.
* **Deterministic**: the same brief and re-roll number always give the same council, so results can be
  reproduced and tested.

## Accessibility and honesty

* Real form controls, labelled fields, `aria-live` status, keyboard-only operation, visible focus.
* `prefers-reduced-motion` stops the snow.
* The brief stays in the browser: no account, no upload, no analytics.
* Nothing is invented about products: no fake reviews, no invented prices, no invented discounts.

## Run it

    python3 -m http.server 8080     # http://localhost:8080

Static files, no build step, no dependencies.

## Tests

    LD_LIBRARY_PATH=/workspace/tools/chromedeps/usr/lib/x86_64-linux-gnu \
      python3 tests/smoke.py

The test drives the real page in Chromium and asserts: an empty brief is refused with guidance; the
three elves produce three cards, each mentioning its own pick; no elf, and not Santa, goes over the
budget; Santa's reason mentions the budget and names the gift; the shortlist renders; "ask again"
produces a different council; the gift list survives a reload; the mobile layout has no horizontal
overflow; and the console stays clean.

## What we learned about AI

Asking one model for a recommendation gets you an answer you cannot check. Asking three differently
weighted agents and making the final choice explain itself with the same numbers the agents used gets
you an answer you can audit — and it is more fun to read, because the disagreement is where the
reasoning becomes visible.

## Credits

Design, code and catalogue: 한지유 (Jiyu Han), 2026, for AI Sprouts Winter Hackathon. Elf avatars are
inline SVG drawn for this project; no third-party art, fonts or data.
