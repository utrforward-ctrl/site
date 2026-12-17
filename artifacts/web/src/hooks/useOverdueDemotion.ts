// Разовая демотация просроченных карточек при загрузке приложения.
// Карточки, просроченные больше одного дня, опускаются на одну ступень
// лестницы интервалов (см. overdueDemotion в lib/srs) и покидают колоду
// «Просроченные». Выполняется один раз при готовности данных.
import { useEffect, useRef } from "react";
import { useCards } from "@/contexts/CardsContext";
import { overdueDemotion } from "@/lib/srs";

export function useOverdueDemotion() {
  const { cards, ready, updateCard } = useCards();
  const doneRef = useRef(false);

  useEffect(() => {
    if (!ready || doneRef.current) return;
    doneRef.current = true;
    for (const card of cards) {
      const patch = overdueDemotion(card);
      if (patch) updateCard(card.id, patch);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);
}
