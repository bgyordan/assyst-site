// Form building blocks bound directly to a data object.
import { h } from './ui';
import { richEditor } from './editor';
import { previews } from './previews';
import { icon } from './icons';

export type Field =
  | { key: string; label: string; type: 'text' | 'textarea' | 'date' | 'number' | 'email' | 'url'; hint?: string; placeholder?: string; big?: boolean; noTr?: boolean }
  | { key: string; label: string; type: 'rich'; hint?: string; small?: boolean }
  | { key: string; label: string; type: 'image' | 'file'; hint?: string; accept?: string }
  | { key: string; label: string; type: 'photos'; galleryKey: string; hint?: string }
  | { key: string; label: string; type: 'bool'; hint?: string }
  | { key: string; label: string; type: 'select'; options: { value: any; label: string }[]; hint?: string }
  | { key: string; label: string; type: 'chips'; options: string[]; hint?: string }
  | { key: string; label: string; type: 'strings'; hint?: string; addLabel?: string; noTr?: boolean }
  | { key: string; label: string; type: 'list'; fields: Field[]; itemLabel: string; hint?: string; summary?: (o: any) => string }
  | { key: string; label: string; type: 'group'; fields: Field[]; hint?: string };

export type Ctx = {
  collectors: (() => void)[];
  upload: (file: File, kind: 'image' | 'file') => Promise<string | undefined>;
  dirty: () => void;
  /** Show the English text next to the Bulgarian one. */
  bi?: boolean;
};

// ---------- Bulgarian + English ----------
// The English text of an object's fields lives in obj.en (see loc() in src/lib/util.ts).
const translatable = (f: Field, ctx: Ctx) =>
  !!ctx.bi && !(f as any).noTr && f.key !== 'link' && (f.type === 'text' || f.type === 'textarea' || f.type === 'rich' || f.type === 'strings');
const enOf = (obj: any) => (obj.en && typeof obj.en === 'object' && !Array.isArray(obj.en) ? obj.en : (obj.en = {}));
const langCol = (tag: 'БГ' | 'EN', el: Node) =>
  h('div', { class: 'bi-col' + (tag === 'EN' ? ' bi-en' : '') }, h('span', { class: 'bi-tag', title: tag === 'EN' ? 'Английски' : 'Български' }, tag), el);
/** Bulgarian and English versions of one field, side by side (or one above the other for long texts). */
export const biPair = (bg: Node, en: Node, stack = false) => h('div', { class: 'bi' + (stack ? ' stack' : '') }, langCol('БГ', bg), langCol('EN', en));
const EN_PH = 'English…';

const fieldWrap = (f: Field, ...c: (Node | false | undefined)[]) =>
  h('div', { class: 'field' }, f.label ? h('label', { class: 'flabel' }, f.label) : null, f.hint ? h('div', { class: 'hint' }, f.hint) : null, ...c);

export function renderFields(obj: any, fields: Field[], ctx: Ctx): HTMLElement {
  return h('div', { class: 'fields' }, fields.map((f) => renderField(obj, f, ctx)));
}

export function renderField(obj: any, f: Field, ctx: Ctx): HTMLElement {
  const set = (v: any) => { obj[f.key] = v; ctx.dirty(); };
  switch (f.type) {
    case 'text': case 'date': case 'number': case 'email': case 'url': {
      if (translatable(f, ctx)) {
        const en = enOf(obj);
        const mk = (o: any, ph: string) => {
          const el = h('input', { type: 'text', class: (f as any).big ? 'big' : '', value: o[f.key] ?? '', placeholder: ph, oninput: () => { o[f.key] = el.value; ctx.dirty(); } });
          return el;
        };
        return fieldWrap(f, biPair(mk(obj, (f as any).placeholder || ''), mk(en, EN_PH), !!(f as any).big));
      }
      const inp = h('input', {
        type: f.type === 'text' ? 'text' : f.type, class: f.big ? 'big' : '', value: obj[f.key] ?? '', placeholder: f.placeholder || '',
        oninput: () => set(f.type === 'number' ? (inp.value === '' ? undefined : Number(inp.value)) : inp.value),
      });
      return fieldWrap(f, inp);
    }
    case 'textarea': {
      if (translatable(f, ctx)) {
        const en = enOf(obj);
        const mk = (o: any, ph: string) => { const el = h('textarea', { rows: 3, placeholder: ph, oninput: () => { o[f.key] = el.value; ctx.dirty(); } }, o[f.key] ?? ''); return el; };
        return fieldWrap(f, biPair(mk(obj, ''), mk(en, EN_PH)));
      }
      const ta = h('textarea', { rows: 3, oninput: () => set(ta.value) }, obj[f.key] ?? '');
      return fieldWrap(f, ta);
    }
    case 'rich': {
      const ed = richEditor({ value: obj[f.key] ?? '', small: f.small, onImage: (file) => ctx.upload(file, 'image') });
      ed.el.addEventListener('input', () => ctx.dirty());
      ctx.collectors.push(() => { obj[f.key] = ed.value; });
      if (translatable(f, ctx)) {
        const en = enOf(obj);
        const edEn = richEditor({ value: en[f.key] ?? '', small: f.small, placeholder: EN_PH, onImage: (file) => ctx.upload(file, 'image') });
        edEn.el.addEventListener('input', () => ctx.dirty());
        ctx.collectors.push(() => { en[f.key] = edEn.value; });
        return fieldWrap(f, biPair(ed.el, edEn.el, true));
      }
      return fieldWrap(f, ed.el);
    }
    case 'bool': {
      const cb = h('input', { type: 'checkbox', checked: !!obj[f.key], onchange: () => set(cb.checked) });
      return h('div', { class: 'field' }, h('label', { class: 'check' }, cb, h('span', null, f.label)), f.hint ? h('div', { class: 'hint' }, f.hint) : null);
    }
    case 'select': {
      const sel = h('select', { onchange: () => set(f.options[sel.selectedIndex].value) },
        f.options.map((o) => h('option', { selected: (obj[f.key] ?? f.options[0].value) === o.value }, o.label)));
      return fieldWrap(f, sel);
    }
    case 'chips': {
      const cur = new Set<string>(obj[f.key] || []);
      const box = h('div', { class: 'chips' }, f.options.map((o) => {
        const b = h('button', { type: 'button', class: 'chip' + (cur.has(o) ? ' on' : ''), onclick: () => {
          cur.has(o) ? cur.delete(o) : cur.add(o);
          b.classList.toggle('on');
          set(f.options.filter((x) => cur.has(x)));
        } }, o);
        return b;
      }));
      return fieldWrap(f, box);
    }
    case 'image': case 'file': {
      const isImg = f.type === 'image';
      const preview = h('div', { class: 'drop-preview' });
      const dropText = h('div', { class: 'drop-text' });
      const remove = h('button', { type: 'button', class: 'link-btn', onclick: () => { set(''); show(); } }, isImg ? 'Махни снимката' : 'Махни файла');
      const show = () => {
        preview.innerHTML = '';
        const v = obj[f.key];
        remove.hidden = !v;
        dropText.textContent = isImg ? (v ? 'Кликнете, за да смените снимката' : 'Кликнете тук, за да изберете снимка от компютъра (или я плъзнете тук)') : (v ? 'Кликнете, за да смените файла' : 'Кликнете тук, за да изберете файл (или го плъзнете тук)');
        if (!v) { preview.append(h('span', { class: 'drop-ic' }, icon(isImg ? 'image' : 'upload', 30))); return; }
        preview.append(isImg ? h('img', { src: previews.get(v) || v, alt: '' }) : h('a', { href: v, target: '_blank' }, decodeURIComponent(v.split('/').pop())));
      };
      show();
      const input = h('input', { type: 'file', accept: isImg ? 'image/*' : (f as any).accept || '.pdf,.doc,.docx,.xls,.xlsx', hidden: true, onchange: () => pick(input.files?.[0]) });
      const pick = async (file?: File) => {
        input.value = '';
        if (!file) return;
        drop.classList.add('loading');
        const url = await ctx.upload(file, isImg ? 'image' : 'file');
        drop.classList.remove('loading');
        if (url) { set(url); show(); }
      };
      const drop = h('div', { class: 'drop', onclick: () => input.click(),
        ondragover: (e: DragEvent) => { e.preventDefault(); drop.classList.add('over'); },
        ondragleave: () => drop.classList.remove('over'),
        ondrop: (e: DragEvent) => { e.preventDefault(); drop.classList.remove('over'); pick(e.dataTransfer?.files?.[0]); },
      },
        preview,
        dropText,
        input,
      );
      return fieldWrap(f, drop, remove);
    }
    case 'photos': {
      // Main photo in obj[key], the rest in obj[galleryKey]. Shown together; the star picks the main one.
      const gk = f.galleryKey;
      const all = (): string[] => [obj[f.key], ...(Array.isArray(obj[gk]) ? obj[gk] : [])].filter(Boolean);
      const store = (list: string[], main?: string) => {
        const m = main && list.includes(main) ? main : list[0] || '';
        obj[f.key] = m || undefined;
        obj[gk] = list.filter((x) => x !== m);
        ctx.dirty();
        draw();
      };
      const grid = h('div', { class: 'photos' });
      const input = h('input', { type: 'file', accept: 'image/*', multiple: true, hidden: true, onchange: () => add([...(input.files || [])]) });
      const add = async (files: File[]) => {
        input.value = '';
        files = files.filter((x) => x.type.startsWith('image/') || /\.(heic|heif)$/i.test(x.name));
        for (let i = 0; i < files.length; i++) {
          status.textContent = `Качване на снимка ${i + 1} от ${files.length}…`;
          const url = await ctx.upload(files[i], 'image');
          if (url) store([...all(), url], obj[f.key]);
        }
        status.textContent = '';
      };
      const status = h('div', { class: 'photos-status', role: 'status' });
      const draw = () => {
        grid.innerHTML = '';
        const list = all();
        list.forEach((url, i) => {
          const isMain = i === 0;
          grid.append(h('div', { class: 'ph' + (isMain ? ' main' : '') },
            h('img', { src: previews.get(url) || url, alt: '' }),
            isMain ? h('span', { class: 'ph-badge' }, '★ Главна')
              : h('button', { type: 'button', class: 'ph-star', title: 'Направи я главна снимка', onclick: () => store(list, url) }, '☆ Направи главна'),
            h('button', { type: 'button', class: 'ph-del', title: 'Махни снимката', 'aria-label': 'Махни снимката', onclick: () => store(list.filter((x) => x !== url), isMain ? undefined : obj[f.key]) }, '✕'),
          ));
        });
        grid.append(h('button', { type: 'button', class: 'ph-add' + (list.length ? '' : ' empty'), onclick: () => input.click(),
          ondragover: (e: DragEvent) => { e.preventDefault(); (e.currentTarget as HTMLElement).classList.add('over'); },
          ondragleave: (e: DragEvent) => (e.currentTarget as HTMLElement).classList.remove('over'),
          ondrop: (e: DragEvent) => { e.preventDefault(); (e.currentTarget as HTMLElement).classList.remove('over'); add([...(e.dataTransfer?.files || [])]); },
        }, icon('image', 28), h('span', null, list.length ? 'Добави още снимки' : 'Кликнете, за да изберете снимки от компютъра'), h('small', null, 'Може няколко наведнъж')));
      };
      draw();
      return fieldWrap(f, grid, status, input);
    }
    case 'strings': {
      const arr: string[] = (obj[f.key] = Array.isArray(obj[f.key]) ? obj[f.key] : []);
      const bi = translatable(f, ctx);
      // English lines stay aligned with the Bulgarian ones (same position in the list).
      const enArr = (): string[] => { const en = enOf(obj); if (!Array.isArray(en[f.key])) en[f.key] = []; return en[f.key]; };
      const enLines = obj.en && Array.isArray(obj.en[f.key]) ? obj.en[f.key] : null;
      const list = h('div', { class: 'strings' + (bi ? ' bi-strings' : '') });
      const draw = () => {
        list.innerHTML = '';
        arr.forEach((v, i) => {
          const inp = h('input', { type: 'text', value: v, oninput: () => { arr[i] = inp.value; ctx.dirty(); } });
          const enInp = bi && h('input', { type: 'text', value: enArr()[i] ?? '', placeholder: EN_PH, oninput: () => { const e = enArr(); while (e.length < arr.length) e.push(''); e[i] = enInp.value; ctx.dirty(); } });
          list.append(h('div', { class: 'row' }, enInp ? biPair(inp, enInp) : inp,
            h('button', { type: 'button', class: 'icon-btn', title: 'Премахни', onclick: () => {
              arr.splice(i, 1);
              const e = obj.en && Array.isArray(obj.en[f.key]) ? obj.en[f.key] : enLines;
              if (e) e.splice(i, 1);
              ctx.dirty(); draw();
            } }, '✕')));
        });
        list.append(h('button', { type: 'button', class: 'btn ghost small', onclick: () => { arr.push(''); ctx.dirty(); draw(); (list.querySelector('.row:last-of-type input') as HTMLInputElement)?.focus(); } }, '+ ' + (f.addLabel || 'Добави ред')));
      };
      draw();
      return fieldWrap(f, list);
    }
    case 'group': {
      obj[f.key] = obj[f.key] && typeof obj[f.key] === 'object' ? obj[f.key] : {};
      return h('fieldset', { class: 'group' }, h('legend', null, f.label), f.hint ? h('div', { class: 'hint' }, f.hint) : null, renderFields(obj[f.key], f.fields, ctx));
    }
    case 'list': {
      const arr: any[] = (obj[f.key] = Array.isArray(obj[f.key]) ? obj[f.key] : []);
      const box = h('div', { class: 'items' });
      const draw = () => {
        box.innerHTML = '';
        arr.forEach((item, i) => {
          const move = (d: number) => { const j = i + d; if (j < 0 || j >= arr.length) return; [arr[i], arr[j]] = [arr[j], arr[i]]; ctx.dirty(); draw(); };
          box.append(h('div', { class: 'item' },
            h('div', { class: 'item-head' },
              h('strong', null, `${f.itemLabel} ${i + 1}`),
              h('span', { class: 'item-tools' },
                h('button', { type: 'button', class: 'icon-btn', title: 'Нагоре', disabled: i === 0, onclick: () => move(-1) }, '↑'),
                h('button', { type: 'button', class: 'icon-btn', title: 'Надолу', disabled: i === arr.length - 1, onclick: () => move(1) }, '↓'),
                h('button', { type: 'button', class: 'icon-btn danger', title: 'Премахни', onclick: () => { arr.splice(i, 1); ctx.dirty(); draw(); } }, '✕'),
              ),
            ),
            renderFields(item, f.fields, ctx),
          ));
        });
        box.append(h('button', { type: 'button', class: 'btn ghost small', onclick: () => { arr.push({}); ctx.dirty(); draw(); } }, `+ Добави ${f.itemLabel.toLowerCase()}`));
      };
      draw();
      return fieldWrap(f, box);
    }
  }
}
