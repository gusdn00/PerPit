import axiosInstance from '../../axiosInstance';

const A4_W = 595.28;
const A4_H = 841.89;

/* Renders the MusicXML off-screen at A4 so OSMD does the page breaking at
 * system boundaries, then captures each page. Heavy libraries are imported
 * lazily — they are only needed when someone actually asks for a PDF. */
export default async function exportPdf(sheet) {
  const holder = document.createElement('div');
  holder.style.cssText =
    'position:fixed;top:0;left:-9999px;width:900px;background:white;pointer-events:none;';
  document.body.appendChild(holder);

  try {
    const res = await axiosInstance.get(`/create_sheets/mysheets/${sheet.sid}/view`, {
      responseType: 'text',
    });

    const { OpenSheetMusicDisplay } = await import('opensheetmusicdisplay');
    const { jsPDF } = await import('jspdf');
    const { default: html2canvas } = await import('html2canvas');

    const osmd = new OpenSheetMusicDisplay(holder, {
      autoResize: false,
      backend: 'svg',
      pageFormat: 'A4_P',
      pageBackgroundColor: '#FFFFFF',
    });
    await osmd.load(res.data);
    osmd.render();
    await new Promise((r) => { setTimeout(r, 800); });

    const svgs = Array.from(holder.querySelectorAll(':scope > svg'));
    const pages = svgs.length > 0 ? svgs : Array.from(holder.children);
    if (pages.length === 0) throw new Error('렌더링된 페이지를 찾을 수 없습니다.');

    const pdf = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
    for (const [i, page] of pages.entries()) {
      if (i > 0) pdf.addPage();
      const canvas = await html2canvas(page, {
        scale: 2, backgroundColor: '#ffffff', useCORS: true, logging: false,
      });
      pdf.addImage(canvas.toDataURL('image/jpeg', 0.95), 'JPEG', 0, 0, A4_W, A4_H);
    }
    pdf.save(`${sheet.name || 'sheet'}.pdf`);
  } finally {
    holder.remove();
  }
}
