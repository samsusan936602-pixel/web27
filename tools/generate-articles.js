#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const { ARTICLES, readMinutes } = require('./article-content');

const ROOT = path.resolve(__dirname, '..');
const OUTPUT = path.join(ROOT, 'data', 'articles.js');

function validate(articles) {
  if (articles.length !== 8) throw new Error(`expected 8 articles, got ${articles.length}`);
  if (new Set(articles.map(article => article.slug)).size !== 8) {
    throw new Error('article slugs must be unique');
  }
  for (const article of articles) {
    if (!article.intro || article.sections.length < 3) {
      throw new Error(`${article.slug}: incomplete body`);
    }
    if (article.checklist.length < 5 || !article.notice?.body) {
      throw new Error(`${article.slug}: incomplete checklist or notice`);
    }
    const minutes = readMinutes(article);
    if (minutes !== article.mins) {
      throw new Error(`${article.slug}: incorrect reading time`);
    }
  }
}

validate(ARTICLES);
fs.writeFileSync(
  OUTPUT,
  `window.SCS_ARTICLES = ${JSON.stringify(ARTICLES, null, 2)};\n`,
  'utf8',
);
console.log(`Wrote ${ARTICLES.length} structured articles to ${OUTPUT}`);
