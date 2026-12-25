/**
 * Measures base-form accuracy of the Finnish analyser on hand-annotated text
 * (Universal Dependencies treebanks). Files are downloaded by you, not committed:
 *
 *   curl -LO https://raw.githubusercontent.com/UniversalDependencies/UD_Finnish-TDT/master/fi_tdt-ud-test.conllu
 *   npm run eval:morphology -- fi_tdt-ud-test.conllu
 *
 * TOTAL is strict. "ours" also accepts the two places where we deliberately differ from the
 * treebank: plural pronouns (we say me, it says minä) and -sti adverbs (nopea, not nopeasti).
 */
import { readFileSync } from 'node:fs';
import { FinnishMorphologyAnalyzer } from '../src/modules/morphology/adapters/FinnishMorphologyAnalyzer.ts';

const TOP_ERRORS = 40;
const SKIP = new Set(['PUNCT', 'SYM', 'X', '_']);
const norm = (s: string) => s.replace(/#/g, '').replace(/^-+|-+$/g, '').toLowerCase();
const PLURAL_PRONOUN: Record<string, string> = {
  me: 'minä', te: 'sinä', he: 'hän', ne: 'se', nämä: 'tämä', nuo: 'tuo',
};
const sameByOurRules = (got: string, gold: string, form: string) =>
  PLURAL_PRONOUN[got] === gold ||
  (gold.endsWith('sti') && gold === form && got !== form && got.slice(0, 3) === form.slice(0, 3));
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
  let ours = 0;

  for (const line of readFileSync(file, 'utf8').split('\n')) {
    const [id, form, goldLemma, pos, , feats] = line.split('\t');
    if (!/^\d+$/.test(id) || SKIP.has(pos) || !/^[a-zäöå-]+$/i.test(form)) continue;

    const got = analyzer.analyse(form)?.baseForm ?? null;
    const gold = norm(goldLemma);
    const ok = got !== null && norm(got) === gold;
    const accepted = ok || (got !== null && sameByOurRules(norm(got), gold, form.toLowerCase()));
    if (accepted) ours++;
    const group = feats.includes('VerbForm=Part') ? `${pos} participle` : pos;

    for (const key of ['TOTAL', group]) {
      const g = groups.get(key) ?? { n: 0, ok: 0, none: 0 };
      g.n++;
      if (ok) g.ok++;
      if (got === null) g.none++;
      groups.set(key, g);
    }
    if (!accepted) {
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
  console.log(`TOTAL (ours)              correct ${pct(ours, groups.get('TOTAL')!.n).padStart(6)}`);
  console.log('\nMost frequent mismatches:');
  for (const [key, n] of [...errors].sort((a, b) => b[1] - a[1]).slice(0, TOP_ERRORS)) {
    console.log(`${String(n).padStart(4)}  ${key}`);
  }
}
analyzer.terminate();
