// Each row describes a JSX prop or a setting exposed in Gutenberg.
const settings = {
  Section: [['motion', 'boolean', 'false', 'Плавное однократное появление на сайте. data-motion размечает группы; без отметок появляется вся секция. В редакторе и при reduced motion отключено.'], ['when', 'имя поля', '—', 'Скрывает секцию на сайте при пустом значении. Якорь меняется в Section settings.']],
  Drag: [['sync', 'boolean | string', 'false', 'Общий пул колонок нескольких Drag в секции. Area выбирает область для текущего брейкпоинта.'], ['allow', 'string[]', '[]', 'Дополнительные нативные блоки в меню вставки.'], ['grid / mobileGrid', 'number', '0 / до 6, не больше grid', 'Число колонок на широком и узком экране. grid ограничен 24.'], ['gap', 'number | string', '—', 'Отступ сетки. Число задаётся в rem; строка принимает rem, em или %.'], ['maxCol', 'number | string', '2', 'Максимум колонок в режиме потока.'], ['toolbarPosition', 'позиция', 'top right', 'Положение инструментов.'], ['buttonPosition / buttonText', 'string', 'bottom left / —', 'Положение и подпись кнопки добавления в обычном режиме.']],
  Cols: [['name', 'string', 'обязательно', 'Уникальное имя колонки в Drag.'], ['span / start', 'number', '—', 'Ширина и стартовая колонка сетки.'], ['buttonPosition', 'позиция', 'bottom right', 'Положение кнопки добавления внутри колонки.']],
  Area: [['max', 'number', 'без лимита', 'Максимум элементов области.'], ['buttonPosition / buttonText', 'string', '—', 'Положение и подпись кнопки добавления.'], ['type', 'string у дочернего компонента', 'kind компонента', 'Различает варианты одного типа в палитре.']],
  Accordion: [['mode', 'accordion | tabs | static', 'accordion', 'Раскрывающиеся пункты или вкладки.'], ['multiple / firstOpen', 'boolean', 'false', 'Разрешает несколько открытых пунктов и открывает первый при загрузке.'], ['duration', 'number', '240 мс', 'Длительность перехода.'], ['icon / iconPosition', 'string', 'стрелка / after', 'ID иконки и её положение. Пустая строка скрывает индикатор.'], ['responsive', 'объект', '—', 'Режимы по ключам брейкпоинтов проекта.']],
  Show: [['when', 'string | string[]', 'обязательно', 'Имя поля или список полей. Для списка достаточно одного заполненного поля.'], ['is', 'string', '—', 'Ожидаемое значение одного поля. Без is проверяется заполненность.']],
  Heading: [['level', '1 | 2 | 3 | 4 | 5 | 6', '2', 'Уровень HTML-заголовка.'], ['tag', 'h1–h6 | p | span', 'по level', 'Семантический тег независимо от визуального размера.'], ['textStyle', 'h1–h6', 'без дополнительного класса', 'Класс оформления независимо от HTML-тега.']],
  Text: [['aria-hidden', 'boolean | "true" | "false"', 'не задано', 'Исключает декоративный текст из дерева доступности без изменения его вида и сохранённого содержимого.'], ['fontSize', 'string', 'классы секции', 'Slug размера из theme.json. В инспекторе Text size редактор выбирает пресет; Reset удаляет только переопределение размера.'], ['decoration', '"none" | "line"', 'none', 'Начальное оформление Text; редактор может включить или убрать линию в любом экземпляре.'], ['decorationColor', 'string', 'наследуется', 'Начальный цвет линии: slug цвета из theme.json или HEX.'], ['settings', 'boolean', 'false', 'Размещает контрол в настройках секции.'], ['placeholder', 'string', 'подпись поля', 'Подсказка в пустом поле.']],
  Paragraphs: [['paragraphClassName', 'string', '—', 'Классы каждого абзаца.'], ['Абзацы', 'Gutenberg', '[]', 'Добавление, удаление и выбор оформления абзаца на холсте.']],
  Toggle: [['default', 'boolean', 'false', 'Начальное состояние переключателя.']],
  Choice: [['choices', 'Record<string, string>', 'первый ключ', 'Ключ сохраняется в данных, значение показывается в списке.']],
  Background: [['Тип', 'Gutenberg', 'video', 'Выбор изображения или видео в инспекторе.'], ['Медиа', 'Gutenberg', '—', 'Файл и постер задаются в контроле фона.']],
  Image: [['width / height', 'number', '—', 'Размеры изображения. URL и alt приходят из медиатеки.']],
  Media: [['Источник и показ', 'Gutenberg', 'library / inline', 'Выбор медиа и режима показа.'], ['Видео', 'Gutenberg', 'Воспроизведение внутри страницы', 'Параметры воспроизведения, постера и наследования настроек медиатеки.']],
  Icon: [['default', 'string', '—', 'Начальный ID из каталога.'], ['settings', 'boolean', 'false', 'Иконка выбирается в общих настройках секции.']],
  Gallery: [['max', 'number', 'без лимита', 'Предельное число изображений.']],
  Slider: [['max / slideClassName', 'number / string', '—', 'Лимит изображений и классы слайда в режиме галереи.'], ['loop / activeBelow', 'boolean / брейкпоинт', 'false / —', 'Цикл и порог активности слайдера с дочерним списком.'], ['trackClassName', 'string', '—', 'Классы дорожки в режиме дочернего списка.']],
  SliderButton: [['slider', 'string', 'обязательно', 'Имя связанного Slider.'], ['direction / label', 'string', 'next / по направлению', 'Направление previous или next и доступная подпись.']],
  SliderPagination: [['slider', 'string', 'обязательно', 'Имя связанного Slider.'], ['buttonClassName', 'string', '—', 'Классы кнопок страниц.'], ['label / pageLabel', 'string', 'Slider pages / Slide', 'Доступные подписи группы и страницы.']],
  Button: [['style', 'string', 'стиль темы', 'Стартовый стиль, например accent или outline.'], ['Действие', 'Gutenberg', 'пустая ссылка', 'Можно выбрать URL, запись или модалку, добавить иконку и указать её положение.']],
  Buttons: [['max', 'number', 'без лимита', 'Предельное число кнопок.'], ['styles', 'string[]', '[]', 'Стартовые стили по порядку. Стиль отдельной кнопки меняется в редакторе.'], ['buttonPosition / buttonText', 'string', '—', 'Положение и подпись кнопки добавления.'], ['Карточка кнопки', 'Gutenberg', '—', 'Текст, действие, URL, иконка и положение иконки.']],
  SocialLinks: [['buttonStyle', 'string', 'text', 'Стиль текстовых ссылок из общих данных сайта.']],
  Form: [['Форма', 'Gutenberg', 'не выбрана', 'Выбор опубликованной формы в инспекторе.']],
  List: [['max', 'number', 'без лимита', 'Максимум ручных строк.'], ['loop / gallery', 'boolean', 'false', 'Циклический вывод или галерея с просмотром фото.'], ['displaySettings', 'boolean', 'false', 'Добавляет поле настроек вывода в инспектор.'], ['perPage / loading', 'number / режим', '—', 'Размер страницы и pagination, lazyload или show-more.'], ['buttonPosition / buttonText', 'string', 'bottom right / —', 'Управляет кнопкой добавления строки.']],
  Records: [['motion', 'boolean', 'из ArchiveResults / false', 'Плавно перестраивает существующие карточки при добавлении, удалении и изменении порядка. Учитывает reduced-motion; отключён в редакторе.'], ['type', 'string', 'обязательно', 'Ключ типа записей. Например faq или service.'], ['manual', 'boolean', 'false', 'Разрешает локальные карточки рядом с выбранными записями.'], ['max', 'number', 'без лимита', 'Ограничивает размер списка.'], ['latest / modeField', 'number / string', '—', 'Выводит последние записи, пока указанное поле не равно manual.'], ['displaySettings', 'boolean', 'false', 'Добавляет настройки вывода в инспектор.'], ['perPage / loading', 'number / режим', '—', 'Размер страницы и pagination, lazyload или show-more.'], ['buttonPosition / buttonText', 'string', '— / Add card', 'Положение и подпись кнопки ручной карточки.']],
  RecordText: [['field', 'string', 'обязательно', 'Свойство текущей записи.'], ['as', 'p | span | div | blockquote', 'p', 'HTML-тег текста.']],
  RecordTitle: [['as', 'React.ElementType', 'h3', 'HTML-тег или компонент заголовка.']],
  RecordContent: [['field', 'string', 'обязательно', 'Свойство с массивом блоков.']],
  RecordEdit: [['label', 'string', 'обязательно', 'Подпись ссылки в Gutenberg.']],
  Link: [['icon', 'string', 'нет', 'Начальная иконка из каталога. Сохранённый выбор, включая пустую строку, переопределяет проп.'], ['Действие', 'Gutenberg', 'пустая ссылка', 'Текст, URL, запись или модалка и положение иконки.']],
  Categories: [['taxonomy', 'string', 'обязательно', 'Ключ зарегистрированной таксономии.'], ['manual', 'boolean', 'false', 'Разрешает локальные вкладки рядом с выбранными терминами.'], ['max', 'number', 'без лимита', 'Максимальное число категорий.'], ['mode', 'list | tabs', 'list', 'Обычный список или доступные вкладки.'], ['itemClassName', 'string', '—', 'Классы отдельной вкладки.'], ['tab', 'ReactNode', 'дети компонента', 'Шаблон подписи вкладки; при наличии children становятся отдельным содержимым категории.'], ['tabsClassName', 'string', '—', 'Классы полосы вкладок при отдельном шаблоне tab.'], ['contentClassName', 'string', '—', 'Классы панелей содержимого категорий.'], ['countField', 'string', '—', 'Имя дочернего списка, количество записей которого показывается рядом с вкладкой.'], ['countClassName', 'string', '—', 'Классы счётчика рядом с подписью вкладки.']],
  AccordionProgress: [['fillClassName', 'string', '—', 'Классы внутренней полосы прогресса автоматического переключения.']],

};

export { settings };

// Additional public props are documented separately to keep each source signature explicit.
const extraSettings = {
  Accordion: [['autoplay', 'number', 'выключено', 'Интервал автоматического переключения в миллисекундах. В редакторе и при reduced motion отключён.'], ['autoplayAbove', 'string', 'без ограничения', 'Ключ брейкпоинта, выше которого разрешён autoplay.'], ['hoverPreview', 'boolean', 'false', 'Наведение на пункт выбирает его для предварительного просмотра.'], ['motionStateAttribute', 'string', 'data-motion', 'Атрибут корневого HTML-элемента; paused останавливает автоматическое переключение.']],
  AccordionContent: [['replay', 'boolean', 'false', 'Повторно монтирует содержимое при открытии пункта для перезапуска его анимаций; в админке отключён.']],
  Records: [['fromCategory', 'boolean', 'false', 'Берёт записи из текущей категории родительского Categories.'], ['selectable', 'boolean | string', 'false', 'Разрешает выбор текущей карточки; строка задаёт ключ брейкпоинта, начиная с которого карточки переключаются; ниже они статичны.'], ['autoplay', 'number', 'выключено', 'Интервал смены выбранной записи в миллисекундах.'], ['hoverPreview', 'boolean', 'false', 'Выбирает карточку при наведении.'], ['motionStateAttribute', 'string', 'data-motion', 'Атрибут состояния движения: paused приостанавливает автоматический выбор.']],
  RecordLink: [['icon', 'string', 'нет', 'ID иконки после содержимого ссылки из каталога site.icons.']],
  RecordImage: [['replay', 'boolean', 'false', 'Повторно монтирует изображение по событию выбора записи, чтобы перезапустить анимацию.']],
  RecordTitle: [['name', 'string', 'title', 'Ключ локальных настроек заголовка и его аффиксов.'], ['label', 'string', 'Title text', 'Подпись редактируемого текста в админке.'], ['beforeText', 'string', 'пусто', 'Начальный текст перед названием записи; можно изменить в редакторе.'], ['afterText', 'string', 'пусто', 'Начальный текст после названия записи; можно изменить в редакторе.']],
};
for (const [name, rows] of Object.entries(extraSettings)) settings[name] = [...(settings[name] ?? []), ...rows];

Object.assign(settings, {
  Archive: [
    ['type', 'string', '—', 'Разрешённый тип записи; коллекция по умолчанию type + s.'],
    ['collection', 'string', 'type + s', 'Явный ключ публичной коллекции site data.'],
    ['filters', 'ArchiveFilter[]', '[]', 'Разрешённые источники: name, field, label, ui и необязательные options/queryArg.'],
    ['defaults', 'Partial<ArchiveConfig>', '{}', 'Начальный источник, порядок, размер страницы и режим загрузки. Сохранённые настройки имеют приоритет.'],
    ['labels', 'Partial<ArchiveLabels>', 'English', 'Подписи на языке сайта, которые редактор может изменить во вкладке Text.'],
    ['queryPrefix', 'string', 'пусто', 'Изолирует URL-параметры нескольких архивов на странице.'],
    ['pageArg / sortArg / searchArg', 'string', 'page / sort / search', 'Явные совместимые URL-параметры текущего архива.'],
    ['locale', 'string', 'системная', 'Локаль сравнения названий и поиска.'],
    ['searchFields', 'string[]', 'title, excerpt', 'Поля записей, в которых выполняется поиск.'],
    ['scope', 'Record<string,string[]>', '{}', 'Постоянное ограничение выборки независимо от фильтров посетителя.'],
  ],
  ArchiveFilters: [['controlClassName', 'string', 'shared', 'Классы ссылок, select и других контролов фильтра.'], ['activeClassName', 'string', 'is-active', 'Классы выбранного варианта фильтра.']],
  ArchiveSortControl: [['controlClassName', 'string', 'shared', 'Классы select сортировки.']],
  ArchiveResults: [['motion', 'boolean', 'true', 'Включает общую layout-анимацию для своего Records. false отключает её; первичный показ секции сохраняется.'], ['emptyClassName', 'string', 'shared', 'Оформление пустого состояния со сбросом фильтров.']],
  ArchivePagination: [['controlClassName', 'string', 'shared', 'Классы ссылок страниц и загрузки ещё.'], ['activeClassName', 'string', 'is-active', 'Классы текущей страницы.']],
});

settings.Heading.push(['anchor', 'string', 'автоматически для TOC', 'Стабильный id заголовка. Сохранённое значение сохраняется при переименовании; дубликат получает собственный id в редакторе.']);
settings.Toc = [
 ['levels', 'readonly HeadingLevel[]', '[2,3]', 'Семантические уровни заголовков текущей секции. Визуальный Heading style не меняет уровень.'],
 ['ariaLabel', 'string', 'Table of contents', 'Доступное название, если редактируемый заголовок оглавления пуст.'],
 ['titleClassName', 'string', 'нет', 'Классы редактируемого названия оглавления.'],
 ['listClassName', 'string', 'нет', 'Классы списка ссылок.'],
 ['linkClassName', 'string', 'нет', 'Классы ссылок оглавления.'],
];
