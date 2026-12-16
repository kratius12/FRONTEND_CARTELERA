import { describe, expect, it } from "vitest";
import { apiErrorCode, apiErrorMessage, passwordProblem, readJson } from "../admin/adminApi";
import { allowedFor, findStudent, normalizeName, pickerProblem } from "../admin/studentPickerUtils";
import { fromISO, isSaturdayISO, sheetDate, toISO, upcomingSaturdayISO } from "../components/weekendSheetUtils";
import { isMonthKey, monthKey, monthLabel, shiftMonth } from "../components/talksSheetUtils";
import {
    firstAllowedPath, navKeyForPath, personFromEmail, displayUser, searchNav, visibleSections,
} from "../admin/adminNav";

describe("adminApi", () => {
    it("lee el mensaje de error en sus tres formas", () => {
        expect(apiErrorMessage({ detail: "texto" })).toBe("texto");
        expect(apiErrorMessage({ detail: { code: "x", message: "msg" } })).toBe("msg");
        expect(apiErrorMessage({ detail: [{ msg: "Value error, La contraseña es corta", loc: ["body", "password"] }] }))
            .toBe("La contraseña es corta");
        expect(apiErrorMessage({ detail: [{ msg: "bad", loc: ["body", "email"] }] })).toBe("Escribe un correo electrónico válido.");
        expect(apiErrorMessage({}, "por defecto")).toBe("por defecto");
    });

    it("extrae el código solo de errores con objeto", () => {
        expect(apiErrorCode({ detail: { code: "account_locked" } })).toBe("account_locked");
        expect(apiErrorCode({ detail: "texto" })).toBeNull();
    });

    it("readJson devuelve {} si la respuesta no es JSON", async () => {
        expect(await readJson({ json: () => Promise.reject(new Error("x")) })).toEqual({});
        expect(await readJson({ json: () => Promise.resolve({ a: 1 }) })).toEqual({ a: 1 });
    });

    it("aplica las mismas reglas de contraseña que el backend", () => {
        expect(passwordProblem("abc1")).toMatch(/8 caracteres/);
        expect(passwordProblem("solotexto")).toMatch(/letras y números/);
        expect(passwordProblem("12345678")).toMatch(/letras y números/);
        expect(passwordProblem("Clave1234")).toBeNull();
    });
});

describe("selector de estudiantes", () => {
    const students = [{ name: "José Pérez", gender: 1 }, { name: "Ana Gómez", gender: 0 }];

    it("compara nombres sin tildes, mayúsculas ni espacios extra", () => {
        expect(normalizeName("  JOSÉ   Pérez ")).toBe("jose perez");
        expect(findStudent(students, "jose perez").name).toBe("José Pérez");
        expect(findStudent(students, "")).toBeNull();
    });

    it("explica por qué un nombre no sirve", () => {
        expect(pickerProblem(students, "")).toBe("");
        expect(pickerProblem(students, "❌ Sin asignar")).toMatch(/Sin asignar/);
        expect(pickerProblem(students, "Nadie")).toMatch(/no está en Estudiantes/);
        expect(pickerProblem(students, "Ana Gómez", true)).toMatch(/hermana/);
        expect(pickerProblem(students, "Ana Gómez", false)).toBe("");
        expect(allowedFor(students[0], true)).toBe(true);
    });
});

describe("fechas del fin de semana", () => {
    it("convierte fechas sin desfase de zona horaria", () => {
        expect(toISO(fromISO("2026-08-15"))).toBe("2026-08-15");
        expect(sheetDate("2026-08-15")).toBe("15 DE AGOSTO");
    });

    it("calcula el sábado de la semana", () => {
        expect(upcomingSaturdayISO(new Date(2026, 11, 8))).toBe("2026-12-12");
        expect(upcomingSaturdayISO(new Date(2026, 11, 12))).toBe("2026-12-12");
        expect(upcomingSaturdayISO(new Date(2026, 11, 13))).toBe("2026-12-19");
        expect(isSaturdayISO("2026-12-12")).toBe(true);
        expect(isSaturdayISO("2026-12-11")).toBe(false);
        expect(isSaturdayISO("")).toBe(false);
    });
});

describe("meses de conferencias", () => {
    it("forma, muestra y desplaza meses", () => {
        expect(monthKey(new Date(2026, 10, 3))).toBe("2026-11");
        expect(monthLabel("2026-11")).toBe("noviembre 2026");
        expect(shiftMonth("2026-12", 1)).toBe("2027-01");
        expect(shiftMonth("2026-01", -1)).toBe("2025-12");
        expect(isMonthKey("2026-13")).toBe(false);
        expect(isMonthKey("2026-09")).toBe(true);
    });
});

describe("menú del panel", () => {
    const only = (...perms) => (p) => perms.includes(p);

    it("encuentra la opción más específica para la ruta", () => {
        expect(navKeyForPath("/admin/programas")).toBe("published");
        expect(navKeyForPath("/admin/programas/temporales")).toBe("staging");
        expect(navKeyForPath("/admin/programas/temporales/4/editar")).toBe("staging");
        expect(navKeyForPath("/admin/programas/4/editar")).toBe("published");
        expect(navKeyForPath("/otra")).toBeNull();
    });

    it("filtra secciones según permisos", () => {
        const sections = visibleSections(only("talks"));
        const keys = sections.flatMap((s) => s.items.map((i) => i.key));
        expect(keys).toEqual(["talks", "print"]);
        expect(firstAllowedPath(only("talks"))).toBe("/admin/conferencias");
        expect(firstAllowedPath(only())).toBeNull();
    });

    it("busca sin tildes", () => {
        const all = () => true;
        expect(searchNav("programacion", all).map((i) => i.key)).toContain("schedule");
        expect(searchNav("", only()).map((i) => i.key)).toEqual(["print"]);
    });

    it("muestra nombre e iniciales del usuario", () => {
        expect(personFromEmail("ana.gomez@x.com")).toEqual({ name: "Ana Gomez", initials: "AG" });
        expect(displayUser({ email: "a@b.com", full_name: "Luis Díaz", is_superadmin: true }))
            .toEqual({ name: "Luis Díaz", initials: "LD", email: "a@b.com", role: "Superadministrador" });
        expect(displayUser(null).name).toBe("");
    });
});
