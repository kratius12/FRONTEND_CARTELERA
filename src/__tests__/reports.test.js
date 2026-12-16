import { afterEach, describe, expect, it, vi } from "vitest";
import {
    computeTotals, currentServiceYear, defaultMonth, groupTitle, hasReported, monthLabel, rowStatus,
    serviceYearMonths, toInt, toPayload, typeFromStatus, typeLabel,
} from "../admin/preachingReportsUtils";
import { currentCounts, evaluateCategory, evaluateMonthly, evaluateRegular, slugForStatus, categoryBySlug } from "../admin/pioneerGoals";

afterEach(() => vi.useRealTimers());

describe("informes de predicación", () => {
    it("tipos y etiquetas", () => {
        expect(typeFromStatus("regular")).toBe("regular");
        expect(typeFromStatus("aux_ind")).toBe("auxiliar");
        expect(typeFromStatus("")).toBe("publicador");
        expect(rowStatus({ publisher_type: "auxiliar", pioneer_status: null })).toBe("aux_camp");
        expect(rowStatus({ publisher_type: "publicador" })).toBe("");
        expect(typeLabel("auxiliar", "aux_ind")).toBe("Precursor auxiliar (indefinido)");
        expect(typeLabel("publicador")).toBe("Publicador");
    });

    it("mes por defecto y año de servicio", () => {
        vi.useFakeTimers();
        vi.setSystemTime(new Date(2026, 9, 10)); // 10 de octubre de 2026
        expect(defaultMonth()).toBe("2026-09");
        expect(currentServiceYear()).toBe(2027);
        vi.setSystemTime(new Date(2026, 8, 5)); // septiembre: aún se terminan los de agosto
        expect(currentServiceYear()).toBe(2026);
        const months = serviceYearMonths(2027);
        expect(months).toHaveLength(12);
        expect(months[0]).toBe("2026-09");
        expect(months[11]).toBe("2027-08");
    });

    it("utilidades de texto y números", () => {
        expect(monthLabel("2026-11")).toBe("noviembre 2026");
        expect(groupTitle("Grupo 3")).toBe("GRUPO # 3");
        expect(groupTitle("Norte")).toBe("NORTE");
        expect(toInt("")).toBeNull();
        expect(toInt("-4")).toBe(0);
        expect(toInt("12")).toBe(12);
        expect(toInt("x")).toBeNull();
    });

    it("convierte la fila al formato de la API", () => {
        expect(toPayload({ student_id: 1, publisher_type: "publicador", participated: true, hours: "9", observations: "  " }))
            .toEqual({ student_id: 1, publisher_type: "publicador", participated: true, hours: null, bible_studies: null, sacred_service_hours: null, observations: null });
        const pioneer = toPayload({ student_id: 2, publisher_type: "regular", hours: "0", _statusChanged: true, pioneer_status: "regular" });
        expect(pioneer.participated).toBe(false);
        expect(pioneer.pioneer_status).toBe("regular");
        expect(hasReported({ publisher_type: "publicador", participated: false })).toBe(true);
        expect(hasReported({ publisher_type: "regular", hours: "" })).toBe(false);
    });

    it("calcula los totales del mes", () => {
        const t = computeTotals([
            { publisher_type: "publicador", participated: true, bible_studies: "2" },
            { publisher_type: "publicador", participated: false },
            { publisher_type: "publicador", participated: null },
            { publisher_type: "regular", hours: "50", bible_studies: "1", sacred_service_hours: "5" },
            { publisher_type: "auxiliar", pioneer_status: "aux_ind", hours: "30" },
            { publisher_type: "auxiliar", pioneer_status: "aux_camp", hours: "" },
        ]);
        expect(t.total).toEqual({ informes: 3, horas: 80, estudios: 3 });
        expect(t.noParticiparon).toBe(1);
        expect(t.sinInforme).toBe(2);
        expect(t.servicioSagrado).toBe(5);
        expect(t.precursores.aux_camp).toEqual({ personas: 1, informaron: 0 });
        expect(t.personas).toBe(6);
    });
});

describe("metas de precursores", () => {
    const months = ["2026-09", "2026-10", "2026-11"];
    const m = (status, hours, extra = {}) => ({ status, hours, sacred_service_hours: null, saved: true, ...extra });

    it("regular al día, atrasado o pendiente", () => {
        const good = { name: "A", months: [m("regular", 50), m("regular", 55), m("regular", null)] };
        const ev = evaluateRegular(good, 1);
        expect(ev.estado).toBe("bien");
        expect(ev.total).toBe(105);
        expect(ev.restantes).toBe(1);
        const bad = evaluateRegular({ name: "B", months: [m("regular", 20), m("regular", 30), m("regular", null)] }, 1);
        expect(bad.estado).toBe("mal");
        const pending = evaluateRegular({ name: "C", months: [m("regular", 50), m("regular", null), m("regular", null)] }, 1);
        expect(pending.estado).toBe("pendiente");
        expect(pending.pendientes).toHaveLength(1);
    });

    it("auxiliar: cumple o no cumple la meta mensual", () => {
        const person = { name: "D", months: [m("aux_ind", 30), m("aux_ind", 10), m(null, null)] };
        const ev = evaluateMonthly(person, "aux_ind", 1);
        expect(ev.estado).toBe("mal");
        expect(ev.cumplidos).toBe(1);
        expect(ev.noCumplidos[0].short).toBe(20);
    });

    it("ordena por categoría: primero quienes van mal", () => {
        const data = {
            months, until: "2026-10",
            people: [
                { name: "Bien", months: [m("aux_ind", 30), m("aux_ind", 31), m(null, null)] },
                { name: "Mal", months: [m("aux_ind", 5), m("aux_ind", 31), m(null, null)] },
                { name: "Luego", months: [m(null, null), m(null, null), m("aux_camp", null)] },
            ],
        };
        const res = evaluateCategory(data, "aux_ind");
        expect(res.rows.map((r) => r.person.name)).toEqual(["Mal", "Bien"]);
        expect(res.mal).toBe(1);
        expect(evaluateCategory(data, "aux_camp").upcoming.map((u) => u.person.name)).toEqual(["Luego"]);
        expect(currentCounts(data)).toEqual({ regular: 0, aux_ind: 2, aux_camp: 0 });
        expect(slugForStatus("aux_camp")).toBe("campana");
        expect(categoryBySlug("regulares").status).toBe("regular");
    });
});
