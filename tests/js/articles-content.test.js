const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..', '..');
const context = { window: {} };
vm.runInNewContext(
  fs.readFileSync(path.join(root, 'data', 'articles.js'), 'utf8'),
  context,
);
const articles = context.window.SCS_ARTICLES;
const words = value => String(value).trim().split(/\s+/).filter(Boolean);
const body = article => JSON.stringify({
  intro: article.intro,
  sections: article.sections,
  checklist: article.checklist,
  notice: article.notice,
});

assert.equal(articles.length, 8);
assert.equal(new Set(articles.map(article => article.slug)).size, 8);
assert.equal(
  new Set(articles.map(article =>
    crypto.createHash('sha256').update(body(article)).digest('hex')
  )).size,
  8,
  'every article body must be unique',
);

for (const article of articles) {
  assert.ok(article.intro.length >= 80, `${article.slug}: intro too short`);
  assert.ok(article.sections.length >= 3, `${article.slug}: missing sections`);
  assert.ok(article.checklist.length >= 5, `${article.slug}: checklist too short`);
  assert.ok(article.notice.label, `${article.slug}: missing notice label`);
  assert.ok(article.notice.body, `${article.slug}: missing notice body`);
  assert.ok(article.relatedCategory, `${article.slug}: missing related category`);
  assert.ok(words(body(article)).length >= 550, `${article.slug}: under 550 words`);
  const expectedMinutes = Math.max(3, Math.ceil(words(body(article)).length / 220));
  assert.equal(article.mins, expectedMinutes, `${article.slug}: reading time`);
  assert.doesNotMatch(
    body(article),
    /12,000|4\.9 from|Colorado workshop|doubles perceived|report fewer failed/i,
  );
}

console.log('articles-content.test.js: ok');
