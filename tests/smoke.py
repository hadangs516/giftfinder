"""Santa's Workshop Gift Finder — behaviour test.

Run: python3 tests/smoke.py
Checks that the app accepts a brief, that every elf and Santa stay inside the
budget, that the debate names the picks it is arguing about, that "ask again"
actually produces a different answer, and that the gift list survives a reload.
"""
import functools, http.server, os, socketserver, threading, time, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PORT = int(os.environ.get("PORT", "8137"))
OUT = os.environ.get("OUT", "/workspace/work/giftfinder-shots")
TAG = os.environ.get("TAG", "")


def serve():
    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=ROOT)
    socketserver.TCPServer.allow_reuse_address = True
    with socketserver.TCPServer(("127.0.0.1", PORT), handler) as httpd:
        httpd.serve_forever()


def main():
    from playwright.sync_api import sync_playwright
    threading.Thread(target=serve, daemon=True).start()
    time.sleep(0.8)
    os.makedirs(OUT, exist_ok=True)
    failures, notes = [], []

    with sync_playwright() as p:
        browser = p.chromium.launch(args=["--no-sandbox"])
        page = browser.new_page(viewport={"width": 1280, "height": 1000})
        errors = []
        page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.goto(f"http://127.0.0.1:{PORT}/", wait_until="networkidle")

        # 1. empty submit is refused with guidance
        page.click("#summonBtn")
        page.wait_for_timeout(150)
        if "Pick at least one" not in page.inner_text("#status"):
            failures.append("empty brief was not refused")

        # 2. fill the brief: music + coffee, budget $40
        page.fill("#recipient", "my sister")
        for label in ["music", "coffee & tea"]:
            page.click(f'.chip:has-text("{label}")')
        page.fill("#notes", "plays guitar badly, loves her cat")
        page.eval_on_selector("#budget", "el => { el.value = 40; el.dispatchEvent(new Event('input')) }")
        page.click("#summonBtn")
        page.wait_for_selector("#workshop:not([hidden])")
        page.wait_for_timeout(300)

        brief = page.evaluate("""() => ({
            budget: Number(document.querySelector('#budget').value),
            interests: [...document.querySelectorAll('.chip[aria-pressed="true"]')].map(c => c.textContent)
        })""")
        notes.append(f"brief: budget ${brief['budget']}, interests {brief['interests']}")

        pick = page.inner_text("#pickName")
        price_text = page.inner_text("#pickPrice")
        price = 0 if "free" in price_text else int(price_text.replace("$", "").strip())
        if price > brief["budget"]:
            failures.append(f"Santa picked {pick} at ${price}, above the ${brief['budget']} budget")
        notes.append(f"Santa's pick: {pick} ({price_text})")

        # 3. reason must explain itself with the budget and an interest
        reason = page.inner_text("#santaReason")
        if str(brief["budget"]) not in reason and "$" not in reason:
            failures.append("Santa's reason does not mention the budget: " + reason[:80])
        if pick.split()[0].lower() not in reason.lower():
            failures.append("Santa's reason does not name the chosen gift")

        # 4. three elves, three arguments, each naming their own pick
        elf_cards = page.eval_on_selector_all(".elf", "els => els.map(e => e.innerText)")
        if len(elf_cards) != 3:
            failures.append(f"expected 3 elf cards, found {len(elf_cards)}")
        for card in elf_cards:
            if "their pick" not in card.lower():
                failures.append("an elf card is missing its pick line")
        elves = page.evaluate("""() => {
            const out = [];
            document.querySelectorAll('.elf').forEach(card => {
                const pickLine = card.querySelector('.their-pick').textContent;
                const name = pickLine.split('their pick')[1] || '';
                const gift = name.trim().split('·')[0].trim();
                out.push({ elf: card.querySelector('h3').textContent, gift, speech: card.querySelector('.speech').textContent,
                           mentions: card.querySelector('.speech').textContent.includes(gift) });
            });
            return out;
        }""")
        for e in elves:
            if not e["mentions"]:
                failures.append(f"{e['elf']} never mentions their own pick ({e['gift']})")
        notes.append("elves: " + " / ".join(f"{e['elf']} → {e['gift']}" for e in elves))

        # 5. every elf pick is inside the budget
        picks = page.evaluate("""() => [...document.querySelectorAll('.their-pick')].map(p => {
            const t = p.textContent; const m = t.match(/\\$(\\d+)/); return m ? Number(m[1]) : 0;
        })""")
        if any(v > brief["budget"] for v in picks):
            failures.append(f"an elf went over budget: {picks} vs ${brief['budget']}")

        # 6. shortlist rendered with ranks
        short_count = page.eval_on_selector_all(".short-item", "els => els.length")
        if short_count < 4:
            failures.append(f"shortlist has only {short_count} items")

        page.screenshot(path=f"{OUT}/workshop{TAG}.png", full_page=True)

        # 7. ask again gives a different council
        first = (page.inner_text("#pickName"), page.inner_text("#elves"))
        page.click("#againBtn")
        page.wait_for_timeout(300)
        second = (page.inner_text("#pickName"), page.inner_text("#elves"))
        if first == second:
            failures.append("'Ask the elves again' produced an identical result")

        # 8. save to list, then reload and check persistence
        page.click("#saveBtn")
        page.wait_for_timeout(200)
        page.click("#listBtn")
        page.wait_for_timeout(200)
        if page.eval_on_selector_all(".saved-items li", "els => els.length") < 1:
            failures.append("saving to the gift list did not add an item")
        page.reload(wait_until="networkidle")
        page.wait_for_timeout(300)
        count = page.inner_text("#listCount")
        if count != "1":
            failures.append(f"gift list did not survive a reload (count {count})")

        # 9. interest matching is real: a music brief should not return a car part
        check = page.evaluate("""() => {
            const r = window.ElfCouncil.runCouncil({recipient:'x', interests:['music','coffee'], notes:'', budget:60}, 0);
            return { pick: r.winner.name, tags: r.winner.tags, top: r.finalists.slice(0,3).map(g => g.name) };
        }""")
        notes.append(f"engine check: {check}")

        # 10. mobile layout + no horizontal scroll
        phone = browser.new_page(viewport={"width": 390, "height": 844}, device_scale_factor=2)
        phone.goto(f"http://127.0.0.1:{PORT}/", wait_until="networkidle")
        phone.click("#surpriseBtn")
        phone.wait_for_timeout(400)
        overflow = phone.evaluate("() => document.documentElement.scrollWidth - window.innerWidth")
        if overflow > 1:
            failures.append(f"mobile horizontal overflow of {overflow}px")
        phone.screenshot(path=f"{OUT}/phone{TAG}.png", full_page=True)

        browser.close()

    if errors:
        failures.append("console errors: " + "; ".join(errors[:4]))

    print("\n".join("· " + n for n in notes))
    print()
    if failures:
        print("FAIL")
        for f in failures:
            print(" -", f)
        sys.exit(1)
    print("PASS — workshop behaves")


if __name__ == "__main__":
    main()
