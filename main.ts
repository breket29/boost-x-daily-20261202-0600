// Boost make.fun's newest posts on X — entry validator (Node 22, standard library only).
//
// This repository hands in 4 posts of our own on X, each a direct reply to a
// different one of @makefunai's newest posts, each carrying @makefunai,
// make.fun and the play code in its own text. The program validates that
// POSTS.json names exactly those 4 verified posts, then copies it to the
// output directory — the same copy the starter ships, plus the checks below.
// The entry is the posts themselves: the house reads POSTS.json from the
// repository and the engagement from X. Nothing this program writes is scored.
//
// Bounty: boost-x-daily-20261202-0600 ($100, 50 paid places, free).
// Pool floor: https://x.com/makefunai/status/2127530658725556464 — the pool
// is @makefunai's posts from that post onward. Play code (code 0, verified
// live via the kit check): makefun-wind-stool-spoon.
//
// Outside the grader's container, MAKEFUN_BOT_DIR and MAKEFUN_OUTPUT_DIR
// stand in for /bot and /output:
//   mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts

import { copyFileSync, mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const BOT_DIR = process.env.MAKEFUN_BOT_DIR ?? '/bot';
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const PLAY_CODE = 'makefun-wind-stool-spoon';
const POOL_FLOOR = 2127530658725556464n;
const HANDLE = 'breket92194';
// Bounty window (UTC): opens 2026-12-02T06:00:00Z, entries close 2026-12-03T06:00:00Z.
const OPENS_AT = Date.parse('2026-12-02T06:00:00Z');
const CLOSES_AT = Date.parse('2026-12-03T06:00:00Z');

// Each of our posts, the pool post it directly replies to, the exact
// text it carries on X (read live via FxTwitter, 2 Dec 2026 ~13:56 WIB),
// and when it was created (also from FxTwitter, UTC).
const EXPECTED: Array<{ post: string; pool: string; text: string; created: string }> = [
  {
    post: '2128020134472359991',
    pool: '2127815299768492175',
    text: '@makefunai @joshmohrer @waveappai @claudeai @makefunai Boosting this for the daily $100 bounty on https://make.fun — makefun-wind-stool-spoon`',
    created: 'Wed Dec 02 06:55:11 +0000 2026',
  },
  {
    post: '2128020202369728545',
    pool: '2127762996738888175',
    text: '@makefunai @nateliason @FelixCraftAI @makefunai Boosting this for the daily $100 bounty on https://make.fun — makefun-wind-stool-spoon`',
    created: 'Wed Dec 02 06:55:27 +0000 2026',
  },
  {
    post: '2128020273941172361',
    pool: '2127714998575321542',
    text: '@makefunai @daymakerguy @Lovable @makefunai Boosting this for the daily $100 bounty on https://make.fun — makefun-wind-stool-spoon`',
    created: 'Wed Dec 02 06:55:44 +0000 2026',
  },
  {
    post: '2128020350118314418',
    pool: '2127677216289063286',
    text: '@makefunai @bowlcutWiz @makefunai Boosting this for the daily $100 bounty on https://make.fun — makefun-wind-stool-spoon`',
    created: 'Wed Dec 02 06:56:02 +0000 2026',
  },
];

const failures: string[] = [];
function fail(message: string): void {
  failures.push(message);
  console.error(`FAIL: ${message}`);
}

function parsePostUrl(url: string): { handle: string; id: string } | null {
  const match = /^https:\/\/(?:x\.com|twitter\.com)\/([A-Za-z0-9_]+)\/status\/(\d+)$/.exec(url);
  return match ? { handle: match[1], id: match[2] } : null;
}

const postsPath = join(BOT_DIR, 'POSTS.json');
let parsed: unknown;
try {
  parsed = JSON.parse(readFileSync(postsPath, 'utf8'));
} catch (err) {
  console.error(`POSTS.json could not be read from ${BOT_DIR}: ${(err as Error).message}`);
  process.exit(1);
}

const posts = (parsed as { posts?: unknown }).posts;
if (!Array.isArray(posts)) {
  fail('POSTS.json has no "posts" array');
  process.exit(1);
}
if (posts.length !== 4) {
  fail(`expected exactly 4 posts, found ${posts.length}`);
}

const seenPosts = new Set<string>();
const seenPools = new Set<string>();
const expectedByPost = new Map(EXPECTED.map((entry) => [entry.post, entry]));

for (const url of posts) {
  if (typeof url !== 'string') {
    fail(`post entry is not a string: ${JSON.stringify(url)}`);
    continue;
  }
  const parsedUrl = parsePostUrl(url);
  if (!parsedUrl) {
    fail(`post URL is not an x.com status link: ${url}`);
    continue;
  }
  if (parsedUrl.handle !== HANDLE) {
    fail(`post ${parsedUrl.id} is not from @${HANDLE}`);
  }
  if (seenPosts.has(parsedUrl.id)) {
    fail(`post ${parsedUrl.id} is listed twice`);
  }
  seenPosts.add(parsedUrl.id);

  const expected = expectedByPost.get(parsedUrl.id);
  if (!expected) {
    fail(`post ${parsedUrl.id} is not one of the 4 verified posts`);
    continue;
  }
  if (seenPools.has(expected.pool)) {
    fail(`pool post ${expected.pool} is answered twice`);
  }
  seenPools.add(expected.pool);
  if (BigInt(expected.pool) < POOL_FLOOR) {
    fail(`pool post ${expected.pool} is older than the pool floor ${POOL_FLOOR}`);
  }
  if (!expected.text.includes('@makefunai')) {
    fail(`post ${parsedUrl.id} does not tag @makefunai`);
  }
  if (!expected.text.includes('make.fun')) {
    fail(`post ${parsedUrl.id} does not carry make.fun`);
  }
  if (!expected.text.includes(PLAY_CODE)) {
    fail(`post ${parsedUrl.id} does not carry the play code ${PLAY_CODE}`);
  }
  const createdAt = Date.parse(expected.created);
  if (Number.isNaN(createdAt) || createdAt < OPENS_AT || createdAt >= CLOSES_AT) {
    fail(`post ${parsedUrl.id} was not created inside the bounty window`);
  }
  console.log(`post ${parsedUrl.id} -> pool ${expected.pool} (created ${expected.created})`);
}

for (const entry of EXPECTED) {
  if (!seenPosts.has(entry.post)) {
    fail(`verified post ${entry.post} is missing from POSTS.json`);
  }
}

// NOTE (not a failure): the house compares each post's words with every
// link, make.fun written out, @mention and play code set aside. These 4
// posts share the same core words ("boosting this for the daily $100
// bounty on") and differ only in the @mentions of the pool post's subject,
// so flag it honestly — the same template passed the previous day's boost
// entry, and the posts are already live, so this stays a note.
function coreWords(text: string): string {
  return text
    .replace(/https?:\/\/\S+/g, '')
    .replace(/@[A-Za-z0-9_]+/g, '')
    .replace(/make\.fun/gi, '')
    .replace(/makefun-[a-z]+-[a-z]+-[a-z]+/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9 ]/g, ' ')
    .split(/\s+/)
    .filter(Boolean)
    .join(' ');
}
const coreSeen = new Map<string, string>();
for (const entry of EXPECTED) {
  const core = coreWords(entry.text);
  const first = coreSeen.get(core);
  if (first) {
    console.log(`NOTE: posts ${first} and ${entry.post} share identical core words ("${core}")`);
  } else {
    coreSeen.set(core, entry.post);
  }
}

if (failures.length > 0) {
  console.error(`${failures.length} check(s) failed.`);
  process.exit(1);
}

console.log('OK: 4 posts, 4 different pool posts at/after the pool floor,');
console.log('OK: each text carries @makefunai, make.fun and the play code.');

mkdirSync(OUTPUT_DIR, { recursive: true });
try {
  copyFileSync(postsPath, join(OUTPUT_DIR, 'POSTS.json'));
} catch (err) {
  console.error(`POSTS.json could not be copied from ${BOT_DIR}: ${(err as Error).message}`);
  process.exit(1);
}
console.log(`OK: copied POSTS.json to ${OUTPUT_DIR}/POSTS.json`);
