import React, { useCallback, useRef, useState } from 'react';
import { UploadCloud, FolderUp } from 'lucide-react';
import { processDroppedItems, processInputFiles } from '../services/fileProcessor';
import { useAppStore } from '../store/useAppStore';

export const FileUploader: React.FC = () => {
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);
  const isLoading = useAppStore(s => s.isLoading);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback(async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    const items = e.dataTransfer.items;
    if (items) {
      await processDroppedItems(items);
    }
  }, []);

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
      if (e.target.files && e.target.files.length > 0) {
          await processInputFiles(e.target.files);
      }
      // Reset input
      e.target.value = '';
  }

  return (
    <div 
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`
        relative w-full h-full flex flex-col items-center justify-center p-10 text-center border-2 border-dashed transition-all rounded-lg
        ${isDragging ? 'border-brand-500 bg-brand-50 scale-[0.99]' : 'border-slate-300 bg-white hover:border-brand-300'}
        ${isLoading ? 'opacity-50 pointer-events-none' : 'opacity-100'}
      `}
    >
      <div className="bg-brand-100 p-4 rounded-full mb-4">
        <UploadCloud size={48} className="text-brand-600" />
      </div>
      
      <h3 className="text-xl font-semibold text-slate-800 mb-2">
        {isLoading ? 'Processing...' : 'Drag & Drop Folder Here'}
      </h3>
      
      <p className="text-slate-500 max-w-sm mb-8">
        Drop a folder containing PDF journals or scanned images. 
        We'll reconstruct the structure automatically.
      </p>

      <div className="flex gap-4">
         <button 
           onClick={() => folderInputRef.current?.click()}
           className="px-4 py-2 bg-brand-600 text-white rounded-md shadow-sm hover:bg-brand-700 font-medium flex items-center gap-2"
         >
            <FolderUp size={18} />
            Select Folder
         </button>
         
         <input 
            type="file" 
            ref={folderInputRef}
            className="hidden"
            // @ts-ignore - webkitdirectory is standard in Chrome/Edge/FF/Safari for folder picking
            webkitdirectory=""
            directory=""
            onChange={handleFileSelect}
         />
      </div>
      
      {isLoading && (
          <div className="absolute inset-0 bg-white/50 flex items-center justify-center">
              <div className="w-8 h-8 border-4 border-brand-500 border-t-transparent rounded-full animate-spin"></div>
          </div>
      )}
    </div>
  );
};
