// packages/contracts/src/xlsx.ts
// Escritor XLSX minimalista en TypeScript puro (sin dependencias externas).
// Genera archivos .xlsx válidos (ZIP con entradas sin compresión 'stored')
// compatibles con Microsoft Excel, LibreOffice y Google Sheets.
// Diseñado para ejecutarse simétricamente en Bun (VPS) y Cloudflare Workers (Edge).

export interface XlsxSheet {
  name: string;
  rows: Array<Array<string | number | null | undefined>>;
}

// -------------------------------------------------------------
// CRC32 (estándar ZIP/PNG)
// -------------------------------------------------------------
const CRC32_TABLE: Uint32Array = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(data: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < data.length; i++) {
    crc = CRC32_TABLE[(crc ^ data[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function columnLetter(index: number): string {
  let col = '';
  let n = index + 1;
  while (n > 0) {
    const rem = (n - 1) % 26;
    col = String.fromCharCode(65 + rem) + col;
    n = Math.floor((n - 1) / 26);
  }
  return col;
}

function sanitizeSheetName(name: string): string {
  const cleaned = name.replace(/[\\/?*\[\]:]/g, ' ').trim();
  return (cleaned || 'Hoja').slice(0, 31);
}

function buildSheetXml(sheet: XlsxSheet): string {
  const rowsXml: string[] = [];
  sheet.rows.forEach((row, rowIndex) => {
    const cells: string[] = [];
    row.forEach((cell, colIndex) => {
      if (cell === null || cell === undefined || cell === '') return;
      const ref = `${columnLetter(colIndex)}${rowIndex + 1}`;
      if (typeof cell === 'number' && Number.isFinite(cell)) {
        cells.push(`<c r="${ref}"><v>${cell}</v></c>`);
      } else {
        cells.push(
          `<c r="${ref}" t="inlineStr"><is><t xml:space="preserve">${escapeXml(
            String(cell)
          )}</t></is></c>`
        );
      }
    });
    rowsXml.push(`<row r="${rowIndex + 1}">${cells.join('')}</row>`);
  });

  return (
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">` +
    `<sheetData>${rowsXml.join('')}</sheetData>` +
    `</worksheet>`
  );
}

function buildWorkbookXml(sheets: XlsxSheet[]): string {
  const sheetsXml = sheets
    .map(
      (s, i) =>
        `<sheet name="${escapeXml(sanitizeSheetName(s.name))}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`
    )
    .join('');
  return (
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" ` +
    `xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">` +
    `<sheets>${sheetsXml}</sheets></workbook>`
  );
}

function buildWorkbookRelsXml(sheets: XlsxSheet[]): string {
  const rels = sheets
    .map(
      (_s, i) =>
        `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`
    )
    .join('');
  return (
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${rels}</Relationships>`
  );
}

function buildContentTypesXml(sheets: XlsxSheet[]): string {
  const sheetOverrides = sheets
    .map(
      (_s, i) =>
        `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`
    )
    .join('');
  return (
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">` +
    `<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>` +
    `<Default Extension="xml" ContentType="application/xml"/>` +
    `<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>` +
    sheetOverrides +
    `</Types>`
  );
}

const ROOT_RELS_XML =
  `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
  `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
  `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>` +
  `</Relationships>`;

// -------------------------------------------------------------
// Ensamblador ZIP (entradas 'stored', sin compresión)
// -------------------------------------------------------------
interface ZipEntry {
  name: string;
  data: Uint8Array;
}

function encodeUtf8(text: string): Uint8Array {
  return new TextEncoder().encode(text);
}

function buildZip(entries: ZipEntry[]): Uint8Array {
  const encoder = encodeUtf8;
  const chunks: Uint8Array[] = [];
  const centralRecords: Uint8Array[] = [];
  let offset = 0;

  const writeU16 = (v: number) => new Uint8Array([v & 0xff, (v >>> 8) & 0xff]);
  const writeU32 = (v: number) =>
    new Uint8Array([v & 0xff, (v >>> 8) & 0xff, (v >>> 16) & 0xff, (v >>> 24) & 0xff]);

  const concat = (parts: Uint8Array[]): Uint8Array => {
    const total = parts.reduce((acc, p) => acc + p.length, 0);
    const out = new Uint8Array(total);
    let pos = 0;
    for (const p of parts) {
      out.set(p, pos);
      pos += p.length;
    }
    return out;
  };

  // Fecha DOS fija (2024-01-01 00:00:00) para reproducibilidad
  const dosTime = 0;
  const dosDate = ((2024 - 1980) << 9) | (1 << 5) | 1;

  for (const entry of entries) {
    const nameBytes = encoder(entry.name);
    const crc = crc32(entry.data);

    const localHeader = concat([
      writeU32(0x04034b50),
      writeU16(20), // version needed
      writeU16(0), // flags
      writeU16(0), // compression: stored
      writeU16(dosTime),
      writeU16(dosDate),
      writeU32(crc),
      writeU32(entry.data.length),
      writeU32(entry.data.length),
      writeU16(nameBytes.length),
      writeU16(0), // extra length
      nameBytes,
    ]);

    const centralRecord = concat([
      writeU32(0x02014b50),
      writeU16(20), // version made by
      writeU16(20), // version needed
      writeU16(0),
      writeU16(0),
      writeU16(dosTime),
      writeU16(dosDate),
      writeU32(crc),
      writeU32(entry.data.length),
      writeU32(entry.data.length),
      writeU16(nameBytes.length),
      writeU16(0), // extra
      writeU16(0), // comment
      writeU16(0), // disk number
      writeU16(0), // internal attrs
      writeU32(0), // external attrs
      writeU32(offset),
      nameBytes,
    ]);

    chunks.push(localHeader, entry.data);
    centralRecords.push(centralRecord);
    offset += localHeader.length + entry.data.length;
  }

  const centralDirectory = concat(centralRecords);
  const endRecord = concat([
    writeU32(0x06054b50),
    writeU16(0),
    writeU16(0),
    writeU16(entries.length),
    writeU16(entries.length),
    writeU32(centralDirectory.length),
    writeU32(offset),
    writeU16(0),
  ]);

  return concat([...chunks, centralDirectory, endRecord]);
}

/**
 * Construye un archivo .xlsx válido a partir de hojas con filas de texto/números.
 * La primera fila de cada hoja se interpreta como cabecera.
 */
export function buildXlsxFile(sheets: XlsxSheet[]): Uint8Array {
  if (!sheets || sheets.length === 0) {
    throw new Error('Se requiere al menos una hoja para generar el archivo Excel');
  }

  const entries: ZipEntry[] = [
    { name: '[Content_Types].xml', data: encodeUtf8(buildContentTypesXml(sheets)) },
    { name: '_rels/.rels', data: encodeUtf8(ROOT_RELS_XML) },
    { name: 'xl/workbook.xml', data: encodeUtf8(buildWorkbookXml(sheets)) },
    { name: 'xl/_rels/workbook.xml.rels', data: encodeUtf8(buildWorkbookRelsXml(sheets)) },
  ];

  sheets.forEach((sheet, i) => {
    entries.push({
      name: `xl/worksheets/sheet${i + 1}.xml`,
      data: encodeUtf8(buildSheetXml(sheet)),
    });
  });

  return buildZip(entries);
}
