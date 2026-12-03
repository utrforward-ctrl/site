import * as XLSX from "xlsx";
import type { Card } from "@/lib/srs";

function fmt(ms: number): string {
  return new Date(ms).toLocaleString("ru", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

const RESULT_LABEL: Record<string, string> = {
  remember: "Помню",
  forget: "Не помню",
  manual: "Вручную",
};

export function exportCardsToExcel(cards: Card[]): void {
  const rows = cards.map((c, i) => ({
    "№": i + 1,
    "Вопрос (лицевая сторона)": c.front,
    "Ответ (обратная сторона)": c.back,
    "Теги": c.tags.join(", "),
    "Сценарий": c.scenario ?? "",
    "Дата создания": fmt(c.createdAt),
    "Следующее повторение": fmt(c.reviewAt),
    "Успешных повторений": c.rememberCount,
    "Общее количество решений карточки": c.totalReviews ?? 0,
    "Количество не помню": c.forgetCount ?? 0,
    "Последнее повторение": c.lastReviewAt ? fmt(c.lastReviewAt) : "—",
    "Последний результат": c.lastReviewResult ? (RESULT_LABEL[c.lastReviewResult] ?? c.lastReviewResult) : "—",
  }));

  const ws = XLSX.utils.json_to_sheet(rows);

  // Column widths
  ws["!cols"] = [
    { wch: 5 },   // №
    { wch: 38 },  // Вопрос
    { wch: 38 },  // Ответ
    { wch: 20 },  // Теги
    { wch: 22 },  // Сценарий
    { wch: 18 },  // Дата создания
    { wch: 22 },  // Следующее повторение
    { wch: 22 },  // Успешных повторений
    { wch: 36 },  // Общее количество решений
    { wch: 24 },  // Количество не помню
    { wch: 22 },  // Последнее повторение
    { wch: 18 },  // Последний результат
  ];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Карточки");

  const now = new Date();
  const date = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
  ].join("-");
  XLSX.writeFile(wb, `карточки_${date}.xlsx`);
}

export function downloadTemplate(): void {
  const headers = [
    "№",
    "Вопрос (лицевая сторона) (обязательно)",
    "Ответ (обратная сторона) (обязательно)",
    "Теги (опционально)",
    "Сценарий (опционально)",
    "Дата создания (опционально)",
    "Следующее повторение (опционально)",
    "Успешных повторений (опционально)",
    "Общее количество решений карточки (опционально)",
    "Количество не помню (опционально)",
    "Последнее повторение (опционально)",
    "Последний результат (опционально)",
  ];

  const ws = XLSX.utils.aoa_to_sheet([headers]);

  ws["!cols"] = [
    { wch: 5 },
    { wch: 44 },
    { wch: 44 },
    { wch: 24 },
    { wch: 26 },
    { wch: 26 },
    { wch: 30 },
    { wch: 30 },
    { wch: 44 },
    { wch: 30 },
    { wch: 28 },
    { wch: 26 },
  ];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Карточки");
  XLSX.writeFile(wb, "шаблон_карточек.xlsx");
}
