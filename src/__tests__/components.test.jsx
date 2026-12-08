import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { AuthContext } from "../context/AuthContext";
import ProtectedRoute from "../components/ProtectedRoute";

afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    vi.resetModules();
    delete window.html2pdf;
    document.head.querySelectorAll("script").forEach((s) => s.remove());
});

// ── Ruta protegida ───────────────────────────────────────────────────────────

function renderProtected(auth, permission) {
    return render(
        <AuthContext.Provider value={auth}>
            <MemoryRouter initialEntries={["/admin/estudiantes"]}>
                <Routes>
                    <Route path="/login" element={<div>Pantalla de login</div>} />
                    <Route path="/admin" element={<div>Inicio del panel</div>} />
                    <Route path="/admin/estudiantes" element={
                        <ProtectedRoute permission={permission}><div>Contenido protegido</div></ProtectedRoute>
                    } />
                </Routes>
            </MemoryRouter>
        </AuthContext.Provider>,
    );
}

describe("ProtectedRoute", () => {
    it("sin sesión lleva al login", () => {
        renderProtected({ token: null, isLoading: false, hasPermission: () => false });
        expect(screen.getByText("Pantalla de login")).toBeTruthy();
    });

    it("mientras carga muestra el aviso", () => {
        renderProtected({ token: "t", isLoading: true, hasPermission: () => true });
        expect(screen.getByText("Cargando acceso...")).toBeTruthy();
    });

    it("sin el permiso vuelve al inicio del panel", () => {
        renderProtected({ token: "t", isLoading: false, hasPermission: () => false }, "students");
        expect(screen.getByText("Inicio del panel")).toBeTruthy();
    });

    it("con el permiso muestra el contenido", () => {
        renderProtected({ token: "t", isLoading: false, hasPermission: (p) => p === "students" }, "students");
        expect(screen.getByText("Contenido protegido")).toBeTruthy();
    });
});

// ── Carga diferida de html2pdf ───────────────────────────────────────────────

describe("html2pdfLoader", () => {
    it("inserta el script una sola vez y genera el PDF", async () => {
        const { loadHtml2pdf, savePdf } = await import("../components/html2pdfLoader");
        const first = loadHtml2pdf();
        const second = loadHtml2pdf();
        const scripts = document.head.querySelectorAll("script");
        expect(scripts).toHaveLength(1);
        expect(scripts[0].src).toContain("html2pdf.js/0.10.1/html2pdf.bundle.min.js");

        const save = vi.fn().mockResolvedValue();
        const chain = { from: vi.fn(() => chain), set: vi.fn(() => chain), save };
        window.html2pdf = vi.fn(() => chain);
        scripts[0].onload();
        await expect(first).resolves.toBe(window.html2pdf);
        await expect(second).resolves.toBe(window.html2pdf);

        const el = document.createElement("div");
        expect(await savePdf(el, { filename: "x.pdf" })).toBe(true);
        expect(chain.from).toHaveBeenCalledWith(el);
        expect(chain.set).toHaveBeenCalledWith({ filename: "x.pdf" });
        expect(save).toHaveBeenCalled();
        expect(await savePdf(null, {})).toBe(false);
    });

    it("si falla la red avisa y permite reintentar", async () => {
        const { loadHtml2pdf, savePdf } = await import("../components/html2pdfLoader");
        const alertSpy = vi.fn();
        vi.stubGlobal("alert", alertSpy);
        const pending = savePdf(document.createElement("div"), {});
        document.head.querySelector("script").onerror();
        expect(await pending).toBe(false);
        expect(alertSpy).toHaveBeenCalledWith("No se pudo cargar el generador de PDF.");
        expect(document.head.querySelectorAll("script")).toHaveLength(0);
        loadHtml2pdf();
        expect(document.head.querySelectorAll("script")).toHaveLength(1);
    });
});

// ── Cartelera pública: comprobación del programa siguiente ───────────────────

vi.mock("../MeetingFlipBook", () => ({
    default: (props) => (
        <div data-testid="flipbook" data-last={String(props.isLast)} data-checking={String(props.checkingNext)}>
            {props.program.title}
        </div>
    ),
}));
vi.mock("../components/ThemeToggle", () => ({ default: () => null }));

function jsonResponse(status, body) {
    return Promise.resolve({ status, ok: status >= 200 && status < 300, json: () => Promise.resolve(body) });
}

async function renderApp(routes) {
    const fetchMock = vi.fn((url) => {
        const path = url.replace(/^.*\/api/, "/api");
        const handler = routes[path];
        return handler ? handler() : jsonResponse(404, { detail: "Not Found" });
    });
    vi.stubGlobal("fetch", fetchMock);
    const { default: App } = await import("../App");
    render(
        <MemoryRouter initialEntries={["/programs/1"]}>
            <Routes><Route path="/programs/:id" element={<App />} /></Routes>
        </MemoryRouter>,
    );
    return fetchMock;
}

describe("App (cartelera)", () => {
    it("usa /exists y no descarga el programa siguiente", async () => {
        const fetchMock = await renderApp({
            "/api/programs/1": () => jsonResponse(200, { title: "Semana 1" }),
            "/api/programs/2/exists": () => jsonResponse(200, { exists: true }),
        });
        await waitFor(() => expect(screen.getByTestId("flipbook").dataset.checking).toBe("false"));
        expect(screen.getByTestId("flipbook").dataset.last).toBe("false");
        expect(screen.getByText("Semana 1")).toBeTruthy();
        expect(fetchMock.mock.calls.map((c) => c[0])).not.toContain("/api/programs/2");
    });

    it("marca el último programa", async () => {
        await renderApp({
            "/api/programs/1": () => jsonResponse(200, { title: "Semana 1" }),
            "/api/programs/2/exists": () => jsonResponse(200, { exists: false }),
        });
        await waitFor(() => expect(screen.getByTestId("flipbook").dataset.last).toBe("true"));
    });

    it("si el backend no tiene /exists, comprueba con el programa completo", async () => {
        const fetchMock = await renderApp({
            "/api/programs/1": () => jsonResponse(200, { title: "Semana 1" }),
            "/api/programs/2": () => jsonResponse(200, { title: "Semana 2" }),
        });
        await waitFor(() => expect(screen.getByTestId("flipbook").dataset.checking).toBe("false"));
        expect(screen.getByTestId("flipbook").dataset.last).toBe("false");
        expect(fetchMock.mock.calls.map((c) => c[0])).toContain("/api/programs/2");
    });

    it("muestra el error si el programa no existe", async () => {
        await renderApp({});
        await waitFor(() => expect(screen.getByText("No existe el programa #1")).toBeTruthy());
    });
});
