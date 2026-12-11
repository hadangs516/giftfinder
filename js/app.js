/* Santa's Workshop Gift Finder — interface. */
(function () {
  'use strict';

  const $ = (sel) => document.querySelector(sel);
  const EC = window.ElfCouncil;
  const STORE = 'giftfinder.list.v1';

  const state = {
    interests: [],
    brief: null,
    result: null,
    nonce: 0,
    saved: []
  };

  const ELF_ART = {
    practical: `<svg viewBox="0 0 64 64" role="img" aria-hidden="true"><circle cx="32" cy="34" r="17" fill="#2f7d4f"/><path d="M32 8 24 20h16z" fill="#2f7d4f"/><circle cx="26" cy="32" r="2.4" fill="#fff"/><circle cx="38" cy="32" r="2.4" fill="#fff"/><path d="M26 41q6 4 12 0" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round"/></svg>`,
    sentimental: `<svg viewBox="0 0 64 64" role="img" aria-hidden="true"><circle cx="32" cy="34" r="17" fill="#a2457a"/><path d="M32 8 24 20h16z" fill="#a2457a"/><circle cx="26" cy="32" r="2.4" fill="#fff"/><circle cx="38" cy="32" r="2.4" fill="#fff"/><path d="M26 41q6 6 12 0" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round"/></svg>`,
    chaotic: `<svg viewBox="0 0 64 64" role="img" aria-hidden="true"><circle cx="32" cy="34" r="17" fill="#c0622c"/><path d="M32 8 20 22h24z" fill="#c0622c"/><circle cx="26" cy="32" r="2.4" fill="#fff"/><circle cx="38" cy="32" r="2.4" fill="#fff"/><path d="M25 43q7 -6 14 0" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round"/></svg>`
  };

  /* ---------- saved list ---------- */

  function loadSaved() {
    try { state.saved = JSON.parse(localStorage.getItem(STORE) || '[]'); }
    catch (e) { state.saved = []; }
    renderSaved();
  }

  function persistSaved() {
    try { localStorage.setItem(STORE, JSON.stringify(state.saved)); } catch (e) { /* private mode */ }
    renderSaved();
  }

  function renderSaved() {
    const list = $('#savedItems');
    list.innerHTML = '';
    $('#listCount').textContent = String(state.saved.length);
    if (!state.saved.length) {
      const li = document.createElement('li');
      li.className = 'empty';
      li.textContent = 'No one saved yet. Santa’s pick can go straight onto the list.';
      list.append(li);
      return;
    }
    state.saved.forEach((entry, i) => {
      const li = document.createElement('li');
      const who = document.createElement('span');
      who.className = 'who';
      who.textContent = entry.recipient || 'someone';
      const what = document.createElement('span');
      what.className = 'what';
      what.textContent = `${entry.pick} · $${entry.price}`;
      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'icon-btn';
      del.setAttribute('aria-label', `Remove ${entry.pick} for ${entry.recipient || 'someone'} from the list`);
      del.textContent = '×';
      del.addEventListener('click', () => {
        state.saved.splice(i, 1);
        persistSaved();
        announce(`${entry.pick} removed from the list.`);
      });
      li.append(who, what, del);
      list.append(li);
    });
  }

  /* ---------- form ---------- */

  function renderInterestChips() {
    const host = $('#interests');
    host.innerHTML = '';
    EC.INTERESTS.forEach((interest) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'chip';
      btn.textContent = interest.label;
      btn.setAttribute('aria-pressed', 'false');
      btn.addEventListener('click', () => toggleInterest(interest.key, btn));
      host.append(btn);
    });
  }

  function toggleInterest(key, btn) {
    const i = state.interests.indexOf(key);
    if (i >= 0) {
      state.interests.splice(i, 1);
      btn.setAttribute('aria-pressed', 'false');
    } else {
      if (state.interests.length >= 5) {
        announce('Five is plenty — untick one first.');
        return;
      }
      state.interests.push(key);
      btn.setAttribute('aria-pressed', 'true');
    }
  }

  function readBrief() {
    return {
      recipient: $('#recipient').value.trim(),
      relationship: $('#relationship').value,
      interests: state.interests.slice(),
      notes: $('#notes').value.trim(),
      budget: Number($('#budget').value)
    };
  }

  function announce(text) {
    const el = $('#status');
    el.textContent = '';
    window.setTimeout(() => { el.textContent = text; }, 30);
  }

  /* ---------- the council ---------- */

  function summon(nonce) {
    const brief = readBrief();
    if (!brief.interests.length && !brief.notes) {
      announce('Pick at least one thing they are into, or add a note — the elves need something to argue about.');
      $('#interests').querySelector('.chip').focus();
      return;
    }
    state.brief = brief;
    state.nonce = nonce || 0;
    const result = EC.runCouncil(brief, state.nonce);
    state.result = result;
    renderWorkshop(result);
    $('#workshop').hidden = false;
    $('#workshop').scrollIntoView({ behavior: 'smooth', block: 'start' });
    announce(`Santa has chosen ${result.winner.name}.`);
  }

  function renderWorkshop(result) {
    const elves = $('#elves');
    elves.innerHTML = '';
    result.debate.forEach((line) => {
      const card = document.createElement('article');
      card.className = `elf elf-${line.elf}`;
      card.style.setProperty('--elf', line.colour);
      card.innerHTML = `
        <div class="elf-head">
          <span class="elf-art">${ELF_ART[line.elf]}</span>
          <div>
            <h3>${line.name}</h3>
            <p>${line.role}</p>
          </div>
        </div>
        <p class="speech">${line.text}</p>
        <p class="their-pick"><span>their pick</span> ${result.picks[line.elf].gift.name} · $${result.picks[line.elf].gift.price}</p>
      `;
      elves.append(card);
    });

    $('#pickName').textContent = result.winner.name;
    $('#pickPrice').textContent = result.winner.price === 0 ? 'free' : `$${result.winner.price}`;
    $('#pickNote').textContent = result.winner.note;
    $('#santaReason').textContent = result.santaReason;

    const shortlist = $('#shortlist');
    shortlist.innerHTML = '';
    result.finalists.forEach((gift, i) => {
      const li = document.createElement('li');
      li.className = 'short-item';
      if (gift === result.winner) li.classList.add('winner');
      li.innerHTML = `
        <span class="rank">${i + 1}</span>
        <span class="short-name">${gift.name}${gift === result.winner ? ' — Santa’s pick' : ''}</span>
        <span class="short-price">${gift.price === 0 ? 'free' : '$' + gift.price}</span>
        <span class="short-tags">${gift.tags.slice(0, 3).join(' · ')}</span>
      `;
      shortlist.append(li);
    });
  }

  /* ---------- share ---------- */

  function shortlistText() {
    const r = state.result;
    if (!r) return '';
    const who = state.brief.recipient || 'someone';
    const lines = [`Santa's Workshop Gift Finder — for ${who}, budget $${state.brief.budget}`];
    lines.push(`Santa's pick: ${r.winner.name} ($${r.winner.price})`);
    lines.push('');
    lines.push('On the sleigh:');
    r.finalists.slice(0, 5).forEach((g, i) => lines.push(`${i + 1}. ${g.name} — $${g.price}`));
    lines.push('');
    lines.push(`Elves: ${r.debate.map(d => `${d.name} wanted ${r.picks[d.elf].gift.name}`).join(' / ')}`);
    return lines.join('\n');
  }

  async function copyShortlist() {
    const text = shortlistText();
    try {
      await navigator.clipboard.writeText(text);
      announce('Shortlist copied.');
    } catch (e) {
      announce('Copy failed — select the list on the page instead.');
    }
  }

  function saveToList() {
    const r = state.result;
    if (!r) return;
    state.saved.push({
      recipient: state.brief.recipient || '',
      relationship: state.brief.relationship,
      budget: state.brief.budget,
      pick: r.winner.name,
      price: r.winner.price,
      savedAt: Date.now()
    });
    persistSaved();
    announce(`${r.winner.name} saved to the gift list.`);
  }

  /* ---------- surprise me ---------- */

  function surprise() {
    const random = (arr) => arr[Math.floor(Math.random() * arr.length)];
    const keys = EC.INTERESTS.map(i => i.key);
    state.interests = [];
    const picks = new Set();
    while (picks.size < 3) picks.add(random(keys));
    state.interests = [...picks];
    document.querySelectorAll('.chip').forEach((btn, i) => {
      btn.setAttribute('aria-pressed', state.interests.includes(keys[i]) ? 'true' : 'false');
    });
    $('#recipient').value = random(['my sister', 'Dad', 'my best friend', 'my grandmother', 'a classmate']);
    const budgets = [25, 40, 60, 90];
    $('#budget').value = String(random(budgets));
    $('#budgetOut').textContent = `$${$('#budget').value}`;
    summon(0);
  }

  /* ---------- init ---------- */

  function init() {
    renderInterestChips();
    loadSaved();

    const budget = $('#budget');
    budget.addEventListener('input', () => { $('#budgetOut').textContent = `$${budget.value}`; });

    $('#summonBtn').addEventListener('click', () => summon(0));
    $('#surpriseBtn').addEventListener('click', surprise);
    $('#againBtn').addEventListener('click', () => summon(state.nonce + 1));
    $('#saveBtn').addEventListener('click', saveToList);
    $('#copyBtn').addEventListener('click', copyShortlist);
    $('#listBtn').addEventListener('click', () => {
      const panel = $('#savedList');
      const open = panel.hidden;
      panel.hidden = !open;
      $('#listBtn').setAttribute('aria-expanded', open ? 'true' : 'false');
      if (open) panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    $('#clearList').addEventListener('click', () => {
      if (!state.saved.length) return;
      state.saved = [];
      persistSaved();
      announce('Gift list cleared.');
    });

    $('#brief').addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && e.target.tagName === 'INPUT') {
        e.preventDefault();
        summon(0);
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === '/' && e.target.tagName !== 'INPUT' && e.target.tagName !== 'SELECT') {
        e.preventDefault();
        $('#recipient').focus();
      }
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
