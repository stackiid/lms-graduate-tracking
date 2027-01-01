import { jsPDF } from 'jspdf'
import { autoTable } from 'jspdf-autotable'
import type { Sheet } from './sheets'
export function reportPDF(title: string, sheets: Sheet[]) {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4', compress: true })
  let y = 62
  const h = doc.internal.pageSize.height,
    w = doc.internal.pageSize.width
  sheets.forEach((sheet) => {
    if (y > h - 125) {
      doc.addPage()
      y = 62
    }
    doc.setTextColor(19, 38, 77).setFontSize(14).setFont('helvetica', 'bold').text(sheet.name, 32, y)
    autoTable(doc, {
      head: [sheet.rows[0].map(String)],
      body: sheet.rows.slice(1).map((r) => r.map(String)),
      startY: y + 10,
      margin: { left: 32, right: 32, top: 54, bottom: 42 },
      headStyles: { fillColor: [29, 78, 190] },
      styles: { cellPadding: 6, fontSize: 9, overflow: 'linebreak' },
      alternateRowStyles: { fillColor: [241, 246, 252] },
      rowPageBreak: 'avoid',
      didDrawPage: (d) => {
        y = (d.cursor?.y ?? h) + 32
      },
    })
  })
  for (let n = 1; n <= doc.getNumberOfPages(); n++) {
    doc.setPage(n)
    doc
      .setFont('helvetica', 'bold')
      .setFontSize(11)
      .setTextColor(25, 63, 146)
      .text('LMS   /   ' + title.slice(0, 115), 32, 28)
    doc
      .setFont('helvetica', 'normal')
      .setFontSize(9)
      .setTextColor(76, 94, 120)
      .text('Graduate outcomes   |   Local demonstration data', 32, h - 22)
    doc.text(n + ' / ' + doc.getNumberOfPages(), w - 32, h - 22, { align: 'right' })
  }
  return doc.output('blob')
}
