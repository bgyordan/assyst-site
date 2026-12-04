// Astro integration: after the build, hides every e-mail address in the public pages from
// spam harvesters. Links still work for people: a tiny script puts the real address back
// when the page opens. Without JavaScript the address reads "name [at] domain".
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
const encode = (s) => Buffer.from([...s].reverse().join(''), 'utf8').toString('base64');
const readable = (s) => s.replace('@', ' [at] ');
const span = (e) => `<span data-em="${encode(e)}">${readable(e)}</span>`;

const DECODER = `<script>(function(){function d(s){return atob(s).split('').reverse().join('')}document.querySelectorAll('[data-em]').forEach(function(el){var e=d(el.getAttribute('data-em'));if(el.tagName==='A'){el.href='mailto:'+e;}else{el.textContent=e;}el.removeAttribute('data-em');});})();</script>`;

function walk(dir, out = []) {
  for (const f of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, f.name);
    if (f.isDirectory()) { if (f.name !== 'admin') walk(p, out); }
    else if (f.name.endsWith('.html')) out.push(p);
  }
  return out;
}

export function hideEmails(html) {
  // Leave <script>, <style> and <head> alone; work only on the visible body.
  const start = html.indexOf('<body');
  if (start < 0) return html;
  const head = html.slice(0, start);
  let body = html.slice(start);
  const kept = [];
  body = body.replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, (m) => `\u0000${kept.push(m) - 1}\u0000`);
  // mailto: links → href="#" + encoded address; addresses in the link text → spans.
  body = body.replace(/href="mailto:([^"?]+)([^"]*)"/gi, (_, e) => `href="#" data-em="${encode(decodeURIComponent(e))}"`);
  // Remaining addresses in text (never inside a tag's attributes).
  body = body.replace(/>([^<]*)</g, (m, text) => (text.includes('@') && text.match(EMAIL) ? '>' + text.replace(EMAIL, span) + '<' : m));
  const changed = body.includes('data-em=');
  body = body.replace(/\u0000(\d+)\u0000/g, (_, i) => kept[+i]);
  if (changed) body = body.replace('</body>', DECODER + '</body>');
  return head + body;
}

export default function hideEmailsIntegration() {
  return {
    name: 'hide-emails',
    hooks: {
      'astro:build:done': ({ dir }) => {
        const root = fileURLToPath(dir);
        let n = 0;
        for (const file of walk(root)) {
          const html = fs.readFileSync(file, 'utf8');
          const out = hideEmails(html);
          if (out !== html) { fs.writeFileSync(file, out); n++; }
        }
        console.log(`[hide-emails] e-mail addresses hidden from spam bots in ${n} page(s)`);
      },
    },
  };
}
