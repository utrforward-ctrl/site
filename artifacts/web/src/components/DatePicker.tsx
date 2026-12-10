import { useEffect, useState } from "react";
import type { Language } from "@/lib/i18n";

interface Props {
  value: string;
  onChange: (iso: string) => void;
  lang: Language;
}

const MONTHS_RU = ["Январь","Февраль","Март","Апрель","Май","Июнь","Июль","Август","Сентябрь","Октябрь","Ноябрь","Декабрь"];
const MONTHS_EN = ["January","February","March","April","May","June","July","August","September","October","November","December"];
const MONTHS_ES = ["Enero","Febrero","Marzo","Abril","Mayo","Junio","Julio","Agosto","Septiembre","Octubre","Noviembre","Diciembre"];

function daysInMonth(month: number, year: number): number {
  if (!month || !year) return 31;
  return new Date(year, month, 0).getDate();
}

function parseIso(iso: string): { d: string; m: string; y: string } {
  if (!iso) return { d: "", m: "", y: "" };
  const [y, m, d] = iso.split("-");
  return { d: d ? String(parseInt(d)) : "", m: m ? String(parseInt(m)) : "", y: y || "" };
}

export function DatePicker({ value, onChange, lang }: Props) {
  const months = lang === "ru" ? MONTHS_RU : lang === "es" ? MONTHS_ES : MONTHS_EN;
  const { d: initD, m: initM, y: initY } = parseIso(value);

  const [day, setDay] = useState(initD);
  const [month, setMonth] = useState(initM);
  const [year, setYear] = useState(initY);

  useEffect(() => {
    const { d, m, y } = parseIso(value);
    setDay(d); setMonth(m); setYear(y);
  }, [value]);

  const emit = (d: string, m: string, y: string) => {
    const dn = parseInt(d), mn = parseInt(m), yn = parseInt(y);
    if (dn > 0 && mn > 0 && yn >= 1900 && yn <= 2100) {
      const max = daysInMonth(mn, yn);
      const clampedD = Math.min(dn, max);
      const mm = String(mn).padStart(2, "0");
      const dd = String(clampedD).padStart(2, "0");
      onChange(`${yn}-${mm}-${dd}`);
    } else {
      onChange("");
    }
  };

  const handleDay = (v: string) => {
    const n = v.replace(/\D/g, "").slice(0, 2);
    setDay(n);
    emit(n, month, year);
  };

  const handleMonth = (v: string) => {
    setMonth(v);
    emit(day, v, year);
  };

  const handleYear = (v: string) => {
    const n = v.replace(/\D/g, "").slice(0, 4);
    setYear(n);
    emit(day, month, n);
  };

  const inputCls = "px-2 py-2 rounded-xl border border-border bg-background text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary text-center";
  const selectCls = "px-2 py-2 rounded-xl border border-border bg-background text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary cursor-pointer flex-1";
  const dayLabel = lang === "ru" ? "День" : lang === "es" ? "Día" : "Day";
  const monthLabel = lang === "ru" ? "Месяц" : lang === "es" ? "Mes" : "Month";
  const yearLabel = lang === "ru" ? "Год" : lang === "es" ? "Año" : "Year";
  const monthPlaceholder = lang === "ru" ? "— Месяц —" : lang === "es" ? "— Mes —" : "— Month —";

  return (
    <div className="flex gap-2 items-end flex-wrap">
      <div className="flex flex-col gap-1">
        <label className="text-xs text-muted-foreground">{dayLabel}</label>
        <input
          type="text"
          inputMode="numeric"
          placeholder="1–31"
          value={day}
          onChange={e => handleDay(e.target.value)}
          className={`${inputCls} w-16`}
        />
      </div>
      <div className="flex flex-col gap-1 flex-1 min-w-[120px]">
        <label className="text-xs text-muted-foreground">{monthLabel}</label>
        <select
          value={month}
          onChange={e => handleMonth(e.target.value)}
          className={selectCls}
        >
          <option value="">{monthPlaceholder}</option>
          {months.map((name, i) => (
            <option key={i + 1} value={String(i + 1)}>{name}</option>
          ))}
        </select>
      </div>
      <div className="flex flex-col gap-1">
        <label className="text-xs text-muted-foreground">{yearLabel}</label>
        <input
          type="text"
          inputMode="numeric"
          placeholder="2024"
          value={year}
          onChange={e => handleYear(e.target.value)}
          className={`${inputCls} w-20`}
        />
      </div>
    </div>
  );
}
