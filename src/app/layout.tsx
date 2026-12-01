import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Providers } from "@/components/Providers";

export const metadata: Metadata = {
  title: "Absensi Marching Band",
  description: "Aplikasi absensi Marching Band dengan passkey dan WebAuthn",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body className="bg-[#0A0A0A] text-[#F5F5F5] min-h-screen flex justify-center items-center p-0 m-0">
        <Providers>
          <div className="app-shell w-full max-w-md md:max-w-4xl min-h-screen bg-[#0A0A0A] shadow-2xl flex flex-col border-x border-[#D4AF37]/20 relative transition-all">
            {children}
          </div>
        </Providers>
      </body>
    </html>
  );
}
