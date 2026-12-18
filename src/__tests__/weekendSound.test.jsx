import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import PrintSchedule from "../components/PrintSchedule";
import { PDF_RATIO, PRINT_HEIGHT_PX, addWeeks, alignedRows, pageBudget, rowsInWeeks, soundLabel, weeksWithData } from "../components/weekendSoundUtils";

afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
});

describe("hoja Fin de semana + Sonido: utilidades", () => {
    it("suma semanas aunque cambie el mes o el año", () => {
        expect(addWeeks("2026-12-19", 1)).toBe("2026-12-26");
        expect(addWeeks("2026-12-26", 1)).toBe("2027-01-02");
        expect(addWeeks("2026-12-19", 0)).toBe("2026-12-19");
    });

    it("filtra las filas dentro del rango de semanas", () => {
        const rows = [{ date: "2026-12-12" }, { date: "2026-12-19" }, { date: "2026-12-26" }, { date: "2027-01-09" }];
        expect(rowsInWeeks(rows, "2026-12-19", 2).map((r) => r.date)).toEqual(["2026-12-19", "2026-12-26"]);
        expect(rowsInWeeks(rows, "2026-12-19", 4).map((r) => r.date)).toEqual(["2026-12-19", "2026-12-26", "2027-01-09"]);
        expect(rowsInWeeks(rows, "2026-12-19", 0)).toEqual([]);
    });

    it("cuenta las semanas hasta el último sábado que tienen las dos", () => {
        const weekend = [{ date: "2026-12-19" }, { date: "2026-12-26" }];
        const sound = [{ date: "2026-12-19" }, { date: "2027-01-16" }];
        // termina en el menor de los dos finales (26 de diciembre)
        expect(weeksWithData("2026-12-19", weekend, sound)).toBe(2);
        expect(weeksWithData("2026-12-19", weekend, [])).toBe(2);
        expect(weeksWithData("2026-12-19", [], [])).toBe(0);
        expect(weeksWithData("2027-02-06", weekend, sound)).toBe(0);
    });

    it("las dos hojas tienen las mismas fechas, con fila vacía donde falte", () => {
        const weekend = [{ date: "2026-12-19", president: "A" }, { date: "2027-01-02", president: "B" }];
        const sound = [{ date: "2026-12-19", label: "17 - 19 DE DICIEMBRE", audio: "C" }, { date: "2026-12-26", label: "24 - 26 DE DICIEMBRE", audio: "D" }, { date: "2027-01-09", audio: "E" }];
        const out = alignedRows(weekend, sound, "2026-12-19", 3);
        expect(out.weekend.map((r) => r.date)).toEqual(["2026-12-19", "2026-12-26", "2027-01-02"]);
        expect(out.sound.map((r) => r.date)).toEqual(["2026-12-19", "2026-12-26", "2027-01-02"]);
        expect(out.weekend[1]).toEqual({ date: "2026-12-26", president: null, reader: null });
        expect(out.sound[2]).toMatchObject({ midweek_date: "2026-12-31", label: "31 DE DICIEMBRE - 2 DE ENERO", audio: null });
        expect(soundLabel("2026-12-19")).toBe("17 - 19 DE DICIEMBRE");
    });

    it("el alto disponible es el menor entre impresión y PDF", () => {
        expect(pageBudget(778)).toBe(Math.min(PRINT_HEIGHT_PX, Math.floor(778 * PDF_RATIO)));
        expect(pageBudget(300)).toBe(Math.floor(300 * PDF_RATIO));
        expect(PRINT_HEIGHT_PX).toBeGreaterThan(900);
        expect(PRINT_HEIGHT_PX).toBeLessThan(1018);
    });
});

describe("hoja Fin de semana + Sonido en /imprimir", () => {
    it("muestra las dos hojas juntas desde el sábado pedido", async () => {
        const fetchMock = vi.fn((url) => {
            const rows = url.includes("/weekend")
                ? [{ date: "2026-12-19", president: "Ana Pérez", reader: "Luis Gómez" }]
                : [{ date: "2026-12-19", midweek_date: "2026-12-17", label: "17 - 19 DE DICIEMBRE", audio: "Juan", micro: "Pedro", zoom: "Marta" }];
            return Promise.resolve({ ok: true, json: () => Promise.resolve({ rows }) });
        });
        vi.stubGlobal("fetch", fetchMock);

        render(
            <MemoryRouter initialEntries={["/imprimir?vista=fin-de-semana-y-sonido&desde=2026-12-19"]}>
                <PrintSchedule />
            </MemoryRouter>,
        );

        await waitFor(() => expect(screen.getByText("ANA PÉREZ")).toBeTruthy());
        expect(screen.getByText("MARTA")).toBeTruthy();
        expect(screen.getByText("PROGRAMACION DE SONIDO DICIEMBRE")).toBeTruthy();
        expect(screen.getByText(/1 semana en cada programa/)).toBeTruthy();
        expect(fetchMock).toHaveBeenCalledWith(expect.stringContaining("/api/programs/weekend?start=2026-12-19&weeks=26"));
        expect(fetchMock).toHaveBeenCalledWith(expect.stringContaining("/api/programs/sound?start=2026-12-19&weeks=26"));
        expect(document.getElementById("printable-area-weekend-sound")).toBeTruthy();
    });

    it("el menú sigue teniendo las hojas de antes y la nueva", () => {
        render(<MemoryRouter initialEntries={["/imprimir"]}><PrintSchedule /></MemoryRouter>);
        const labels = [...document.querySelectorAll(".menu-card-label")].map((el) => el.textContent);
        expect(labels).toEqual([
            "Acomodadores,Micrófonos y Aseo",
            "Programación deReuniones",
            "Fin de semana(Presidente y lector)",
            "Sonido(Audio, micrófonos y Zoom)",
            "Fin de semana y Sonido(en la misma hoja)",
            "Conferencias(Vienen y van, por mes)",
            "Grupos deServicio",
        ]);
    });
});
