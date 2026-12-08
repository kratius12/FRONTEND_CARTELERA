import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
// Todos los estilos se cargan al inicio, en el mismo orden de siempre, aunque las
// páginas se descarguen por separado: así ninguna pantalla cambia de aspecto.
import "./MeetingFlipBook.css";
import "./admin/AdminGlass.css";
import "./admin/AdminPage.css";
import "./components/Login.css";
import "./CleaningSlide.css";
import "./components/PrintSchedule.css";
import "./components/WeekendSheet.css";
import "./components/SoundSheet.css";
import "./components/TalksSheet.css";
import "./components/PrintGroups.css";
import "./admin/PreachingReports.css";
import "./admin/PioneerProgress.css";
import AppRoutes from "./AppRoutes.jsx";
import { AuthProvider } from "./context/AuthContext.jsx";
import { ThemeProvider } from "./context/ThemeContext.jsx";
import "./index.css";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter>
      <ThemeProvider>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </ThemeProvider>
    </BrowserRouter>
  </React.StrictMode>
);
