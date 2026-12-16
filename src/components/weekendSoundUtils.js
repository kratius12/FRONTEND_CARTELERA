// src/components/weekendSoundUtils.js
// Hoja combinada Fin de semana + Sonido (/imprimir?vista=fin-de-semana-y-sonido):
// semanas que entran en una hoja carta y filas de cada programa dentro de ese rango.

import { fromISO, toISO } from "./weekendSheetUtils";

// Lo más que se pide a la API (luego se quitan semanas hasta que quepa en una hoja)
export const MAX_WEEKS = 26;

const PX_PER_CM = 96 / 2.54;
const LETTER = { width: 21.59, height: 27.94 }; // cm

// Alto útil al imprimir (@page con margen de 0.5 cm), con un 4 % de holgura
export const PRINT_HEIGHT_PX = Math.floor((LETTER.height - 1) * PX_PER_CM * 0.96);
// El PDF (márgenes de 0.8 cm) escala la hoja al ancho de la página: alto / ancho útil
export const PDF_RATIO = (LETTER.height - 1.6) / (LETTER.width - 1.6);

// Alto máximo (px) que puede tener la hoja de ese ancho para entrar en una página
export function pageBudget(width) {
    return Math.min(PRINT_HEIGHT_PX, Math.floor(width * PDF_RATIO));
}

// "2026-12-19" + n semanas
export function addWeeks(iso, n) {
    const d = fromISO(iso);
    d.setDate(d.getDate() + 7 * n);
    return toISO(d);
}

const day = (row) => String(row?.date || "").slice(0, 10);

// Filas cuyo sábado cae en las `weeks` semanas que empiezan en `start`
export function rowsInWeeks(rows, start, weeks) {
    if (weeks < 1) return [];
    const last = addWeeks(start, weeks - 1);
    return (rows || []).filter((r) => day(r) >= start && day(r) <= last);
}

// Semanas desde `start` hasta el último sábado programado en cualquiera de las listas
export function weeksWithData(start, ...lists) {
    let last = "";
    for (const rows of lists) {
        for (const r of rows || []) {
            if (day(r) >= start && day(r) > last) last = day(r);
        }
    }
    if (!last) return 0;
    return Math.round((fromISO(last) - fromISO(start)) / (7 * 86400000)) + 1;
}
