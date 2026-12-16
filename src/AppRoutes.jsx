import { Routes, Route, Navigate, useLocation, useParams } from "react-router-dom";
import { lazy, Suspense } from "react";
import ProtectedRoute from "./components/ProtectedRoute";

// Cada página se descarga solo cuando se abre: la cartelera pública ya no baja el panel.
// Los estilos siguen cargándose todos al inicio (ver main.jsx), así que nada cambia de aspecto.
const App = lazy(() => import("./App"));
const CurrentProgramRedirect = lazy(() => import("./CurrentProgramRedirect"));
const AdminPage = lazy(() => import("./admin/AdminPage"));
const Login = lazy(() => import("./components/Login"));
const Register = lazy(() => import("./components/Register"));
const ForgotPassword = lazy(() => import("./components/PasswordRecovery").then((m) => ({ default: m.ForgotPassword })));
const ResetPassword = lazy(() => import("./components/PasswordRecovery").then((m) => ({ default: m.ResetPassword })));
const StagingPreview = lazy(() => import("./StagingPreview"));
const CleaningSlide = lazy(() => import("./CleaningSlide"));
const PrintSchedule = lazy(() => import("./components/PrintSchedule"));
const PrintGroups = lazy(() => import("./components/PrintGroups"));
const PreachingReportsPage = lazy(() => import("./admin/PreachingReportsPage"));
const GroupReportPage = lazy(() => import("./GroupReportPage"));
const PioneerProgressPage = lazy(() => import("./admin/PioneerProgressPage"));
const adminPage = (name) => lazy(() => import("./admin/AdminPages").then((m) => ({ default: m[name] })));
const AdminHome = adminPage("AdminHome");
const AdminNotFound = adminPage("AdminNotFound");
const EditProgramPage = adminPage("EditProgramPage");
const NewProgramPage = adminPage("NewProgramPage");
const PublishedProgramsPage = adminPage("PublishedProgramsPage");
const RequirePermission = adminPage("RequirePermission");
const StagingProgramsPage = adminPage("StagingProgramsPage");
const UserManagement = lazy(() => import("./admin/UserManagement"));
const StudentList = lazy(() => import("./admin/StudentList"));
const GroupBoard = lazy(() => import("./admin/GroupBoard"));
const ScheduleGenerator = lazy(() => import("./admin/ScheduleGenerator"));
const CleaningManager = lazy(() => import("./admin/CleaningManager"));
const AssignmentManager = lazy(() => import("./admin/AssignmentManager"));
const WeekendSchedule = lazy(() => import("./admin/WeekendSchedule"));
const SoundSchedule = lazy(() => import("./admin/SoundSchedule"));
const TalksPage = lazy(() => import("./admin/TalksPage"));

const pageFallback = <div className="center-screen">Cargando…</div>;

// Rutas anteriores del módulo de informes: llevan a las nuevas conservando ?mes=
function LegacyReportsRedirect() {
  const { search } = useLocation();
  return <Navigate to={`/admin/informes${search}`} replace />;
}

function LegacyPioneersRedirect() {
  const { tipo } = useParams();
  const { search } = useLocation();
  return <Navigate to={`/admin/informes/precursores/${tipo}${search}`} replace />;
}

// Página del panel que exige un módulo
const guard = (perm, element) => <RequirePermission perm={perm}>{element}</RequirePermission>;

export default function AppRoutes() {
  return (
    <Suspense fallback={pageFallback}>
    <Routes>
      <Route path="/" element={<CurrentProgramRedirect />} />
      <Route path="/programs/:id" element={<App />} />
      <Route path="/staging/:id" element={<StagingPreview />} />
      <Route path="/aseo" element={<CleaningSlide />} />
      <Route path="/imprimir" element={<PrintSchedule />} />
      <Route path="/imprimir-grupos" element={
        <ProtectedRoute permission="groups">
          <PrintGroups />
        </ProtectedRoute>
      } />

      {/* Acceso */}
      <Route path="/login" element={<Login />} />
      <Route path="/registro" element={<Register />} />
      <Route path="/recuperar" element={<ForgotPassword />} />
      <Route path="/restablecer" element={<ResetPassword />} />

      {/* Panel de administración: una ruta por página, cada una con su módulo */}
      <Route
        path="/admin"
        element={
          <ProtectedRoute>
            <AdminPage />
          </ProtectedRoute>
        }
      >
        <Route index element={<AdminHome />} />
        <Route path="programas" element={guard("programs", <PublishedProgramsPage />)} />
        <Route path="programas/temporales" element={guard("programs", <StagingProgramsPage />)} />
        <Route path="programas/nuevo" element={guard("programs", <NewProgramPage />)} />
        <Route path="programas/:id/editar" element={guard("programs", <EditProgramPage source="published" />)} />
        <Route path="programas/temporales/:id/editar" element={guard("programs", <EditProgramPage source="staging" />)} />
        <Route path="usuarios" element={guard("users", <UserManagement />)} />
        <Route path="estudiantes" element={guard("students", <div className="tab-content fade-in"><StudentList /></div>)} />
        <Route path="grupos" element={guard("groups", <GroupBoard />)} />
        <Route path="programacion" element={guard("assignments", <ScheduleGenerator />)} />
        <Route path="aseo" element={guard("assignments", <CleaningManager />)} />
        <Route path="microfonos" element={guard("assignments", <AssignmentManager type="micro" title="Micrófonos" icon="mic" />)} />
        <Route path="acomodadores" element={guard("assignments", <AssignmentManager type="attendant" title="Acomodadores" icon="door" />)} />
        <Route path="fin-de-semana" element={guard("weekend", <WeekendSchedule />)} />
        <Route path="sonido" element={guard("sound", <SoundSchedule />)} />
        <Route path="conferencias" element={guard("talks", <TalksPage />)} />
        <Route path="informes" element={guard("reports", <PreachingReportsPage />)} />
        <Route path="informes/precursores/:tipo" element={guard("reports", <PioneerProgressPage />)} />
        <Route path="*" element={<AdminNotFound />} />
      </Route>

      {/* Direcciones anteriores del módulo de informes */}
      <Route path="/informes" element={<LegacyReportsRedirect />} />
      <Route path="/informes/precursores/:tipo" element={<LegacyPioneersRedirect />} />

      {/* Link secreto de cada grupo: sin login */}
      <Route path="/informe-grupo/:token" element={<GroupReportPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
    </Suspense>
  );
}
