import React, { useEffect, useRef, useState } from 'react';
import { RotateCw, RotateCcw, ChevronLeft, ChevronRight, AlertTriangle } from 'lucide-react';
import * as pdfjsLib from 'pdfjs-dist';
import { AppFile } from '../types';
import { useAppStore } from '../store/useAppStore';

// Initialize Worker
pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://esm.sh/pdfjs-dist@4.0.379/build/pdf.worker.min.mjs';

interface PdfViewerProps {
  file: AppFile;
  blob: Blob;
}

export const PdfViewer: React.FC<PdfViewerProps> = ({ file, blob }) => {
  const { updateFileRotation } = useAppStore();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  
  const [pdfDoc, setPdfDoc] = useState<any>(null);
  const [pageNum, setPageNum] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [scale, setScale] = useState(1.5);

  // Load Document
  useEffect(() => {
    const loadPdf = async () => {
      try {
        setLoading(true);
        setError(null);
        setPageNum(1);
        
        const arrayBuffer = await blob.arrayBuffer();
        const typedArray = new Uint8Array(arrayBuffer);
        
        const loadingTask = pdfjsLib.getDocument({
           data: typedArray,
           disableStream: true,
           disableAutoFetch: true
        });

        const doc = await loadingTask.promise;
        setPdfDoc(doc);
        setTotalPages(doc.numPages);
        setLoading(false);
      } catch (err: any) {
        console.error("Error loading PDF:", err);
        setError("Failed to load PDF. Structure might be invalid.");
        setLoading(false);
      }
    };

    if (blob) {
      loadPdf();
    }
  }, [blob]);

  // Render Page
  useEffect(() => {
    const renderPage = async () => {
      if (!pdfDoc || !canvasRef.current) return;

      try {
        const page = await pdfDoc.getPage(pageNum);
        
        // We incorporate the global file rotation here.
        // Note: PDF pages can have their own native rotation. We add ours to it.
        const rotation = (page.rotate + file.rotation) % 360;
        
        const viewport = page.getViewport({ scale, rotation });
        
        const canvas = canvasRef.current;
        const context = canvas.getContext('2d');
        
        if (context) {
          canvas.height = viewport.height;
          canvas.width = viewport.width;

          const renderContext = {
            canvasContext: context,
            viewport: viewport
          };
          
          await page.render(renderContext).promise;
        }
      } catch (err) {
        console.warn("Page render warning:", err);
        // Don't block app, just log warning
      }
    };

    renderPage();
  }, [pdfDoc, pageNum, scale, file.rotation]);

  const changePage = (offset: number) => {
      setPageNum(prev => Math.min(Math.max(prev + offset, 1), totalPages));
  };

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-slate-500 bg-slate-50">
        <AlertTriangle size={48} className="text-amber-500 mb-4" />
        <p>{error}</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-slate-100">
      {/* Toolbar */}
      <div className="h-12 bg-white border-b border-slate-200 flex items-center justify-between px-4 shrink-0">
        <div className="flex items-center gap-2 max-w-[30%]">
             <span className="text-sm font-medium text-slate-600 truncate" title={file.name}>{file.name}</span>
        </div>
        
        <div className="flex items-center gap-4">
             <div className="flex items-center bg-slate-100 rounded-lg p-1">
                 <button 
                    onClick={() => changePage(-1)} 
                    disabled={pageNum <= 1}
                    className="p-1 hover:bg-white rounded disabled:opacity-30"
                 >
                    <ChevronLeft size={16} />
                 </button>
                 <span className="text-xs px-2 min-w-[60px] text-center">
                    {pageNum} / {totalPages || '-'}
                 </span>
                 <button 
                    onClick={() => changePage(1)} 
                    disabled={pageNum >= totalPages}
                    className="p-1 hover:bg-white rounded disabled:opacity-30"
                 >
                    <ChevronRight size={16} />
                 </button>
             </div>
        </div>

        <div className="flex items-center gap-2">
           <button 
             onClick={() => updateFileRotation(file.id, 'ccw')}
             className="p-1.5 text-slate-600 hover:bg-slate-100 rounded"
             title="Rotate Counter-Clockwise"
           >
             <RotateCcw size={18} />
           </button>
           <button 
             onClick={() => updateFileRotation(file.id, 'cw')}
             className="p-1.5 text-slate-600 hover:bg-slate-100 rounded"
             title="Rotate Clockwise"
           >
             <RotateCw size={18} />
           </button>
        </div>
      </div>

      {/* Viewport */}
      <div ref={containerRef} className="flex-1 overflow-auto p-8 flex items-center justify-center">
         {loading ? (
             <div className="animate-pulse text-slate-400">Loading page...</div>
         ) : (
            <div className="shadow-lg bg-white border border-slate-200">
               <canvas ref={canvasRef} />
            </div>
         )}
      </div>
    </div>
  );
};