// expo/app/+html.tsx
// Plantilla HTML Raíz para Web SPA con Google Fonts oficiales de OpenDesign / Stitch MCP
// (Inter, Space Grotesk, Chivo, Source Sans 3, JetBrains Mono)

import { ScrollViewStyleReset } from 'expo-router/html';
import type { PropsWithChildren } from 'react';

export default function Root({ children }: PropsWithChildren) {
  return (
    <html lang="es-PE">
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta
          name="viewport"
          content="width=device-width, initial-scale=1, shrink-to-fit=no, maximum-scale=1.0, user-scalable=no"
        />
        <title>AGRONEX · Cuaderno de campo y trazabilidad de palto Hass</title>

        {/* Favicon Oficial e Isotipo Vectorial Sin Fondo (Stitch MCP) */}
        <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
        <link rel="alternate icon" type="image/png" href="/favicon.png" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <meta name="theme-color" content="#0E4D28" />

        {/* Google Fonts oficiales */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          href="https://fonts.googleapis.com/css2?family=Chivo:wght@600;700;800;900&family=Source+Sans+3:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600;700&family=Outfit:wght@500;600;700;800&display=swap"
          rel="stylesheet"
        />

        <ScrollViewStyleReset />

        <style
          dangerouslySetInnerHTML={{
            __html: `
              html, body {
                height: 100%;
                background-color: #F6F7F5;
                color: #16201A;
                font-family: 'Source Sans 3', -apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif;
                margin: 0;
                padding: 0;
                -webkit-tap-highlight-color: transparent;
                caret-color: #1F6B43;
              }
              * {
                box-sizing: border-box;
              }
              ::selection {
                background-color: #E6F1EA;
                color: #0C3B24;
              }
              ::-webkit-scrollbar {
                width: 6px;
                height: 6px;
              }
              ::-webkit-scrollbar-track {
                background: #F1F3F0;
              }
              ::-webkit-scrollbar-thumb {
                background: #CFD6D0;
                border-radius: 4px;
              }
              ::-webkit-scrollbar-thumb:hover {
                background: #8A948C;
              }
              :focus-visible {
                outline: 2px solid #1F6B43;
                outline-offset: 2px;
              }
              input, button, textarea, select {
                font-family: inherit;
              }
            `,
          }}
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
