import {createInterface} from 'node:readline';

export async function promptPostType(slug, { existing = false } = {}, input = process.stdin, output = process.stdout) {
  const readline = createInterface({input, output, terminal: Boolean(input.isTTY && output.isTTY)});
  let interrupted = false;
  readline.on('SIGINT', () => {
    interrupted = true;
    readline.close();
  });
  const lines = readline[Symbol.asyncIterator]();
  const cancelled = Symbol('cancelled');

  async function ask(label, fallback = '', valid = () => true, hint = 'Некорректное значение. Попробуйте ещё раз.') {
    while (true) {
      output.write(label + (fallback ? ' [' + fallback + ']' : '') + ': ');
      if (interrupted) throw cancelled;
      const answer = await lines.next();
      if (interrupted || answer.done) throw cancelled;
      const value = answer.value.trim() || fallback;
      if (valid(value)) return value;
      output.write(hint + '\n');
    }
  }

  const yes = async (label, fallback) =>
    (await ask(label + ' (y/n)', fallback, value => /^[yn]$/i.test(value))).toLowerCase() === 'y';

  try {
    output.write('Тип записи: ' + slug + '\n');
    if (existing) output.write('Файл типа уже существует. Подтверждение заменит его настройки.\n');
    const label = await ask('Название в единственном числе (Enter — из slug)');
    const pluralLabel = await ask('Название во множественном числе (Enter — автоматически)');
    output.write('Формат записи:\n  1 — обычная запись WordPress\n  2 — запись с готовым блоком карточки для Records\n');
    const collection = await ask('Введите 1 или 2', '1',
      value => value === '1' || value === '2', 'Введите только 1 или 2. Enter выбирает 1.') === '2';
    const isPublic = await yes('У записей будут отдельные публичные страницы?', collection ? 'n' : 'y');
    const archive = isPublic && await yes('Включить архив?', 'n');
    const rewrite = isPublic
      ? await ask('Часть URL (Enter — автоматически)', '', value => !value || /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value))
      : '';
    const taxonomies = await ask('Существующие таксономии через запятую, например category,post_tag (Enter — без таксономий)',
      '', value => !value || value.split(',').every(item => /^[a-z][a-z0-9_-]{0,31}$/.test(item.trim())));
    const block = collection
      ? await ask('Имя блока карточки', 'site/' + slug.replaceAll('_', '-') + '-card', value => /^site\/[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(value))
      : '';

    const confirmation = existing ? 'Перезаписать PHP-файл и подключить тип записи?' : 'Создать файлы и подключить тип записи?';
    if (!await yes(confirmation, existing ? 'n' : 'y')) return null;
    return {
      force: existing, collection, label: label || undefined, pluralLabel: pluralLabel || undefined,
      public: isPublic, archive, rewrite: rewrite || undefined,
      taxonomies: taxonomies ? taxonomies.split(',').map(item => item.trim()) : [],
      block: block || undefined,
    };
  } catch (error) {
    if (error === cancelled) return null;
    throw error;
  } finally {
    readline.close();
  }
}
