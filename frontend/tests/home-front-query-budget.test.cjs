// frontend/tests/home-front-query-budget.test.cjs
const fs = require('fs');
const path = require('path');
const assert = require('assert');

const read = (p) => fs.readFileSync(path.join(__dirname, '..', p), 'utf8');
const home = read('src/lib/pageData/homeFrontPage.ts');
const tod = read('src/lib/pageData/termOfDay.ts');
const count = (src, re) => (src.match(re) || []).length;

// home: front stories (6 rows) + a light window for the keyword trend (30 rows) + 3 blog posts
assert.equal(count(home, /\.from\('news_posts'\)/g), 2, 'two news_posts queries: front stories + trend window');
assert(/\.from\('news_posts'\)[\s\S]*?\.limit\(6\)[\s\S]*?\.from\('news_posts'\)[\s\S]*?\.limit\(30\)/.test(home), 'front stories limited to 6, trend window to 30');
assert(/\.select\('title, slug, post_type, tags'\)/.test(home), 'trend window carries no body text');
assert(/quiz_learner:guide_items->quiz_poll_learner, quiz_default:guide_items->quiz_poll'/.test(home), 'only the quiz is read out of guide_items');
assert(!/select\([^)]*[' ,]guide_items[,']/.test(home), 'guide_items is never selected whole');
assert.equal(count(home, /\.from\('blog_posts'\)/g), 1, 'one blog query');
assert(/\.from\('blog_posts'\)[\s\S]*?\.select\('title, slug'\)[\s\S]*?\.limit\(3\)/.test(home), 'blog: 3 rows, title and slug only');
assert.equal(count(home, /\.from\('handbook_terms'\)/g), 0, 'home owns no term query (lib/pageData/termOfDay.ts does)');
assert.equal(count(home, /\.from\('ai_products'\)/g), 0, 'products come from fetchHomeFeaturedProducts');
assert(/fetchHomeFeaturedProducts\(\)/.test(home) && /products\.slice\(0, 3\)/.test(home), '3 featured products');
assert(/await Promise\.all\(\[/.test(home) && count(home, /await /g) === 1, 'everything is fetched in one parallel round');
assert(/selectFrontPage\(/.test(home) && /keywordTrend\(/.test(home) && /resolveQuiz\(/.test(home), 'selection logic lives in lib/homeFront.js');
assert(/fetchTermOfDay\(/.test(home), 'term of the day comes from the shared helper');
assert(!/select\('\*'\)/.test(home), 'no select(*) on the home');

// term of the day: one count query + one single-row query
assert.equal(count(tod, /\.from\('handbook_terms'\)/g), 2, 'handbook_terms: one count query + one single-row query');
assert(/count: 'exact', head: true/.test(tod), 'term count uses head-only exact count');
assert(/\.range\(i, i\)/.test(tod), 'term fetch is a single row via range(i, i)');
assert(/\.order\('slug'/.test(tod), 'term order is stable by slug');
assert(!/is_favourite/.test(tod), 'term of the day comes from all published terms');
assert(!/select\('\*'\)/.test(tod), 'no select(*)');
assert(/definition:\$\{definitionField\}/.test(tod), 'only the locale definition column is selected');
assert(/termIndex\(/.test(tod), 'term index comes from lib/homeFront.js');
console.log('home-front-query-budget.test.cjs passed');
