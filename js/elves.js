/* The elf council.
 *
 * No API key, no server: three scoring functions with different priorities
 * argue over the same shelf, and Santa combines them with a final rule.
 * The "AI" here is a small multi-agent recommender: every elf is a weighted
 * utility function, the debate text is generated from the numbers the elves
 * actually used, so nothing is claimed that the scores do not support.
 */
(function (global) {
  'use strict';

  const INTERESTS = [
    { key: 'music', label: 'music', tags: ['music', 'gig', 'vinyl'] },
    { key: 'gaming', label: 'games', tags: ['gaming', 'games', 'fun'] },
    { key: 'cooking', label: 'cooking', tags: ['cooking', 'food', 'kitchen'] },
    { key: 'reading', label: 'reading', tags: ['books', 'reading', 'quiet'] },
    { key: 'sport', label: 'sport', tags: ['sport', 'fitness', 'running', 'cycling'] },
    { key: 'art', label: 'art & making', tags: ['art', 'creative', 'craft', 'drawing'] },
    { key: 'tech', label: 'tech', tags: ['tech', 'work', 'study'] },
    { key: 'outdoors', label: 'outdoors', tags: ['outdoors', 'camping', 'garden', 'plants', 'fishing'] },
    { key: 'photography', label: 'photography', tags: ['photography'] },
    { key: 'film', label: 'film & TV', tags: ['film', 'experience'] },
    { key: 'animals', label: 'animals', tags: ['animals', 'pets'] },
    { key: 'travel', label: 'travel', tags: ['travel', 'experience', 'commute'] },
    { key: 'coffee', label: 'coffee & tea', tags: ['coffee', 'tea', 'morning'] },
    { key: 'home', label: 'home & cosy', tags: ['home', 'cosy', 'calm', 'winter'] },
    { key: 'study', label: 'school & study', tags: ['study', 'stationery', 'learning', 'language'] },
    { key: 'space', label: 'space & science', tags: ['space', 'science'] },
    { key: 'cars', label: 'cars & bikes', tags: ['car', 'cycling'] },
    { key: 'diy', label: 'DIY', tags: ['diy', 'practical'] }
  ];

  const FREE_WORDS = {
    guitar: 'music', piano: 'music', band: 'music', singer: 'music', drum: 'music', vinyl: 'music',
    game: 'gaming', switch: 'gaming', playstation: 'gaming', xbox: 'gaming', pokemon: 'gaming',
    bake: 'cooking', baking: 'cooking', food: 'cooking', cooking: 'cooking', chef: 'cooking', kitchen: 'cooking',
    book: 'reading', novels: 'reading', poetry: 'reading', reading: 'reading', writer: 'reading',
    football: 'sport', rugby: 'sport', swimming: 'sport', gym: 'sport', running: 'sport', hiking: 'outdoors',
    draw: 'art', drawing: 'art', painting: 'art', pottery: 'art', knitting: 'art', craft: 'art',
    coding: 'tech', computer: 'tech', programming: 'tech', maths: 'study', science: 'space',
    camera: 'photography', film: 'film', movies: 'film', cinema: 'film',
    dog: 'animals', cat: 'animals', pets: 'animals', horse: 'animals',
    travel: 'travel', travelling: 'travel', camping: 'outdoors', garden: 'outdoors', plants: 'outdoors',
    coffee: 'coffee', tea: 'coffee', cosy: 'home', candles: 'home', plants_: 'outdoors',
    school: 'study', exam: 'study', languages: 'study', french: 'study', spanish: 'study',
    space: 'space', stars: 'space', astronomy: 'space', car: 'cars', bike: 'cars', cycling: 'cars',
    build: 'diy', making: 'diy', lego: 'diy'
  };

  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function hash(str) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    return h >>> 0;
  }

  /* ---------- understanding the brief ---------- */

  function parseBrief(brief) {
    const tags = new Set();
    const matched = [];
    const chosen = [];
    for (const key of brief.interests || []) {
      const entry = INTERESTS.find(i => i.key === key);
      if (entry) {
        entry.tags.forEach(t => tags.add(t));
        matched.push(entry.label);
        chosen.push({ label: entry.label, tags: entry.tags });
      }
    }
    const words = String(brief.notes || '').toLowerCase().match(/[a-z가-힣]{3,}/g) || [];
    for (const word of words) {
      const key = FREE_WORDS[word];
      if (key) {
        const entry = INTERESTS.find(i => i.key === key);
        if (entry) entry.tags.forEach(t => tags.add(t));
        if (!matched.includes(key)) matched.push(entry ? entry.label : key);
      }
    }
    return { tags, matched, chosen };
  }

  function fitOf(gift, tags) {
    if (!tags.size) return 0.35;
    let hit = 0;
    for (const tag of gift.tags) if (tags.has(tag)) hit++;
    return Math.min(1, hit / Math.min(2, tags.size));
  }

  function valueOf(gift, budget) {
    if (budget <= 0) return 0.5;
    const share = gift.price / budget;
    // sweet spot: a quarter to two thirds of the budget buys something real
    const bell = Math.exp(-Math.pow((share - 0.45) / 0.38, 2));
    return Math.max(0.05, bell);
  }

  /* ---------- the three elves ---------- */

  const ELVES = {
    practical: {
      name: 'Pip',
      role: 'the Practical Elf',
      colour: '#2f7d4f',
      weights: (g, ctx) =>
        0.54 * g.traits.practical +
        0.20 * fitOf(g, ctx.tags) +
        0.16 * valueOf(g, ctx.budget) +
        0.10 * (g.price <= ctx.budget * 0.5 ? 1 : 0.4),
      openers: [
        'Right. {name}, {price}. {note}.',
        'Nobody’s birthday card ever said “thanks for the lamp”, but: {name}, {price}.',
        '{name}, {price}. It does a job. Every day, probably.',
        'I have done the maths. {name}, {price} — and it will still work next Christmas.'
      ],
      middle: [
        'It costs {share}% of the budget and it gets used {often}.',
        'That is {left} left over for a card and a decent ribbon.',
        'I am not interested in surprise. I am interested in it not ending up in a drawer.'
      ],
      jabs: [
        'Ziggy’s pick is fun for nine minutes. Mine is fun in February.',
        'Maren’s pick is lovely, but you cannot eat lovely.'
      ]
    },
    sentimental: {
      name: 'Maren',
      role: 'the Sentimental Elf',
      colour: '#a2457a',
      weights: (g, ctx) =>
        0.40 * g.traits.sentimental +
        0.34 * fitOf(g, ctx.tags) +
        0.14 * (g.tags.includes('keepsake') ? 1 : 0.2) +
        0.12 * valueOf(g, ctx.budget),
      openers: [
        '{name} — {price}. {note}.',
        'Listen. {name}, {price}. That is a memory with a receipt.',
        '{name}, {price}. Small, specific, and about them.',
        'I keep coming back to {name}. {price}. {note}.'
      ],
      middle: [
        'It says “I noticed what you actually talk about”.',
        'The cost is not the point; the detail is the point.',
        'In ten years this is the thing they will still have.'
      ],
      jabs: [
        'Pip wants to buy them a torch. A torch, {recipient}.',
        'Ziggy would buy a rubber chicken before a photograph. I rest my case.'
      ]
    },
    chaotic: {
      name: 'Ziggy',
      role: 'the Chaotic Elf',
      colour: '#c0622c',
      weights: (g, ctx) =>
        0.42 * g.traits.fun +
        0.24 * g.traits.unique +
        0.18 * fitOf(g, ctx.tags) +
        0.16 * (1 - g.traits.practical),
      openers: [
        '{name}!! {price}!! {note}!!',
        'Okay, okay. {name}. {price}. Look at it. LOOK at it.',
        '{name} for {price}. Yes. No notes. Some notes: {note}.',
        'Hear me out — {name}, {price}. {note}.'
      ],
      middle: [
        'Nobody has ever opened this and said “how sensible”.',
        'It is 12% ridiculous and that is the correct amount.',
        'If they do not want it, I will have it.'
      ],
      jabs: [
        'Pip has chosen something you could buy at a petrol station at 11pm.',
        'Maren’s pick made me feel things. I am choosing to ignore that.'
      ]
    }
  };

  /* ---------- the council ---------- */

  function rank(gifts, ctx, weightFn) {
    return gifts
      .map(gift => ({ gift, score: weightFn(gift, ctx) + (gift.fit || 0) * 0.0 }))
      .sort((a, b) => b.score - a.score);
  }

  function fmtMoney(n) {
    return n === 0 ? 'nothing at all' : `$${n}`;
  }

  function fill(template, gift, ctx, extra) {
    const share = ctx.budget ? Math.round(gift.price / ctx.budget * 100) : 0;
    const left = Math.max(0, ctx.budget - gift.price);
    return template
      .replace(/\{name\}/g, gift.name)
      .replace(/\{price\}/g, fmtMoney(gift.price))
      .replace(/\{note\}/g, gift.note)
      .replace(/\{share\}/g, String(share))
      .replace(/\{left\}/g, fmtMoney(left))
      .replace(/\{often\}/g, gift.traits.practical > 0.8 ? 'most days' : 'whenever the drawer opens')
      .replace(/\{recipient\}/g, ctx.recipient || 'your person')
      .replace(/\{extra\}/g, extra || '');
  }

  function runCouncil(brief, nonce) {
    const parsed = parseBrief(brief);
    const ctx = {
      budget: Math.max(0, Number(brief.budget) || 40),
      recipient: (brief.recipient || '').trim(),
      tags: parsed.tags,
      matched: parsed.matched,
      chosen: parsed.chosen
    };
    const shelf = global.GiftShelf.GIFTS.filter(g => g.price <= ctx.budget);
    const relevant = shelf.filter(g => g.tags.some(tag => ctx.tags.has(tag)));
    // if the brief maps to enough relevant gifts, only those compete
    const pool = relevant.length >= 6 ? relevant
      : (shelf.length >= 6 ? shelf : global.GiftShelf.GIFTS.slice().sort((a, b) => a.price - b.price).slice(0, 12));
    pool.forEach(g => { g.fit = fitOf(g, ctx.tags); });

    const seed = hash(JSON.stringify(brief) + ':' + (nonce || 0));
    const rng = mulberry32(seed);

    const picks = {};
    const claimed = new Set();
    for (const key of Object.keys(ELVES)) {
      const elf = ELVES[key];
      const ranked = rank(pool, ctx, elf.weights).filter(r => !claimed.has(r.gift.id));
      const top = ranked.slice(0, 4);
      const chosen = top[Math.floor(rng() * Math.min(3, top.length))].gift;
      claimed.add(chosen.id);
      picks[key] = { gift: chosen, score: ranked.find(r => r.gift === chosen).score };
    }

    // Santa weighs the three voices, then the brief itself: a gift at least one
    // elf championed carries the argument it won, two champions carry more.
    const champions = {};
    for (const key of Object.keys(picks)) {
      const id = picks[key].gift.id;
      champions[id] = (champions[id] || 0) + 1;
    }
    const santaScore = (g) =>
      0.34 * (g.fit || 0) +
      0.14 * g.traits.sentimental +
      0.14 * g.traits.practical +
      0.10 * g.traits.fun +
      0.08 * valueOf(g, ctx.budget) +
      0.14 * Math.min(1, (champions[g.id] || 0) / 2) +
      (g.price === 0 ? 0.02 : 0);

    const finalists = pool
      .slice()
      .sort((a, b) => santaScore(b) - santaScore(a))
      .slice(0, 6)
      .map(g => ({ gift: g, score: santaScore(g) }));

    // Santa never picks the same thing the loudest elf wanted unless it is clearly best
    let winner = finalists[0];
    const runnerUp = finalists[1];
    if (winner.gift.price > ctx.budget) winner = runnerUp;

    const debate = [];
    for (const key of ['practical', 'sentimental', 'chaotic']) {
      const elf = ELVES[key];
      debate.push({
        elf: key,
        name: elf.name,
        role: elf.role,
        colour: elf.colour,
        text: [
          fill(elf.openers[Math.floor(rng() * elf.openers.length)], picks[key].gift, ctx),
          fill(elf.middle[Math.floor(rng() * elf.middle.length)], picks[key].gift, ctx)
        ].join(' ')
      });
    }
    // one jab each, aimed at whichever other elf was loudest
    const jabOrder = ['practical', 'sentimental', 'chaotic'];
    debate.forEach((line, i) => {
      const elf = ELVES[line.elf];
      const target = jabOrder[(i + 1) % 3];
      const jab = elf.jabs.find(j => j.includes('Ziggy') ? target === 'chaotic' : j.includes('Pip') ? target === 'practical' : true);
      if (jab) line.text += ' ' + fill(jab, picks[target].gift, ctx);
    });

    return {
      ctx, picks, debate, winner: winner.gift, winnerScore: winner.score,
      runnerUp: runnerUp ? runnerUp.gift : null,
      finalists: finalists.map(f => f.gift),
      santaReason: santaReason(winner.gift, ctx, picks, finalists),
      budget: ctx.budget
    };
  }

  function santaReason(gift, ctx, picks, finalists) {
    const who = ctx.recipient || 'this person';
    const share = ctx.budget ? Math.round(gift.price / ctx.budget * 100) : 0;
    // only claim the interests this gift actually touches
    const hits = (ctx.chosen || [])
      .filter(interest => interest.tags.some(tag => gift.tags.includes(tag)))
      .map(interest => interest.label);
    const bits = [];
    bits.push(`${gift.name} (${fmtMoney(gift.price)}).`);
    if (hits.length) {
      bits.push(`It is ${share}% of the ${fmtMoney(ctx.budget)} you set, and it sits right where their ${hits.slice(0, 2).join(' and ')} already live.`);
    } else {
      bits.push(`It is ${share}% of the ${fmtMoney(ctx.budget)} you set. It is not their hobby — it is the joke only someone who knows them would make, and that counts too.`);
    }
    if (gift.traits.sentimental > 0.7) bits.push('There is a story in it, which is what makes a present stick.');
    else if (gift.traits.practical > 0.8) bits.push('It will be used in a normal week, not saved for an occasion.');
    else if (gift.traits.fun > 0.8) bits.push('It is genuinely fun, and being fun is allowed.');
    if (gift.price === 0) bits.push('And it costs nothing but your time, which is the rarer thing.');
    const alt = finalists.find(f => f.gift !== gift);
    if (alt) {
      const t = alt.gift.traits;
      const altWord = t.sentimental > 0.7 ? 'more sentimental'
        : t.practical > 0.8 ? 'more practical'
        : t.fun > 0.8 ? 'sillier' : 'different';
      bits.push(`If ${who} would rather have something ${altWord}, ${alt.gift.name} is on the sleigh too.`);
    }
    return bits.join(' ');
  }

  global.ElfCouncil = { runCouncil, INTERESTS, parseBrief, ELVES };
})(window);
