#!/usr/bin/env node
/*
  Builds the live site into _site/ (Netlify runs this on every deploy).

  - Reads every post from content/posts.json (the file the /admin page edits)
    and writes _site/data.js in the shape app.js expects.
  - Copies only the files the site needs, so README, CSV exports, tools and
    the content folder are never served publicly.
  - Makes 600px thumbnails of each post's first image into _site/assets/thumbs.
    If the image library can't load, thumbnails are skipped and the site falls
    back to the full-size images, so a deploy never fails because of them.

  Run locally with:  npm install && npm run build
*/
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, '_site');
const THUMB_WIDTH = 600;

const SITE_FILES = [
  'index.html', 'archive.html', '404.html', 'styles.css', 'app.js', 'site-config.js',
  'electricfieldon-logo.jpg'
];
const SITE_DIRS = ['assets/media', 'assets/brand', 'admin'];

function copyDir(from, to) {
  if (!fs.existsSync(from)) return 0;
  fs.mkdirSync(to, { recursive: true });
  let n = 0;
  for (const entry of fs.readdirSync(from, { withFileTypes: true })) {
    const src = path.join(from, entry.name), dst = path.join(to, entry.name);
    if (entry.isDirectory()) n += copyDir(src, dst);
    else { fs.copyFileSync(src, dst); n++; }
  }
  return n;
}

const cleanLine = text => String(text || '')
  .replace(/#[\p{L}\p{M}\p{N}_]+/gu, '')
  .split('\n').map(line => line.trim()).find(line => line && !/^[.\s…✍️️]*$/u.test(line)) || '';

function toSummary(caption) {
  const line = cleanLine(caption).replace(/^["“”']+|["“”']+$/g, '');
  if (!line) return '...';
  return line.length > 120 ? line.slice(0, 117).replace(/\s+\S*$/, '') + '...' : line;
}

// New posts made in /admin have no id yet; derive a stable numeric one from the date.
function idFromDate(date, used) {
  const digits = String(date || '').replace(/\D/g, '').slice(0, 14) || String(Date.now());
  let id = digits, n = 1;
  while (used.has(id)) id = `${digits}${n++}`;
  return id;
}

function normaliseMediaPath(src) {
  return String(src || '').trim().replace(/^\/+/, '');
}

function buildPosts() {
  const raw = JSON.parse(fs.readFileSync(path.join(ROOT, 'content', 'posts.json'), 'utf8'));
  const list = Array.isArray(raw) ? raw : (raw.posts || []);
  const used = new Set(list.map(p => p.id).filter(Boolean).map(String));
  const problems = [];

  const posts = list.map(p => {
    const id = p.id ? String(p.id) : idFromDate(p.date, used);
    used.add(id);
    const media = (p.media || [])
      .map(m => (typeof m === 'string' ? { src: m } : m))
      .filter(m => m && m.src)
      .map((m, i) => ({ order: i + 1, src: normaliseMediaPath(m.src), original_filename: m.original_filename || path.basename(m.src) }));
    if (!media.length) problems.push(`post ${id} has no images and was left out`);
    media.forEach(m => { if (!fs.existsSync(path.join(ROOT, m.src))) problems.push(`post ${id}: missing image ${m.src}`); });
    const post = {
      id,
      date: p.date ? new Date(p.date).toISOString() : '',
      format: media.length > 1 ? 'carousel' : 'single',
      media_count: media.length,
      media,
      caption: p.caption || '',
      summary: p.summary && p.summary.trim() ? p.summary : toSummary(p.caption),
      source_url: p.source_url || '',
      tags: {
        language: p.language || 'Needs review',
        writing_type: p.writing_type || 'Writing',
        themes: p.themes || [],
        collections: p.collections || [],
        tag_source: p.tag_source || 'added in /admin'
      }
    };
    // Keep the original date text (with its +05:30 offset) when it parses cleanly.
    if (p.date && !Number.isNaN(new Date(p.date).getTime())) post.date = String(p.date);
    if (p.title && p.title.trim()) post.title = p.title.trim();
    return post;
  }).filter(p => p.media.length);

  posts.sort((a, b) => (new Date(b.date).getTime() || 0) - (new Date(a.date).getTime() || 0));
  posts.forEach((p, i) => { p.post_number = i + 1; });
  return { posts, problems };
}

async function makeThumbs(posts) {
  let sharp;
  try { sharp = require('sharp'); } catch (_) { console.log('thumbnails: skipped (image library not installed)'); return; }
  const dir = path.join(OUT, 'assets', 'thumbs');
  fs.mkdirSync(dir, { recursive: true });
  let made = 0, failed = 0;
  for (const post of posts) {
    const src = path.join(ROOT, post.media[0].src);
    const dst = path.join(dir, path.basename(src));
    try {
      await sharp(src).rotate().resize({ width: THUMB_WIDTH, withoutEnlargement: true })
        .toFormat(/\.png$/i.test(src) ? 'png' : 'jpeg', { quality: 82, progressive: true })
        .toFile(dst);
      made++;
    } catch (_) { failed++; }
  }
  console.log(`thumbnails: ${made} made${failed ? `, ${failed} skipped` : ''}`);
}

(async () => {
  fs.rmSync(OUT, { recursive: true, force: true });
  fs.mkdirSync(OUT, { recursive: true });
  for (const f of SITE_FILES) if (fs.existsSync(path.join(ROOT, f))) fs.copyFileSync(path.join(ROOT, f), path.join(OUT, f));
  let files = 0;
  for (const d of SITE_DIRS) files += copyDir(path.join(ROOT, d), path.join(OUT, d));

  const { posts, problems } = buildPosts();
  fs.writeFileSync(path.join(OUT, 'data.js'), `/* Generated by tools/build.js from content/posts.json. Edit posts in /admin, not here. */\nwindow.PORTFOLIO_POSTS = ${JSON.stringify(posts)};\n`);
  problems.forEach(p => console.warn(`warning: ${p}`));
  console.log(`posts: ${posts.length}, files copied: ${files + SITE_FILES.length}`);

  await makeThumbs(posts);
})().catch(error => { console.error(error); process.exit(1); });
