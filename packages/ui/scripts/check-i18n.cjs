// Checks the translations of the interface (src/i18n). Run by `npm run i18n` and by the tests of the package.
//
//   node scripts/check-i18n.cjs               everything, in every language
//   node scripts/check-i18n.cjs --lang es     one language (while translating it)
//   node scripts/check-i18n.cjs src/data      only the texts used under a folder (while writing a screen)
//
// What is checked:
//   - the first argument of t, tn, tx and msg is a plain string in double quotes (a template or a
//     concatenation cannot be looked up in a dictionary)
//   - every text has its translation in every language (the folders of src/i18n), with the same {placeholders}
//   - a text used with tn has the plural forms of the language: [singular, plural], or the forms by
//     category ({ one, few, many, other } in Russian, { other } in Chinese…)
//   - a text is translated in one file only (common.js when several areas use it)
//   - no translation is left for a text that is not used any more
const fs = require('fs');
const path = require('path');

const UI_SRC = path.join(__dirname, '..', 'src');
const SERVER_SRC = path.join(__dirname, '..', '..', 'backdesk', 'src');
const I18N_DIR = path.join(UI_SRC, 'i18n');
// Not shipped (development only)
const IGNORED = [path.join(UI_SRC, 'i18n'), path.join(UI_SRC, 'ui', 'Styleguide.jsx')];

const listFiles = (dir, extensions) => {
  let files = [];
  fs.readdirSync(dir, { withFileTypes: true }).forEach(entry => {
    const full = path.join(dir, entry.name);
    if (IGNORED.includes(full)) {
      return;
    }
    if (entry.isDirectory()) {
      files = files.concat(listFiles(full, extensions));
    }
    else if (extensions.includes(path.extname(entry.name))) {
      files.push(full);
    }
  });
  return files;
};

const STRING = /^"(?:[^"\\\n]|\\.)*"/;

// { text, plural?, kind, file, line } for every call, and the calls that cannot be checked
const scanFile = file => {
  const source = fs.readFileSync(file, 'utf8');
  const relative = path.relative(path.join(UI_SRC, '..'), file);
  const uses = [];
  const problems = [];
  const call = /(?<![\w.$])(t|tn|tx|msg)\(\s*/g;
  let match;
  while ((match = call.exec(source)) !== null) {
    const kind = match[1];
    const rest = source.slice(match.index + match[0].length);
    const line = source.slice(0, match.index).split('\n').length;
    const literal = STRING.exec(rest);
    if (!literal) {
      // t(value) looks up a text marked elsewhere with msg("…"), or a message of the server
      if (kind !== 't' || /^[`']/.test(rest)) {
        problems.push(`${relative}:${line}: the first argument of ${kind}() must be a string in double quotes`);
      }
      continue;
    }
    const after = rest.slice(literal[0].length).trimStart();
    if (after.startsWith('+')) {
      problems.push(`${relative}:${line}: ${kind}() takes one whole text, not a concatenation: use {placeholders}`);
      continue;
    }
    const use = { text: JSON.parse(literal[0]), kind, file: relative, line };
    if (kind === 'tn') {
      const second = STRING.exec(after.replace(/^,\s*/, ''));
      if (!second) {
        problems.push(`${relative}:${line}: tn() takes two strings in double quotes, the singular and the plural`);
        continue;
      }
      use.plural = JSON.parse(second[0]);
    }
    uses.push(use);
  }
  return { uses, problems };
};

// The languages that have a dictionary: the folders of src/i18n
const listLanguages = () => {
  return fs.readdirSync(I18N_DIR, { withFileTypes: true })
    .filter(entry => entry.isDirectory())
    .map(entry => entry.name)
    .sort();
};

// The parts of the dictionary of a language: { file: { text: translation } }
const readDictionary = language => {
  const dir = path.join(I18N_DIR, language);
  const parts = {};
  fs.readdirSync(dir)
    .filter(name => name.endsWith('.js') && name !== 'index.js')
    .forEach(name => {
      const source = fs.readFileSync(path.join(dir, name), 'utf8').replace(/export default/, 'module.exports =');
      const mod = { exports: {} };
      new Function('module', source)(mod);
      parts[name] = mod.exports;
    });
  return parts;
};

const placeholders = text => Array.from(new Set(String(text).match(/\{\w+\}/g) || [])).sort();

// The plural forms a language needs ("one" and "other" in French, four in Russian, six in Arabic, one in Chinese)
const pluralCategories = language => new Intl.PluralRules(language).resolvedOptions().pluralCategories;

// What is wrong with the translation of a plural text, or null. [one, other], or the forms by category.
const checkPlural = (language, translation) => {
  const categories = pluralCategories(language);
  if (Array.isArray(translation)) {
    if (translation.length !== 2 || translation.some(form => typeof form !== 'string')) {
      return 'must be [singular, plural]';
    }
    // "many" is the form of the millions in French, Spanish and Portuguese: the plural is used
    if (categories.some(category => !['one', 'many', 'other'].includes(category))) {
      return `needs its forms by category in this language: { ${categories.join(', ')} }`;
    }
    return null;
  }
  if (!translation || typeof translation !== 'object') {
    return `must be [singular, plural] or { ${categories.join(', ')} }`;
  }
  const missing = categories.filter(category => typeof translation[category] !== 'string');
  if (missing.length) {
    return `misses the plural form(s) ${missing.join(', ')}`;
  }
  const unknown = Object.keys(translation).filter(category => !categories.includes(category));
  return unknown.length ? `has plural form(s) this language does not use: ${unknown.join(', ')}` : null;
};

const scanUses = () => {
  const problems = [];
  let uses = [];
  listFiles(UI_SRC, ['.js', '.jsx']).forEach(file => {
    const scanned = scanFile(file);
    uses = uses.concat(scanned.uses);
    scanned.problems.forEach(problem => problems.push(problem));
  });
  return { uses, problems };
};

// The problems of the dictionary of one language
const checkLanguage = (language, uses, { only = null, serverSource = '' } = {}) => {
  const problems = [];
  const parts = readDictionary(language);
  const dictionary = {};
  const owner = {};
  Object.keys(parts).forEach(name => {
    Object.keys(parts[name]).forEach(text => {
      if (owner[text] && !only) {
        problems.push(`${language}: "${text}" is translated in ${owner[text]} and in ${name}: keep it in common.js only`);
      }
      owner[text] = name;
      dictionary[text] = parts[name][text];
    });
  });

  const inScope = use => !only || use.file.startsWith(only.replace(/\/$/, ''));
  const seen = new Set();
  uses.filter(inScope).forEach(use => {
    const id = `${use.kind === 'tn' ? 'tn' : 't'}|${use.text}`;
    if (seen.has(id)) {
      return;
    }
    seen.add(id);
    const where = `${language}: ${use.file}:${use.line}`;
    const translation = dictionary[use.text];
    if (typeof translation === 'undefined') {
      problems.push(`${where}: no translation for "${use.text}"`);
      return;
    }
    if (use.kind === 'tn') {
      const wrong = checkPlural(language, translation);
      if (wrong) {
        problems.push(`${where}: "${use.text}" is used with tn, its translation ${wrong}`);
        return;
      }
      const allowed = placeholders(`${use.text} ${use.plural} {count}`);
      Object.values(translation).forEach(form => {
        placeholders(form).filter(name => !allowed.includes(name)).forEach(name => {
          problems.push(`${where}: the translation of "${use.text}" has an unknown placeholder ${name}`);
        });
      });
      return;
    }
    if (typeof translation !== 'string') {
      problems.push(`${where}: the translation of "${use.text}" must be a text`);
      return;
    }
    if (placeholders(translation).join() !== placeholders(use.text).join()) {
      problems.push(`${where}: the translation of "${use.text}" must have the same {placeholders}`);
    }
  });

  if (!only) {
    // A translation nobody uses: a text of the interface that was changed or removed, or a message
    // the server does not send any more
    const used = new Set(uses.map(use => use.text));
    Object.keys(dictionary).forEach(text => {
      if (used.has(text)) {
        return;
      }
      const inServer = owner[text] === 'server.js' && (serverSource.includes(`'${text.replace(/'/g, "\\'")}'`) || serverSource.includes(`"${text}"`) || serverSource.includes(`\`${text}\``));
      if (!inServer) {
        problems.push(`${language}: ${owner[text]}: "${text}" is not used any more`);
      }
    });
  }

  return { problems, texts: seen.size };
};

// { language?: only this one, only?: only the texts used under this path }
const check = ({ language = null, only = null } = {}) => {
  const scanned = scanUses();
  const serverSource = listFiles(SERVER_SRC, ['.js']).map(file => fs.readFileSync(file, 'utf8')).join('\n');
  let problems = scanned.problems.slice();
  let texts = 0;
  const languages = language ? [language] : listLanguages();
  languages.forEach(code => {
    const result = checkLanguage(code, scanned.uses, { only, serverSource });
    problems = problems.concat(result.problems);
    texts = result.texts;
  });
  return { problems, texts, languages };
};

module.exports = { check, listLanguages };

if (require.main === module) {
  const args = process.argv.slice(2);
  const langIndex = args.indexOf('--lang');
  const language = langIndex === -1 ? null : args[langIndex + 1];
  const only = args.filter((arg, index) => arg !== '--lang' && index !== langIndex + 1 || langIndex === -1 && arg !== '--lang')[0] || null;
  const result = check({ language, only });
  result.problems.forEach(problem => console.log(problem));
  console.log(result.problems.length
    ? `\n${result.problems.length} problem(s)`
    : `OK: ${result.texts} texts translated in ${result.languages.join(', ')}`);
  process.exit(result.problems.length ? 1 : 0);
}
