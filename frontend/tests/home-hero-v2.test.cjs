// frontend/tests/home-hero-v2.test.cjs
// Cover typography and the issue number; the old masthead, split hero and typewriter are gone.
const fs = require('fs');
const path = require('path');
const assert = require('assert');

const src = path.join(__dirname, '..', 'src');
const front = fs.readFileSync(path.join(src, 'components/home/HomeFrontPage.astro'), 'utf8');
const css = fs.readFileSync(path.join(src, 'styles/global.css'), 'utf8');
function rule(selector) {
  const esc = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const m = css.match(new RegExp(`(?:^|\\n)${esc}\\s*\\{([^}]*)\\}`));
  assert(m, `missing CSS rule ${selector}`);
  return m[1];
}

assert(front.includes('AI 뉴스와 용어를 기록하는 신문'), 'ko motto stays in the page heading');
assert(/import \{ issueNumber \} from '\.\.\/\.\.\/lib\/issue\.js'/.test(front), 'issue number uses lib/issue.js');
assert(/todayCount > 0 &&/.test(front), '"오늘 N건" only when there are stories today');

assert(rule('.home-cover-issue').includes('var(--font-masthead)'), 'issue number uses Newsreader');
assert(rule('.home-cover-issue').includes('lining-nums'), 'issue digits are lining');
assert(/pointer-events:\s*none/.test(rule('.home-cover-issue')), 'issue number never blocks clicks');
assert(/font-weight:\s*700/.test(rule('.home-cover-title')), 'cover title uses a loaded Hahmlet weight');
assert(rule('.home-cover-title').includes('word-break: keep-all'), 'cover title wraps between words');
assert(rule('.home-ink').includes('var(--color-bg-primary)') && rule('.home-ink').includes('var(--color-text-primary)'), 'ink surfaces use the normal tokens');

assert(!/home-split-hero|home-type-|home-cursor-blink|home-front-masthead/.test(css), 'masthead, split hero + typewriter styles removed');
assert(!/data-type-words/.test(front), 'no typewriter markup');
console.log('home-hero-v2.test.cjs passed');
