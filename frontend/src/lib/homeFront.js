// frontend/src/lib/homeFront.js
// Pure selection for the home front page (lead, contents, keyword, band, trend, quiz, term glyph). No I/O.
import { issueNumber } from './issue.js';

const kstFormat = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit',
});

/** @returns {string|null} YYYY-MM-DD of the KST calendar day */
export function kstDay(value) {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : kstFormat.format(date);
}

/**
 * Index of the term of the day among `count` terms (issue number % count).
 * @returns {number|null}
 */
export function termIndex(now, count) {
  return count > 0 ? (issueNumber(now) ?? 0) % count : null;
}

/**
 * Keyword plate text for the lead story: tags[0] small over tags[1] big;
 * one tag -> big only; no tags -> the lead's KST date as MM.DD.
 * @returns {{small: string|null, big: string}|null}
 */
export function frontKeyword(lead) {
  if (!lead) return null;
  const tags = (Array.isArray(lead.tags) ? lead.tags : [])
    .map((t) => (typeof t === 'string' ? t.trim() : ''))
    .filter(Boolean);
  if (tags.length >= 2) return { small: tags[0], big: tags[1] };
  if (tags.length === 1) return { small: null, big: tags[0] };
  const day = kstDay(lead.published_at);
  return day ? { small: null, big: `${day.slice(5, 7)}.${day.slice(8, 10)}` } : null;
}

/**
 * @param {{ news: Array<{slug:string, post_type?:string|null, published_at:string|null, tags?:string[]|null}>, term?: object|null, now?: Date }} input
 * news must be ordered by published_at desc. term is the already-chosen term of the day.
 */
export function selectFrontPage({ news, term = null, now = new Date() }) {
  const today = kstDay(now);
  const lead = news[0] ?? null;
  const leadDay = lead ? kstDay(lead.published_at) : null;
  const sibling = leadDay
    ? news.find((n, i) => i > 0 && kstDay(n.published_at) === leadDay && n.post_type !== lead.post_type) ?? null
    : null;
  const earlier = leadDay
    ? news.filter((n) => {
        const day = kstDay(n.published_at);
        return day !== null && day < leadDay;
      }).slice(0, 2)
    : [];
  const todayCount = news.filter((n) => kstDay(n.published_at) === today).length;

  return {
    lead,
    leadIsToday: leadDay !== null && leadDay === today,
    sibling,
    earlier,
    contents: news.slice(1, 4),
    todayCount,
    term,
    keyword: frontKeyword(lead),
    band: bandKeywords(news),
  };
}

const cleanTags = (post) => (Array.isArray(post?.tags) ? post.tags : [])
  .map((t) => (typeof t === 'string' ? t.trim() : ''))
  .filter(Boolean);

/**
 * Keywords for the band under the cover: tags of the front page stories, in order, without repeats
 * (case-insensitive).
 * @returns {string[]}
 */
export function bandKeywords(news, limit = 10) {
  const seen = new Set();
  const out = [];
  for (const post of news ?? []) {
    for (const tag of cleanTags(post)) {
      const key = tag.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(tag);
      if (out.length >= limit) return out;
    }
  }
  return out;
}

/**
 * Keywords that come up in more than one recent story, most frequent first. A keyword counts once
 * per story; spelling differences in case are merged under the first spelling seen.
 * @returns {Array<{tag: string, count: number}>} empty when fewer than 2 keywords repeat
 */
export function keywordTrend(posts, limit = 4) {
  const counts = new Map();
  for (const post of posts ?? []) {
    const inPost = new Set(cleanTags(post).map((t) => t.toLowerCase()));
    for (const tag of cleanTags(post)) {
      const key = tag.toLowerCase();
      if (!inPost.delete(key)) continue;
      const entry = counts.get(key);
      if (entry) entry.count += 1;
      else counts.set(key, { tag, count: 1 });
    }
  }
  const repeated = [...counts.values()].filter((e) => e.count >= 2).sort((a, b) => b.count - a.count);
  return repeated.length >= 2 ? repeated.slice(0, limit) : [];
}

/**
 * A story's quiz with the answer as an option index. The stored answer is either the option text
 * or its letter ("A".."D").
 * @returns {{question: string, options: string[], answerIndex: number, explanation: string}|null}
 */
export function resolveQuiz(quiz) {
  if (!quiz || typeof quiz.question !== 'string' || !quiz.question.trim()) return null;
  const options = (Array.isArray(quiz.options) ? quiz.options : []).filter((o) => typeof o === 'string' && o.trim());
  if (options.length < 2) return null;
  const answer = typeof quiz.answer === 'string' ? quiz.answer.trim() : '';
  let answerIndex = options.findIndex((o) => o.trim() === answer);
  if (answerIndex < 0 && answer.length === 1) {
    const letter = 'ABCD'.indexOf(answer.toUpperCase());
    if (letter >= 0 && letter < options.length) answerIndex = letter;
  }
  if (answerIndex < 0) return null;
  return { question: quiz.question.trim(), options, answerIndex, explanation: typeof quiz.explanation === 'string' ? quiz.explanation.trim() : '' };
}

/**
 * Short decorative mark for a term card: a short first word as is ("F1", "RAG"), initials of a
 * multi-word term ("Reinforcement Learning" -> "RL"), or the
 * first two letters ("Transformer" -> "Tr").
 * @returns {string}
 */
export function termGlyph(term) {
  const words = String(term ?? '').trim().split(/[\s/-]+/).filter(Boolean);
  if (words.length === 0) return '';
  if (words[0].length <= 3) return words[0];
  if (words.length >= 2) return words.slice(0, 3).map((w) => w[0].toUpperCase()).join('');
  return words[0].slice(0, 2);
}
