import React from 'react';
import { Menu, X } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { FileTree } from './FileTree';
import { FileUploader } from './FileUploader';
import { PreviewArea } from './PreviewArea';

export const Layout: React.FC = () => {
  const { isSidebarOpen, files, selectedFileId } = useAppStore();
  
  const hasFiles = Object.keys(files).length > 0;
  
  return (
    <div className="flex h-screen w-screen overflow-hidden bg-slate-50">
      {/* Sidebar */}
      <aside 
        className={`
          flex flex-col border-r border-slate-200 bg-white transition-all duration-300 ease-in-out
          ${isSidebarOpen ? 'w-80 translate-x-0' : 'w-0 -translate-x-full opacity-0'}
        `}
      >
        <div className="h-14 border-b border-slate-200 flex items-center px-4 font-bold text-slate-700">
           Project Files
        </div>
        <div className="flex-1 overflow-hidden">
            <FileTree />
        </div>
        {hasFiles && (
            <div className="p-4 border-t border-slate-200 bg-slate-50 text-xs text-slate-500">
                {Object.keys(files).length} files loaded
            </div>
        )}
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col h-full overflow-hidden relative">
        <header className="h-14 border-b border-slate-200 bg-white flex items-center px-4 justify-between shrink-0 z-10">
           <div className="flex items-center gap-2">
             <h1 className="font-semibold text-slate-800">Gemini Vision OCR Architect</h1>
           </div>
           <div>
               {/* Toolbar placeholders for later stages */}
           </div>
        </header>

        <div className="flex-1 overflow-hidden relative bg-slate-100">
             {!hasFiles ? (
                 <div className="h-full flex flex-col justify-center max-w-2xl mx-auto p-4">
                     <FileUploader />
                 </div>
             ) : (
                 <div className="h-full w-full">
                    {selectedFileId ? (
                        <PreviewArea />
                    ) : (
                         <div className="h-full flex flex-col justify-center items-center text-slate-400">
                             <p>Select a file from the sidebar to start processing</p>
                         </div>
                    )}
                 </div>
             )}
        </div>
      </main>
    </div>
  );
};