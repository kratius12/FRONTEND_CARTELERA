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

const MONTHS = ["ENERO", "FEBRERO", "MARZO", "ABRIL", "MAYO", "JUNIO", "JULIO", "AGOSTO", "SEPTIEMBRE", "OCTUBRE", "NOVIEMBRE", "DICIEMBRE"];

const lastDate = (rows, start) =>
    (rows || []).reduce((last, r) => (day(r) >= start && day(r) > last ? day(r) : last), "");

// Semanas desde `start` hasta el último sábado que tienen programado las dos listas
// (el menor de los dos finales), así las dos hojas terminan en la misma fecha.
// Si una lista no tiene nada, cuenta la otra.
export function weeksWithData(start, ...lists) {
    const lasts = lists.map((rows) => lastDate(rows, start)).filter(Boolean);
    if (!lasts.length) return 0;
    const last = lasts.reduce((a, b) => (a < b ? a : b));
    return Math.round((fromISO(last) - fromISO(start)) / (7 * 86400000)) + 1;
}

// "17 - 19 DE DICIEMBRE": del jueves al sábado, como las filas de Sonido
const thursdayOf = (saturdayISO) => {
    const sat = fromISO(saturdayISO);
    return new Date(sat.getFullYear(), sat.getMonth(), sat.getDate() - 2);
};

export function soundLabel(saturdayISO) {
    const sat = fromISO(saturdayISO);
    const thu = thursdayOf(saturdayISO);
    if (thu.getMonth() === sat.getMonth()) return `${thu.getDate()} - ${sat.getDate()} DE ${MONTHS[sat.getMonth()]}`;
    return `${thu.getDate()} DE ${MONTHS[thu.getMonth()]} - ${sat.getDate()} DE ${MONTHS[sat.getMonth()]}`;
}

// Filas de las dos hojas para esas semanas, una por sábado en cada hoja: si un sábado
// solo está en una, en la otra va la fila vacía. Así tienen la misma cantidad y fechas.
export function alignedRows(weekendRows, soundRows, start, weeks) {
    const weekend = rowsInWeeks(weekendRows, start, weeks);
    const sound = rowsInWeeks(soundRows, start, weeks);
    const byDate = (rows) => new Map(rows.map((r) => [day(r), r]));
    const w = byDate(weekend);
    const s = byDate(sound);
    const dates = [...new Set([...w.keys(), ...s.keys()])].sort();
    return {
        weekend: dates.map((d) => w.get(d) || { date: d, president: null, reader: null }),
        sound: dates.map((d) => s.get(d) || {
            date: d, midweek_date: toISO(thursdayOf(d)),
            label: soundLabel(d), audio: null, micro: null, zoom: null,
        }),
    };
}
