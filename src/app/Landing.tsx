import { Brand } from "@/components/Brand";
import { currentAdult } from "@/modules/families/access";
import Pricing from "./Pricing";
import Mission from "./Mission";
import Link from "next/link";
export default async function Landing() {
  const user = await currentAdult();
  const cta = (
    <Link className="action" href={user ? "/familia" : "/?registro=1"}>
      {user ? "Ir a mi familia" : "Crear mi cuenta"} <span>→</span>
    </Link>
  );
  return (
    <div className="site">
      <div className="top">
        <Brand />
        <nav>
          <a href="#como">Cómo funciona</a>
          <a href="#demo">Probar demo</a>
          <a href="#planes">Planes</a>
          <a href="#preguntas">Preguntas frecuentes</a>
        </nav>
        <div>
          {!user ? (
            <Link href="/?acceso=1">Iniciar sesión</Link>
          ) : user.isAdmin ? (
            <Link href="/admin">Administración</Link>
          ) : null}
          {cta}
        </div>
      </div>
      <div className="sky">
        <div className="hero">
          <div className="copy">
            <div className="tag">
              ★ &nbsp; PARA FAMILIAS CON HIJOS DE 6 A 17 AÑOS
            </div>
            <h1>
              Menos repetir.
              <br />
              Más <em>hábitos.</em>
            </h1>
            <p>
              Convierte las tareas de cada día en misiones. Define metas con tus
              hijos, celebra sus avances y elijan juntos el próximo premio.
            </p>
            <div className="buttons">
              <a className="action" href="#planes">
                Ver planes →
              </a>
              <a href="#demo">▶ &nbsp; Probar la demo</a>
            </div>
          </div>
          <div className="stage">
            <Mission />
          </div>
        </div>
      </div>
      <div className="steps" id="como">
        <div className="tag">CÓMO FUNCIONA</div>
        <h2>De la rutina al premio en tres pasos</h2>
        <div>
          {[
            [
              "🎯",
              "Elijan una meta",
              "Empiecen con algo concreto, como preparar la mochila antes de dormir.",
            ],
            [
              "🌟",
              "Marquen cada avance",
              "Tu hijo marca lo que terminó. Tú lo revisas y reconoces su esfuerzo con puntos.",
            ],
            [
              "🎁",
              "Celebren en familia",
              "Acuerden un premio que le ilusione, como elegir la película del viernes.",
            ],
          ].map(([icon, title, text], i) => (
            <article key={title}>
              <span>{icon}</span>
              <h3>
                {i + 1}. {title}
              </h3>
              <p>{text}</p>
            </article>
          ))}
        </div>
      </div>
      <Pricing signed={!!user} />
      <div className="faq" id="preguntas">
        <h2>Preguntas frecuentes</h2>
        {[
          [
            "¿Quién decide las recompensas?",
            "Ustedes. Pueden elegir algo tan sencillo como cocinar juntos o salir al parque.",
          ],
          [
            "¿La demo guarda los puntos?",
            "La misión de Mateo es un ejemplo interactivo. Los cambios se reinician al recargar y no afectan a tu familia.",
          ],
          [
            "¿Qué incluye el registro?",
            "Puedes crear tu cuenta familiar y consultar tu plan. El panel infantil y los canjes siguen en desarrollo. Registrarte no genera ningún cobro.",
          ],
          [
            "¿Cómo se activa un plan?",
            "Elige un periodo y completa el pago. El plan se activa cuando se confirma el pago. Tú decides cuándo renovar.",
          ],
        ].map(([q, a]) => (
          <details key={q}>
            <summary>{q}</summary>
            <p>{a}</p>
          </details>
        ))}
      </div>
      <footer>
        <h2>El primer hábito empieza en casa.</h2>
        {cta}
      </footer>
    </div>
  );
}
