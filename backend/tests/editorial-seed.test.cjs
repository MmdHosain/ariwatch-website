const { test } = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { createTestDb } = require('./helpers/pgliteAdapter.cjs');
const { articleInput } = require('../dist/application/blog/blogValidation');
const {
  ALL_EDITORIAL_ARTICLES,
  seedEditorialBlog,
} = require('../dist/infrastructure/database/editorial/seedEditorialBlog');

test('all 12 bilingual editorial articles pass articleInput validation rules', () => {
  assert.equal(ALL_EDITORIAL_ARTICLES.length, 12);
  const faArticles = ALL_EDITORIAL_ARTICLES.filter(item => item.lang === 'fa');
  const enArticles = ALL_EDITORIAL_ARTICLES.filter(item => item.lang === 'en');
  assert.equal(faArticles.length, 6);
  assert.equal(enArticles.length, 6);
  assert.deepEqual(
    faArticles.map(item => item.slug).sort(),
    enArticles.map(item => item.slug).sort(),
  );

  for (const item of ALL_EDITORIAL_ARTICLES) {
    const blocks = item.blocks.map(block =>
      block.type === 'text' ? block : { type: 'product', watchId: randomUUID() },
    );
    const validated = articleInput({
      lang: item.lang,
      slug: item.slug,
      title: item.title,
      excerpt: item.excerpt,
      status: 'published',
      blocks,
    });
    assert.equal(validated.slug, item.slug);
    assert.ok(validated.blocks.length >= 3);
    assert.ok(Number.isFinite(Date.parse(item.publishedAt)));
  }
});

test('seedEditorialBlog resolves published SKUs, skips missing SKUs, and preserves admin edits', async t => {
  const { pg, db, close } = await createTestDb();
  t.after(close);

  const rolex = (
    await pg.query(
      "INSERT INTO watches(sku,name,description,price,image_url,status) VALUES('ROLEX-126610LN','Rolex Submariner','Iconic diver',5260000000,'https://example.test/rolex.jpg','published') RETURNING id",
    )
  ).rows[0];
  await pg.query(
    "INSERT INTO watches(sku,name,description,price,image_url,status) VALUES('OMEGA-310.30.42.50.01.002','Omega Draft','Draft watch',2630000000,'https://example.test/omega.jpg','draft')",
  );

  const firstRun = await db.$transaction(tx => seedEditorialBlog(tx));
  assert.deepEqual(firstRun, { inserted: 12, skipped: 0 });

  const article = (
    await pg.query(
      "SELECT title, blocks, status FROM blog_articles WHERE lang='fa' AND slug='original-vs-highcopy-swiss-watch-guide'",
    )
  ).rows[0];
  assert.equal(article.status, 'published');
  const productBlocks = article.blocks.filter(b => b.type === 'product');
  assert.equal(productBlocks.length, 1);
  assert.equal(productBlocks[0].watchId, rolex.id);

  await pg.query(
    "UPDATE blog_articles SET title='عنوان ویرایش‌شده توسط ادمین' WHERE lang='fa' AND slug='original-vs-highcopy-swiss-watch-guide'",
  );

  const secondRun = await db.$transaction(tx => seedEditorialBlog(tx));
  assert.deepEqual(secondRun, { inserted: 0, skipped: 12 });

  const afterTitle = (
    await pg.query(
      "SELECT title FROM blog_articles WHERE lang='fa' AND slug='original-vs-highcopy-swiss-watch-guide'",
    )
  ).rows[0].title;
  assert.equal(afterTitle, 'عنوان ویرایش‌شده توسط ادمین');
});
