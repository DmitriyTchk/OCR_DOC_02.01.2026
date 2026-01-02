import React, { useEffect, useState } from 'react';
import { useAppStore } from '../store/useAppStore';
import { getFileBlob } from '../services/db';
import { AppFile, FileType } from '../types';
import { PdfViewer } from './PdfViewer';
import { ImageViewer } from './ImageViewer';
import { Loader2 } from 'lucide-react';

export const PreviewArea: React.FC = () => {
  const { selectedFileId, files } = useAppStore();
  const [blob, setBlob] = useState<Blob | null>(null);
  const [loading, setLoading] = useState(false);
  
  const file = selectedFileId ? files[selectedFileId] : null;

  useEffect(() => {
    const loadContent = async () => {
        if (!selectedFileId) {
            setBlob(null);
            return;
        }

        setLoading(true);
        try {
            const data = await getFileBlob(selectedFileId);
            setBlob(data || null);
        } catch (e) {
            console.error("Error loading blob", e);
            setBlob(null);
        } finally {
            setLoading(false);
        }
    };

    loadContent();
  }, [selectedFileId]);

  if (!file) {
      return (
          <div className="h-full flex flex-col items-center justify-center text-slate-400">
              <p>Select a file to preview</p>
          </div>
      );
  }

  if (loading) {
      return (
          <div className="h-full flex flex-col items-center justify-center text-brand-500">
              <Loader2 className="animate-spin mb-2" size={32} />
              <p className="text-sm">Loading file...</p>
          </div>
      );
  }

  if (!blob) {
      return (
          <div className="h-full flex items-center justify-center text-red-400">
              Error loading file content.
          </div>
      );
  }

  return (
      <div className="h-full w-full">
          {file.type === FileType.PDF ? (
              <PdfViewer file={file} blob={blob} />
          ) : file.type === FileType.IMAGE ? (
              <ImageViewer file={file} blob={blob} />
          ) : (
              <div className="flex items-center justify-center h-full text-slate-500">
                  Unsupported file type
              </div>
          )}
      </div>
  );
};