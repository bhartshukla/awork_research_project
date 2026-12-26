import { useState } from 'react';
import { Download, FileJson, FileText, Printer } from 'lucide-react';
import type { ExportFormat } from '../../types';
import { exportResearchAnalysis, extractApiError } from '../../services/api';
import { Button } from '../../components/ui/Button';

export function ExportPanel({
  analysisId,
  sessionToken,
}: {
  analysisId: string;
  sessionToken: string;
}) {
  const [busy, setBusy] = useState<ExportFormat | null>(null);
  const [error, setError] = useState<string | null>(null);

  const shortId = analysisId.slice(0, 8);

  const download = async (format: ExportFormat) => {
    setBusy(format);
    setError(null);
    try {
      const blob = await exportResearchAnalysis(analysisId, sessionToken, format);
      const extension = format === 'json' ? 'json' : 'md';
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `awork-research-report-${shortId}.${extension}`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) {
      setError(extractApiError(err, 'The report could not be exported. Please try again.'));
    } finally {
      setBusy(null);
    }
  };

  return (
    <div>
      <div className="grid gap-3 md:grid-cols-3">
        <div className="flex flex-col rounded-2xl border border-[#e2dccd] bg-[#faf6ec] p-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#17251f]">
            <FileText className="h-4 w-4 text-[#2a6f58]" aria-hidden="true" />
            Markdown report
          </div>
          <p className="mt-1.5 flex-1 text-xs leading-relaxed text-[#4f5c54]">
            Structured .md file with coverage, themes, limitations, future directions, potential
            gaps, questions, evidence excerpts and references.
          </p>
          <Button
            variant="outline"
            className="mt-3"
            loading={busy === 'markdown'}
            disabled={busy !== null}
            icon={<Download className="h-4 w-4" aria-hidden="true" />}
            onClick={() => download('markdown')}
          >
            Download Markdown
          </Button>
        </div>

        <div className="flex flex-col rounded-2xl border border-[#e2dccd] bg-[#faf6ec] p-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#17251f]">
            <FileJson className="h-4 w-4 text-[#2a6f58]" aria-hidden="true" />
            JSON report
          </div>
          <p className="mt-1.5 flex-1 text-xs leading-relaxed text-[#4f5c54]">
            Machine-readable export of the analysis with corpus coverage, provenance, evidence
            excerpts and retrieved references.
          </p>
          <Button
            variant="outline"
            className="mt-3"
            loading={busy === 'json'}
            disabled={busy !== null}
            icon={<Download className="h-4 w-4" aria-hidden="true" />}
            onClick={() => download('json')}
          >
            Download JSON
          </Button>
        </div>

        <div className="flex flex-col rounded-2xl border border-[#e2dccd] bg-[#faf6ec] p-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#17251f]">
            <Printer className="h-4 w-4 text-[#2a6f58]" aria-hidden="true" />
            PDF (browser print)
          </div>
          <p className="mt-1.5 flex-1 text-xs leading-relaxed text-[#4f5c54]">
            Uses your browser&apos;s print dialog. Choose &quot;Save as PDF&quot;. Collapsed
            candidate evidence is included automatically when printing.
          </p>
          <Button
            variant="outline"
            className="mt-3"
            icon={<Printer className="h-4 w-4" aria-hidden="true" />}
            onClick={() => window.print()}
          >
            Print / Save as PDF
          </Button>
        </div>
      </div>

      {error && (
        <p
          role="alert"
          className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-800"
        >
          {error}
        </p>
      )}

      <p className="mt-3 text-xs leading-relaxed text-[#4f5c54]">
        Exports are generated from this retrieved analysis only. References come from retrieved paper
        metadata; nothing is fabricated. Do not submit sensitive information.
      </p>
    </div>
  );
}
