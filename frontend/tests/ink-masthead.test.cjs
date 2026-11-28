// frontend/tests/ink-masthead.test.cjs
// List pages open with an ink masthead that matches the home cover: news, handbook, products,
// blog and about. The site header is ink on every public page.
const fs = require('fs');
const path = require('path');
const assert = require('assert');

const src = path.join(__dirname, '..', 'src');
const read = (p) => fs.readFileSync(path.join(src, p), 'utf8');
const css = read('styles/global.css');

// Markup: who gets a masthead and which number sits behind the title
const shell = read('components/newsprint/NewsprintShell.astro');
assert(shell.includes('data-ink-numeral={numeral ?? issueNumber(displayDate) ?? undefined}'), 'news/handbook shell: numeral defaults to the issue number');
assert(/numeral\?: string \| number;/.test(shell), 'shell accepts a numeral');
assert(!/newsprint-crumb[^>]*ink-masthead/.test(shell), 'article pages (compact crumb) get no masthead');
for (const locale of ['ko', 'en']) {
  assert(read(`pages/${locale}/handbook/index.astro`).includes('numeral={termCount}'), `${locale} handbook: numeral is the term count`);
  assert(read(`pages/${locale}/products/index.astro`).includes('class="product-catalog-head ink-masthead" data-ink-numeral={shownCount}'), `${locale} products: numeral is the tool count`);
  const blog = read(`pages/${locale}/blog/index.astro`);
  assert(/<header class="blog-masthead ink-masthead" data-ink-numeral=\{front\.total > 0 \? front\.total : undefined\}>\s*<h1 class="blog-masthead-title">[^<]*<\/h1>\s*<p class="blog-masthead-tagline">[^<]*<\/p>\s*<\/header>/.test(blog), `${locale} blog: title and tagline sit in the masthead`);
  assert(read(`pages/${locale}/about/index.astro`).includes('<section class="about-hero ink-masthead">'), `${locale} about: hero is a masthead`);
  assert(/\.about-hero \{\s*text-align: left;/.test(read(`pages/${locale}/about/index.astro`)), `${locale} about: hero is left-aligned like the other mastheads`);
}

// Styles
const block = (selector) => {
  const esc = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const m = css.match(new RegExp(`(?:^|\\n)${esc}\\s*\\{([^}]*)\\}`));
  assert(m, `missing CSS rule ${selector}`);
  return m[1];
};
const masthead = block('.ink-masthead');
assert(/border-image:[^;]*var\(--color-bg-primary\)[^;]*var\(--page-accent\)[^;]*fill 0 \/ \/ 0 100vmax;/.test(masthead), 'ink and the accent strip are painted to the screen edges with a border-image outset');
assert(!/box-shadow|clip-path/.test(masthead), 'no shadow/clip tricks');
assert(!/\n\.ink-masthead::before\s*\{[^}]*-100vmax/.test(css), 'nothing is positioned past the screen edge (that widens the page)');
assert(/body:has\(\.ink-masthead\) \.main-public\s*\{\s*padding-top:\s*0;/.test(css), 'masthead starts right under the site header');
const numeral = block('.ink-masthead[data-ink-numeral]::after');
assert(numeral.includes('content: attr(data-ink-numeral)') && /overflow:\s*hidden/.test(numeral) && /pointer-events:\s*none/.test(numeral), 'numeral is decoration: clipped to the masthead and never clickable');
assert(/\.ink-masthead > \*\s*\{[^}]*z-index:\s*1;/.test(css), 'masthead content sits above the numeral');
assert(/\[data-theme="dark"\] \.home-ink,\s*\[data-theme="dark"\] \.ink-masthead\s*\{/.test(css), 'dark theme: mastheads get their own shade');
assert(/\[data-theme="dark"\] body\s*\{\s*--page-on-accent:/.test(css), 'text on the accent colour stays readable in the dark theme');

// Featured blocks become cards without replacing the layout rules other tests read
for (const sel of ['section.handbook-today {', 'section.product-picks {', 'section.blog-lead {']) {
  assert(css.includes(sel), `missing ${sel}`);
}
// Reading pages: the crumb, the title and the line under it are painted in ink piece by piece
const PIECES = '.main-public :is(.newsprint-crumb, .newsprint-lead-title, .newsprint-deck, .handbook-entry, .blog-post-crumb, .blog-article-title, .blog-post-byline, .product-detail-crumb, .product-detail-head, .handbook-search-sticky--detail)';
for (const theme of ['light', 'white', 'dark']) {
  assert(css.includes(`[data-theme="${theme}"] ${PIECES},`), `${theme}: title pieces get the ink tokens`);
}
const paint = block(PIECES);
assert(/border-image:[^;]*fill 0 \/ \/ 0 100vmax;/.test(paint) && paint.includes('var(--color-text-primary)'), 'title pieces are painted to the screen edges');
assert(/\.main-public \.newsprint-lead-title:not\(:has\(\+ \.newsprint-deck\)\),/.test(css), 'a news title without a deck carries the accent strip itself');
assert(/\.main-public \.newsprint-deck,[\s\S]*?\.main-public \.product-detail-head\s*\{[^}]*var\(--page-accent\)/.test(css), 'the last piece of each title zone ends in the accent strip');
assert(/body:has\(\.main-public :is\(\.newsprint-crumb, \.blog-article-header, \.product-detail-crumb\)\) \.main-public,[\s\S]*?\{\s*padding-top:\s*0;/.test(css), 'title zone starts right under the site header');
assert(/body:has\(\.newsprint-article--news\) \.main-public \.newsprint-crumb\s*\{\s*margin-bottom:\s*0;/.test(css), 'phones: no paper gap under the news crumb');
assert(/body:has\(\.newsprint-article--news\) \.main-public \.handbook-search-sticky--detail\s*\{\s*margin:\s*0;/.test(css), 'phones: the search row joins the ink zone without a gap');
assert(!/\.main-public :is\([^)]*newsprint-prose/.test(css), 'article bodies stay on paper');

// Library
assert(read('pages/library/index.astro').includes('<div class="library-header ink-masthead">'), 'library header is a masthead');

// Products: the number never sits behind the search box
assert(/@media \(min-width: 768px\)\s*\{\s*\.product-catalog-head\.ink-masthead\[data-ink-numeral\]::after\s*\{\s*right:\s*calc\(320px \+ 2\.5rem\);/.test(css), 'wide screens: number sits left of the 320px search box');
assert(/@media \(max-width: 767px\)\s*\{\s*\.product-catalog-head\.ink-masthead\[data-ink-numeral\]::after\s*\{\s*bottom:\s*calc\(2rem \+ 3\.5rem\);/.test(css), 'phones: number ends above the search row');
assert(/\.product-catalog-head \.product-filter-search\s*\{[^}]*max-width:\s*320px;/.test(css), 'the offset matches the search box width');
console.log('ink-masthead.test.cjs passed');
