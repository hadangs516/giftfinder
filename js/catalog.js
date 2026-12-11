/* Santa's Workshop Gift Finder — the shelf.
 *
 * Every item is data, not prose: the elves score these numbers. Prices are in
 * US dollars and chosen so the same catalogue works from a $15 to a $200 budget.
 * traits: practical / sentimental / fun / unique, 0-1.
 */
(function (global) {
  'use strict';

  // name, price, tags, practical, sentimental, fun, unique, one-line note
  const RAW = [
    ['Wool socks, thick', 18, ['cosy', 'winter', 'home', 'clothing'], 1.0, 0.55, 0.15, 0.15, 'the gift nobody asks for and everybody uses'],
    ['Cast-iron skillet', 42, ['cooking', 'home', 'food'], 1.0, 0.35, 0.3, 0.2, 'lasts thirty years and improves every meal'],
    ['Handwritten recipe book, bound', 34, ['cooking', 'family', 'keepsake', 'books'], 0.55, 1.0, 0.35, 0.75, 'family recipes copied out by hand and bound'],
    ['Seed starter kit', 24, ['garden', 'plants', 'outdoors', 'home'], 0.85, 0.5, 0.45, 0.4, 'basil in February, on a windowsill'],
    ['Pocket sketchbook + 3 pencils', 16, ['art', 'drawing', 'creative', 'travel'], 0.75, 0.6, 0.55, 0.3, 'small enough to actually carry'],
    ['Concert ticket fund (voucher)', 60, ['music', 'experience', 'gig'], 0.2, 0.85, 1.0, 0.5, 'a night out instead of another object'],
    ['Bluetooth speaker, small', 45, ['music', 'tech', 'home', 'travel'], 0.9, 0.35, 0.7, 0.25, 'loud enough for a kitchen, small enough for a bag'],
    ['Vinyl of their favourite album', 32, ['music', 'collecting', 'home'], 0.25, 0.95, 0.65, 0.6, 'the sleeve is half the gift'],
    ['Bean-to-cup coffee grinder', 55, ['coffee', 'kitchen', 'morning'], 1.0, 0.4, 0.5, 0.3, 'the difference between coffee and a habit'],
    ['Good teapot', 38, ['tea', 'kitchen', 'cosy', 'home'], 0.9, 0.65, 0.35, 0.35, 'makes a ritual out of a bag of leaves'],
    ['Board game, two-player', 28, ['games', 'home', 'friends', 'family'], 0.6, 0.8, 0.95, 0.45, 'an excuse to sit opposite someone'],
    ['Puzzle, 1000 pieces, their city', 22, ['games', 'home', 'cosy'], 0.4, 0.85, 0.7, 0.55, 'a slow evening with no screens'],
    ['Running socks + blister kit', 21, ['sport', 'running', 'outdoors', 'health'], 1.0, 0.3, 0.2, 0.2, 'the unglamorous half of running'],
    ['Yoga mat, thick', 40, ['fitness', 'health', 'home', 'sport'], 0.95, 0.3, 0.3, 0.2, 'kinder to knees than the floor'],
    ['Head torch', 26, ['outdoors', 'camping', 'practical', 'tech'], 1.0, 0.25, 0.4, 0.35, 'hands free in the dark'],
    ['Thermos flask, 1 litre', 30, ['outdoors', 'travel', 'practical', 'commute'], 1.0, 0.3, 0.25, 0.2, 'hot coffee at 3pm on a hill'],
    ['Bird feeder + seed', 25, ['garden', 'animals', 'home', 'quiet'], 0.7, 0.7, 0.5, 0.5, 'a window becomes television'],
    ['Houseplant, hard to kill', 20, ['plants', 'home', 'calm'], 0.6, 0.6, 0.4, 0.45, 'a ZZ plant forgives everything'],
    ['Good kitchen knife', 48, ['cooking', 'kitchen', 'practical'], 1.0, 0.35, 0.3, 0.25, 'sharp is safer than blunt'],
    ['Spice set from one cuisine', 27, ['cooking', 'food', 'travel', 'adventure'], 0.7, 0.6, 0.7, 0.6, 'seven jars and a new weeknight'],
    ['Film camera, second-hand', 70, ['photography', 'art', 'creative', 'collecting'], 0.3, 0.9, 0.9, 0.85, '36 shots forces you to look'],
    ['Photo book by their favourite photographer', 45, ['photography', 'art', 'books'], 0.3, 0.9, 0.5, 0.7, 'a portfolio you can hold'],
    ['Nintendo-style retro handheld', 60, ['gaming', 'tech', 'fun'], 0.3, 0.7, 1.0, 0.5, 'the games from before they were born'],
    ['Mechanical keyboard, compact', 65, ['tech', 'gaming', 'work', 'study'], 0.95, 0.35, 0.7, 0.45, 'typing becomes satisfying'],
    ['Desk lamp with warm bulb', 33, ['home', 'study', 'cosy', 'practical'], 1.0, 0.3, 0.3, 0.2, 'the difference between a room and a workspace'],
    ['Noise-cancelling headphones', 90, ['tech', 'study', 'travel', 'commute'], 0.95, 0.3, 0.75, 0.4, 'a quiet carriage, wherever you are'],
    ['Language course + phrasebook', 30, ['travel', 'study', 'language', 'learning'], 0.7, 0.65, 0.5, 0.5, 'the first hundred words of somewhere else'],
    ['Museum membership, one year', 55, ['art', 'culture', 'experience'], 0.35, 0.8, 0.8, 0.6, 'twelve months of somewhere to go'],
    ['Cinema voucher book', 35, ['film', 'experience', 'friends'], 0.3, 0.7, 0.9, 0.35, 'five excuses to sit in the dark'],
    ['Bookshop voucher + a wrapped book', 30, ['books', 'reading', 'cosy'], 0.5, 0.85, 0.6, 0.3, 'one chosen, one still to be found'],
    ['Poetry collection, second-hand', 14, ['books', 'reading', 'quiet', 'keepsake'], 0.3, 0.95, 0.4, 0.7, 'a previous owner’s notes in the margin'],
    ['Notebook with their name embossed', 24, ['stationery', 'study', 'keepsake', 'work'], 0.7, 1.0, 0.4, 0.7, 'nobody throws away their own name'],
    ['Fountain pen, entry level', 32, ['stationery', 'study', 'work', 'writing'], 0.75, 0.85, 0.5, 0.6, 'writing slows down and improves'],
    ['Cosy blanket, weighted', 58, ['cosy', 'home', 'health', 'sleep'], 0.85, 0.6, 0.3, 0.35, 'like being sat on, kindly'],
    ['Scented candle, unscented alternative', 22, ['home', 'cosy', 'calm'], 0.4, 0.7, 0.5, 0.4, 'the cheapest way to change a room'],
    ['Bath salts + a paperback', 20, ['cosy', 'health', 'reading', 'home'], 0.6, 0.7, 0.5, 0.3, 'a prescribed hour of nothing'],
    ['Sourdough starter + flour', 18, ['cooking', 'food', 'home', 'hobby'], 0.6, 0.55, 0.8, 0.8, 'a pet that makes toast'],
    ['Pasta maker', 46, ['cooking', 'kitchen', 'hobby'], 0.55, 0.5, 0.75, 0.6, 'Sunday afternoon as a product'],
    ['Cheese subscription, one month', 50, ['food', 'experience', 'luxury'], 0.4, 0.6, 0.85, 0.65, 'four cheeses and a note about each'],
    ['Espresso cups, two', 26, ['coffee', 'kitchen', 'design'], 0.7, 0.6, 0.35, 0.45, 'small cups make a small ritual'],
    ['Record player, entry level', 85, ['music', 'tech', 'home'], 0.4, 0.85, 0.8, 0.6, 'a reason to own the objects again'],
    ['Guitar capo + strings', 24, ['music', 'hobby'], 0.9, 0.5, 0.5, 0.35, 'for the guitarist who has everything else'],
    ['Ukulele', 45, ['music', 'hobby', 'fun'], 0.3, 0.6, 0.9, 0.7, 'four strings, no excuses'],
    ['Chess set, wooden travel size', 38, ['games', 'strategy', 'travel'], 0.4, 0.75, 0.7, 0.6, 'folds into its own box'],
    ['Poker set, clay chips', 55, ['games', 'friends', 'adult'], 0.4, 0.6, 0.9, 0.5, 'an evening with a rule book'],
    ['Watercolour set, travel', 34, ['art', 'creative', 'travel'], 0.5, 0.6, 0.8, 0.55, 'paint a wall you will never see again'],
    ['Print of their home town', 28, ['art', 'home', 'keepsake'], 0.2, 1.0, 0.4, 0.7, 'the street they grew up on, on the wall'],
    ['Custom star map of one night', 35, ['keepsake', 'romance', 'art'], 0.1, 1.0, 0.5, 0.85, 'the sky over a date that mattered'],
    ['Jigsaw of a photo of the two of you', 26, ['keepsake', 'games', 'romance'], 0.2, 1.0, 0.7, 0.75, 'a gift you finish together'],
    ['Annual pass, local swimming pool', 60, ['sport', 'health', 'experience'], 0.9, 0.4, 0.5, 0.3, 'the most reusable gift on the list'],
    ['Bike lights + lock', 40, ['cycling', 'commute', 'practical', 'sport'], 1.0, 0.25, 0.35, 0.2, 'the gift that stops a bike being stolen'],
    ['Camping hammock', 50, ['outdoors', 'camping', 'travel'], 0.5, 0.5, 0.85, 0.6, 'a nap anywhere with two trees'],
    ['Fishing starter kit', 44, ['outdoors', 'fishing', 'hobby'], 0.6, 0.55, 0.7, 0.6, 'mostly an excuse to sit by water'],
    ['Toolkit, small household', 39, ['practical', 'home', 'diy'], 1.0, 0.25, 0.3, 0.15, 'for the drawer everyone borrows from'],
    ['Sewing kit, good one', 25, ['practical', 'home', 'craft'], 0.95, 0.4, 0.3, 0.3, 'saves a favourite jumper'],
    ['Smart plug + timer set', 30, ['tech', 'home', 'practical'], 0.95, 0.2, 0.4, 0.3, 'the lamp is on when you get home'],
    ['Digital photo frame, preloaded', 55, ['tech', 'family', 'keepsake', 'home'], 0.6, 1.0, 0.5, 0.6, 'forty photographs, already chosen'],
    ['Letters from everyone who loves them, bound', 20, ['keepsake', 'family', 'romance'], 0.1, 1.0, 0.5, 0.95, 'costs almost nothing and is remembered forever'],
    ['A day of their chores, done', 0, ['service', 'friends', 'family', 'fun'], 0.9, 0.9, 0.6, 0.9, 'the only gift that gives time back'],
    ['Homemade dinner, their favourite', 0, ['food', 'service', 'family', 'cosy'], 0.8, 0.95, 0.6, 0.6, 'cooked, served, washed up'],
    ['A mix tape, actually on tape', 12, ['music', 'keepsake', 'fun'], 0.2, 0.95, 0.8, 0.9, 'forty minutes, no skip button'],
    ['Novelty socks with their pet on them', 19, ['fun', 'clothing', 'keepsake', 'pets'], 0.5, 0.8, 0.9, 0.85, 'deeply silly, secretly sentimental'],
    ['Giant beanbag', 75, ['home', 'cosy', 'fun'], 0.4, 0.4, 0.9, 0.5, 'furniture that apologises for itself'],
    ['Disco ball, small', 23, ['fun', 'home', 'party'], 0.05, 0.3, 1.0, 0.85, 'changes a room in one second'],
    ['Rubber chicken, orchestral', 15, ['fun', 'joke', 'music'], 0.05, 0.2, 1.0, 0.95, 'the joke gift that gets used'],
    ['Hot sauce set, escalating heat', 29, ['food', 'fun', 'challenge'], 0.4, 0.4, 0.9, 0.7, 'a small dare in a box'],
    ['Telescope, beginner', 80, ['space', 'science', 'outdoors', 'quiet'], 0.4, 0.7, 0.9, 0.8, 'Saturn’s rings on a clear night'],
    ['Metal detector', 70, ['outdoors', 'hobby', 'fun'], 0.3, 0.4, 0.9, 0.85, 'buried treasure, mostly bottle caps'],
    ['Pottery class, one session', 55, ['art', 'experience', 'creative'], 0.3, 0.7, 0.85, 0.7, 'a bowl you made badly and love'],
    ['Cooking class for two', 75, ['food', 'experience', 'friends'], 0.4, 0.8, 0.8, 0.6, 'dinner you had to earn'],
    ['Astronomy calendar', 18, ['space', 'study', 'quiet', 'books'], 0.6, 0.5, 0.5, 0.5, 'what is above the roof this month'],
    ['Snow globe of their city', 21, ['keepsake', 'winter', 'home'], 0.05, 0.9, 0.6, 0.75, 'shake it and the place comes back'],
    ['Personalised bauble', 17, ['winter', 'keepsake', 'family'], 0.2, 1.0, 0.5, 0.6, 'on the tree every year from now on'],
    ['Book of the year, their subject', 26, ['books', 'study', 'reading'], 0.6, 0.6, 0.5, 0.35, 'the one everyone in the field cites'],
    ['Magazine subscription, print', 40, ['reading', 'hobby', 'home'], 0.7, 0.5, 0.5, 0.4, 'twelve arrivals that are not bills'],
    ['Vinyl storage crate', 36, ['music', 'home', 'practical'], 0.85, 0.5, 0.3, 0.35, 'for the collection that outgrew the shelf'],
    ['Instant camera + film', 70, ['photography', 'fun', 'friends', 'creative'], 0.3, 0.8, 0.95, 0.7, 'a photo you can hand to someone'],
    ['Fridge magnet set from their travels', 15, ['keepsake', 'travel', 'fun'], 0.2, 0.75, 0.5, 0.5, 'a map on a kitchen appliance'],
    ['Emergency kit for the car', 45, ['practical', 'car', 'safety'], 1.0, 0.3, 0.2, 0.2, 'the gift you hope is never opened']
  ];

  const GIFTS = RAW.map((row, i) => ({
    id: i,
    name: row[0],
    price: row[1],
    tags: row[2],
    traits: { practical: row[3], sentimental: row[4], fun: row[5], unique: row[6] },
    note: row[7]
  }));

  global.GiftShelf = { GIFTS };
})(window);
