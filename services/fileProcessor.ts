import { v4 as uuidv4 } from 'uuid';
import { db } from './db';
import { AppFile, AppFolder, FileType, FileStatus } from '../types';
import { useAppStore } from '../store/useAppStore';

// Browser native file system types (not always available in TS lib)
interface FileSystemEntry {
  isFile: boolean;
  isDirectory: boolean;
  name: string;
  fullPath: string;
}

interface FileSystemFileEntry extends FileSystemEntry {
  file: (callback: (file: File) => void, errorCallback?: (e: any) => void) => void;
}

interface FileSystemDirectoryEntry extends FileSystemEntry {
  createReader: () => FileSystemDirectoryReader;
}

interface FileSystemDirectoryReader {
  readEntries: (
    successCallback: (entries: FileSystemEntry[]) => void,
    errorCallback?: (e: any) => void
  ) => void;
}

const getFileType = (mimeType: string, name: string): FileType => {
  if (mimeType === 'application/pdf' || name.toLowerCase().endsWith('.pdf')) {
    return FileType.PDF;
  }
  if (mimeType.startsWith('image/') || /\.(jpg|jpeg|png|webp|bmp)$/i.test(name)) {
    return FileType.IMAGE;
  }
  return FileType.UNKNOWN;
};

// Scan a FileSystemEntry (file or directory)
const scanEntry = async (
  entry: FileSystemEntry, 
  parentId: string | null, 
  storeValues: { addEntry: (e: any, root: boolean) => void }
): Promise<void> => {
  
  // Skip hidden files/folders
  if (entry.name.startsWith('.')) return;

  if (entry.isFile) {
    const fileEntry = entry as FileSystemFileEntry;
    
    return new Promise((resolve) => {
      fileEntry.file(async (file) => {
        const type = getFileType(file.type, file.name);
        
        // Filter out non-supported files early, but we might want to show them as disabled later
        if (type === FileType.UNKNOWN) {
          resolve();
          return;
        }

        const id = uuidv4();
        const appFile: AppFile = {
          id,
          name: entry.name,
          path: entry.fullPath,
          type,
          status: FileStatus.PENDING,
          size: file.size,
          mimeType: file.type || 'application/octet-stream',
          parentId,
          createdAt: Date.now(),
          isSelected: true,
          rotation: 0
        };

        // 1. Store Blob in IndexedDB
        try {
          await db.fileContents.add({ id, content: file });
          await db.files.add(appFile);
          
          // 2. Update UI State
          storeValues.addEntry(appFile, parentId === null);
        } catch (error) {
          console.error("Failed to store file:", entry.name, error);
        }
        resolve();
      }, (err) => {
        console.error("Error reading file entry:", err);
        resolve();
      });
    });
  } 
  
  if (entry.isDirectory) {
    const dirEntry = entry as FileSystemDirectoryEntry;
    const id = uuidv4();
    
    const appFolder: AppFolder = {
      id,
      name: entry.name,
      path: entry.fullPath,
      parentId,
      isExpanded: true, // Expand by default for better UX
      isSelected: true
    };
    
    // Update UI
    storeValues.addEntry(appFolder, parentId === null);

    const reader = dirEntry.createReader();
    
    // readEntries usually returns in chunks, need to read until empty
    const readAllEntries = async (): Promise<FileSystemEntry[]> => {
        const entries: FileSystemEntry[] = [];
        let keepReading = true;
        
        while (keepReading) {
            const batch = await new Promise<FileSystemEntry[]>((res, rej) => {
                reader.readEntries(res, rej);
            });
            if (batch.length > 0) {
                entries.push(...batch);
            } else {
                keepReading = false;
            }
        }
        return entries;
    };

    try {
        const entries = await readAllEntries();
        // Process children
        for (const childEntry of entries) {
            await scanEntry(childEntry, id, storeValues);
        }
    } catch (err) {
        console.error("Error reading directory:", err);
    }
  }
};

export const processDroppedItems = async (items: DataTransferItemList) => {
  const store = useAppStore.getState();
  store.setLoading(true);

  // Clear previous session logic could go here if we want a fresh start
  // For now, we append.

  const promises: Promise<void>[] = [];

  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    // Check if webkitGetAsEntry exists (standard in modern browsers for drag-drop)
    const entry = item.webkitGetAsEntry ? item.webkitGetAsEntry() : null;
    
    if (entry) {
      promises.push(scanEntry(entry as FileSystemEntry, null, store));
    }
  }

  await Promise.all(promises);
  store.setLoading(false);
};

// Handle generic File[] from <input>
export const processInputFiles = async (files: FileList) => {
    const store = useAppStore.getState();
    store.setLoading(true);
    
    // This is flatter, input webkitdirectory gives paths
    for (let i = 0; i < files.length; i++) {
        const file = files[i];
        
        // Relative path extraction
        // @ts-ignore - webkitRelativePath exists on File object in Chrome/FF
        const relPath = file.webkitRelativePath || file.name;
        const pathParts = relPath.split('/');
        
        // This is a simplified logic. For robust tree reconstruction from flat list
        // we would need to recreate the folder structure based on path strings.
        // For Stage 1, we treat input files as root or simple structure.
        // Implementing full path reconstruction:
        
        let parentId: string | null = null;
        
        // Iterate folders in path
        for (let j = 0; j < pathParts.length - 1; j++) {
            const folderName = pathParts[j];
            const folderPath = pathParts.slice(0, j + 1).join('/');
            
            // Check if folder exists in store to avoid duplication
            const existingFolderId = Object.keys(store.folders).find(
                fid => store.folders[fid].path === (parentId ? `${store.folders[parentId!].path}/${folderName}` : `/${folderName}`) 
                       || store.folders[fid].name === folderName // Simple check fallback
            );

            if (existingFolderId) {
                parentId = existingFolderId;
            } else {
                const newFolderId = uuidv4();
                const newFolder: AppFolder = {
                    id: newFolderId,
                    name: folderName,
                    path: folderPath,
                    parentId: parentId,
                    isExpanded: true,
                    isSelected: true
                };
                store.addEntry(newFolder, parentId === null);
                parentId = newFolderId;
            }
        }

        const type = getFileType(file.type, file.name);
        if (type !== FileType.UNKNOWN) {
             const id = uuidv4();
             const appFile: AppFile = {
                 id,
                 name: file.name,
                 path: relPath,
                 type,
                 status: FileStatus.PENDING,
                 size: file.size,
                 mimeType: file.type,
                 parentId,
                 createdAt: Date.now(),
                 isSelected: true,
                 rotation: 0
             };
             
             await db.fileContents.add({ id, content: file });
             await db.files.add(appFile);
             store.addEntry(appFile, parentId === null);
        }
    }
    store.setLoading(false);
}