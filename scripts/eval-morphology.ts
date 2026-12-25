/**
 * Measures base-form accuracy of the Finnish analyser on hand-annotated text
 * (Universal Dependencies treebanks). Files are downloaded by you, not committed:
 *
 *   curl -LO https://raw.githubusercontent.com/UniversalDependencies/UD_Finnish-TDT/master/fi_tdt-ud-test.conllu
 *   npm run eval:morphology -- fi_tdt-ud-test.conllu
 *
 * Read scores as relative (before/after a change): the treebank's idea of a base form
 * sometimes differs from ours, e.g. nopeasti → nopeasti (we say nopea), me → minä.
 */
import { readFileSync } from 'node:fs';
import { FinnishMorphologyAnalyzer } from '../src/modules/morphology/adapters/FinnishMorphologyAnalyzer.ts';

const TOP_ERRORS = 40;
const SKIP = new Set(['PUNCT', 'SYM', 'X', '_']);
const norm = (s: string) => s.replace(/#/g, '').replace(/^-+|-+$/g, '').toLowerCase();
const pct = (a: number, b: number) => `${((100 * a) / b).toFixed(1)}%`;

const files = process.argv.slice(2);
if (!files.length) {
  console.error('Usage: npm run eval:morphology -- <file.conllu> [...]');
  process.exit(1);
}

const analyzer = new FinnishMorphologyAnalyzer();
await analyzer.init();

for (const file of files) {
  const groups = new Map<string, { n: number; ok: number; none: number }>();
  const errors = new Map<string, number>();

  for (const line of readFileSync(file, 'utf8').split('\n')) {
    const [id, form, goldLemma, pos, , feats] = line.split('\t');
    if (!/^\d+$/.test(id) || SKIP.has(pos) || !/^[a-zäöå-]+$/i.test(form)) continue;

    const got = analyzer.analyse(form)?.baseForm ?? null;
    const gold = norm(goldLemma);
    const ok = got !== null && norm(got) === gold;
    const group = feats.includes('VerbForm=Part') ? `${pos} participle` : pos;

    for (const key of ['TOTAL', group]) {
      const g = groups.get(key) ?? { n: 0, ok: 0, none: 0 };
      g.n++;
      if (ok) g.ok++;
      if (got === null) g.none++;
      groups.set(key, g);
    }
    if (!ok) {
      const key = `${form.toLowerCase()} → ${got ?? '(nothing)'}, expected ${gold} [${group}]`;
      errors.set(key, (errors.get(key) ?? 0) + 1);
    }
  }

  console.log(`\n${file}`);
  for (const [name, g] of [...groups].sort((a, b) => b[1].n - a[1].n)) {
    console.log(
      `${name.padEnd(17)} ${String(g.n).padStart(6)}  correct ${pct(g.ok, g.n).padStart(6)}` +
        `  wrong ${pct(g.n - g.ok - g.none, g.n).padStart(6)}  no result ${pct(g.none, g.n).padStart(6)}`,
    );
  }
  console.log('\nMost frequent mismatches:');
  for (const [key, n] of [...errors].sort((a, b) => b[1] - a[1]).slice(0, TOP_ERRORS)) {
    console.log(`${String(n).padStart(4)}  ${key}`);
  }
}
analyzer.terminate();
