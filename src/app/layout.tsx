import type { Metadata } from "next";
import "./globals.css";
import { Toaster } from "sonner";

export const metadata: Metadata = {
  title: "Inkwell — Your Personal Notes",
  description: "A beautiful, AI-powered notes app with MCP integration",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        {children}
        <Toaster
          position="bottom-right"
          toastOptions={{
            style: {
              background: "#fefcf8",
              color: "#2a1c11",
              border: "1px solid #dcc9a8",
              fontFamily: "'Lora', serif",
            },
          }}
        />
      </body>
    </html>
  );
}
