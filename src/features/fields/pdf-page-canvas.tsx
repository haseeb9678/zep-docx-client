"use client";

import { Document, Page, pdfjs } from "react-pdf";
import { memo, useEffect, useRef, useState, type ReactNode } from "react";
import { Skeleton } from "@/components/shared/skeleton";

pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  "pdfjs-dist/build/pdf.worker.min.mjs",
  import.meta.url,
).toString();

const PdfSurface = memo(function PdfSurface({
  fileUrl, pageNumber, width, onPageCount, onPageRatio,
}: {
  fileUrl: string;
  pageNumber: number;
  width: number;
  onPageCount: (count: number) => void;
  onPageRatio: (page: { file: string; number: number; ratio: number }) => void;
}) {
  return (
    <Document
      file={fileUrl}
      loading={<div role="status" aria-label="Loading PDF"><Skeleton className="aspect-[8.5/11] w-full" /></div>}
      error={<p role="alert" className="border border-destructive/30 bg-card p-4 text-sm text-destructive">The PDF could not be rendered.</p>}
      onLoadSuccess={(document) => onPageCount(document.numPages)}
    >
      <Page pageNumber={pageNumber} width={width} renderAnnotationLayer={false} renderTextLayer={false}
        onRenderSuccess={(page) => {
          const viewport = page.getViewport({ scale: 1 });
          onPageRatio({ file: fileUrl, number: pageNumber, ratio: viewport.width / viewport.height });
        }} />
    </Document>
  );
});

export function PdfPageCanvas({
  fileUrl, pageNumber, onPageCount, children, zoom = 1, fitPage = false,
}: {
  fileUrl: string;
  pageNumber: number;
  onPageCount: (count: number) => void;
  children?: ReactNode;
  zoom?: number;
  fitPage?: boolean;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [viewport, setViewport] = useState({ width: 0, height: 0 });
  const [page, setPage] = useState<{ file: string; number: number; ratio: number } | null>(null);

  useEffect(() => {
    const element = containerRef.current;
    if (!element) return;
    const observer = new ResizeObserver(() => {
      const width = element.clientWidth;
      const parent = element.parentElement;
      const style = parent ? getComputedStyle(parent) : null;
      const height = parent && style ? parent.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom) : 0;
      setViewport((current) => current.width === width && current.height === height ? current : { width, height });
    });
    observer.observe(element);
    if (element.parentElement) observer.observe(element.parentElement);
    return () => observer.disconnect();
  }, []);

  const ready = page?.file === fileUrl && page.number === pageNumber;
  const fitWidth = Math.min(viewport.width, 1100);
  const fitHeight = ready && viewport.height > 0 ? viewport.height * page.ratio : fitWidth;
  const pageWidth = Math.max(1, Math.floor((fitPage ? Math.min(fitWidth, fitHeight) : fitWidth) * zoom));

  return (
    <div ref={containerRef} className="min-w-0">
      {viewport.width > 0 && (
        <div className="relative mx-auto bg-white shadow-sm" style={{ width: pageWidth }}>
          <PdfSurface fileUrl={fileUrl} pageNumber={pageNumber} width={pageWidth} onPageCount={onPageCount} onPageRatio={setPage} />
          {ready && children && <div className="absolute inset-0">{children}</div>}
        </div>
      )}
    </div>
  );
}

