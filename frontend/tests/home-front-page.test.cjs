// frontend/tests/home-front-page.test.cjs
// Home front page: ink cover for the lead story, keyword band, then the briefing cards
// (contents, term of the day, keyword trend, quiz, blog, products).
const fs = require('fs');
const path = require('path');
const assert = require('assert');

const src = path.join(__dirname, '..', 'src');
const read = (p) => fs.readFileSync(path.join(src, p), 'utf8');

const comp = read('components/home/HomeFrontPage.astro');
assert(comp.includes('class="home-front"'), 'front page root');
assert((comp.match(/<h1[\s>]/g) || []).length === 1 && /<h1 class="home-sr-only">0to1log · \{motto\}<\/h1>/.test(comp), 'one h1: the site name, for screen readers and search');
assert(comp.includes('class="home-cover home-ink"'), 'cover is an ink surface');
assert(comp.includes('class="home-cover-issue" aria-hidden="true"'), 'big issue number is decoration');
assert(/오늘의 1면/.test(comp) && /최근 1면/.test(comp) && /Front page/.test(comp) && /Latest front page/.test(comp), 'lead label: today vs latest, ko/en');
assert(comp.includes('leadIsToday'), 'lead label depends on leadIsToday');
assert(/오늘의 AI, /.test(comp) && /최근 AI 소식, /.test(comp), 'briefing title does not say "today" when the lead is older');
assert(comp.includes('postTypeLabel(locale, '), 'type labels come from lib/postType.js');
assert(/아직 발행된 기사가 없어요/.test(comp) && /No stories published yet/.test(comp), 'empty state');
assert(/오늘의 키워드/.test(comp) && /Today's keyword/.test(comp), 'keyword on the cover');
assert(comp.includes('href={`/${locale}/news/${lead.slug}/`}'), 'lead links to the news article');
assert(comp.includes('href={`/${locale}/handbook/${term.slug}/`}'), 'term links to the handbook');
assert(comp.includes('href={`/${locale}/news/${story.slug}/`}'), 'contents rows link to their stories');
assert(comp.includes("String(i + 2).padStart(2, '0')"), 'contents are numbered from 02 (the cover story is 01)');
assert(comp.includes('href={`/${locale}/blog/${post.slug}/`}') && comp.includes('href={`/${locale}/products/${product.slug}/`}'), 'blog and product links');

// Cards render only when they have something to show
for (const guard of ['{contents.length > 0 && (', '{term && (', '{(trend.length > 0 || weekly) && (', '{quiz && (', '{blog.length > 0 && (', '{products.length > 0 && (', '{band.length > 0 && (']) {
  assert(comp.includes(guard), `missing guard ${guard}`);
}
assert(/요즘 자주 나온 키워드/.test(comp) && comp.includes('trendWindow'), 'trend card says what it counts and over how many stories');

// Quiz: buttons, the right one marked in the markup, nothing personal
assert(comp.includes('data-home-quiz') && comp.includes("data-correct={i === quiz.answerIndex ? 'true' : undefined}"), 'quiz options mark the answer');
assert(/<button type="button" class="home-quiz-option"/.test(comp), 'quiz options are buttons');
assert(comp.includes('aria-live="polite"'), 'quiz result is announced');
assert(comp.includes("import '../../scripts/homeQuiz';"), 'quiz script is loaded');
assert(!/Astro\.locals/.test(comp), 'user-neutral (CDN cached)');
const quizScript = read('scripts/homeQuiz.ts');
assert(!/fetch\(|localStorage|sessionStorage/.test(quizScript), 'home quiz saves and sends nothing');
assert(quizScript.includes("'astro:page-load'"), 'quiz binds again after client navigation');

// Reading order in the DOM: cover, band, contents, term, trend, quiz, blog, products
const order = ['class="home-cover home-ink"', 'class="home-band"', 'home-card--contents', 'home-card--term', 'home-card--trend', 'home-card--quiz', 'home-card--blog', 'home-card--products'].map((s) => comp.indexOf(s));
assert(order.every((i) => i > 0) && order.every((v, i) => i === 0 || order[i - 1] < v), 'DOM order = reading order');

for (const locale of ['ko', 'en']) {
  const page = read(`pages/${locale}/index.astro`);
  assert(/import \{ getHomeFrontPageData \} from '\.\.\/\.\.\/lib\/pageData\/homeFrontPage'/.test(page), `${locale} page loads front page data`);
  assert(page.includes(`getHomeFrontPageData('${locale}')`), `${locale} page calls the loader`);
  assert(/<HomeFrontPage locale=\{locale\} \{\.\.\.front\} \/>/.test(page), `${locale} page renders the front page`);
  assert(page.includes('if (siteContentError) Astro.response.status = 503;'), `${locale} keeps 503 on site content error`);
}

const css = read('styles/global.css');
for (const sel of ['.home-cover {', '.home-band {', '.home-bento {', '.home-card {', '.home-intro {']) {
  assert(css.includes(sel), `missing ${sel}`);
}
assert(!/\.home-front-[a-z-]+\s*\{/.test(css), 'old newspaper front page styles are gone');
assert(/body:has\(\.home-page\) \.main-public\s*\{[^}]*max-width:\s*none;[^}]*padding:\s*0;/.test(css), 'home page runs edge to edge');
assert(/\[data-theme="light"\] \.home-ink,\s*\[data-theme="light"\] \.ink-masthead,\s*\[data-theme="light"\] \.site-header\s*\{/.test(css), 'light theme: cover, quiz, mastheads and the site header share the ink surface');
assert(/\[data-theme="white"\] \.home-ink,\s*\[data-theme="white"\] \.ink-masthead,\s*\[data-theme="white"\] \.site-header\s*\{/.test(css), 'white theme has its own ink surface');
assert(/\.home-bento > \*\s*\{\s*grid-column:\s*auto;\s*grid-row:\s*auto;/.test(css), 'phones: cards stack in DOM order');
assert(!/\.home-[a-z-]+[^{]*\{[^}]*(?:^|[\s;{])order:/m.test(css), 'no CSS order on home items');
assert(/@media \(prefers-reduced-motion: reduce\)\s*\{\s*\.home-band-track\s*\{\s*animation:\s*none;/.test(css), 'band does not move for reduced motion');
console.log('home-front-page.test.cjs passed');
