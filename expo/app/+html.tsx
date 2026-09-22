// expo/app/+html.tsx
// Plantilla HTML Raíz para Web SPA con Google Fonts oficiales de Stitch MCP
// (Chivo, Source Sans 3, JetBrains Mono) y configuración de contraste andino

import { ScrollViewStyleReset } from 'expo-router/html';
import type { PropsWithChildren } from 'react';

export default function Root({ children }: PropsWithChildren) {
  return (
    <html lang="es">
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta
          name="viewport"
          content="width=device-width, initial-scale=1, shrink-to-fit=no, maximum-scale=1.0, user-scalable=no"
        />
        <title>AGRONEX V2 - Andean Agritech Field OS</title>
        
        {/* Google Fonts oficiales de Stitch MCP */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          href="https://fonts.googleapis.com/css2?family=Chivo:ital,wght@0,400;0,600;0,700;0,800;1,700&family=JetBrains+Mono:ital,wght@0,400;0,500;0,600;0,700;1,400&family=Source+Sans+3:ital,wght@0,400;0,500;0,600;0,700;1,400;1,600&display=swap"
          rel="stylesheet"
        />

        <ScrollViewStyleReset />

        <style
          dangerouslySetInnerHTML={{
            __html: `
              html, body {
                height: 100%;
                background-color: #F7F9F8;
                color: #062011;
                font-family: 'Source Sans 3', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
                margin: 0;
                padding: 0;
                -webkit-tap-highlight-color: transparent;
                caret-color: #005F2F;
              }
              * {
                box-sizing: border-box;
              }
              ::selection {
                background-color: #AFEEBC;
                color: #00210C;
              }
              ::-webkit-scrollbar {
                width: 8px;
                height: 8px;
              }
              ::-webkit-scrollbar-track {
                background: #F0F5F1;
              }
              ::-webkit-scrollbar-thumb {
                background: #BECABD;
                border-radius: 4px;
              }
              ::-webkit-scrollbar-thumb:hover {
                background: #6F7A6F;
              }
              :focus-visible {
                outline: 2px solid #005F2F;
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
