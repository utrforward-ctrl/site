import { useSyncExternalStore } from "react";

// Режим работы «зеркало»: карточки в сессиях показываются наизнанку,
// а решение не меняет расписание повторений. Хранится локально в браузере
// (как тема), между устройствами не синхронизируется.
const KEY = "uchebnoe_mirror";

let listeners: Array<() => void> = [];

function emit() {
  for (const l of listeners) l();
}

export function isMirror(): boolean {
  try {
    return localStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
}

export function setMirror(on: boolean) {
  try {
    localStorage.setItem(KEY, on ? "1" : "0");
  } catch {
    /* noop */
  }
  emit();
}

function subscribe(cb: () => void) {
  listeners.push(cb);
  return () => {
    listeners = listeners.filter((l) => l !== cb);
  };
}

export function useMirror(): boolean {
  return useSyncExternalStore(subscribe, isMirror, () => false);
}
