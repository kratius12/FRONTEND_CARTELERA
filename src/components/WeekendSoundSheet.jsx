// src/components/WeekendSoundSheet.jsx
// Hoja impresa que junta Fin de semana (presidente y lector) y Sonido en la misma página.
// Usa las mismas hojas que /imprimir ya tiene para cada una.
import { forwardRef } from "react";
import "./WeekendSoundSheet.css";
import WeekendSheet from "./WeekendSheet";
import SoundSheet from "./SoundSheet";

const WeekendSoundSheet = forwardRef(function WeekendSoundSheet({ id, weekendRows, soundRows }, ref) {
    return (
        <div className="ws-combo" id={id} ref={ref}>
            <WeekendSheet rows={weekendRows} />
            <SoundSheet rows={soundRows} />
        </div>
    );
});

export default WeekendSoundSheet;
