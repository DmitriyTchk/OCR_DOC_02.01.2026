import React, { useEffect, useState } from 'react';
import { RotateCw, RotateCcw } from 'lucide-react';
import { AppFile } from '../types';
import { useAppStore } from '../store/useAppStore';

interface ImageViewerProps {
  file: AppFile;
  blob: Blob;
}

export const ImageViewer: React.FC<ImageViewerProps> = ({ file, blob }) => {
  const { updateFileRotation } = useAppStore();
  const [objectUrl, setObjectUrl] = useState<string | null>(null);

  // Memory safe URL handling
  useEffect(() => {
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    setObjectUrl(url);

    return () => {
      URL.revokeObjectURL(url);
    };
  }, [blob]);

  if (!objectUrl) {
    return <div className="flex items-center justify-center h-full">Loading image...</div>;
  }

  return (
    <div className="flex flex-col h-full bg-slate-100">
      {/* Toolbar */}
      <div className="h-12 bg-white border-b border-slate-200 flex items-center justify-between px-4 shrink-0">
        <span className="text-sm font-medium text-slate-600 truncate max-w-md">{file.name}</span>
        
        <div className="flex items-center gap-2">
           <button 
             onClick={() => updateFileRotation(file.id, 'ccw')}
             className="p-1.5 text-slate-600 hover:bg-slate-100 rounded tooltip-trigger"
             title="Rotate Counter-Clockwise"
           >
             <RotateCcw size={18} />
           </button>
           <button 
             onClick={() => updateFileRotation(file.id, 'cw')}
             className="p-1.5 text-slate-600 hover:bg-slate-100 rounded tooltip-trigger"
             title="Rotate Clockwise"
           >
             <RotateCw size={18} />
           </button>
        </div>
      </div>

      {/* Viewport */}
      <div className="flex-1 overflow-auto p-8 flex items-center justify-center">
         <div 
           className="relative shadow-lg transition-transform duration-300"
           style={{ 
             transform: `rotate(${file.rotation}deg)`,
             maxWidth: '90%',
             maxHeight: '90%'
           }}
         >
            <img 
               src={objectUrl} 
               alt={file.name}
               className="max-w-full max-h-[80vh] object-contain bg-white" 
            />
         </div>
      </div>
    </div>
  );
};