import { useEffect, useMemo, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import MeetingFlipBook from "./MeetingFlipBook";
import ThemeToggle from "./components/ThemeToggle";

const API = import.meta.env.VITE_API_URL || "";


export default function App() {
  const { id } = useParams();
  const navigate = useNavigate();

  const programId = useMemo(() => {
    const n = Number(id);
    return Number.isFinite(n) && n >= 1 ? n : 1;
  }, [id]);

  const [program, setProgram] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // 👇 null = todavía no sé, true = existe, false = no existe
  const [nextExists, setNextExists] = useState(null);

  const goTo = (newId) => {
    const n = Number(newId);
    if (!Number.isFinite(n) || n < 1) return;
    navigate(`/programs/${n}`);
  };

  // Cargar programa actual
  useEffect(() => {
    const controller = new AbortController();

    setLoading(true);
    setProgram(null);
    setError("");

    fetch(`${API}/api/programs/${programId}`, { signal: controller.signal })
      .then((res) => {
        if (res.status === 404) throw new Error(`No existe el programa #${programId}`);
        if (!res.ok) throw new Error("No se pudo cargar la cartelera");
        return res.json();
      })
      .then(setProgram)
      .catch((err) => {
        if (err.name !== "AbortError") setError(err.message);
      })
      .finally(() => setLoading(false));

    return () => controller.abort();
  }, [programId]);

  // Verificar si existe el siguiente
  useEffect(() => {
    const controller = new AbortController();

    // 👇 IMPORTANTE: al cambiar programId, vuelve a "desconocido"
    setNextExists(null);

    // Pregunta solo si existe el siguiente (sin descargar el programa entero). Si el backend
    // todavía no tiene /exists (404), se hace la comprobación de antes con el programa completo.
    const checkFull = () =>
      fetch(`${API}/api/programs/${programId + 1}`, { signal: controller.signal })
        .then((res) => setNextExists(res.ok));

    fetch(`${API}/api/programs/${programId + 1}/exists`, { signal: controller.signal })
      .then(async (res) => {
        if (res.status === 404) return checkFull();
        if (!res.ok) return setNextExists(false);
        const data = await res.json();
        setNextExists(data.exists === true);
      })
      .catch((err) => {
        if (err.name !== "AbortError") setNextExists(false);
      });

    return () => controller.abort();
  }, [programId]);

  if (loading) return <div className="center-screen">Cargando…</div>;
  if (error) return <div className="center-screen error">{error}</div>;
  if (!program) return null;

  return (
    <>
      <MeetingFlipBook
        program={program}
        programId={programId}
        onPrev={() => goTo(programId - 1)}
        onNext={() => goTo(programId + 1)}
        isLast={nextExists === false}
        checkingNext={nextExists === null}
      />
      {/* Botón Flotante para cambiar aspecto visual (Mobile/PC) */}
      <div 
        className="floating-theme-toggle no-print" 
        style={{
          position: "fixed",
          bottom: "20px",
          right: "20px",
          zIndex: 9999,
          boxShadow: "0 4px 12px rgba(0,0,0,0.15)",
          borderRadius: "50%"
        }}
      >
        <ThemeToggle />
      </div>
    </>
  );
}
