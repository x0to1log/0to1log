// frontend/tests/home-front-select.test.mjs
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const { kstDay, selectFrontPage, termIndex, frontKeyword } = await import(pathToFileURL(path.join(here, '../src/lib/homeFront.js')).href);

assert.equal(kstDay('2026-10-14T00:00:00Z'), '2026-10-14');
assert.equal(kstDay('2026-10-13T15:30:00Z'), '2026-10-14'); // KST 00:30
assert.equal(kstDay(null), null);

const NOW = new Date('2026-10-14T12:00:00+09:00');
const news = [
  { slug: 'a', post_type: 'business', published_at: '2026-10-14T00:00:00Z', tags: ['Google', 'Gemini 4 Argon', 'LLM'] },
  { slug: 'b', post_type: 'research', published_at: '2026-10-14T00:00:00Z', tags: [] },
  { slug: 'c', post_type: 'business', published_at: '2026-09-27T00:00:00Z', tags: ['Microsoft'] },
  { slug: 'd', post_type: 'research', published_at: '2026-09-27T00:00:00Z', tags: null },
  { slug: 'e', post_type: 'business', published_at: '2026-09-26T00:00:00Z', tags: [] },
];

// 오늘 기사 2건: 1면 a, 같은 날 다른 유형 b, 지난 지면은 그보다 이른 기사 2건
let r = selectFrontPage({ news, now: NOW });
assert.equal(r.lead.slug, 'a');
assert.equal(r.leadIsToday, true);
assert.equal(r.sibling.slug, 'b');
assert.deepEqual(r.earlier.map((n) => n.slug), ['c', 'd']);
assert.equal(r.todayCount, 2);
assert.deepEqual(r.keyword, { small: 'Google', big: 'Gemini 4 Argon' });

// 오늘 기사가 없으면: 1면은 가장 최근 기사, leadIsToday false
r = selectFrontPage({ news: news.slice(2), now: NOW });
assert.equal(r.lead.slug, 'c');
assert.equal(r.leadIsToday, false);
assert.equal(r.sibling.slug, 'd');
assert.deepEqual(r.earlier.map((n) => n.slug), ['e']);
assert.equal(r.todayCount, 0);

// 같은 날이라도 유형이 같으면 짝 기사가 아님
r = selectFrontPage({ news: [news[0], { ...news[1], post_type: 'business' }], now: NOW });
assert.equal(r.sibling, null);

// 다른 날 기사는 짝 기사가 아님
r = selectFrontPage({ news: [news[0], news[2]], now: NOW });
assert.equal(r.sibling, null);
assert.deepEqual(r.earlier.map((n) => n.slug), ['c']);

// 키워드 판 규칙: 태그 2개 이상 / 1개 / 없음(→ KST 날짜 MM.DD)
assert.deepEqual(frontKeyword(news[0]), { small: 'Google', big: 'Gemini 4 Argon' });
assert.deepEqual(frontKeyword(news[2]), { small: null, big: 'Microsoft' });
assert.deepEqual(frontKeyword(news[1]), { small: null, big: '10.14' });
assert.deepEqual(frontKeyword(news[3]), { small: null, big: '09.27' });
assert.deepEqual(frontKeyword({ ...news[0], tags: ['  ', 'Gemini'] }), { small: null, big: 'Gemini' }); // 빈 태그는 무시
assert.equal(frontKeyword({ slug: 'x', published_at: null, tags: [] }), null);
assert.equal(frontKeyword(null), null);

// 오늘의 용어 인덱스: 호수 % 개수
assert.equal(termIndex(new Date('2026-10-14T12:00:00+09:00'), 3), 1); // 제211호, 211 % 3 = 1
assert.equal(termIndex(new Date('2026-10-14T23:00:00+09:00'), 3), 1); // same KST day
assert.equal(termIndex(new Date('2026-10-15T12:00:00+09:00'), 3), 2); // next day
assert.equal(termIndex(new Date('2026-10-14T12:00:00+09:00'), 0), null);

// term은 그대로 통과
const picked = { slug: 'rag' };
assert.equal(selectFrontPage({ news, term: picked, now: NOW }).term, picked);
assert.equal(selectFrontPage({ news, now: NOW }).term, null);

// 빈 입력
r = selectFrontPage({ news: [], now: new Date() });
assert.deepEqual(r, { lead: null, leadIsToday: false, sibling: null, earlier: [], contents: [], todayCount: 0, term: null, keyword: null, band: [] });

console.log('home-front-select.test.mjs passed');

// ── 표지 아래 카드용 선택 로직 ──────────────────────────────────────────────
const { bandKeywords, keywordTrend, resolveQuiz, termGlyph } = await import(pathToFileURL(path.join(here, '../src/lib/homeFront.js')).href);

// 차례: 1면 다음 기사 3건 (날짜와 무관)
r = selectFrontPage({ news, now: NOW });
assert.deepEqual(r.contents.map((n) => n.slug), ['b', 'c', 'd']);
assert.deepEqual(selectFrontPage({ news: [news[0]], now: NOW }).contents, []);

// 키워드 띠: 기사 순서대로, 대소문자만 다른 중복은 한 번만
assert.deepEqual(r.band, ['Google', 'Gemini 4 Argon', 'LLM', 'Microsoft']);
assert.deepEqual(bandKeywords([{ tags: ['AI agents', ' '] }, { tags: ['ai Agents', 'Meta'] }, { tags: null }]), ['AI agents', 'Meta']);
assert.equal(bandKeywords([{ tags: ['a', 'b', 'c'] }], 2).length, 2);

// 자주 나온 키워드: 2건 이상 나온 것만, 많은 순, 한 기사 안의 중복은 1번
const posts = [
  { tags: ['OpenAI', 'Reinforcement Learning', 'OpenAI'] },
  { tags: ['openai', 'Reinforcement learning'] },
  { tags: ['OpenAI', 'Meta'] },
  { tags: null },
];
assert.deepEqual(keywordTrend(posts), [{ tag: 'OpenAI', count: 3 }, { tag: 'Reinforcement Learning', count: 2 }]);
assert.deepEqual(keywordTrend([{ tags: ['A'] }, { tags: ['A'] }, { tags: ['B'] }]), [], '반복되는 키워드가 2개 미만이면 막대를 그리지 않음');
assert.equal(keywordTrend([{ tags: ['A', 'B', 'C'] }, { tags: ['a', 'b', 'c'] }], 2).length, 2);
assert.deepEqual(keywordTrend(null), []);

// 퀴즈: 정답은 보기 글자("B") 또는 보기 문장
assert.equal(resolveQuiz({ question: 'Q?', options: ['x', 'y', 'z'], answer: 'B', explanation: ' why ' }).answerIndex, 1);
assert.equal(resolveQuiz({ question: 'Q?', options: ['x', 'y', 'z'], answer: 'B', explanation: ' why ' }).explanation, 'why');
assert.equal(resolveQuiz({ question: 'Q?', options: ['x', 'y'], answer: 'y' }).answerIndex, 1);
assert.equal(resolveQuiz({ question: 'Q?', options: ['x', 'y'], answer: 'y' }).explanation, '');
assert.equal(resolveQuiz({ question: 'Q?', options: ['A', 'B'], answer: 'B' }).answerIndex, 1, '보기 문장과 같으면 글자 해석보다 우선');
assert.equal(resolveQuiz({ question: 'Q?', options: ['x', 'y'], answer: 'D' }), null, '범위를 벗어난 글자');
assert.equal(resolveQuiz({ question: 'Q?', options: ['x', 'y'], answer: 'nope' }), null);
assert.equal(resolveQuiz({ question: ' ', options: ['x', 'y'], answer: 'A' }), null);
assert.equal(resolveQuiz({ question: 'Q?', options: ['x'], answer: 'A' }), null);
assert.equal(resolveQuiz(null), null);

// 용어 카드의 장식 글자
assert.equal(termGlyph('F1 Score'), 'F1');
assert.equal(termGlyph('RAG'), 'RAG');
assert.equal(termGlyph('Reinforcement Learning'), 'RL');
assert.equal(termGlyph('Model Context Protocol'), 'MCP');
assert.equal(termGlyph('Transformer'), 'Tr');
assert.equal(termGlyph('vision-language model'), 'VLM');
assert.equal(termGlyph(''), '');
assert.equal(termGlyph(null), '');
console.log('home-front-select: cards passed');
