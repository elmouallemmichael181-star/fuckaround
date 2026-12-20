#!/usr/bin/env node
/*
  Builds course.js from the lesson sources in src/*.txt (read in name order).
  Usage: node build.js

  Source format (line based):

  # STAGE <id> | <title>
  goal: <one line>
  <intro in markdown>
  @link <title> | <url> | <optional note>

  ## LESSON <id> | <read|code|quiz|teach|project> | <title>
  <body in markdown>
  @task        markdown until the next directive
  @starter     raw code until the next directive
  @solution    raw code
  @try         raw code shown in the editor of a read lesson
  @hint <one line of markdown>
  @check <description> :: <JS expression; __logs holds printed lines>
  @link <title> | <url> | <note>
  @q <question, markdown; may continue on following lines>
  - [ ] wrong option
  - [x] right option
  @why <explanation, markdown, may span lines>
  @point <self-check point for teach lessons>
  @model       markdown example explanation
  @minwords <n>

  # GLOSSARY
  Term :: definition (inline markdown)
*/
const fs = require('fs');
const path = require('path');

const SRC = path.join(__dirname, 'src');
const OUT = path.join(__dirname, 'course.js');

/* ---------------- Markdown (small, predictable subset) ---------------- */
const escHTML = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function inline(s) {
  const codes = [];
  s = s.replace(/`([^`]+)`/g, (_, c) => { codes.push(c); return `\u0000${codes.length - 1}\u0000`; });
  s = escHTML(s)
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>')
    .replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>')
    .replace(/(^|[^\w*])\*([^*\s][^*]*?)\*(?=[^\w*]|$)/g, '$1<i>$2</i>');
  return s.replace(/\u0000(\d+)\u0000/g, (_, i) => `<code>${escHTML(codes[+i])}</code>`);
}

function markdown(text) {
  const lines = text.replace(/\s+$/, '').split('\n');
  const html = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) { i++; continue; }
    if (line.startsWith('```')) {
      const buf = []; i++;
      while (i < lines.length && !lines[i].startsWith('```')) buf.push(lines[i++]);
      i++;
      html.push(`<pre><code>${escHTML(buf.join('\n'))}</code></pre>`);
      continue;
    }
    if (line.startsWith('>')) {
      const buf = [];
      while (i < lines.length && lines[i].startsWith('>')) buf.push(lines[i++].replace(/^> ?/, ''));
      html.push(`<div class="tip">${markdown(buf.join('\n'))}</div>`);
      continue;
    }
    const h = line.match(/^(#{3,4}) (.*)/);
    if (h) { html.push(`<h${h[1].length}>${inline(h[2])}</h${h[1].length}>`); i++; continue; }
    if (/^\|/.test(line)) {
      const rows = [];
      while (i < lines.length && /^\|/.test(lines[i])) rows.push(lines[i++]);
      const cells = r => r.replace(/\\\|/g, '\u0001').replace(/^\||\|$/g, '').split('|').map(c => c.trim().replace(/\u0001/g, '|'));
      const body = rows.filter((r, k) => !(k === 1 && /^[\s|:-]+$/.test(r)));
      html.push('<table>' + body.map((r, k) => '<tr>' + cells(r).map(c => k === 0 ? `<th>${inline(c)}</th>` : `<td>${inline(c)}</td>`).join('') + '</tr>').join('') + '</table>');
      continue;
    }
    const isUl = l => /^- /.test(l), isOl = l => /^\d+\. /.test(l);
    if (isUl(line) || isOl(line)) {
      const ordered = isOl(line), test = ordered ? isOl : isUl, items = [];
      while (i < lines.length && (test(lines[i]) || (/^ {2,}\S/.test(lines[i]) && items.length))) {
        if (test(lines[i])) items.push(lines[i].replace(/^(- |\d+\. )/, ''));
        else items[items.length - 1] += ' ' + lines[i].trim();
        i++;
      }
      const tag = ordered ? 'ol' : 'ul';
      html.push(`<${tag}>${items.map(t => `<li>${inline(t)}</li>`).join('')}</${tag}>`);
      continue;
    }
    const buf = [];
    while (i < lines.length && lines[i].trim() && !/^(```|>|#{3,4} |\||- |\d+\. )/.test(lines[i])) buf.push(lines[i++]);
    html.push(`<p>${inline(buf.join(' '))}</p>`);
  }
  return html.join('\n');
}

/* ---------------- Parser ---------------- */
const DIRECTIVES = new Set(['task', 'starter', 'solution', 'try', 'hint', 'check', 'link', 'q', 'why', 'point', 'model', 'minwords']);
const RAW = new Set(['starter', 'solution', 'try']);
const KINDS = new Set(['read', 'code', 'quiz', 'teach', 'project']);

function parse(files) {
  const course = { stages: [], glossary: [] };
  const errors = [];
  let stage = null, lesson = null, mode = null, buf = [], q = null, where = '';
  const fail = msg => errors.push(`${where}: ${msg}`);

  const trimBlank = arr => { let a = 0, b = arr.length; while (a < b && !arr[a].trim()) a++; while (b > a && !arr[b - 1].trim()) b--; return arr.slice(a, b); };
  function flush() {
    const text = trimBlank(buf).join('\n'); buf = [];
    if (!mode) return;
    const target = lesson || stage;
    switch (mode) {
      case 'body': {
        if (!text) break;
        const o = lesson || stage, k = lesson ? 'bodySrc' : 'introSrc';
        if (o) o[k] = o[k] ? o[k] + '\n\n' + text : text;
        break;
      }
      case 'task': lesson.task = markdown(text); break;
      case 'model': lesson.model = markdown(text); break;
      case 'starter': case 'solution': case 'try': lesson[mode] = text + '\n'; break;
      case 'q': {
        const qLines = [], opts = [];
        for (const l of text.split('\n')) {
          const m = l.match(/^- \[( |x)\] (.*)$/);
          if (m) opts.push({ text: inline(m[2]), right: m[1] === 'x' });
          else if (opts.length) opts[opts.length - 1].text += ' ' + inline(l.trim());
          else qLines.push(l);
        }
        q = { q: markdown(qLines.join('\n')).replace(/^<p>([\s\S]*)<\/p>$/, '$1'), options: opts.map(o => o.text), answer: opts.findIndex(o => o.right) };
        if (opts.filter(o => o.right).length !== 1) fail(`question "${qLines[0]}" needs exactly one [x]`);
        if (opts.length < 2) fail(`question "${qLines[0]}" needs at least two options`);
        lesson.questions.push(q);
        break;
      }
      case 'why': if (!q) fail('@why without @q'); else q.why = markdown(text); break;
      default: if (target) fail(`unexpected text in ${mode}`);
    }
    mode = null;
  }

  for (const file of files) {
    const lines = fs.readFileSync(file, 'utf8').replace(/\r/g, '').split('\n');
    lines.forEach((line, n) => {
      where = `${path.basename(file)}:${n + 1}`;
      let m;
      if ((m = line.match(/^# STAGE (\S+) \| (.+)$/))) {
        flush(); lesson = null; q = null;
        stage = { id: m[1], title: m[2].trim(), goal: '', resources: [], lessons: [] };
        course.stages.push(stage); mode = 'body'; return;
      }
      if (/^# GLOSSARY\s*$/.test(line)) { flush(); stage = null; lesson = null; mode = 'glossary'; return; }
      if (mode === 'glossary') {
        if (!line.trim()) return;
        const [term, ...def] = line.split(' :: ');
        if (!def.length) fail('glossary lines need "Term :: definition"');
        else course.glossary.push({ term: term.trim(), def: inline(def.join(' :: ').trim()) });
        return;
      }
      if ((m = line.match(/^## LESSON (\S+) \| (\w+) \| (.+)$/))) {
        flush(); q = null;
        if (!stage) return fail('lesson before any stage');
        if (!KINDS.has(m[2])) fail(`unknown kind ${m[2]}`);
        lesson = { id: m[1], kind: m[2], title: m[3].trim(), hints: [], checks: [], links: [], questions: [], points: [], minWords: 40 };
        stage.lessons.push(lesson); mode = 'body'; return;
      }
      if (stage && !lesson && mode === 'body' && /^goal: /.test(line) && !stage.goal) { stage.goal = line.slice(6).trim(); return; }
      const d = line.match(/^@(\w+)(?: (.*))?$/);
      if (d && DIRECTIVES.has(d[1]) && !(RAW.has(mode) && !DIRECTIVES.has(d[1]))) {
        flush();
        const arg = (d[2] || '').trim();
        switch (d[1]) {
          case 'hint': lesson.hints.push(inline(arg)); break;
          case 'check': {
            const k = arg.indexOf(' :: ');
            if (k < 0) fail('@check needs "description :: test"');
            else lesson.checks.push({ desc: inline(arg.slice(0, k)), test: arg.slice(k + 4) });
            break;
          }
          case 'link': {
            const [title, url, note] = arg.split(' | ').map(x => x && x.trim());
            if (!/^https:\/\//.test(url || '')) fail(`bad link url: ${arg}`);
            (lesson ? lesson.links : stage.resources).push({ title, url, note: note || '' });
            break;
          }
          case 'point': lesson.points.push(inline(arg)); break;
          case 'minwords': lesson.minWords = +arg; break;
          case 'q': case 'why': mode = d[1]; if (arg) buf.push(arg); break;
          default: mode = d[1]; if (arg) buf.push(arg);
        }
        return;
      }
      if (!mode && (lesson || stage)) mode = 'body';
      buf.push(line);
    });
    flush();
  }

  // finish and validate
  const ids = new Set();
  for (const s of course.stages) {
    s.intro = markdown(s.introSrc || ''); delete s.introSrc;
    if (!s.goal) errors.push(`stage ${s.id}: missing goal`);
    if (!s.lessons.length) errors.push(`stage ${s.id}: no lessons`);
    for (const l of s.lessons) {
      if (ids.has(l.id)) errors.push(`duplicate lesson id ${l.id}`);
      ids.add(l.id);
      l.body = markdown(l.bodySrc || ''); delete l.bodySrc;
      l.questions.forEach((q, i) => { q.key = `${l.id}#${i}`; });
      const need = {
        code: ['task', 'starter', 'checks'], project: ['task', 'starter', 'checks'],
        quiz: ['questions'], teach: ['points'], read: [],
      }[l.kind];
      for (const f of need) if (!l[f] || (Array.isArray(l[f]) && !l[f].length)) errors.push(`lesson ${l.id}: missing ${f}`);
      for (const k of ['hints', 'checks', 'links', 'questions', 'points']) if (!l[k].length) delete l[k];
      if (l.kind === 'code' || l.kind === 'project') { l.hints ??= []; }
    }
  }
  return { course, errors };
}

const files = fs.readdirSync(SRC).filter(f => f.endsWith('.txt')).sort().map(f => path.join(SRC, f));
const { course, errors } = parse(files);
if (errors.length) { console.error('Build failed:\n  ' + errors.join('\n  ')); process.exit(1); }
fs.writeFileSync(OUT, '/* Generated by build.js from src/*.txt. Edit the sources, not this file. */\nwindow.COURSE = ' + JSON.stringify(course) + ';\n');
const count = course.stages.reduce((n, s) => n + s.lessons.length, 0);
const qs = course.stages.flatMap(s => s.lessons).reduce((n, l) => n + (l.questions ? l.questions.length : 0), 0);
console.log(`Built ${path.basename(OUT)}: ${course.stages.length} stages, ${count} steps, ${qs} quiz questions, ${course.glossary.length} glossary terms.`);
