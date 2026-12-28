import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from "react";

import { EXTRA_TRANSLATIONS } from "./i18n-extra";

export type Language =
  | "es" | "en" | "pt" | "de" | "fr" | "ja" | "tr" | "ko" | "hi"
  | "it" | "pl" | "uk" | "nl" | "ro" | "ru" | "ar" | "sh" | "el"
  | "cs" | "sv" | "hu";

// 21 язык в порядке страницы-двери; native — самоназвание языка на нём самом.
export const LANGUAGES: { code: Language; native: string }[] = [
  { code: "es", native: "Español" },
  { code: "en", native: "English" },
  { code: "pt", native: "Português" },
  { code: "de", native: "Deutsch" },
  { code: "fr", native: "Français" },
  { code: "ja", native: "日本語" },
  { code: "tr", native: "Türkçe" },
  { code: "ko", native: "한국어" },
  { code: "hi", native: "हिन्दी" },
  { code: "it", native: "Italiano" },
  { code: "pl", native: "Polski" },
  { code: "uk", native: "Українська" },
  { code: "nl", native: "Nederlands" },
  { code: "ro", native: "Română" },
  { code: "ru", native: "Русский" },
  { code: "ar", native: "العربية" },
  { code: "sh", native: "Srpskohrvatski" },
  { code: "el", native: "Ελληνικά" },
  { code: "cs", native: "Čeština" },
  { code: "sv", native: "Svenska" },
  { code: "hu", native: "Magyar" },
];

const LANGUAGE_CODES = new Set(LANGUAGES.map((l) => l.code));

interface Translations {
  [key: string]: { ru: string; en: string; es: string } & Partial<Record<Language, string>>;
}

const translations: Translations = {
  // Ключи, добавленные вместе с переводом интерфейса на 21 язык.
  "cdeck.has_audio": { ru: "✓ аудио", en: "✓ audio", es: "✓ audio" },

  // ── Режим работы («зеркало») ───────────────────────────────────────────────
  "settings.mode": { ru: "Режим работы", en: "Work mode", es: "Modo de trabajo" },
  "settings.mode_desc": { ru: "В режиме «Зеркало» сначала показывается ответ, затем вопрос; решение не меняет расписание повторений.", en: "Mirror mode shows the answer first, then the question; reviewing doesn’t change the schedule.", es: "El modo Espejo muestra primero la respuesta y luego la pregunta; valorar no cambia la programación." },
  "settings.mode_normal": { ru: "Обычный", en: "Normal", es: "Normal" },
  "settings.mode_mirror": { ru: "Зеркало", en: "Mirror", es: "Espejo" },
  "mirror.readonly_hint": { ru: "В этом режиме нельзя вносить данные в карточку. Переключитесь в обычный режим.", en: "In this mode you cannot edit card content. Switch to normal mode.", es: "En este modo no se pueden modificar los datos de la tarjeta. Cambia al modo normal." },
  "mirror.badge_hint": { ru: "В этом режиме кнопки «Помню» и «Не помню» не изменяют дату следующего показа карточки.", en: "In this mode, the \"Remember\" and \"Forgot\" buttons do not change the card's next review date.", es: "En este modo, los botones «Recuerdo» y «Olvidé» no cambian la fecha del próximo repaso de la tarjeta." },

  "demo.banner": { ru: "Демо-режим — данные не сохраняются", en: "Demo mode — data is not saved", es: "Modo demo — los datos no se guardan" },
  "demo.create_account": { ru: "Создать аккаунт →", en: "Create account →", es: "Crear cuenta →" },
  "app.title": { ru: "Карточки", en: "Cards", es: "Tarjetas" },
  "app.subtitle": { ru: "Интервальное повторение", en: "Spaced Repetition", es: "Repetición espaciada" },
  "deck.today": { ru: "На сегодня", en: "Today", es: "Hoy" },
  "deck.today.sub.has": { ru: "К повторению сейчас", en: "Due for review now", es: "Para repasar ahora" },
  "deck.today.sub.empty": { ru: "Нет карточек на сегодня", en: "No cards for today", es: "No hay tarjetas para hoy" },
  "deck.overdue": { ru: "Просроченные", en: "Overdue", es: "Atrasadas" },
  "deck.overdue.sub.has": { ru: "Пропущенные за прошлые дни", en: "Missed from past days", es: "Perdidas de días anteriores" },
  "deck.overdue.sub.empty": { ru: "Нет просроченных", en: "No overdue cards", es: "No hay atrasadas" },
  "marketplace.deck_hint": { ru: "Выберите язык, чтобы увидеть целевые готовые колоды", en: "Choose a language to see ready-made decks", es: "Elige un idioma para ver las barajas listas", pt: "Escolha um idioma para ver baralhos prontos", de: "Wählen Sie eine Sprache, um fertige Kartendecks zu sehen", fr: "Choisissez une langue pour voir les paquets prêts", ja: "言語を選択すると、すぐ使えるデッキが表示されます", tr: "Hazır desteleri görmek için bir dil seçin", ko: "언어를 선택하면 기존 카드 덱이 표시됩니다", hi: "तैयार डेक देखने के लिए एक भाषा चुनें", it: "Scegli una lingua per vedere i mazzi pronti", pl: "Wybierz język, aby zobaczyć gotowe talie", uk: "Виберіть мову, щоб побачити готові колоди", nl: "Kies een taal om kant-en-klare decks te zien", ro: "Alegeți o limbă pentru a vedea pachetele gata făcute", ar: "اختر لغة لعرض الرزم الجاهزة", sh: "Izaberite jezik da vidite gotove špilove", el: "Επιλέξτε γλώσσα για να δείτε έτοιμες τράπουλες", cs: "Vyberte jazyk a zobrazí se hotové balíčky", sv: "Välj ett språk för att se färdiga kortlekar", hu: "Válassz nyelvet a kész paklik megtekintéséhez" },
  "sync.updated": { ru: "Данные обновлены в {time}", en: "Data updated at {time}", es: "Datos actualizados a las {time}", pt: "Dados atualizados às {time}", de: "Daten aktualisiert um {time}", fr: "Données mises à jour à {time}", ja: "{time} にデータを更新しました", tr: "Veriler {time} itibarıyla güncellendi", ko: "데이터 업데이트: {time}", hi: "डेटा {time} पर अपडेट किया गया", it: "Dati aggiornati alle {time}", pl: "Dane zaktualizowane o {time}", uk: "Дані оновлено о {time}", nl: "Gegevens bijgewerkt om {time}", ro: "Date actualizate la {time}", ar: "تم تحديث البيانات в {time}", sh: "Podaci ažurirani u {time}", el: "Τα δεδομένα ενημερώθηκαν στις {time}", cs: "Data aktualizována v {time}", sv: "Data uppdaterad kl. {time}", hu: "Adatok frissítve: {time}" },
  "sync.waiting": { ru: "Нет соединения — показаны сохранённые данные", en: "No connection — showing saved data", es: "Sin conexión: se muestran los datos guardados", pt: "Sem conexão — mostrando dados salvos", de: "Keine Verbindung — gespeicherte Daten werden angezeigt", fr: "Pas de connexion — données enregistrées affichées", ja: "接続なし — 保存したデータを表示しています", tr: "Bağlantı yok — kayıtlı veriler gösteriliyor", ko: "연결 없음 — 저장된 데이터 표시 중", hi: "कनेक्शन नहीं — सहेजे गए डेटा दिख रहे हैं", it: "Nessuna connessione — vengono mostrati i dati salvati", pl: "Brak połączenia — pokazane są zapisane dane", uk: "Немає з'єднання — показано збережені дані", nl: "Geen verbinding — opgeslagen gegevens worden weergegeven", ro: "Fără conexiune — se afișează datele salvate", ar: "لا يوجد اتصال — يتم عرض البيانات المحفوظة", sh: "Nema veze — prikazani su sačuvani podaci", el: "Χωρίς σύνδεση — εμφανίζονται τα αποθηκευμένα δεδομένα", cs: "Žádné připojení — zobrazují se uložená data", sv: "Ingen anslutning — sparade data visas", hu: "Nincs kapcsolat — mentett adatok láthatók" },
  "sync.syncNow": { ru: "Синхронизировать сейчас", en: "Sync now", es: "Sincronizar ahora", pt: "Sincronizar agora", de: "Jetzt synchronisieren", fr: "Synchroniser maintenant", ja: "今すぐ同期", tr: "Şimdi eşitle", ko: "지금 동기화", hi: "अभी सिंक करें", it: "Sincronizza ora", pl: "Synchronizuj teraz", uk: "Синхронізувати зараз", nl: "Nu synchroniseren", ro: "Sincronizează acum", ar: "مزامنة الآن", sh: "Sinhronizuj sada", el: "Συγχρονισμός τώρα", cs: "Synchronizovat nyní", sv: "Synka nu", hu: "Szinkronizálás most" },
  "deck.search": { ru: "По поиску", en: "Search results", es: "Búsqueda" },
  "deck.search.sub.hint": { ru: "Введите запрос в строку поиска", en: "Enter a query in the search bar", es: "Escribe en el campo de búsqueda" },
  "deck.search.sub.empty": { ru: "Ничего не найдено", en: "Nothing found", es: "Nada encontrado" },
  "deck.all": { ru: "Все карточки", en: "All Cards", es: "Todas las tarjetas" },
  "deck.all.sub.has": { ru: "Просмотр и редактирование", en: "View and edit", es: "Ver y editar" },
  "deck.all.sub.empty": { ru: "Нет карточек", en: "No cards", es: "No hay tarjetas" },
  "section.today": { ru: "Сегодняшняя сессия", en: "Today's Session", es: "Sesión de hoy" },
  "section.all": { ru: "Все карточки", en: "All Cards", es: "Todas las tarjetas" },
  "stats.total": { ru: "Всего", en: "Total", es: "Total" },
  "stats.today": { ru: "На сегодня", en: "Today", es: "Hoy" },
  "stats.overdue": { ru: "Просрочено", en: "Overdue", es: "Atrasadas" },
  "stats.mastered": { ru: "Освоено (ур. 4)", en: "Mastered (lv. 4)", es: "Dominadas (niv. 4)" },
  "stats.streak": { ru: "Дней подряд", en: "Day Streak", es: "Días seguidos" },
  "stats.avg": { ru: "В среднем/день", en: "Avg/Day", es: "Promedio/día" },
  "stats.avg_cards": { ru: "Решено карточек в день", en: "Cards solved per day", es: "Tarjetas resueltas al día" },
  "stats.avg_solutions": { ru: "Всего решений в день", en: "Total solutions per day", es: "Soluciones totales al día" },
  "stats.title": { ru: "Статистика", en: "Statistics", es: "Estadísticas" },
  "stats.14days": { ru: "Повторений за 14 дней", en: "Reviews over 14 days", es: "Repasos en 14 días" },
  "stats.levels": { ru: "Распределение по уровням", en: "Level Distribution", es: "Distribución por nivel" },
  "review.forgot": { ru: "Не помню", en: "Forgot", es: "Olvidé" },
  "review.remember": { ru: "Помню", en: "Remember", es: "Recuerdo" },
  "review.remember_repeat_hint": { ru: "Кнопка не изменяет прогресс при повторном нажатии в одной сессии.", en: "The button does not change progress when pressed again in the same session.", es: "El botón no cambia el progreso al pulsarlo de nuevo en la misma sesión." },
  "review.next_1d": { ru: "+1 дн.", en: "+1d", es: "+1d" },
  "review.next_4d": { ru: "+4 дн.", en: "+4d", es: "+4d" },
  "review.next_25d": { ru: "+25 дн.", en: "+25d", es: "+25d" },
  "review.next_120d": { ru: "+4 мес.", en: "+4mo", es: "+4 meses" },
  "review.next_365d": { ru: "+1 год", en: "+1yr", es: "+1 año" },
  "review.manual": { ru: "Вручную", en: "Manual", es: "Manual" },
  "review.session_progress": { ru: "Сессия", en: "Session", es: "Sesión" },
  "review.show_answer": { ru: "Показать ответ", en: "Show Answer", es: "Mostrar respuesta" },
  "review.next_date": { ru: "Следующий показ", en: "Next Review", es: "Próximo repaso" },
  "review.quick_set": { ru: "Быстрая установка", en: "Quick Set", es: "Ajuste rápido" },
  "review.save_continue": { ru: "Сохранить и продолжить", en: "Save & Continue", es: "Guardar y continuar" },
  "review.save_finish": { ru: "Сохранить и завершить", en: "Save & Finish", es: "Guardar y terminar" },
  "review.front_label": { ru: "Вопрос", en: "Front", es: "Pregunta" },
  "review.back_label": { ru: "Ответ", en: "Back", es: "Respuesta" },
  "review.tags_label": { ru: "Теги", en: "Tags", es: "Etiquetas" },
  "review.created": { ru: "Создана", en: "Created", es: "Creada" },
  "review.delete": { ru: "Удалить", en: "Delete", es: "Eliminar" },
  "review.back_home": { ru: "На главную", en: "Home", es: "Inicio" },
  "review.done": { ru: "Сессия завершена!", en: "Session Complete!", es: "¡Sesión completada!" },
  "review.done_sub": { ru: "Все карточки просмотрены.", en: "All cards reviewed.", es: "Todas las tarjetas repasadas." },
  "review.session_stats": { ru: "Итог сессии:", en: "Session Summary:", es: "Resumen de sesión:" },
  "search.placeholder": { ru: "Поиск по вопросу или ответу", en: "Search questions or answers", es: "Buscar..." },
  "empty.no_cards": { ru: "Пока нет карточек", en: "No cards yet", es: "Aún no hay tarjetas" },
  "empty.no_cards_sub": { ru: "Нажмите «+», чтобы создать первую", en: "Press «+» to create your first card", es: "Pulsa «+» para crear la primera" },
  "btn.add": { ru: "Добавить", en: "Add", es: "Añadir" },
  "card.blank": { ru: "Добавьте текст или аудио хотя бы на одну сторону карточки.", en: "Add text or audio to at least one side.", es: "Añade texto o audio en al menos un lado." },
  "audio.failed": { ru: "Аудио не прикреплено. Проверьте формат и соединение, затем повторите.", en: "Could not attach audio. Check the format and connection and try again.", es: "No se adjuntó el audio. Revisa el formato y la conexión." },
  "btn.delete": { ru: "Удалить", en: "Delete", es: "Eliminar" },
  "btn.cancel": { ru: "Отмена", en: "Cancel", es: "Cancelar" },
  "btn.save": { ru: "Сохранить", en: "Save", es: "Guardar" },
  "nav.stats": { ru: "Статистика", en: "Statistics", es: "Estadísticas" },
  "nav.settings": { ru: "Настройки", en: "Settings", es: "Ajustes" },
  "nav.home": { ru: "На главную", en: "Home", es: "Inicio" },
  "settings.title": { ru: "Настройки", en: "Settings", es: "Ajustes" },
  "settings.language": { ru: "Язык", en: "Language", es: "Idioma" },
  "settings.theme": { ru: "Тема", en: "Theme", es: "Tema" },
  "settings.dark": { ru: "Тёмная", en: "Dark", es: "Oscuro" },
  "settings.light": { ru: "Светлая", en: "Light", es: "Claro" },
  "settings.export": { ru: "Экспорт данных", en: "Export Data", es: "Exportar datos" },
  "settings.export_desc": { ru: "Скачать все карточки в формате JSON", en: "Download all cards as JSON", es: "Descargar todas las tarjetas en JSON" },
  "settings.export_btn": { ru: "Скачать JSON", en: "Download JSON", es: "Descargar JSON" },
  "settings.import": { ru: "Импорт карточек", en: "Import Cards", es: "Importar tarjetas" },
  "settings.import_desc": { ru: "Загрузите заполненный шаблон — программа добавит новые карточки и обновит теги у уже существующих.", en: "Upload a filled template — new cards will be added and tags on existing ones will be updated.", es: "Sube una plantilla rellenada: se añadirán tarjetas nuevas y se actualizarán etiquetas en las existentes." },
  "settings.import_template": { ru: "Скачать шаблон", en: "Download Template", es: "Descargar plantilla" },
  "settings.import_upload": { ru: "Загрузить карточки", en: "Upload Cards", es: "Subir tarjetas" },
  "settings.import_added": { ru: "Добавлено", en: "Added", es: "Añadidas" },
  "settings.import_merged": { ru: "обновлены теги у", en: "tags updated for", es: "etiquetas actualizadas en" },
  "settings.import_none": { ru: "Новых карточек не найдено", en: "No new cards found", es: "No se encontraron tarjetas nuevas" },
  "settings.import_skipped": { ru: "пропущено", en: "skipped", es: "omitidas" },
  "settings.import_skip_reason": { ru: "(нет вопроса или ответа)", en: "(missing question or answer)", es: "(sin pregunta o respuesta)" },
  "settings.import_error": { ru: "Не удалось прочитать файл. Убедитесь, что это .xlsx файл из шаблона.", en: "Could not read file. Make sure it is an .xlsx file from the template.", es: "No se pudo leer el archivo. Asegúrate de que es un .xlsx de la plantilla." },
  "settings.delete_section": { ru: "Удалить карточки", en: "Delete Cards", es: "Eliminar tarjetas" },
  "settings.dedup": { ru: "Удалить дубли", en: "Remove Duplicates", es: "Eliminar duplicados" },
  "settings.dedup_desc": { ru: "Находит карточки с одинаковым вопросом и ответом — оставляет ту у которой больше тегов или история повторений, остальные удаляет.", en: "Finds cards with identical question and answer — keeps the one with more tags or review history, deletes the rest.", es: "Busca tarjetas con la misma pregunta y respuesta — conserva la que tiene más etiquetas o historial, elimina el resto." },
  "settings.dedup_btn": { ru: "Найти и удалить дубли", en: "Find and Remove Duplicates", es: "Buscar y eliminar duplicados" },
  "settings.dedup_none": { ru: "Дублей не найдено", en: "No duplicates found", es: "No se encontraron duplicados" },
  "settings.dedup_removed": { ru: "Удалено дублей:", en: "Duplicates removed:", es: "Duplicados eliminados:" },
  "settings.cards_count": { ru: "карточек", en: "cards", es: "tarjetas" },
  "settings.delete_by_tag": { ru: "Удалить по тегу", en: "Delete by Tag", es: "Eliminar por etiqueta" },
  "settings.delete_by_tag_desc": { ru: "Удалит все карточки, у которых есть этот тег (даже если у карточки несколько тегов).", en: "Deletes all cards that have this tag (even if the card has multiple tags).", es: "Elimina todas las tarjetas que tienen esta etiqueta (aunque la tarjeta tenga varias)." },
  "settings.delete_by_tag_placeholder": { ru: "Введите тег", en: "Enter tag", es: "Introduce etiqueta" },
  "settings.delete_by_tag_btn": { ru: "Удалить по тегу", en: "Delete by Tag", es: "Eliminar por etiqueta" },
  "settings.delete_by_date": { ru: "Удалить по дате создания", en: "Delete by Creation Date", es: "Eliminar por fecha de creación" },
  "settings.delete_by_date_desc": { ru: "Удаляет карточки по дате когда они были созданы или загружены.", en: "Deletes cards by the date they were created or imported.", es: "Elimina tarjetas según la fecha en que fueron creadas o importadas." },
  "settings.delete_date_exact": { ru: "Конкретная дата", en: "Exact date", es: "Fecha exacta" },
  "settings.delete_date_range": { ru: "Диапазон дат", en: "Date range", es: "Rango de fechas" },
  "settings.delete_date_before": { ru: "До определённой даты", en: "Before a date", es: "Antes de una fecha" },
  "settings.delete_date_from": { ru: "С", en: "From", es: "Desde" },
  "settings.delete_date_to": { ru: "По", en: "To", es: "Hasta" },
  "settings.delete_date_before_label": { ru: "До (не включая)", en: "Before (exclusive)", es: "Antes de (exclusivo)" },
  "settings.delete_btn": { ru: "Удалить", en: "Delete", es: "Eliminar" },
  "settings.delete_preview": { ru: "Будет удалено:", en: "Will be deleted:", es: "Se eliminarán:" },
  "settings.delete_preview_none": { ru: "Нет совпадений", en: "No matches", es: "Sin coincidencias" },
  "settings.delete_confirm": { ru: "Подтвердить удаление", en: "Confirm Delete", es: "Confirmar eliminación" },
  "settings.delete_cancel": { ru: "Отмена", en: "Cancel", es: "Cancelar" },
  "settings.delete_done": { ru: "Удалено карточек:", en: "Cards deleted:", es: "Tarjetas eliminadas:" },
  "settings.account": { ru: "Аккаунт", en: "Account", es: "Cuenta" },
  "settings.account_desc": { ru: "Завершить сеанс на этом устройстве", en: "End your session on this device", es: "Cerrar la sesión en este dispositivo" },
  "settings.logout": { ru: "Выйти из аккаунта", en: "Sign out", es: "Cerrar sesión" },
  "settings.logging_out": { ru: "Выход…", en: "Signing out…", es: "Cerrando sesión…" },
  "stats.unique_words": { ru: "Уникальных слов", en: "Unique Words", es: "Palabras únicas" },
  "stats.unique_words_tooltip": { ru: "Количество уникальных слов на ответной стороне карточки", en: "Number of unique words on the answer side of cards", es: "Número de palabras únicas en la cara de respuesta" },
  "stats.total_solutions": { ru: "Всего решений", en: "Total Reviews", es: "Total de repasos" },
  "stats.total_forgets": { ru: "Всего «Не помню»", en: "Times forgotten", es: "Total «Olvidé»" },
  "stats.level": { ru: "Уровень", en: "Level", es: "Nivel" },
  "stats.level_short": { ru: "Ур.", en: "Lv.", es: "Niv." },
  "stats.repeat_1": { ru: "повтор через 1 день", en: "review in 1 day", es: "repaso en 1 día" },
  "stats.repeat_4": { ru: "повтор через 4 дня", en: "review in 4 days", es: "repaso en 4 días" },
  "stats.repeat_25": { ru: "повтор через 25 дней", en: "review in 25 days", es: "repaso en 25 días" },
  "stats.repeat_120": { ru: "повтор через 120 дней", en: "review in 120 days", es: "repaso en 120 días" },
  "stats.repeat_365": { ru: "повтор через 1 год", en: "review in 1 year", es: "repaso en 1 año" },
  "review.new_card": { ru: "Новая карточка", en: "New Card", es: "Tarjeta nueva" },
  "review.viewed": { ru: "Просмотрено", en: "Viewed", es: "Vista" },
  "review.viewed_next": { ru: "Дальше", en: "Viewed, next →", es: "Ya la vi. Siguiente →" },
  "review.viewed_finish": { ru: "Просмотрел, завершить", en: "Viewed, finish", es: "Vista, terminar" },
  "review.save_create": { ru: "Сохранить и создать ещё", en: "Save & Create More", es: "Guardar y crear más" },
  "review.browse_done_sub": { ru: "Колода по запросу", en: "Search results for", es: "Resultados de búsqueda de" },
  "review.set_days": { ru: "Задать", en: "Set", es: "Establecer" },
  "review.days_placeholder": { ru: "Кол-во дней", en: "Number of days", es: "Número de días" },
  "review.attach_audio": { ru: "Прикрепить аудио", en: "Attach audio", es: "Adjuntar audio" },
  "card.enter_front": { ru: "Введите вопрос…", en: "Enter question…", es: "Escribe la pregunta…" },
  "card.tap_front": { ru: "Нажмите, чтобы ввести вопрос", en: "Tap to enter question", es: "Pulsa para escribir la pregunta" },
  "card.enter_back": { ru: "Введите ответ…", en: "Enter answer…", es: "Escribe la respuesta…" },
  "card.tap_back": { ru: "Нажмите, чтобы ввести ответ", en: "Tap to enter answer", es: "Pulsa para escribir la respuesta" },
  "card.add_tags": { ru: "Добавить теги", en: "Add tags", es: "Añadir etiquetas" },
  "btn.done": { ru: "Готово", en: "Done", es: "Listo" },
  "btn.export_excel": { ru: "Экспорт в Excel", en: "Export to Excel", es: "Exportar a Excel" },
  "review.next_answer": { ru: "Далее: ответ", en: "Next: answer", es: "Siguiente: respuesta" },
  "review.prev": { ru: "Назад", en: "Back", es: "Atrás" },
  "card.tags_placeholder": { ru: "тег1, тег2", en: "tag1, tag2", es: "etiq1, etiq2" },
  "audio.record": { ru: "Записать аудиофайл на эту сторону карточки", en: "Record audio for this side of the card", es: "Grabar audio para esta cara" },
  "audio.stop_recording": { ru: "Остановить запись", en: "Stop recording", es: "Detener grabación" },
  "audio.play": { ru: "Слушать", en: "Play", es: "Escuchar" },
  "audio.stop": { ru: "Стоп", en: "Stop", es: "Parar" },
  "audio.limit": { ru: "Лимит прослушиваний на сегодня исчерпан. Повторите завтра.", en: "You have reached today's listening limit. Try again tomorrow.", es: "Has alcanzado el límite de escuchas de hoy. Inténtalo de nuevo mañana." },

  // ── Планы и лимиты ──────────────────────────────────────────────────────────
  "plan.trial_left": { ru: "Пробный период: осталось {days}", en: "Trial: {days} left", es: "Prueba: quedan {days}" },
  "plan.cards_count": { ru: "Карточки: {n} из {m}", en: "Cards: {n} of {m}", es: "Tarjetas: {n} de {m}" },
  "plan.card_limit": { ru: "Достигнут лимит бесплатного аккаунта ({n} карточек). Удалите лишние карточки, чтобы добавить новые.", en: "Free plan limit reached ({n} cards). Delete some cards to add new ones.", es: "Límite del plan gratuito alcanzado ({n} tarjetas). Elimina algunas tarjetas para añadir otras." },
  "plan.expired_title": { ru: "Пробный период закончился", en: "Trial period has ended", es: "El período de prueba ha terminado" },
  "plan.expired_text": { ru: "Доступ к приложению закрыт. Ваши карточки сохранены ещё 2 месяца и будут доступны после оплаты.", en: "Access is locked. Your cards are kept for 2 more months and will be available after payment.", es: "El acceso está bloqueado. Tus tarjetas se guardarán 2 meses más y estarán disponibles tras el pago." },

  // ── Custom deck ──────────────────────────────────────────────────────────
  "cdeck.title": { ru: "Пользовательская колода", en: "Custom Deck", es: "Baraja personalizada" },
  "cdeck.desc": { ru: "Создайте выборку карточек по фильтрам и работайте с ней", en: "Filter cards by criteria and work with the selection", es: "Filtra tarjetas y trabaja con la selección" },
  "cdeck.filters": { ru: "Фильтры", en: "Filters", es: "Filtros" },
  "cdeck.filter_tag": { ru: "Тег", en: "Tag", es: "Etiqueta" },
  "cdeck.filter_word": { ru: "Слово", en: "Word", es: "Palabra" },
  "cdeck.filter_date_from": { ru: "Создана с", en: "Created from", es: "Creada desde" },
  "cdeck.filter_date_to": { ru: "по", en: "to", es: "hasta" },
  "cdeck.filter_audio": { ru: "Аудио", en: "Audio", es: "Audio" },
  "cdeck.audio_any": { ru: "Любое", en: "Any", es: "Cualquiera" },
  "cdeck.audio_yes": { ru: "Да (обе стороны)", en: "Yes (both sides)", es: "Sí (ambas caras)" },
  "cdeck.audio_no": { ru: "Нет", en: "No", es: "No" },
  "cdeck.reset": { ru: "Сбросить фильтры", en: "Reset filters", es: "Borrar filtros" },
  "cdeck.no_cards": { ru: "Нет карточек по этим фильтрам", en: "No cards match these filters", es: "Ninguna tarjeta coincide" },
  "cdeck.actions": { ru: "Действия с колодой", en: "Deck Actions", es: "Acciones" },
  "cdeck.play": { ru: "Решить колоду", en: "Study deck", es: "Estudiar baraja" },
  "cdeck.export": { ru: "Скачать колоду (Excel)", en: "Download deck (Excel)", es: "Descargar baraja (Excel)" },
  "cdeck.add_tag": { ru: "Добавить тег", en: "Add tag", es: "Añadir etiqueta" },
  "cdeck.add_tag_desc": { ru: "Добавить тег ко всем карточкам колоды", en: "Add a tag to all cards in the deck", es: "Añadir etiqueta a todas las tarjetas" },
  "cdeck.add_tag_btn": { ru: "Добавить", en: "Add", es: "Añadir" },
  "cdeck.remove_tag": { ru: "Убрать тег", en: "Remove tag", es: "Quitar etiqueta" },
  "cdeck.remove_tag_desc": { ru: "Удалить тег с карточек колоды, у которых он есть", en: "Remove a tag from deck cards that have it", es: "Quitar etiqueta de las tarjetas que la tengan" },
  "cdeck.remove_tag_btn": { ru: "Убрать", en: "Remove", es: "Quitar" },
  "cdeck.change_date": { ru: "Изменить дату создания", en: "Change creation date", es: "Cambiar fecha de creación" },
  "cdeck.change_date_warn": { ru: "При изменении даты алгоритм повторения обнулится — карточки будут считаться вновь созданными.", en: "Changing the date resets the repetition algorithm — cards will be treated as newly created.", es: "Cambiar la fecha reinicia el algoritmo — las tarjetas se tratarán como nuevas." },
  "cdeck.change_date_btn": { ru: "Применить к колоде", en: "Apply to deck", es: "Aplicar a la baraja" },
  "cdeck.delete_audio": { ru: "Удалить аудиофайлы", en: "Delete audio files", es: "Eliminar archivos de audio" },
  "cdeck.delete_audio_desc": { ru: "Удалить все аудиофайлы со всех карточек колоды", en: "Remove all audio files from all deck cards", es: "Eliminar todos los archivos de audio de la baraja" },
  "cdeck.delete_audio_warn": { ru: "Вы уверены, что хотите удалить все аудиофайлы? Это действие нельзя отменить.", en: "Are you sure you want to remove all audio files? This action cannot be undone.", es: "¿Seguro que quieres eliminar todos los archivos de audio? Esta acción no se puede deshacer." },
  "cdeck.delete_audio_btn": { ru: "Удалить аудио", en: "Delete audio", es: "Eliminar audio" },
  "cdeck.add_audio": { ru: "Добавить аудиофайлы", en: "Add audio files", es: "Añadir archivos de audio" },
  "cdeck.add_audio_desc": { ru: "Записать аудио по одной карточке. Карточки без изменений можно пропустить.", en: "Record audio card by card. You can skip cards with no changes.", es: "Grabar audio tarjeta por tarjeta. Puedes omitir las que no necesiten cambios." },
  "cdeck.add_audio_front": { ru: "Лицевая сторона", en: "Front side", es: "Cara delantera" },
  "cdeck.add_audio_back": { ru: "Обратная сторона", en: "Back side", es: "Cara trasera" },
  "cdeck.add_audio_skip": { ru: "Пропустить →", en: "Skip →", es: "Omitir →" },
  "cdeck.add_audio_done": { ru: "Завершить", en: "Done", es: "Listo" },
  "cdeck.add_audio_progress": { ru: "Карточка", en: "Card", es: "Tarjeta" },
  "cdeck.confirm": { ru: "Подтвердить", en: "Confirm", es: "Confirmar" },
  "cdeck.cancel": { ru: "Отмена", en: "Cancel", es: "Cancelar" },
  "cdeck.done_tag_add": { ru: "Тег добавлен", en: "Tag added", es: "Etiqueta añadida" },
  "cdeck.done_tag_remove": { ru: "Тег удалён", en: "Tag removed", es: "Etiqueta eliminada" },
  "cdeck.done_date": { ru: "Дата обновлена", en: "Date updated", es: "Fecha actualizada" },
  "cdeck.done_audio_delete": { ru: "Аудио удалено", en: "Audio deleted", es: "Audio eliminado" },
  "cdeck.done_audio_add": { ru: "Готово", en: "Done", es: "Listo" },
  "cdeck.back": { ru: "← Назад к настройкам", en: "← Back to settings", es: "← Volver a ajustes" },
  "cdeck.enter_tag": { ru: "Введите тег", en: "Enter tag", es: "Escribe la etiqueta" },
  "cdeck.filter_tag_ph": { ru: "Любой тег", en: "Any tag", es: "Cualquier etiqueta" },
  "cdeck.filter_word_ph": { ru: "Любое слово", en: "Any word", es: "Cualquier palabra" },
  "cdeck.of": { ru: "из", en: "of", es: "de" },
  "cdeck.deck_count": { ru: "карт в колоде", en: "cards in deck", es: "tarjetas en la baraja" },
  "cdeck.settings_entry": { ru: "Пользовательская колода", en: "Custom Deck", es: "Baraja personalizada" },
  "cdeck.settings_entry_desc": { ru: "Фильтры, массовые действия", en: "Filters, bulk actions", es: "Filtros, acciones masivas" },

  // ── Scenario ─────────────────────────────────────────────────────────────
  "review.scenario_label": { ru: "Сценарий", en: "Scenario", es: "Escenario" },
  "card.add_scenario": { ru: "Добавить сценарий", en: "Add scenario", es: "Añadir escenario" },
  "card.scenario_placeholder": { ru: "введите сценарий", en: "enter scenario", es: "escribe el escenario" },
  "cdeck.filter_scenario": { ru: "Сценарий", en: "Scenario", es: "Escenario" },
  "cdeck.filter_scenario_ph": { ru: "Любой сценарий", en: "Any scenario", es: "Cualquier escenario" },
  "cdeck.set_scenario": { ru: "Установить сценарий", en: "Set scenario", es: "Establecer escenario" },
  "cdeck.set_scenario_desc": { ru: "Установить сценарий для всех карточек колоды (заменит существующий)", en: "Set a scenario for all cards in the deck (replaces existing)", es: "Establecer escenario para todas las tarjetas (reemplaza el existente)" },
  "cdeck.set_scenario_btn": { ru: "Установить", en: "Set", es: "Establecer" },
  "cdeck.remove_scenario": { ru: "Убрать сценарий", en: "Remove scenario", es: "Quitar escenario" },
  "cdeck.remove_scenario_desc": { ru: "Убрать сценарий с карточек колоды, у которых он задан", en: "Remove scenario from deck cards that have it set", es: "Quitar escenario de las tarjetas que lo tengan" },
  "cdeck.remove_scenario_btn": { ru: "Убрать", en: "Remove", es: "Quitar" },
  "cdeck.enter_scenario": { ru: "Введите сценарий", en: "Enter scenario", es: "Escribe el escenario" },
  "cdeck.done_scenario_set": { ru: "Сценарий установлен", en: "Scenario set", es: "Escenario establecido" },
  "cdeck.done_scenario_remove": { ru: "Сценарий убран", en: "Scenario removed", es: "Escenario quitado" },
};

// Подмешиваем дополнительные переводы (18 языков) в основной словарь.
for (const [extraLang, dict] of Object.entries(EXTRA_TRANSLATIONS)) {
  for (const [key, value] of Object.entries(dict)) {
    const entry = translations[key] as Record<string, string> | undefined;
    if (entry) entry[extraLang] = value;
    else (translations as Record<string, Record<string, string>>)[key] = { ru: value, en: value, es: value, [extraLang]: value };
  }
}

interface LanguageContextType {
  lang: Language;
  setLang: (l: Language) => void;
  t: (key: string) => string;
}

const LanguageContext = createContext<LanguageContextType | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Language>("en");


  useEffect(() => {
    const saved = localStorage.getItem("uchebnoe_lang") as Language;
    if (LANGUAGE_CODES.has(saved)) setLang(saved);
  }, []);

  const handleSetLang = useCallback((l: Language) => {
    setLang(l);
    localStorage.setItem("uchebnoe_lang", l);
  }, []);

  const t = useCallback((key: string) => {
    // Языки без готовых текстов (переводы добавим позже) показывают английский.
    const entry = translations[key];
    return entry?.[lang] ?? entry?.en ?? key;
  }, [lang]);

  return (
    <LanguageContext.Provider value={{ lang, setLang: handleSetLang, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useT() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error("useT must be used within LanguageProvider");
  return ctx;
}


// === Плюральные формы для счётчиков (карточки / дни) ===
export function pluralIdx(lang: string, n: number): number {
  const abs = Math.abs(Math.trunc(n));
  const i = abs % 10, h = abs % 100;
  switch (lang) {
    case "ru": case "uk": case "sh":
      if (i === 1 && h !== 11) return 0;
      if (i >= 2 && i <= 4 && (h < 12 || h > 14)) return 1;
      return 2;
    case "pl":
      if (abs === 1) return 0;
      if (i >= 2 && i <= 4 && (h < 12 || h > 14)) return 1;
      return 2;
    case "cs":
      if (abs === 1) return 0;
      if (i >= 2 && i <= 4) return 1;
      return 2;
    case "ar":
      if (abs === 1) return 0;
      if (abs === 2) return 1;
      if (h >= 3 && h <= 10) return 2;
      return 0;
    default:
      return abs === 1 ? 0 : 2;
  }
}
export const COUNT_NOUNS: Record<string, { card: string[]; day: string[] }> = {
  ru: { card: ["карточка", "карточки", "карточек"], day: ["день", "дня", "дней"] },
  en: { card: ["card", "card", "cards"], day: ["day", "day", "days"] },
  es: { card: ["tarjeta", "tarjeta", "tarjetas"], day: ["día", "día", "días"] },
  pt: { card: ["cartão", "cartão", "cartões"], day: ["dia", "dia", "dias"] },
  de: { card: ["Karte", "Karte", "Karten"], day: ["Tag", "Tag", "Tage"] },
  fr: { card: ["carte", "carte", "cartes"], day: ["jour", "jour", "jours"] },
  ja: { card: ["枚", "枚", "枚"], day: ["日", "日", "日"] },
  tr: { card: ["kart", "kart", "kart"], day: ["gün", "gün", "gün"] },
  ko: { card: ["장", "장", "장"], day: ["일", "일", "일"] },
  hi: { card: ["कार्ड", "कार्ड", "कार्ड"], day: ["दिन", "दिन", "दिन"] },
  it: { card: ["scheda", "scheda", "schede"], day: ["giorno", "giorno", "giorni"] },
  pl: { card: ["karta", "karty", "kart"], day: ["dzień", "dni", "dni"] },
  uk: { card: ["картка", "картки", "карток"], day: ["день", "дні", "днів"] },
  nl: { card: ["kaart", "kaart", "kaarten"], day: ["dag", "dag", "dagen"] },
  ro: { card: ["card", "carduri", "carduri"], day: ["zi", "zile", "zile"] },
  ar: { card: ["بطاقة", "بطاقتان", "بطاقات"], day: ["يوم", "يومان", "أيام"] },
  sh: { card: ["kartica", "kartice", "kartica"], day: ["dan", "dana", "dana"] },
  el: { card: ["κάρτα", "κάρτα", "κάρτες"], day: ["μέρα", "μέρα", "μέρες"] },
  cs: { card: ["kartička", "kartičky", "kartiček"], day: ["den", "dny", "dní"] },
  sv: { card: ["kort", "kort", "kort"], day: ["dag", "dag", "dagar"] },
  hu: { card: ["kártya", "kártya", "kártya"], day: ["nap", "nap", "nap"] },
};
export function formatCount(lang: string, noun: "card" | "day", n: number): string {
  const forms = (COUNT_NOUNS[lang] ?? COUNT_NOUNS.en)[noun];
  return n + " " + forms[pluralIdx(lang, n)];
}
export function countText(t: (k: string) => string, key: string, n: number): string {
  const s = t(key);
  return s.includes("{n}") ? s.replace("{n}", String(n)) : n + " " + s;
}
