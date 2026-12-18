import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "NovaSkill — свой отдел продаж",
  description: "Интерактивный отчёт о входящем потоке, скорости ответа и численности собственного отдела продаж NovaSkill.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ru">
      <body>{children}</body>
    </html>
  );
}
