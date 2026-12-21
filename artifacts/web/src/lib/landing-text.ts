// Тексты главной страницы сайта (лендинг): ключ → язык → строка.
// В строках **жирным** выделяется описание функционала и кнопок
// (парсер ** в pages/landing.tsx превращает их в <strong>).
// ru и es — здесь; остальные 19 языков — в порциях landing-text-extra-1..6.
// Язык без перевода пока не существует: все 21 язык сайта покрыты.
import { LANDING_EXTRA_1 } from "./landing-text-extra-1";
import { LANDING_EXTRA_2 } from "./landing-text-extra-2";
import { LANDING_EXTRA_3 } from "./landing-text-extra-3";
import { LANDING_EXTRA_4 } from "./landing-text-extra-4";
import { LANDING_EXTRA_5 } from "./landing-text-extra-5";
import { LANDING_EXTRA_6 } from "./landing-text-extra-6";

export const LANDING_TEXT: Record<string, Record<string, string>> = {
  ru: {
    "brand": "Учебное пространство",
    "nav.link1": "Что значит выучить язык",
    "nav.link2": "Как работает",
    "nav.link3": "Сценарии",
    "nav.open_app": "Открыть приложение",
    "nav.sign_in": "Войти",
    "nav.sign_up": "Начать бесплатно",
    "nav.blog": "Блог",
    "blog.title": "Блог, советы и подсказки",
    "blog.soon": "Скоро здесь появятся статьи об изучении языков, лингвистике и полезные советы. Заглядывайте почаще!",
    "preview.try": "Попробовать без регистрации",

    "hero.title": "Учите язык с учётом своих целей — от первой поездки до жизни в новой стране",
    "hero.lead": "Мы могли бы ограничиться коротким слоганом «здесь вы выучите язык». Но слоган оставляет вас один на один с инструментом, а изучение возможностей наугад, тычком по кнопкам — путь долгий и не всегда оправданный: так легко пропустить то, что это учебное пространство на самом деле умеет. Поэтому расскажем по порядку, чем ресурс может стать именно для вас и как использовать его с максимальной пользой.",
    "hero.signup": "Зарегистрироваться бесплатно",
    "hero.demo": "Посмотреть демо",

    "s1.title": "Что значит «выучить язык»?",
    "s1.intro": "Начнём с главного вопроса: что означает «выучить язык»? Каждый вкладывает в эти слова своё понимание. Три самых распространённых:",
    "s1.i1": "**Туристический минимум.** Комфортно чувствовать себя в заграничной поездке: заказать столик, спросить дорогу, понять объявление в аэропорту, прочитать меню и вывески, ухватить общий смысл постов и комментариев в соцсетях.",
    "s1.i2": "**Язык для карьеры.** Строить карьеру в международной компании, заниматься международным бизнесом, подать документы на визу, учёбу или стажировку за рубежом.",
    "s1.i3": "**Свободное владение.** Легко общаться с носителями, в полной мере наслаждаться иностранным медиаконтентом — фильмами, книгами, подкастами — и уверенно строить планы переезда в другую страну.",
    "s1.outro": "Наш ресурс не навязывает свой путь: вы сами настраиваете обучение под любую из этих задач — и добиваетесь поставленной цели.",

    "s2.title": "С чего начать: создайте первую карточку",
    "s2.p1": "**Нажмите кнопку «+»** — откроется новая карточка: напишите слово или фразу на иностранном языке, добавьте перевод, при желании — теги и сценарий. Первая карточка готова; дальше вы будете добавлять их так же просто, а расписание повторений возьмёт на себя алгоритм.",
    "s2.p2": "**Аудио вы добавляете сами, прямо на карточке**: нажмите кнопку записи на нужной стороне — и через мгновение карточка зазвучит вашим голосом. Можно озвучить и лицевую, и обратную сторону, а можно оставить только ту, что важнее.",

    "s3.title": "Как работает умное повторение",
    "s3.p1": "Ядро сайта — специально настроенный алгоритм интервального повторения. В его основе два принципа: активное припоминание и повторение через выверенные интервалы времени — ровно в тот момент, когда информация начинает забываться. Это не модный трюк, а метод с долгой научной историей: именно в точке почти-забывания память работает на полную.",
    "s3.p2": "**Повторение выглядит так.** Карточка показывает вопрос, вы нажимаете **«Показать ответ»** и честно оцениваете себя:",
    "s3.remember": "**«Помню»** — интервал до следующего показа растёт: **+1 день → +4 дня → +25 дней → +4 месяца → +1 год**. Под кнопкой появляется подпись, на сколько откладывается следующий показ, так что прогресс каждой карточки всегда виден.",
    "s3.forgot": "**«Не помню»** — карточка вернётся до конца сегодняшней сессии, а завтра вы встретитесь снова.",
    "s3.decks": "**Колоды в боковой панели** собирают карточки за вас:",
    "s3.d1": "**«На сегодня»** — то, что назначено на повторение именно сейчас;",
    "s3.d2": "**«Просроченные»** — пропущенные за прошлые дни;",
    "s3.d3": "**«По поиску»** — сессия по любому вашему запросу.",

    "s4.title": "Несколько каналов восприятия",
    "s4.p1": "Память охотнее удерживает то, что приходило к ней разными путями. Сами карточки — база, своего рода физкультура. К ним добавляются другие каналы:",
    "s4.audio": "**Аудио.** К каждой стороне карточки прикрепляется звук: **запишите собственную озвучку** прямо на сайте или добавьте готовый файл. Отдельные карточки можно **прослушать на месте**, а **пользовательскую колоду — включить фоном**: карточки озвучиваются подряд, пока вы занимаетесь своими делами, — и в мобильном приложении, и на сайте.",
    "s4.paper": "**Бумажные карточки.** Колода **распечатывается в несколько кликов**. Бумажную карточку можно расположить там, где вы бываете чаще всего: на дверь холодильника, на рабочий стол. Классика выручает и там, где гаджеты неудобны или «неположены» — на совещании, в гостях, в очереди.",
    "s4.mirror": "**Режим «Зеркало».** Карточки показываются зеркально: сначала иностранный язык, потом родной. Так тренируется понимание живой речи — услышать иностранное и мгновенно поймать смысл, как это происходит в разговоре с носителем. **В зеркальном режиме кнопки «Помню» и «Не помню» не меняют расписание повторений**, поэтому можно тренироваться без оглядки на статистику.",

    "s5.title": "Пользовательская колода — для изучения отдельных тем",
    "s5.p1": "Помимо общего потока повторений, есть раздел **«Пользовательская колода»**. Он служит для целевой проработки отдельных тем и слов. Здесь работает простой принцип: слово, встреченное в нескольких разных контекстах, закрепляется в памяти заметно прочнее, чем слово из одного-единственного примера, — у воспоминания появляется больше точек привязки. Заведите «квартиру», «аэропорт» или слово, которое всё время выскакивает из головы, в разных карточках и разных темах — и оно осядет.",
    "s5.p2": "**Что умеет пользовательская колода:** фильтры по тегам, сценариям, словам и датам; пакетные действия — **присвоить тег или сценарий, сменить дату показа, прикрепить или удалить аудио**; **экспорт в CSV** и **импорт обратно по нашему шаблону**; прослушивание карточек колоды.",
    "s5.p3": "Пользовательская колода — это ещё и место для правки карточек: вы подгоняете их под свои задачи, а задачи по мере изучения языка меняются. Простора для творческого подхода здесь сколько угодно.",

    "s6.title": "Сценарии: вишенка на торте",
    "s6.p1": "Знакома ли вам ситуация, когда на родном языке вы «не знаете, что сказать»? Это не значит, что вы плохо владеете родным языком — просто этот сценарий вы давно не проживали, и опыта коммуникации в нём у вас мало.",
    "s6.p2": "Сценарий — это набор карточек под конкретную жизненную ситуацию: **собеседование на работу или визу, заселение и выселение из отеля, романтическое знакомство, деловая встреча, поход к врачу, аренда жилья, непредвиденная ситуация в дороге**. Степень детализации — ваш выбор: можно взять сценарий целиком, а можно расписать именно ваше «собеседование» — с вашим опытом, вашими вопросами и теми поворотами, которые можете предвидеть только вы.",
    "s6.p3": "Карточки под сценарий вы либо **создаёте сами** — кто, как не вы, знает собственные сценарии, — либо **приобретаете готовые на маркетплейсе** и дополняете своими сюжетами и развитием событий. В мобильном приложении шаблон карточки создаётся в несколько касаний на ходу, а обстоятельно доработать его можно потом, в спокойной обстановке.",
    "s6.p4": "По сути это разговорник — но с очень точной настройкой под ваши модели поведения и особенности личности.",
    "s6.p5": "И ещё одно преимущество, самое тонкое. Каждый носитель говорит на «своём» языке: наборе привычных именно ему фраз и выражений — лингвисты называют это идиолектом. Если перевести этот ваш личный словарь на изучаемый язык, запоминание пойдёт заметно легче. При обычном обучении человеку часто приходится осваивать «иностранную речь в квадрате»: не только новые слова, но и чужие смыслы, которые ему не близки. Карточки «из вашей собственной речи» снимают этот второй этаж сложности: смысл уже ваш, остаётся выучить форму.",

    "cta.title": "Начните учиться сегодня",
    "cta.text": "Бесплатно. Без кредитной карты. Создайте аккаунт и начните добавлять карточки прямо сейчас.",
    "cta.signup": "Создать аккаунт",
    "cta.demo": "Сначала посмотреть демо",
  },
  es: {
    "brand": "Espacio de estudio",
    "nav.link1": "¿Qué significa aprender un idioma?",
    "nav.link2": "Cómo funciona",
    "nav.link3": "Escenarios",
    "nav.open_app": "Abrir la aplicación",
    "nav.sign_in": "Entrar",
    "nav.sign_up": "Empezar gratis",
    "nav.blog": "Blog",
    "blog.title": "Blog, consejos y trucos",
    "blog.soon": "Pronto habrá aquí artículos sobre aprendizaje de idiomas, lingüística y consejos útiles. ¡Vuelve pronto!",
    "preview.try": "Probar sin registrarse",

    "hero.title": "Aprende el idioma que necesitas: desde tu primer viaje hasta vivir en un nuevo país",
    "hero.lead": "Podríamos quedarnos en un eslogan corto: «aquí aprenderás un idioma». Pero un eslogan te deja a solas con la herramienta, y explorarla a ciegas, pulsando botones al azar, es un camino largo y no siempre acertado: así es fácil pasarse por alto lo que este espacio de estudio realmente sabe hacer. Así que te lo contamos por partes: en qué puede convertirse este recurso para ti y cómo sacarle el máximo partido.",
    "hero.signup": "Registrarse gratis",
    "hero.demo": "Ver la demo",

    "s1.title": "¿Qué significa «aprender un idioma»?",
    "s1.intro": "Empecemos por la pregunta principal: ¿qué significa «aprender un idioma»? Cada uno pone en estas palabras algo distinto. Las tres interpretaciones más habituales:",
    "s1.i1": "**El mínimo turístico.** Sentirte cómodo en un viaje al extranjero: reservar una mesa, preguntar por una dirección, entender un anuncio en el aeropuerto, leer cartas y carteles, captar la idea general de publicaciones y comentarios en redes sociales.",
    "s1.i2": "**El idioma para la carrera.** Hacer carrera en una empresa internacional, dedicarte a los negocios internacionales, presentar documentos para un visado, unos estudios o unas prácticas en el extranjero.",
    "s1.i3": "**Dominio libre.** Comunicarte con soltura con hablantes nativos, disfrutar plenamente del contenido en otro idioma — películas, libros, pódcasts — y planificar con confianza un traslado a otro país.",
    "s1.outro": "Nuestro recurso no impone su propio camino: tú mismo ajustas el aprendizaje a cualquiera de estas metas — y la alcanzas.",

    "s2.title": "Por dónde empezar: crea tu primera tarjeta",
    "s2.p1": "**Pulsa el botón «+»** — se abrirá una tarjeta nueva: escribe una palabra o frase en el idioma que estudias, añade la traducción y, si quieres, etiquetas y un escenario. La primera tarjeta ya está lista; las siguientes las añadirás igual de fácil, y del calendario de repeticiones se encarga el algoritmo.",
    "s2.p2": "**El audio lo añades tú mismo, directamente en la tarjeta**: pulsa el botón de grabación en la cara que quieras — y en un instante la tarjeta sonará con tu voz. Puedes grabar tanto la cara como el reverso, o dejar solo el que más te importa.",

    "s3.title": "Cómo funciona la repetición espaciada",
    "s3.p1": "El núcleo del sitio es un algoritmo de repetición espaciada ajustado a medida. Se apoya en dos principios: el recuerdo activo y la repetición en intervalos calculados — justo en el momento en que la información empieza a olvidarse. No es un truco de moda, sino un método con una larga historia científica: es en el punto del casi-olvido donde la memoria trabaja a pleno rendimiento.",
    "s3.p2": "**Una repetición se ve así.** La tarjeta muestra la pregunta, pulsas **«Mostrar respuesta»** y te evalúas con honestidad:",
    "s3.remember": "**«Recuerdo»** — el intervalo hasta el próximo repaso crece: **+1 día → +4 días → +25 días → +4 meses → +1 año**. Bajo el botón aparece cuánto se aplaza el próximo repaso, así que el progreso de cada tarjeta siempre está a la vista.",
    "s3.forgot": "**«Olvidé»** — la tarjeta volverá antes de que termine la sesión de hoy, y mañana volverás a verla.",
    "s3.decks": "**Las barajas del panel lateral** reúnen las tarjetas por ti:",
    "s3.d1": "**«Hoy»** — lo asignado a repasar justo ahora;",
    "s3.d2": "**«Atrasadas»** — lo perdido en días anteriores;",
    "s3.d3": "**«Búsqueda»** — una sesión con cualquier consulta tuya.",

    "s4.title": "Varios canales de percepción",
    "s4.p1": "La memoria retiene mejor lo que le llega por caminos distintos. Las tarjetas en sí son la base, tu gimnasia básica. A ellas se suman otros canales:",
    "s4.audio": "**Audio.** A cada cara de la tarjeta se le puede adjuntar sonido: **graba tu propia locución** directamente en el sitio o añade un archivo listo. Las tarjetas sueltas se pueden **escuchar en el momento**, y la **baraja personalizada se puede poner en segundo plano**: las tarjetas se reproducen una tras otra mientras te ocupas de tus cosas — tanto en la aplicación móvil como en el sitio.",
    "s4.paper": "**Tarjetas de papel.** La baraja **se imprime en unos pocos clics**. Una tarjeta de papel se puede colocar donde más tiempo pasas: en la puerta de la nevera, en el escritorio. Lo clásico también salva donde los gadgets no encajan o «no procede» sacarlos — en una reunión, de visita, en la cola.",
    "s4.mirror": "**Modo «Espejo».** Las tarjetas se muestran en espejo: primero el idioma extranjero, después el tuyo. Así se entrena la comprensión del habla viva — oír algo en otro idioma y captar el sentido al instante, como ocurre en una conversación con un nativo. **En el modo espejo los botones «Recuerdo» y «Olvidé» no cambian el calendario de repeticiones**, así que puedes entrenar sin mirar la estadística.",

    "s5.title": "Baraja personalizada — para temas concretos",
    "s5.p1": "Además del flujo general de repeticiones existe la sección **«Baraja personalizada»**. Sirve para trabajar a fondo temas y palabras concretos. Aquí actúa un principio sencillo: una palabra encontrada en varios contextos distintos se fija en la memoria bastante mejor que una palabra de un único ejemplo — el recuerdo gana más puntos de anclaje. Crea «el piso», «el aeropuerto» o esa palabra que siempre se te escapa en tarjetas y temas distintos — y se quedará.",
    "s5.p2": "**Qué sabe hacer la baraja personalizada:** filtros por etiquetas, escenarios, palabras y fechas; acciones en lote — **asignar etiqueta o escenario, cambiar la fecha de muestra, adjuntar o eliminar audio**; **exportar a CSV** e **importar de vuelta con nuestra plantilla**; escuchar las tarjetas de la baraja.",
    "s5.p3": "La baraja personalizada es también el lugar para retocar tarjetas: las ajustas a tus tareas, y las tareas cambian a medida que avanzas en el idioma. Espacio para el enfoque creativo aquí hay de sobra.",

    "s6.title": "Escenarios: la guinda del pastel",
    "s6.p1": "¿Te suena la situación de «no saber qué decir» en tu propio idioma? No significa que lo domines mal: simplemente hace tiempo que no vives ese escenario y tienes poca experiencia de comunicación en él.",
    "s6.p2": "Un escenario es un conjunto de tarjetas para una situación vital concreta: **una entrevista de trabajo o de visado, el registro y la salida del hotel, un encuentro romántico, una reunión de negocios, una visita al médico, el alquiler de vivienda, un imprevisto en el camino**. El nivel de detalle lo eliges tú: puedes tomar el escenario entero o describir tu propia «entrevista» — con tu experiencia, tus preguntas y esos giros que solo tú puedes prever.",
    "s6.p3": "Las tarjetas para un escenario las **creas tú mismo** — ¿quién si no conoce tus propios escenarios? — o las **adquieres ya listas en el Mercado** y las completas con tus tramas y giros. En la aplicación móvil la plantilla de una tarjeta se crea en un par de toques sobre la marcha, y con calma la perfeccionas después.",
    "s6.p4": "En esencia es un guía de conversación — pero con un ajuste muy fino a tus modelos de comportamiento y a tu personalidad.",
    "s6.p5": "Y una ventaja más, la más sutil. Cada hablante usa «su propio» idioma: un repertorio de frases y expresiones habituales que son solo suyas — los lingüistas lo llaman idiolecto. Si traduces ese vocabulario personal tuyo al idioma que estudias, memorizar te saldrá notablemente más fácil. En el aprendizaje habitual uno suele enfrentarse al «idioma extranjero al cuadrado»: no solo palabras nuevas, sino también significados ajenos que no te dicen nada. Las tarjetas «de tu propio habla» quitan ese segundo piso de dificultad: el sentido ya es tuyo, queda aprender la forma.",

    "cta.title": "Empieza a estudiar hoy",
    "cta.text": "Gratis. Sin tarjeta de crédito. Crea una cuenta y empieza a añadir tarjetas ahora mismo.",
    "cta.signup": "Crear cuenta",
    "cta.demo": "Primero ver la demo",
  },
  ...LANDING_EXTRA_1,
  ...LANDING_EXTRA_2,
  ...LANDING_EXTRA_3,
  ...LANDING_EXTRA_4,
  ...LANDING_EXTRA_5,
  ...LANDING_EXTRA_6,
};
