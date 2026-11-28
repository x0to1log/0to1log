// frontend/src/lib/pageData/homeFrontPage.ts
// Data for the home front page: the front stories (6 rows, with each story's quiz only), a light
// window of recent stories for the keyword trend (30 rows, no body text), 3 blog posts, the featured
// products and the shared term of the day. Every query is bounded.
import { supabase } from '../supabase';
import { keywordTrend, resolveQuiz, selectFrontPage } from '../homeFront.js';
import { fetchTermOfDay } from './termOfDay';
import { fetchHomeFeaturedProducts, type HomeFeaturedProduct } from './productsPage';

export interface HomeFrontNews {
  title: string;
  slug: string;
  post_type: string | null;
  published_at: string | null;
  excerpt: string | null;
  reading_time_min: number | null;
  tags: string[] | null;
}

export interface HomeFrontTerm {
  term: string;
  slug: string;
  korean_name: string | null;
  definition: string | null;
}

export interface HomeFrontQuiz {
  question: string;
  options: string[];
  answerIndex: number;
  explanation: string;
  /** the story the quiz is about */
  slug: string;
}

export interface HomeFrontBlog {
  title: string;
  slug: string;
}

export interface HomeFrontPageData {
  lead: HomeFrontNews | null;
  leadIsToday: boolean;
  sibling: HomeFrontNews | null;
  earlier: HomeFrontNews[];
  /** the stories after the lead, shown as the issue's contents */
  contents: HomeFrontNews[];
  todayCount: number;
  term: HomeFrontTerm | null;
  keyword: { small: string | null; big: string } | null;
  band: string[];
  quiz: HomeFrontQuiz | null;
  trend: { tag: string; count: number }[];
  /** how many recent stories the trend was counted over */
  trendWindow: number;
  weekly: { title: string; slug: string } | null;
  blog: HomeFrontBlog[];
  products: HomeFeaturedProduct[];
}

const EMPTY: HomeFrontPageData = {
  lead: null, leadIsToday: false, sibling: null, earlier: [], contents: [], todayCount: 0, term: null, keyword: null,
  band: [], quiz: null, trend: [], trendWindow: 0, weekly: null, blog: [], products: [],
};

type QuizColumns = { quiz_learner?: unknown; quiz_default?: unknown };
type RecentRow = { title: string; slug: string; post_type: string | null; tags: string[] | null };

export async function getHomeFrontPageData(locale: 'en' | 'ko', now = new Date()): Promise<HomeFrontPageData> {
  if (!supabase) return EMPTY;

  const [newsRes, recentRes, blogRes, termOfDay, products] = await Promise.all([
    supabase
      .from('news_posts')
      // guide_items is large (sources, checklists); only the quiz is read from it
      .select('title, slug, post_type, published_at, excerpt, reading_time_min, tags, quiz_learner:guide_items->quiz_poll_learner, quiz_default:guide_items->quiz_poll')
      .eq('status', 'published')
      .eq('locale', locale)
      .order('published_at', { ascending: false })
      .order('post_type', { ascending: true }) // same-day stories share 00:00Z; keep the lead stable across cache refreshes
      .limit(6),
    supabase
      .from('news_posts')
      .select('title, slug, post_type, tags')
      .eq('status', 'published')
      .eq('locale', locale)
      .order('published_at', { ascending: false })
      .limit(30),
    supabase
      .from('blog_posts')
      .select('title, slug')
      .eq('status', 'published')
      .eq('locale', locale)
      .order('created_at', { ascending: false })
      .limit(3),
    fetchTermOfDay(supabase, locale, now),
    fetchHomeFeaturedProducts(),
  ]);

  if (newsRes.error) console.warn('[homeFrontPage] news query failed', newsRes.error.message);
  if (recentRes.error) console.warn('[homeFrontPage] recent news query failed', recentRes.error.message);
  if (blogRes.error) console.warn('[homeFrontPage] blog query failed', blogRes.error.message);

  const rows = newsRes.error ? [] : ((newsRes.data ?? []) as unknown as (HomeFrontNews & QuizColumns)[]);
  const news: HomeFrontNews[] = rows.map(({ quiz_learner: _l, quiz_default: _d, ...story }) => story);
  const recent = recentRes.error ? [] : ((recentRes.data ?? []) as RecentRow[]);
  const term = termOfDay.term as HomeFrontTerm | null;

  let quiz: HomeFrontQuiz | null = null;
  for (const row of rows) {
    const resolved = resolveQuiz(row.quiz_learner) ?? resolveQuiz(row.quiz_default);
    if (resolved) {
      quiz = { ...resolved, slug: row.slug };
      break;
    }
  }

  const weeklyPost = recent.find((post) => post.post_type === 'weekly') ?? null;

  return {
    ...(selectFrontPage({ news, term, now }) as Omit<HomeFrontPageData, 'quiz' | 'trend' | 'trendWindow' | 'weekly' | 'blog' | 'products'>),
    quiz,
    trend: keywordTrend(recent),
    trendWindow: recent.length,
    weekly: weeklyPost ? { title: weeklyPost.title, slug: weeklyPost.slug } : null,
    blog: blogRes.error ? [] : ((blogRes.data ?? []) as HomeFrontBlog[]),
    products: products.slice(0, 3),
  };
}
