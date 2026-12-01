const usage = {
  List: {
    title: 'Порядок настроек внутри Item',
    description: 'Поля внутри каждого Item сортируются по order, от меньшего к большему. По умолчанию 0; равные значения сохраняют порядок JSX. Разметка карточки и сохранённые данные остаются в исходном порядке.',
    code: `<List name="cards">\n  <article>\n    <Heading name="title" order={20} />\n    <Text name="description" order={30} />\n    <Image name="image" order={10} />\n    <Link name="action" order={40} />\n  </article>\n</List>`,
  },

  Choice: {
    title: 'Переключить раскладку карточек',
    description: 'В инспекторе редактор выбирает «Сетка» или «Список». В поле layout сохраняется ключ grid или list. Show показывает разметку для выбранного ключа.',
    code: `<Choice name="layout" label="Вид" choices={{
  grid: 'Сетка',
  list: 'Список',
}} />
<Show when="layout" is="grid">
  <ul className="grid grid-cols-2 gap-4">
    <li>Студия</li>
    <li>Оборудование</li>
  </ul>
</Show>
<Show when="layout" is="list">
  <ul className="space-y-4">
    <li>Студия</li>
    <li>Оборудование</li>
  </ul>
</Show>`,
  },
  Show: {
    title: 'Показать блок по условию',
    description: 'Choice сохраняет ключ, а Show сравнивает его с is. Полный пример раскладки находится в карточке Choice.',
    link: 'Choice',
  },
  Toggle: {
    title: 'Сделать примечание необязательным',
    description: 'Включите переключатель в инспекторе, чтобы показать текст. Поле note остаётся в схеме секции и при выключенном переключателе.',
    code: `<Toggle name="showNote" label="Показать примечание">
  <Text name="note" label="Примечание" />
</Toggle>`,
  },
  Records: {
    title: 'Собрать список FAQ',
    description: 'В боковой панели выберите записи FAQ и задайте порядок. manual позволяет добавить локальный вопрос прямо в эту секцию.',
    code: `<Records name="questions" type="faq" manual>
  <article className="border-b py-4">
    <RecordText field="question" as="span" />
    <RecordText field="answer" />
  </article>
</Records>`,
  },
  Buttons: {
    title: 'Задать основной и вторичный призыв',
    description: 'Первая кнопка получает accent, вторая — outline. Текст и действие для каждой кнопки задаются в Gutenberg.',
    code: `<Buttons
  name="actions"
  label="Действия"
  max={2}
  styles={['accent', 'outline']}
  className="flex flex-wrap gap-4"
/>`,
  },
  Drag: {
    title: 'Разложить заголовок и описание по колонкам',
    description: 'На широкой сетке заголовок занимает восемь колонок, описание — четыре.',
    code: `<Drag name="content" grid={12}>
  <Cols name="main" span={8}><Heading name="title" /></Cols>
  <Cols name="aside" span={4}><Text name="description" /></Cols>
</Drag>`,
  },
};

export { usage };
