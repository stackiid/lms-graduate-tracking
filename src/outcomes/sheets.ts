import { unzipSync, zipSync, strToU8, strFromU8 } from 'fflate'
import Papa from 'papaparse'
import type { Matrix } from './widgets'
export type Sheet = { name: string; rows: Matrix }
const xml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
const relation = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'
const main = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'
const packageNS = 'http://schemas.openxmlformats.org/package/2006/relationships'
const escapeText = (s: string) =>
  Array.from(s)
    .filter((c) => c.charCodeAt(0) >= 32 || '\n\r\t'.includes(c))
    .join('')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
function col(n: number): string {
  return (n >= 26 ? col(Math.floor(n / 26) - 1) : '') + String.fromCharCode(65 + (n % 26))
}
export function workbook(sheets: Sheet[]) {
  const files: Record<string, Uint8Array> = {}
  function put(path: string, body: string) {
    files[path] = strToU8(xml + body)
  }
  put(
    '[Content_Types].xml',
    '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
      sheets
        .map(
          (_, i) =>
            '<Override PartName="/xl/worksheets/sheet' +
            (i + 1) +
            '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'
        )
        .join('') +
      '</Types>'
  )
  put(
    '_rels/.rels',
    '<Relationships xmlns="' +
      packageNS +
      '"><Relationship Id="rId1" Type="' +
      relation +
      '/officeDocument" Target="xl/workbook.xml"/></Relationships>'
  )
  put(
    'xl/workbook.xml',
    '<workbook xmlns="' +
      main +
      '" xmlns:r="' +
      relation +
      '"><sheets>' +
      sheets
        .map(
          (s, i) =>
            '<sheet name="' +
            escapeText(s.name.slice(0, 31)) +
            '" sheetId="' +
            (i + 1) +
            '" r:id="rId' +
            (i + 1) +
            '"/>'
        )
        .join('') +
      '</sheets></workbook>'
  )
  put(
    'xl/_rels/workbook.xml.rels',
    '<Relationships xmlns="' +
      packageNS +
      '">' +
      sheets
        .map(
          (_, i) =>
            '<Relationship Id="rId' +
            (i + 1) +
            '" Type="' +
            relation +
            '/worksheet" Target="worksheets/sheet' +
            (i + 1) +
            '.xml"/>'
        )
        .join('') +
      '</Relationships>'
  )
  sheets.forEach(({ rows }, i) => {
    const widths = rows[0].map((_, j) =>
      Math.max(14, Math.min(82, Math.max(...rows.map((r) => String(r[j] ?? '').length)) + 5))
    )
    const cols = widths
      .map(
        (w, k) => '<col min="' + (k + 1) + '" max="' + (k + 1) + '" width="' + w + '" customWidth="1"/>'
      )
      .join('')
    const cells = rows
      .map(
        (row, y) =>
          '<row r="' +
          (y + 1) +
          '">' +
          row
            .map(
              (v, x) =>
                '<c r="' +
                col(x) +
                (y + 1) +
                '" ' +
                (typeof v === 'number'
                  ? 't="n"><v>' + v + '</v>'
                  : 't="inlineStr"><is><t xml:space="preserve">' + escapeText(v) + '</t></is>') +
                '</c>'
            )
            .join('') +
          '</row>'
      )
      .join('')
    put(
      'xl/worksheets/sheet' + (i + 1) + '.xml',
      '<worksheet xmlns="' +
        main +
        '"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>' +
        cols +
        '</cols><sheetData>' +
        cells +
        '</sheetData><autoFilter ref="A1:' +
        col(widths.length - 1) +
        rows.length +
        '"/></worksheet>'
    )
  })
  return new Blob([new Uint8Array(zipSync(files, { level: 5 }))], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  })
}
function parseXML(file?: Uint8Array) {
  if (!file) throw Error('The worksheet is missing or unreadable.')
  const raw = strFromU8(file)
  if (/<!DOCTYPE|<!ENTITY/i.test(raw)) throw Error('Unsupported workbook content.')
  const doc = new DOMParser().parseFromString(raw, 'application/xml')
  if (doc.querySelector('parsererror')) throw Error('Invalid Excel data.')
  return doc
}
const elements = (doc: Document | Element, name: string) =>
  Array.from(doc.getElementsByTagNameNS('*', name))
const texts = (el: Element) =>
  elements(el, 't')
    .map((t) => t.textContent ?? '')
    .join('')
export async function parseTable(file: File): Promise<string[][]> {
  if (file.size > 3 * 1024 * 1024 || !file.size) throw Error('Choose a nonempty file of 3 MB or less.')
  let rows: string[][] = []
  if (/\.csv$/i.test(file.name)) {
    const parsed = Papa.parse<string[]>(await file.text(), { skipEmptyLines: 'greedy', preview: 502 })
    if (parsed.errors.length) throw Error('CSV error - ' + parsed.errors[0].message)
    rows = parsed.data
  } else if (/\.xlsx$/i.test(file.name)) {
    let total = 0,
      count = 0
    const files = unzipSync(new Uint8Array(await file.arrayBuffer()), {
      filter: (f) => {
        total += Math.max(f.originalSize, f.size)
        if (++count > 250 || total > 16 * 1024 * 1024 || /vbaProject/i.test(f.name))
          throw Error('Unsupported or oversized workbook. Save a smaller, macro-free copy.')
        return (
          /^xl\/(sharedStrings|workbook|worksheets\/sheet\d+)\.xml$/.test(f.name) ||
          f.name === 'xl/_rels/workbook.xml.rels'
        )
      },
    })
    const book = parseXML(files['xl/workbook.xml'])
    const id = elements(book, 'sheet')[0]?.getAttributeNS(relation, 'id')
    const target =
      elements(parseXML(files['xl/_rels/workbook.xml.rels']), 'Relationship')
        .find((r) => r.getAttribute('Id') === id)
        ?.getAttribute('Target') || 'worksheets/sheet1.xml'
    const shared = files['xl/sharedStrings.xml']
      ? elements(parseXML(files['xl/sharedStrings.xml']), 'si').map(texts)
      : []
    const sheet = parseXML(files[target.startsWith('/') ? target.slice(1) : 'xl/' + target])
    if (elements(sheet, 'f').length)
      throw Error('Formulas are unsupported. Paste values into the first sheet before importing.')
    if (
      elements(book, 'workbookPr').some((p) => ['1', 'true'].includes(p.getAttribute('date1904') ?? ''))
    )
      throw Error('Use an Excel workbook with the standard 1900 date system.')
    for (const row of elements(sheet, 'row')) {
      const out: string[] = []
      for (const cell of elements(row, 'c')) {
        const letters = cell.getAttribute('r')?.match(/^[A-Z]+/)?.[0]
        const i = letters
          ? Array.from(letters).reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0) - 1
          : out.length
        if (!Number.isSafeInteger(i) || i >= 50) throw Error('Maximum 50 columns per file.')
        const data = elements(cell, 'v')[0]?.textContent ?? ''
        const t = cell.getAttribute('t')
        out[i] =
          t === 's'
            ? (shared[Number(data)] ?? '')
            : t === 'inlineStr'
              ? texts(cell)
              : t === 'b'
                ? data === '1'
                  ? 'Yes'
                  : 'No'
                : data
      }
      if (out.some((v) => v.trim())) rows.push(Array.from(out, (v) => v ?? ''))
      if (rows.length > 501) break
    }
  } else throw Error('Choose an Excel .xlsx or CSV file.')
  if (rows.length < 2 || rows.length > 501) throw Error('Include one header row and 1 to 500 data rows.')
  if (rows.some((r) => r.length > 50 || r.length > rows[0].length || r.some((v) => v.length > 2000)))
    throw Error('Check for extra columns or very long values. Use up to 50 columns.')
  const headers = rows[0].map((v) => v.trim().toLowerCase())
  if (headers.some((v) => !v) || new Set(headers).size !== headers.length)
    throw Error('Use a distinct, nonempty heading for each column.')
  return rows.map((row) => row.map((v) => v.trim()))
}
