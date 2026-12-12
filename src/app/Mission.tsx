"use client";
import { useState } from "react";
const tasks = [
  ["🛏️", "Tender mi cama"],
  ["🧸", "Guardar mis juguetes"],
  ["📚", "Ordenar mi escritorio"],
];
export default function Mission() {
  const [done, set] = useState([true, true, false]);
  const count = done.filter(Boolean).length;
  return (
    <div className="sample" id="demo">
      <div className="player">
        <div className="avatar" />
        <div>
          ¡Hola, Mateo!<small>Nivel 4</small>
        </div>
        <span aria-live="polite">⭐ {300 + count * 10} XP</span>
      </div>
      <div className="list">
        <div className="kicker">
          MISIÓN DE HOY <span>{count} de 3</span>
        </div>
        <h2>Mi habitación en orden</h2>
        <div className="meter">
          <div style={{ width: (count / 3) * 100 + "%" }} />
        </div>
        {tasks.map(([icon, title], i) => (
          <button
            type="button"
            key={title}
            aria-pressed={done[i]}
            onClick={() => set(done.map((v, j) => (i === j ? !v : v)))}
          >
            <span>{icon}</span>
            {title}
            <i>{done[i] ? "✓" : ""}</i>
          </button>
        ))}
        <div className="prize" aria-live="polite">
          <span>🍿</span>
          <div>
            <small>
              {count === 3 ? "¡Premio desbloqueado!" : "Tu recompensa"}
            </small>
            Cine en familia
          </div>
          {count === 3 ? "🎉" : "🔒"}
        </div>
      </div>
      <p>
        {count === 3
          ? "¡Lo lograste! Toca una tarea para repetir."
          : "Demo · Toca una tarea para probar"}
      </p>
    </div>
  );
}
