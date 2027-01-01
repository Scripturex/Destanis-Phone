// Dom Dungeon (Scripture's Phone only): the private member app of the Dom Dungeon club on Dungeon Island.
// Member card, contract and renewal, law team, galas and the charity auction, island concierge,
// and the discreet social side (directory, vanishing messages, gossip and the founder's rare notes).
// Saved with the chat in getMeta().more.dungeon. What the story should know is kept in s.line.
import { store, save, log, pay, money, str, ask, context, userName, charName, timeText, storyTime, has } from './more-apps.js';
import { kit } from './more-apps-ui.js';

const id8 = () => Date.now().toString(36).slice(-4) + Math.random().toString(36).slice(2, 6);
const arr = (v, n = 40) => (Array.isArray(v) ? v : []).slice(0, n);
const num = (v, d = 0) => { const n = Number(String(v ?? '').replace(/[^0-9.\-]/g, '')); return Number.isFinite(n) ? n : d; };
const memNo = (v) => { const d = String(v ?? '').replace(/\D/g, '').slice(-4); return d ? '#' + d.padStart(4, '0') : ''; };
const rndNo = () => '#' + String(Math.floor(100 + Math.random() * 9800)).padStart(4, '0');

const CLUB = `Dom Dungeon ("the Dominant Dungeon") is a secret, ultra-exclusive BDSM club for the ultra-wealthy on Dungeon Island, a private tropical island near Fiji with mansions, event halls, beaches and yachts. Rules: masks inside every dungeon; phones and watches are surrendered at the dungeon door; no activity without a signed club standard contract (breaking this means expulsion); continuous consent at all times ("Good kinky sex is consensual sex"); Dominants must be worth at least one billion dollars; contracts last one year and the submissive chooses each year whether to renew; another Dominant may only approach a submissive after their contract ends (poaching); the club law team drafts contracts, settles disputes and treats complaints fairly no matter how rich the Dominant is; the monthly charity gala is mandatory and a Dominant who misses it is fined; the founder is anonymous and rumoured to still run things. Members are known inside the club by member number, not by name. Everything is tasteful: no explicit sexual detail anywhere in the app; limits and preferences use discreet, clinical club wording. Every member is a consenting adult.`;

const ROOMS = ['The Velvet Room', 'The Gilded Cage', 'The Library', 'The Oxblood Suite', 'The Glass Pavilion', 'The Cellar', 'The Moon Garden', 'The Black Lacquer Room'];
const PLACES = [['The Dungeon Wing', 'fa-dungeon', 'Masks on, phones at the door'], ['The Grand Hall', 'fa-landmark', 'Galas, signings and renewal nights'], ['Member Mansions', 'fa-house-chimney', 'Private villas on the hill'],
    ['The Harbour', 'fa-anchor', 'Yachts and tender boats'], ['White Sand Beach', 'fa-umbrella-beach', 'Cabanas and the beach bar'], ['The Law Team Offices', 'fa-scale-balanced', 'Contracts, hearings and complaints'],
    ['The Spa', 'fa-spa', 'Massage, baths and recovery'], ['The Helipad', 'fa-helicopter', 'Arrivals and departures']];

export function dungeon() {
    const s = store('dungeon');
    s.member = s.member && typeof s.member === 'object' ? s.member : {};
    s.contract = s.contract && typeof s.contract === 'object' ? s.contract : {};
    for (const k of ['hard', 'soft', 'perks']) s.contract[k] = arr(s.contract[k], 12);
    for (const [k, n] of [['history', 12], ['poach', 10], ['inbox', 40], ['complaints', 20], ['fines', 30], ['warnings', 20], ['hearings', 20], ['galas', 12], ['auction', 12],
        ['bookings', 20], ['concierge', 30], ['travel', 12], ['directory', 24], ['dms', 80], ['gossip', 40], ['founder', 12], ['notes', 40]]) s[k] = arr(s[k], n);
    s.villa = s.villa && typeof s.villa === 'object' ? s.villa : {};
    return s;
}
const isDom = (s) => /dom/i.test(s.member.role || '');
function note(s, text, icon = 'fa-bell') { s.notes.unshift({ id: 'n' + id8(), text: str(text, 160), icon, at: timeText(), unread: true }); s.notes = s.notes.slice(0, 40); }

/** Days left on the contract, counted from story time when the expiry date can be read. */
export function daysLeft(s = dungeon()) {
    const c = s.contract; if (!c.expires) return null;
    const end = new Date(c.expires); if (isNaN(end)) return c.days ?? null;
    return Math.max(0, Math.ceil((end - storyTime()) / 86400000));
}
function updateLine(s = dungeon()) {
    const c = s.contract, d = daysLeft(s), L = [];
    if (s.member.num) L.push(`${userName()} is Dom Dungeon member ${s.member.num} (${s.member.role || 'member'}, ${s.member.status || 'Active'}).`);
    if (c.partner) L.push(`Contract with ${c.partner}${c.partnerNum ? ` (${c.partnerNum})` : ''}${d != null ? `: ${d} days left` : ''}; renewal: ${c.renewal || 'Undecided'}.`);
    const g = s.galas.find((x) => !x.done); if (g) L.push(`Next gala: ${g.name} ${g.when}${g.rsvp ? ` (RSVP: ${g.rsvp})` : ''}.`);
    const b = s.bookings.find((x) => !x.done); if (b) L.push(`Booked ${b.room} ${b.when}.`);
    const f = s.fines.filter((x) => !x.paid); if (f.length) L.push(`Unpaid club fines: ${f.map((x) => money(x.amount)).join(', ')}.`);
    const cp = s.complaints.find((x) => x.status !== 'Closed'); if (cp) L.push(`A complaint is open with the law team.`);
    if (s.checked) L.push(`${userName()}'s phone is checked in at the dungeon door (token ${s.checked}).`);
    s.line = L.length ? `Dom Dungeon app: ${L.join(' ')}` : '';
}
const done = (s) => { updateLine(s); save(); };

// ── AI ──
export async function fillDungeon() {
    const s = dungeon();
    const o = await ask(`${context('Dom Dungeon', 14)}
${CLUB}
Set up ${userName()}'s Dom Dungeon member app from the story (or believably from the persona and card if the story hasn't shown it yet). If the story clearly has nothing to do with the club, still make a believable new membership.
Return JSON only: {"member":{"number":"4 digits","role":"Dominant|Submissive","status":"Active|Suspended|Under review","joined":"Month YYYY","netWorth":"e.g. $2.4B (Dominants only, else empty)","mask":"their club mask"},
"contract":{"partner":"the other party's name if ${userName()} knows it, else their member number","partnerNumber":"4 digits","signed":"Month D, YYYY","expires":"Month D, YYYY","renewal":"Undecided|Renewing|Not renewing","exclusive":true,"hard":["3-5 hard limits, discreet wording"],"soft":["2-4 soft limits"],"perks":["3-5 privileges, e.g. monthly allowance, villa access, gifts, how they may contact each other outside the club"]},
"history":[{"partner":"","years":"2024-2025","ended":"Renewed|Dissolved|Expired","note":""}],
"poaching":[{"number":"4 digits","note":"who is watching, discreetly","when":"when their interest can begin"}],
"inbox":[{"subject":"","body":"1-3 sentences from the law team","kind":"notice|review|contract|hearing"}],
"fines":[{"reason":"","amount":0}],"hearings":[{"what":"","when":""}],
"galas":[{"name":"","when":"","theme":"","dress":"dress code and mask"}],"auction":[{"item":"","bid":0,"leader":"member number"}],
"villa":{"name":"","yacht":"","berth":""},"travel":[{"what":"","when":""}],
"directory":[{"number":"4 digits","role":"Dominant|Submissive","note":"masked, one line, no real names"}],
"messages":[{"from":"4 digits","text":"a discreet message"}],"gossip":["3-5 anonymous rumours"]}`, 2600);
    const m = o.member || {};
    Object.assign(s.member, { num: memNo(m.number) || rndNo(), role: /sub/i.test(m.role) ? 'Submissive' : 'Dominant', status: str(m.status, 20) || 'Active', joined: str(m.joined, 30), worth: str(m.netWorth, 20), mask: str(m.mask, 60) });
    s.member.verified = isDom(s) ? true : false;
    const c = o.contract || {};
    s.contract = { partner: str(c.partner, 50), partnerNum: memNo(c.partnerNumber), signed: str(c.signed, 30), expires: str(c.expires, 30), renewal: ['Undecided', 'Renewing', 'Not renewing'].includes(c.renewal) ? c.renewal : 'Undecided',
        exclusive: c.exclusive !== false, hard: arr(c.hard, 8).map((x) => str(x, 80)).filter(Boolean), soft: arr(c.soft, 8).map((x) => str(x, 80)).filter(Boolean), perks: arr(c.perks, 8).map((x) => str(x, 90)).filter(Boolean) };
    s.history = arr(o.history, 8).map((h) => ({ partner: str(h.partner, 40), years: str(h.years, 20), ended: str(h.ended, 20), note: str(h.note, 120) })).filter((h) => h.partner || h.years);
    s.poach = arr(o.poaching, 6).map((p) => ({ num: memNo(p.number), note: str(p.note, 120), when: str(p.when, 40) }));
    s.inbox = arr(o.inbox, 6).map((x) => ({ id: 'l' + id8(), subject: str(x.subject, 80), body: str(x.body, 400), kind: str(x.kind, 20), at: timeText(), unread: true }));
    s.fines = arr(o.fines, 5).filter((f) => num(f.amount) > 0).map((f) => ({ id: 'f' + id8(), reason: str(f.reason, 80), amount: num(f.amount), paid: false }));
    s.hearings = arr(o.hearings, 4).map((h) => ({ id: 'h' + id8(), what: str(h.what, 100), when: str(h.when, 40), status: 'Scheduled' }));
    s.galas = arr(o.galas, 4).map((g) => ({ id: 'g' + id8(), name: str(g.name, 60), when: str(g.when, 40), theme: str(g.theme, 60), dress: str(g.dress, 100), rsvp: '', done: false }));
    s.auction = arr(o.auction, 5).map((a) => ({ id: 'a' + id8(), item: str(a.item, 80), bid: num(a.bid), leader: memNo(a.leader), mine: false }));
    const v = o.villa || {}; s.villa = { name: str(v.name, 50), yacht: str(v.yacht, 50), berth: str(v.berth, 30) };
    s.travel = arr(o.travel, 4).map((t) => ({ id: 't' + id8(), what: str(t.what, 80), when: str(t.when, 40) }));
    s.directory = arr(o.directory, 12).map((d) => ({ num: memNo(d.number), role: /sub/i.test(d.role) ? 'Submissive' : 'Dominant', note: str(d.note, 120) })).filter((d) => d.num);
    s.dms = arr(o.messages, 4).map((d) => ({ id: 'd' + id8(), with: memNo(d.from), from: memNo(d.from), text: str(d.text, 300), at: timeText(), unread: true }));
    s.gossip = arr(o.gossip, 6).map((g) => ({ id: 'w' + id8(), text: str(g, 200), at: timeText() })).filter((g) => g.text);
    s.filled = true; note(s, 'Your member app is set up.', 'fa-mask'); done(s);
    return true;
}
export async function refreshGossip() {
    const s = dungeon(), founder = Math.random() < 0.12;
    const o = await ask(`${context('Dom Dungeon gossip', 10)}
${CLUB}
Write 3 new anonymous rumours going around the club right now, fitting the story (by member number, never real names).${founder ? ' Also write one short, unsigned announcement from the anonymous founder: mysterious, formal, a little unsettling.' : ''}
Already posted: ${JSON.stringify(s.gossip.slice(0, 6).map((g) => g.text))}
Return JSON only: {"gossip":[""]${founder ? ',"founder":""' : ''}}`, 700);
    const g = arr(o.gossip, 4).map((t) => ({ id: 'w' + id8(), text: str(t, 200), at: timeText() })).filter((x) => x.text);
    s.gossip = [...g, ...s.gossip].slice(0, 40);
    if (founder && str(o.founder)) { s.founder.unshift({ id: 'x' + id8(), text: str(o.founder, 300), at: timeText(), unread: true }); note(s, 'A message from the founder.', 'fa-crown'); }
    done(s); return g.length;
}
export async function sendDm(to, text) {
    const s = dungeon(); to = memNo(to); text = str(text, 400); if (!to || !text) return;
    s.dms.push({ id: 'd' + id8(), with: to, from: 'me', text, at: timeText() }); save();
    log(`sent a discreet Dom Dungeon message to member ${to}: "${text}"`);
    const who = s.directory.find((d) => d.num === to);
    const o = await ask(`${context('Dom Dungeon messages', 8)}
${CLUB}
${userName()} (member ${s.member.num}, ${s.member.role}) sent a discreet, vanishing message to member ${to}${who ? ` (${who.role}; ${who.note})` : ''}. Messages so far: ${JSON.stringify(s.dms.filter((d) => d.with === to).slice(-6).map((d) => `${d.from === 'me' ? 'me' : d.from}: ${d.text}`))}
Write member ${to}'s reply: short, discreet, in character. If the member is the character from the story, write as them. Return JSON only: {"reply":""}`, 400);
    if (str(o.reply)) { s.dms.push({ id: 'd' + id8(), with: to, from: to, text: str(o.reply, 400), at: timeText(), unread: true }); note(s, `New message from ${to}`, 'fa-envelope'); }
    done(s);
}
export async function fileComplaint(text) {
    const s = dungeon(); text = str(text, 600); if (!text) return;
    const c = { id: 'c' + id8(), text, at: timeText(), status: 'Received' }; s.complaints.unshift(c); save();
    log('filed a private complaint with the Dom Dungeon law team.');
    const o = await ask(`${context('Dom Dungeon law team', 8)}
${CLUB}
${userName()} (member ${s.member.num}, ${s.member.role}) just filed this private complaint with the club law team: "${text}". Write the law team's formal, fair reply (they take every complaint seriously no matter how rich the Dominant is), and whether a hearing is set.
Return JSON only: {"subject":"","body":"2-4 sentences","hearing":{"what":"","when":""}}`, 600);
    s.inbox.unshift({ id: 'l' + id8(), subject: str(o.subject, 80) || 'Your complaint', body: str(o.body, 500), kind: 'review', at: timeText(), unread: true });
    c.status = 'Under review';
    if (o.hearing?.what) s.hearings.unshift({ id: 'h' + id8(), what: str(o.hearing.what, 100), when: str(o.hearing.when, 40), status: 'Scheduled' });
    note(s, 'The law team replied to your complaint.', 'fa-scale-balanced'); done(s);
}
export async function askConcierge(text) {
    const s = dungeon(); text = str(text, 300); if (!text) return;
    const r = { id: 'q' + id8(), text, at: timeText(), reply: '', status: 'Sent' }; s.concierge.unshift(r); save();
    const o = await ask(`${context('Dom Dungeon concierge', 6)}
${CLUB}
${userName()} asked the island concierge: "${text}". Reply as the discreet, luxurious concierge: confirm what will happen and when, and a price in dollars if it costs anything (0 if included).
Return JSON only: {"reply":"1-2 sentences","price":0}`, 400);
    r.reply = str(o.reply, 300); r.status = 'Confirmed'; const p = num(o.price);
    if (p > 0 && pay(-p, `Dom Dungeon concierge`, 'другое')) r.paid = p;
    log(`asked the Dom Dungeon concierge: "${text}". ${r.reply}`); done(s);
}

// ── Plain actions ──
export function setRenewal(v) { const s = dungeon(); s.contract.renewal = v; note(s, `Renewal set to ${v}.`, 'fa-file-signature'); done(s); log(`set their Dom Dungeon contract renewal to "${v}" in the member app.`); }
export function rsvp(id, v) { const s = dungeon(), g = s.galas.find((x) => x.id === id); if (!g) return; g.rsvp = v; done(s); log(`RSVP'd "${v}" to the Dom Dungeon gala "${g.name}" (${g.when}).${v === 'No' && isDom(s) ? ' As a Dominant, missing a gala means a fine.' : ''}`); }
export function attended(id) { const s = dungeon(), g = s.galas.find((x) => x.id === id); if (!g) return; g.done = true; g.went = g.rsvp !== 'No'; if (!g.went && isDom(s)) { const f = { id: 'f' + id8(), reason: `Missed gala: ${g.name}`, amount: 50000, paid: false }; s.fines.unshift(f); note(s, `Fined ${money(f.amount)} for missing ${g.name}.`, 'fa-gavel'); } done(s); }
export function bid(id, amount) { const s = dungeon(), a = s.auction.find((x) => x.id === id); amount = num(amount); if (!a || amount <= a.bid) return false; a.bid = amount; a.leader = s.member.num; a.mine = true; done(s); log(`bid ${money(amount)} on "${a.item}" in the Dom Dungeon charity auction.`); return true; }
export function payFine(id) { const s = dungeon(), f = s.fines.find((x) => x.id === id); if (!f || f.paid) return; pay(-f.amount, 'Dom Dungeon fine', 'другое'); f.paid = true; done(s); log(`paid a ${money(f.amount)} Dom Dungeon fine (${f.reason}).`); }
export function book(room, theme, when) { const s = dungeon(); const b = { id: 'b' + id8(), room: str(room, 40), theme: str(theme, 60), when: str(when, 40), done: false }; s.bookings.unshift(b); note(s, `${b.room} booked for ${b.when}.`, 'fa-key'); done(s); log(`booked ${b.room}${b.theme ? ` (${b.theme})` : ''} in the Dom Dungeon for ${b.when}.`); }
export function goTo(place) { log(`headed to ${place} on Dungeon Island (checked the club map).`); }
export function checkIn() { const s = dungeon(); s.checked = 'T-' + String(Math.floor(100 + Math.random() * 900)); done(s); log(`surrendered their phone at the dungeon door (token ${s.checked}) and put on their mask.`); }
export function collect() { const s = dungeon(); const t = s.checked; s.checked = ''; done(s); log(`collected their phone from the dungeon staff (token ${t}).`); }

// ── Screen ──
let STYLED = false;
function style() {
    if (STYLED || document.getElementById('gp-dd-css')) return; STYLED = true;
    const e = document.createElement('style'); e.id = 'gp-dd-css';
    e.textContent = `.gp-ma[data-app^=dungeon]{--a:#b8923f;background:#0b0a0c;color:#f1e9e4}
.gp-ma[data-app^=dungeon] .gp-ma-top{background:linear-gradient(135deg,#1a0a10,#0b0a0c);border-bottom:1px solid rgba(201,162,74,.45)}
.gp-ma[data-app^=dungeon] .gp-ma-top h2{font-family:Cinzel,'Trajan Pro',Georgia,serif;letter-spacing:2px;color:#e7c98a;text-transform:uppercase;font-size:15px}
.gp-ma[data-app^=dungeon] .gp-ma-ib{background:rgba(201,162,74,.14);color:#e7c98a}
.gp-ma[data-app^=dungeon] .gp-ma-tabs{background:#121014;border-color:rgba(201,162,74,.25)}
.gp-ma[data-app^=dungeon] .gp-ma-tabs button{background:transparent;border-color:rgba(201,162,74,.3);color:#cdbfb6}
.gp-ma[data-app^=dungeon] .gp-ma-tabs button[aria-pressed=true]{background:#b8923f;border-color:#b8923f;color:#120c05}
.gp-ma[data-app^=dungeon] .gp-ma-card{background:#151217;border-color:rgba(201,162,74,.25)}
.gp-ma[data-app^=dungeon] .gp-ma-sm,.gp-ma[data-app^=dungeon] .gp-ma-empty{color:#b3a79f}
.gp-ma[data-app^=dungeon] .gp-ma-h{color:#d9b45a;font-family:Cinzel,Georgia,serif}
.gp-ma[data-app^=dungeon] .gp-ma-btn{color:#120c05;background:linear-gradient(135deg,#8a6a2c,#e7c98a)}
.gp-ma[data-app^=dungeon] .gp-ma-btn.alt{background:rgba(201,162,74,.12);color:#e7c98a}
.gp-ma[data-app^=dungeon] .gp-ma-btn.bad{background:rgba(179,18,27,.2);color:#ff9fa6}
.gp-ma[data-app^=dungeon] .gp-ma-dot{background:rgba(201,162,74,.14);color:#e7c98a}
.gp-ma[data-app^=dungeon] .gp-ma-chip{background:rgba(201,162,74,.16);color:#e7c98a}
.gp-ma[data-app^=dungeon] .gp-ma-chip.red{background:rgba(179,18,27,.22);color:#ff9fa6}
.gp-ma[data-app^=dungeon] input:not([type=checkbox]),.gp-ma[data-app^=dungeon] select,.gp-ma[data-app^=dungeon] textarea{background:#0f0d10;color:#f1e9e4;border-color:rgba(201,162,74,.3)}
.gp-ma[data-app^=dungeon] .gp-ma-form label{color:#b3a79f}
.gp-ma[data-app^=dungeon] .gp-ma-bubble{background:#1c181f}
.gp-ma[data-app^=dungeon] .gp-ma-bubble.me{background:#5a1020;color:#fff}
.gp-ma[data-app^=dungeon] .gp-ma-bar{background:rgba(255,255,255,.08)}
.gp-ma[data-app^=dungeon] .gp-ma-bar i{background:linear-gradient(90deg,#7a1026,#e7c98a)}
.gp-dd-card{position:relative;overflow:hidden;border-radius:18px;padding:16px;background:linear-gradient(135deg,#1a0a10,#0b0a0c 55%,#2a1a08);border:1px solid rgba(201,162,74,.55);color:#fff3dc}
.gp-dd-card:after{content:"";position:absolute;inset:0;background:linear-gradient(110deg,transparent 40%,rgba(255,226,160,.14) 50%,transparent 60%) 0 0/300% 100% no-repeat;animation:gpddsh 7s ease-in-out infinite;pointer-events:none}
@keyframes gpddsh{0%,100%{background-position:110% 0}50%{background-position:-10% 0}}
.gp-dd-card .club{font-family:Cinzel,Georgia,serif;font-size:11px;letter-spacing:3px;color:#d9b45a}
.gp-dd-card .no{font-family:Cinzel,Georgia,serif;font-size:30px;font-weight:700;margin:6px 0 2px}
.gp-dd-card .mask{font-size:40px;position:absolute;right:14px;top:12px;opacity:.9}
.gp-dd-big{font-family:'Cormorant Garamond',Georgia,serif;font-size:36px;font-weight:700;color:#fff3dc;line-height:1}
.gp-dd-motto{text-align:center;font-family:Cinzel,Georgia,serif;font-size:9px;letter-spacing:3px;color:rgba(217,180,90,.75);padding:6px 0 2px}
.gp-dd-lock{display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:10px;padding:40px 16px}
.gp-dd-lock i{font-size:44px;color:#e7c98a}`;
    document.head.appendChild(e);
}

export function screen() {
    style();
    const { esc, ic, btn, busyBtn, empty, tabs, tab, opt, run, toast, ui } = kit;
    const s = dungeon(), t = tab('dungeon', 'member');
    const v = ui.view.dungeon || '';
    const act = {
        fill: () => run('fill', async () => { await fillDungeon(); toast('Welcome to Dom Dungeon', 'fa-mask'); }),
        checkin: () => { checkIn(); toast(`Phone checked in · token ${s.checked}`, 'fa-lock'); },
        collect: () => { collect(); toast('Phone collected', 'fa-unlock'); },
        renew: (a) => { setRenewal(a); toast(`Renewal: ${a}`, 'fa-file-signature'); },
        rsvp: (a) => { const [id, val] = a.split('|'); rsvp(id, val); toast(`RSVP: ${val}`, 'fa-champagne-glasses'); },
        went: (id) => attended(id),
        payfine: (id) => { payFine(id); toast('Fine paid', 'fa-gavel'); },
        readl: (id) => { const m = s.inbox.find((x) => x.id === id); if (m) { m.unread = false; m.open = !m.open; save(); } },
        gossip: () => run('gossip', async () => toast(`${await refreshGossip()} new whispers`, 'fa-eye')),
        go: (p) => { goTo(p); toast(`Heading to ${p}`, 'fa-location-dot'); },
        chat: (n) => { ui.view.dungeon = 'dm:' + n; s.dms.forEach((d) => { if (d.with === n) d.unread = false; }); save(); },
        readf: (id) => { const f = s.founder.find((x) => x.id === id); if (f) { f.unread = false; save(); } },
        clear: () => { s.notes.forEach((n) => { n.unread = false; }); save(); },
        'form:bid': (d) => { if (bid(d.id, d.amount)) toast('Bid placed', 'fa-gavel'); else toast('Bid must be higher than the current one', 'fa-circle-exclamation'); },
        'form:book': (d) => { book(d.room, d.theme, d.when); toast('Room booked', 'fa-key'); },
        'form:complaint': (d) => run('complaint', async () => { await fileComplaint(d.text); toast('The law team has your complaint', 'fa-scale-balanced'); }),
        'form:concierge': (d) => run('concierge', async () => { await askConcierge(d.text); toast('The concierge confirmed', 'fa-bell-concierge'); }),
        'form:dm': (d) => run('dm', async () => { await sendDm(d.to || v.slice(3), d.text); }),
        'form:travel': (d) => { s.travel.unshift({ id: 't' + id8(), what: str(d.what, 80), when: str(d.when, 40) }); done(s); log(`arranged travel on Dungeon Island: ${d.what} (${d.when}).`); },
    };
    if (!s.filled) return { title: 'Dom Dungeon', act, body: `<div class="gp-dd-lock">${ic('fa-mask')}<b>Members only</b><div class="gp-ma-sm">The AI reads your persona, the character card and the story to set up your membership, contract, galas and the island.</div></div>${busyBtn('fill', 'fill', 'Fill my membership', 'fa-wand-magic-sparkles')}` };
    if (s.checked) return { title: 'Dom Dungeon', act, body: `<div class="gp-dd-lock">${ic('fa-lock')}<b>Phone checked in at the dungeon door</b><div class="gp-ma-sm">Token ${esc(s.checked)} · Masks on, devices stay with the staff.</div></div>${btn('collect', 'Collect my phone', 'fa-unlock', 'gp-ma-big')}` };

    const c = s.contract, d = daysLeft(s), unread = s.notes.filter((n) => n.unread).length;
    let body = '';
    if (v.startsWith('dm:')) {
        const n = v.slice(3);
        body = `${s.dms.filter((x) => x.with === n).map((x) => `<div class="gp-ma-bubble ${x.from === 'me' ? 'me' : ''}">${esc(x.text)}<div class="gp-ma-sm">${esc(x.at)}</div></div>`).join('')}
            <form class="gp-ma-form" data-form="dm"><input name="text" required maxlength="400" placeholder="A discreet message"><button class="gp-ma-btn" type="submit" ${ui.busy ? 'disabled' : ''}>${ui.busy === 'dm' ? ic('fa-spinner fa-spin') : ic('fa-paper-plane')} Send</button></form>
            <div class="gp-ma-sm">Messages vanish after they are read, outside this phone.</div>`;
        return { title: `Member ${n}`, back: true, act, body };
    }
    if (t === 'member') {
        body = `<div class="gp-dd-card"><span class="mask">🎭</span><div class="club">DOM DUNGEON · MEMBER</div><div class="no">${esc(s.member.num)}</div><div>${esc(s.member.role || '')}${s.member.joined ? ` · since ${esc(s.member.joined)}` : ''}</div>${s.member.mask ? `<div class="gp-ma-sm" style="color:#d8c8b8">Mask: ${esc(s.member.mask)}</div>` : ''}</div>
            <div class="gp-ma-card gp-ma-row"><span class="gp-ma-dot">${ic('fa-id-badge')}</span><span class="gp-ma-grow"><b>Membership status</b><div class="gp-ma-sm">Reviewed yearly by the law team</div></span><span class="gp-ma-chip ${/active/i.test(s.member.status) ? '' : 'red'}">${esc(s.member.status || 'Active')}</span></div>
            ${isDom(s) ? `<div class="gp-ma-card gp-ma-row"><span class="gp-ma-dot">${ic('fa-gem')}</span><span class="gp-ma-grow"><b>Net worth verification</b><div class="gp-ma-sm">Dominants must be worth at least $1B</div></span><span class="gp-ma-chip">${ic('fa-circle-check')} ${esc(s.member.worth || 'Verified')}</span></div>` : ''}
            ${btn('checkin', 'Entering the dungeon: check in my phone', 'fa-lock', 'gp-ma-big')}
            <div class="gp-ma-h">Notifications ${unread ? `<span class="gp-ma-chip red">${unread}</span>` : ''}</div>
            ${s.notes.length ? s.notes.slice(0, 12).map((n) => `<div class="gp-ma-card gp-ma-row"><span class="gp-ma-dot">${ic(n.icon)}</span><span class="gp-ma-grow">${n.unread ? '<b>' : ''}${esc(n.text)}${n.unread ? '</b>' : ''}<div class="gp-ma-sm">${esc(n.at)}</div></span></div>`).join('') + (unread ? btn('clear', 'Mark all read', 'fa-check', 'alt') : '') : empty('fa-bell', 'No notifications', '')}`;
    } else if (t === 'contract') {
        body = c.partner || c.expires ? `<div class="gp-ma-card"><div class="gp-ma-h" style="margin:0">Renewal countdown</div><div class="gp-dd-big">${d != null ? `${d} days` : '—'}</div><div class="gp-ma-sm">Signed ${esc(c.signed || '—')} · expires ${esc(c.expires || '—')}</div>
                ${d != null ? `<div class="gp-ma-bar"><i style="width:${Math.max(2, Math.min(100, Math.round((d / 365) * 100)))}%"></i></div>` : ''}
                <div class="gp-ma-sm">${isDom(s) ? 'Your submissive decides whether to renew.' : 'The decision is yours and stays private until you sign.'}</div>
                ${!isDom(s) ? `<div class="gp-ma-btns">${['Renewing', 'Undecided', 'Not renewing'].map((x) => btn('renew', x, x === 'Renewing' ? 'fa-file-signature' : x === 'Not renewing' ? 'fa-file-circle-xmark' : 'fa-hourglass-half', c.renewal === x ? '' : 'alt', x)).join('')}</div>` : `<span class="gp-ma-chip">Renewal: ${esc(c.renewal || 'Undecided')}</span>`}</div>
            <div class="gp-ma-card"><div class="gp-ma-h" style="margin:0">My contract</div><b>${esc(c.partner || '')} ${c.partnerNum ? `<span class="gp-ma-sm">${esc(c.partnerNum)}</span>` : ''}</b><div class="gp-ma-sm">${c.exclusive ? 'Exclusive' : 'Not exclusive'} · club standard contract · witnessed by the law team</div></div>
            <div class="gp-ma-card"><div class="gp-ma-h" style="margin:0">Limits schedule</div><div><b>Hard limits</b></div>${c.hard.map((x) => `<div class="gp-ma-sm">${ic('fa-ban')} ${esc(x)}</div>`).join('') || '<div class="gp-ma-sm">None listed</div>'}<div><b>Soft limits</b></div>${c.soft.map((x) => `<div class="gp-ma-sm">${ic('fa-circle-half-stroke')} ${esc(x)}</div>`).join('') || '<div class="gp-ma-sm">None listed</div>'}</div>
            <div class="gp-ma-card"><div class="gp-ma-h" style="margin:0">Privileges and perks</div>${c.perks.map((x) => `<div>${ic('fa-gift')} ${esc(x)}</div>`).join('') || '<div class="gp-ma-sm">None listed</div>'}</div>` : empty('fa-file-contract', 'No contract', 'No activity without a signed club standard contract.');
        body += `<div class="gp-ma-h">Poaching window</div>${s.poach.length ? s.poach.map((p) => `<div class="gp-ma-card gp-ma-row"><span class="gp-ma-dot">${ic('fa-eye')}</span><span class="gp-ma-grow"><b>${esc(p.num)}</b><div class="gp-ma-sm">${esc(p.note)}</div></span><span class="gp-ma-sm">${esc(p.when)}</span></div>`).join('') : empty('fa-eye-slash', 'Nobody circling', '')}
            <div class="gp-ma-sm">Other Dominants may only approach once a contract has ended.</div>
            <div class="gp-ma-h">Contract history</div>${s.history.length ? s.history.map((h) => `<div class="gp-ma-card gp-ma-row"><span class="gp-ma-dot">${ic('fa-clock-rotate-left')}</span><span class="gp-ma-grow"><b>${esc(h.partner)}</b> <span class="gp-ma-sm">${esc(h.years)}</span><div class="gp-ma-sm">${esc(h.note)}</div></span><span class="gp-ma-chip">${esc(h.ended)}</span></div>`).join('') : empty('fa-clock-rotate-left', 'No past contracts', '')}`;
    } else if (t === 'law') {
        const owed = s.fines.filter((f) => !f.paid);
        body = `<div class="gp-ma-h">Law team inbox</div>${s.inbox.length ? s.inbox.map((m) => `<div class="gp-ma-card" data-do="readl" data-arg="${m.id}" style="cursor:pointer"><div class="gp-ma-row"><span class="gp-ma-dot">${ic('fa-scale-balanced')}</span><span class="gp-ma-grow">${m.unread ? '<b>' : ''}${esc(m.subject)}${m.unread ? '</b>' : ''}<div class="gp-ma-sm">${esc(m.at)}</div></span></div>${m.open ? `<p>${esc(m.body)}</p>` : ''}</div>`).join('') : empty('fa-inbox', 'No notices', '')}
            <div class="gp-ma-h">Fines and warnings</div>${owed.length ? owed.map((f) => `<div class="gp-ma-card gp-ma-row"><span class="gp-ma-grow"><b>${esc(f.reason)}</b><div class="gp-ma-sm">${esc(money(f.amount))}</div></span>${btn('payfine', 'Pay', 'fa-money-bill', '', f.id)}</div>`).join('') : '<div class="gp-ma-sm">No fines owed.</div>'}
            ${s.warnings.map((w) => `<div class="gp-ma-card gp-ma-row"><span class="gp-ma-dot">${ic('fa-triangle-exclamation')}</span><span class="gp-ma-grow">${esc(w.text || w)}</span></div>`).join('')}
            <div class="gp-ma-h">Hearing schedule</div>${s.hearings.length ? s.hearings.map((h) => `<div class="gp-ma-card gp-ma-row"><span class="gp-ma-dot">${ic('fa-gavel')}</span><span class="gp-ma-grow"><b>${esc(h.what)}</b><div class="gp-ma-sm">${esc(h.when)}</div></span><span class="gp-ma-chip">${esc(h.status)}</span></div>`).join('') : '<div class="gp-ma-sm">No hearings scheduled.</div>'}
            <div class="gp-ma-h">File a complaint</div><div class="gp-ma-card"><div class="gp-ma-sm">Private. Only the law team sees this. They take it seriously no matter who it's about.</div>
            <form class="gp-ma-form" data-form="complaint"><textarea name="text" required maxlength="600" placeholder="What happened?"></textarea><button class="gp-ma-btn" type="submit" ${ui.busy ? 'disabled' : ''}>${ui.busy === 'complaint' ? ic('fa-spinner fa-spin') : ic('fa-paper-plane')} Send to the law team</button></form>
            ${s.complaints.map((x) => `<div class="gp-ma-sm">${esc(x.at)} · <b>${esc(x.status)}</b></div>`).join('')}</div>`;
    } else if (t === 'galas') {
        body = `<div class="gp-ma-h">Gala calendar</div>${s.galas.length ? s.galas.map((g) => `<div class="gp-ma-card ${g.done ? 'gp-ma-done' : ''}"><div class="gp-ma-row"><span class="gp-ma-dot">${ic('fa-champagne-glasses')}</span><span class="gp-ma-grow"><b>${esc(g.name)}</b><div class="gp-ma-sm">${esc(g.when)}</div></span>${g.rsvp ? `<span class="gp-ma-chip ${g.rsvp === 'No' ? 'red' : ''}">${esc(g.rsvp)}</span>` : ''}</div>
                ${g.theme ? `<div><b>Theme:</b> ${esc(g.theme)}</div>` : ''}${g.dress ? `<div class="gp-ma-sm">Dress code: ${esc(g.dress)}</div>` : ''}
                ${g.done ? `<div class="gp-ma-sm">${g.went ? 'Attended' : 'Missed'}</div>` : `<div class="gp-ma-btns">${btn('rsvp', 'Attending', 'fa-check', g.rsvp === 'Yes' ? '' : 'alt', g.id + '|Yes')}${btn('rsvp', 'Can’t go', 'fa-xmark', g.rsvp === 'No' ? 'bad' : 'alt', g.id + '|No')}${btn('went', 'Mark as over', 'fa-flag-checkered', 'alt', g.id)}</div>`}
                ${isDom(s) && !g.done ? '<div class="gp-ma-sm">Attendance is mandatory for Dominants. Missing it means a fine.</div>' : ''}</div>`).join('') : empty('fa-champagne-glasses', 'No galas announced', '')}
            <div class="gp-ma-h">Charity auction</div>${s.auction.length ? s.auction.map((a) => `<div class="gp-ma-card"><div class="gp-ma-row"><span class="gp-ma-grow"><b>${esc(a.item)}</b><div class="gp-ma-sm">Leading: ${esc(a.mine ? 'You' : a.leader || '—')}</div></span><b>${esc(money(a.bid))}</b></div>
                <form class="gp-ma-form" data-form="bid"><input type="hidden" name="id" value="${a.id}"><div class="gp-ma-two"><input name="amount" inputmode="numeric" required placeholder="Your bid"><button class="gp-ma-btn" type="submit">${ic('fa-gavel')} Bid</button></div></form></div>`).join('') : empty('fa-gavel', 'No lots yet', '')}`;
    } else if (t === 'island') {
        body = `<div class="gp-ma-h">Dungeon room booking</div><div class="gp-ma-card"><div class="gp-ma-sm">Masks on inside. Phones stay at the door.</div>
            <form class="gp-ma-form" data-form="book"><label>Room<select name="room">${ROOMS.map((r) => opt(r, '')).join('')}</select></label><div class="gp-ma-two"><label>Theme<input name="theme" maxlength="60" placeholder="Candlelit, silk"></label><label>When<input name="when" required maxlength="40" placeholder="Sat 10 PM"></label></div><button class="gp-ma-btn" type="submit">${ic('fa-key')} Book</button></form>
            ${s.bookings.slice(0, 5).map((b) => `<div class="gp-ma-row"><span class="gp-ma-grow"><b>${esc(b.room)}</b> <span class="gp-ma-sm">${esc(b.theme)}</span></span><span class="gp-ma-sm">${esc(b.when)}</span></div>`).join('')}</div>
            <div class="gp-ma-h">Villa and yacht</div><div class="gp-ma-card">${s.villa.name ? `<div>${ic('fa-house-chimney')} ${esc(s.villa.name)}</div>` : ''}${s.villa.yacht ? `<div>${ic('fa-sailboat')} ${esc(s.villa.yacht)}${s.villa.berth ? ` · berth ${esc(s.villa.berth)}` : ''}</div>` : ''}${!s.villa.name && !s.villa.yacht ? '<div class="gp-ma-sm">No villa or yacht on file.</div>' : ''}</div>
            <div class="gp-ma-h">Concierge</div><div class="gp-ma-card"><form class="gp-ma-form" data-form="concierge"><input name="text" required maxlength="300" placeholder="Champagne to the villa, a massage at 4, flowers…"><button class="gp-ma-btn" type="submit" ${ui.busy ? 'disabled' : ''}>${ui.busy === 'concierge' ? ic('fa-spinner fa-spin') : ic('fa-bell-concierge')} Ask the concierge</button></form>
            ${s.concierge.slice(0, 5).map((q) => `<div><b>${esc(q.text)}</b><div class="gp-ma-sm">${esc(q.reply || q.status)}${q.paid ? ` · ${esc(money(q.paid))}` : ''}</div></div>`).join('')}</div>
            <div class="gp-ma-h">Island map</div>${PLACES.map(([n, i, dsc]) => `<div class="gp-ma-card gp-ma-row"><span class="gp-ma-dot">${ic(i)}</span><span class="gp-ma-grow"><b>${esc(n)}</b><div class="gp-ma-sm">${esc(dsc)}</div></span>${btn('go', 'Go', 'fa-location-arrow', 'alt', n)}</div>`).join('')}
            <div class="gp-ma-h">Travel and arrivals</div>${s.travel.map((x) => `<div class="gp-ma-card gp-ma-row"><span class="gp-ma-dot">${ic('fa-helicopter')}</span><span class="gp-ma-grow"><b>${esc(x.what)}</b><div class="gp-ma-sm">${esc(x.when)}</div></span></div>`).join('')}
            <form class="gp-ma-form" data-form="travel"><div class="gp-ma-two"><input name="what" required maxlength="80" placeholder="Jet to Nadi, tender to the yacht"><input name="when" required maxlength="40" placeholder="Fri 6 PM"></div><button class="gp-ma-btn alt" type="submit">${ic('fa-plane-arrival')} Arrange travel</button></form>`;
    } else {
        const threads = [...new Set(s.dms.map((x) => x.with))];
        body = `${s.founder.length ? `<div class="gp-ma-h">From the founder</div>${s.founder.map((f) => `<div class="gp-dd-card" data-do="readf" data-arg="${f.id}"><div class="club">${ic('fa-crown')} UNSIGNED · ${esc(f.at)}</div><p style="margin:6px 0 0;font-family:Georgia,serif;font-style:italic">${esc(f.text)}</p></div>`).join('')}` : ''}
            <div class="gp-ma-h">Discreet messages</div>${threads.length ? threads.map((n) => { const last = s.dms.filter((x) => x.with === n).slice(-1)[0], un = s.dms.some((x) => x.with === n && x.unread); return `<div class="gp-ma-card gp-ma-row" data-do="chat" data-arg="${esc(n)}" style="cursor:pointer"><span class="gp-ma-dot">${ic('fa-user-secret')}</span><span class="gp-ma-grow">${un ? '<b>' : ''}${esc(n)}${un ? '</b>' : ''}<div class="gp-ma-sm">${esc(str(last?.text, 60))}</div></span>${un ? '<span class="gp-ma-chip red">new</span>' : ''}</div>`; }).join('') : ''}
            <form class="gp-ma-form" data-form="dm"><div class="gp-ma-two"><select name="to">${s.directory.map((m) => opt(m.num, '', `${m.num} · ${m.role}`)).join('')}${s.contract.partnerNum ? opt(s.contract.partnerNum, '', `${s.contract.partnerNum} · my contract`) : ''}</select><input name="text" required maxlength="400" placeholder="Message"></div><button class="gp-ma-btn" type="submit" ${ui.busy ? 'disabled' : ''}>${ui.busy === 'dm' ? ic('fa-spinner fa-spin') : ic('fa-paper-plane')} Send discreetly</button></form>
            <div class="gp-ma-h">Club gossip feed</div>${busyBtn('gossip', 'gossip', 'New whispers', 'fa-eye', 'gp-ma-big alt')}${s.gossip.slice(0, 12).map((g) => `<div class="gp-ma-card gp-ma-row"><span class="gp-ma-dot">${ic('fa-mask')}</span><span class="gp-ma-grow">${esc(g.text)}<div class="gp-ma-sm">${esc(g.at)}</div></span></div>`).join('')}
            <div class="gp-ma-h">Members directory</div>${s.directory.map((m) => `<div class="gp-ma-card gp-ma-row"><span class="gp-ma-dot">🎭</span><span class="gp-ma-grow"><b>${esc(m.num)}</b> <span class="gp-ma-chip">${esc(m.role)}</span><div class="gp-ma-sm">${esc(m.note)}</div></span>${btn('chat', 'Message', 'fa-envelope', 'alt', m.num)}</div>`).join('') || empty('fa-users', 'No members listed', '')}`;
    }
    return { title: 'Dom Dungeon', tabs: tabs('dungeon', [['member', `Member${unread ? ` (${unread})` : ''}`], ['contract', 'Contract'], ['law', 'Law team'], ['galas', 'Galas'], ['island', 'Island'], ['social', 'Social']]), act,
        body: body + `<div class="gp-dd-motto">GOOD KINKY SEX IS CONSENSUAL SEX</div>` + busyBtn('fill', 'fill', 'Fill my membership again', 'fa-rotate', 'gp-ma-big alt') };
}
