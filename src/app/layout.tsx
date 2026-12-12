import "@fontsource-variable/nunito";
import "./style.css";
import "./home.css";
export const metadata = {
  title: "RETO24 · Hábitos y misiones en familia",
  description:
    "Descubre cómo convertir las rutinas diarias en misiones con metas y premios en familia.",
  icons: { icon: "/reto24.webp" },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
