import { useEffect, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import {
  ChevronLeft,
  ChevronRight,
  FileText,
  Maximize2,
  Minimize2,
  Search,
  Upload,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { api, extractApiError } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { PageHeader } from '../../components/layout/PageHeader';
import { Button } from '../../components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { EmptyState } from '../../components/feedback/States';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

interface ExtractedPdfData {
  filename: string;
  page_count: number;
  metadata: {
    title?: string;
    author?: string | null;
    subject?: string | null;
    creator?: string | null;
  };
  text: string;
  pages: { page: number; text: string }[];
}

export function PdfWorkspacePage() {
  const { showToast } = useToast();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const [pdfDoc, setPdfDoc] = useState<pdfjsLib.PDFDocumentProxy | null>(null);
  const [pageNum, setPageNum] = useState(1);
  const [numPages, setNumPages] = useState(0);
  const [scale, setScale] = useState(1.2);
  const [fullscreen, setFullscreen] = useState(false);

  const [uploading, setUploading] = useState(false);
  const [extracted, setExtracted] = useState<ExtractedPdfData | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.name.toLowerCase().endsWith('.pdf') || (file.type && file.type !== 'application/pdf')) {
      showToast('Please select a valid .pdf file', 'error');
      return;
    }
    if (file.size > 20 * 1024 * 1024) {
      showToast('PDF exceeds 20 MB limit', 'error');
      return;
    }

    setUploading(true);
    try {
      const arrayBuffer = await file.arrayBuffer();
      const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(arrayBuffer) });
      const doc = await loadingTask.promise;
      setPdfDoc(doc);
      setNumPages(doc.numPages);
      setPageNum(1);

      const formData = new FormData();
      formData.append('file', file);
      const res = await api.post<ExtractedPdfData>('/pdf/extract', formData);
      setExtracted(res.data);
      showToast(`Loaded "${file.name}" (${doc.numPages} pages)`, 'success');
    } catch (err) {
      showToast(extractApiError(err, 'Unable to process PDF'), 'error');
    } finally {
      setUploading(false);
    }
  };

  useEffect(() => {
    if (!pdfDoc || !canvasRef.current) return;
    let cancelled = false;

    const renderPage = async () => {
      const page = await pdfDoc.getPage(pageNum);
      if (cancelled || !canvasRef.current) return;
      const viewport = page.getViewport({ scale });
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      canvas.height = viewport.height;
      canvas.width = viewport.width;
      await page.render({ canvasContext: ctx, viewport }).promise;
    };

    renderPage();
    return () => {
      cancelled = true;
    };
  }, [pdfDoc, pageNum, scale]);

  const toggleFullscreen = () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen?.();
      setFullscreen(true);
    } else {
      document.exitFullscreen?.();
      setFullscreen(false);
    }
  };

  const matchingPages = extracted && searchQuery.trim()
    ? extracted.pages.filter((p) =>
        p.text.toLowerCase().includes(searchQuery.toLowerCase().trim())
      )
    : [];

  return (
    <div>
      <PageHeader
        title="PDF Reader & Local Extraction"
        description="Render PDFs in your browser and extract searchable text through your own AWORK.RE backend. Files are not sent to third-party AI services and temporary copies are not retained after processing."
        breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'PDF Reader' }]}
        actions={
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800">
            <Upload className="h-4 w-4" />
            <span>{uploading ? 'Processing...' : 'Upload PDF'}</span>
            <input
              type="file"
              aria-label="Upload PDF"
              accept=".pdf,application/pdf"
              className="hidden"
              onChange={handleFileChange}
            />
          </label>
        }
      />

      {!pdfDoc ? (
        <EmptyState
          icon={<FileText className="h-6 w-6" />}
          title="No PDF loaded"
          description="Upload a research paper PDF (up to 20 MB) to read it in-browser, search pages, and extract structured text."
        />
      ) : (
        <div ref={containerRef} className="grid gap-6 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-4 py-3 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={pageNum <= 1}
                  onClick={() => setPageNum((p) => Math.max(1, p - 1))}
                  icon={<ChevronLeft className="h-4 w-4" />}
                >
                  Prev
                </Button>
                <span className="text-xs font-medium">
                  Page {pageNum} of {numPages}
                </span>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={pageNum >= numPages}
                  onClick={() => setPageNum((p) => Math.min(numPages, p + 1))}
                  icon={<ChevronRight className="h-4 w-4" />}
                >
                  Next
                </Button>
              </div>
              <div className="flex items-center gap-1.5">
                <Button aria-label="Zoom out" size="sm" variant="ghost" onClick={() => setScale((s) => Math.max(0.6, s - 0.2))} icon={<ZoomOut className="h-4 w-4" />} />
                <span className="text-xs font-medium">{Math.round(scale * 100)}%</span>
                <Button aria-label="Zoom in" size="sm" variant="ghost" onClick={() => setScale((s) => Math.min(2.4, s + 0.2))} icon={<ZoomIn className="h-4 w-4" />} />
                <Button aria-label={fullscreen ? 'Exit fullscreen' : 'Enter fullscreen'} size="sm" variant="ghost" onClick={toggleFullscreen} icon={fullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />} />
              </div>
            </div>
            <div className="flex max-h-[75vh] justify-center overflow-auto bg-slate-100 p-4 dark:bg-slate-950">
              <canvas ref={canvasRef} className="shadow-md" />
            </div>
          </Card>

          <div className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Document Metadata</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-xs">
                <p><span className="font-semibold">File:</span> {extracted?.filename}</p>
                <p><span className="font-semibold">Title:</span> {extracted?.metadata.title || 'Unavailable'}</p>
                <p><span className="font-semibold">Author:</span> {extracted?.metadata.author || 'Unavailable'}</p>
                <Badge variant="green">Temporary processing · not retained</Badge>
                <p className="text-[11px] text-slate-500">
                  Rendering happens in-browser; text extraction runs on your local AWORK.RE backend.
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Search Within PDF</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    aria-label="Search extracted PDF text"
                    placeholder="Search extracted text..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm dark:border-slate-700 dark:bg-slate-900"
                  />
                </div>
                {searchQuery.trim() && (
                  <div className="max-h-60 space-y-2 overflow-y-auto text-xs">
                    {matchingPages.length === 0 ? (
                      <p className="text-slate-500">No matches found.</p>
                    ) : (
                      matchingPages.map((p) => (
                        <button
                          key={p.page}
                          type="button"
                          onClick={() => setPageNum(p.page)}
                          className="block w-full rounded-lg border border-slate-200 p-2 text-left hover:border-blue-400 dark:border-slate-800 cursor-pointer"
                        >
                          <span className="font-semibold text-blue-700 dark:text-blue-400">Page {p.page}</span>
                          <p className="mt-0.5 line-clamp-2 text-slate-600 dark:text-slate-300">{p.text}</p>
                        </button>
                      ))
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}

