import { button, element } from './exhibit.js';
import { buildFavoritesReport } from './favorites-report-model.js';

async function loadPdfAssets() {
  const [{ createFavoritesPdf }, response, boldResponse] = await Promise.all([
    import('./favorites-report-pdf.js'),
    fetch(new URL(import.meta.env.BASE_URL + 'fonts/NanumGothic-Regular.ttf', document.baseURI)),
    fetch(new URL(import.meta.env.BASE_URL + 'fonts/NanumGothic-Bold.ttf', document.baseURI)),
  ]);
  if (!response.ok || !boldResponse.ok) throw Error('Font unavailable');
  return { createPdf: createFavoritesPdf, fontBytes: await response.arrayBuffer(), boldFontBytes: await boldResponse.arrayBuffer() };
}

function savePdf(bytes, filename) {
  const url = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }));
  const anchor = element('a', '', { href: url, download: filename });
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

export function createReportDownload({ favorites, readFloors, getType, loadAssets = loadPdfAssets, save = savePdf }) {
  const root = element('div', '', { className: 'report-download' });
  const status = element('span', '', { className: 'report-download-status' });
  status.setAttribute('role', 'status');
  const download = button('보고서 내려받기', async () => {
    const selected = favorites.list();
    const type = getType();
    if (!selected.length) { status.textContent = '2~5층에서 부스를 찜하면 요약 보고서를 받을 수 있어요.'; return; }
    download.disabled = true;
    download.setAttribute('aria-busy', 'true');
    status.textContent = '찜한 부스의 PDF를 만드는 중…';
    try {
      const [floors, { createPdf, fontBytes, boldFontBytes }] = await Promise.all([readFloors(), loadAssets()]);
      const report = buildFavoritesReport(selected, floors, type);
      if (report.missing) throw Error('Some booth content is unavailable');
      const bytes = await createPdf(report, fontBytes, boldFontBytes);
      save(bytes, report.filename);
      status.textContent = `찜한 부스 ${report.entries.length}곳의 PDF 다운로드를 시작했어요.`;
    } catch {
      status.textContent = '보고서를 만들지 못했어요. 연결 상태를 확인하고 다시 눌러 주세요.';
    } finally {
      download.disabled = false;
      download.removeAttribute('aria-busy');
    }
  }, { className: 'report-download-button' });
  root.append(download, status);
  return root;
}
