import type { ReactNode } from "react";

export const metadata = {
  title: "Plataforma SIFEN",
  description: "Facturación electrónica para Paraguay",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
