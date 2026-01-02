import { create } from 'zustand';
import { AppFile, AppFolder, FileStatus } from '../types';
import { db } from '../services/db';

interface AppState {
  // File System State
  files: Record<string, AppFile>; // normalized state: id -> AppFile
  folders: Record<string, AppFolder>; // normalized state: id -> AppFolder
  rootIds: string[]; // IDs of top-level items

  // UI State
  selectedFileId: string | null;
  isSidebarOpen: boolean;
  isLoading: boolean;
  
  // Actions
  addEntry: (entry: AppFile | AppFolder, isRoot: boolean) => void;
  toggleFolder: (folderId: string) => void;
  toggleSelection: (id: string) => void; // New action for checkboxes
  selectFile: (fileId: string) => void;
  updateFileRotation: (fileId: string, direction: 'cw' | 'ccw') => void;
  setLoading: (loading: boolean) => void;
  resetStore: () => void;
  removeEntry: (id: string) => void;
}

// Helper to collect all descendant IDs for a folder
const getDescendantIds = (
    folderId: string, 
    allFolders: Record<string, AppFolder>, 
    allFiles: Record<string, AppFile>
): { folderIds: string[], fileIds: string[] } => {
    let folderIds: string[] = [];
    let fileIds: string[] = [];

    // Find direct children
    const childFolders = Object.values(allFolders).filter(f => f.parentId === folderId);
    const childFiles = Object.values(allFiles).filter(f => f.parentId === folderId);

    childFolders.forEach(f => {
        folderIds.push(f.id);
        const descendants = getDescendantIds(f.id, allFolders, allFiles);
        folderIds = [...folderIds, ...descendants.folderIds];
        fileIds = [...fileIds, ...descendants.fileIds];
    });

    childFiles.forEach(f => {
        fileIds.push(f.id);
    });

    return { folderIds, fileIds };
};

export const useAppStore = create<AppState>((set, get) => ({
  files: {},
  folders: {},
  rootIds: [],
  selectedFileId: null,
  isSidebarOpen: true,
  isLoading: false,

  addEntry: (entry, isRoot) => set((state) => {
    const isFolder = 'isExpanded' in entry;
    
    // Check for duplicates based on path to prevent double-add issues
    const existingId = isRoot 
       ? state.rootIds.find(id => {
           const item = state.files[id] || state.folders[id];
           return item && item.path === entry.path;
       })
       : null;

    if (existingId) return state;

    if (isFolder) {
      return {
        folders: { ...state.folders, [entry.id]: entry as AppFolder },
        rootIds: isRoot ? [...state.rootIds, entry.id] : state.rootIds
      };
    } else {
      return {
        files: { ...state.files, [entry.id]: entry as AppFile },
        rootIds: isRoot ? [...state.rootIds, entry.id] : state.rootIds
      };
    }
  }),

  toggleFolder: (folderId) => set((state) => {
    const folder = state.folders[folderId];
    if (!folder) return state;
    return {
      folders: {
        ...state.folders,
        [folderId]: { ...folder, isExpanded: !folder.isExpanded }
      }
    };
  }),

  toggleSelection: (id) => set((state) => {
      const isFolder = !!state.folders[id];
      const targetState = isFolder ? !state.folders[id].isSelected : !state.files[id].isSelected;

      if (!isFolder) {
          // It's a file, just toggle it
          const updatedFile = { ...state.files[id], isSelected: targetState };
          // Persist to DB async (fire and forget for UI responsiveness)
          db.files.put(updatedFile);
          
          return {
              files: {
                  ...state.files,
                  [id]: updatedFile
              }
          };
      } else {
          // It's a folder, toggle it and ALL descendants
          const { folderIds, fileIds } = getDescendantIds(id, state.folders, state.files);
          
          const newFolders = { ...state.folders };
          const newFiles = { ...state.files };

          // Update target folder
          newFolders[id] = { ...newFolders[id], isSelected: targetState };
          
          // Update descendants
          folderIds.forEach(fid => {
              if (newFolders[fid]) newFolders[fid] = { ...newFolders[fid], isSelected: targetState };
          });
          fileIds.forEach(fid => {
              if (newFiles[fid]) {
                  newFiles[fid] = { ...newFiles[fid], isSelected: targetState };
                  db.files.put(newFiles[fid]);
              } 
          });

          return {
              folders: newFolders,
              files: newFiles
          };
      }
  }),

  selectFile: (fileId) => set({ selectedFileId: fileId }),
  
  updateFileRotation: (fileId, direction) => set((state) => {
      const file = state.files[fileId];
      if (!file) return state;

      let newRotation = direction === 'cw' ? file.rotation + 90 : file.rotation - 90;
      // Normalize to 0, 90, 180, 270
      newRotation = (newRotation + 360) % 360;

      const updatedFile = { ...file, rotation: newRotation };
      db.files.put(updatedFile);

      return {
          files: {
              ...state.files,
              [fileId]: updatedFile
          }
      };
  }),

  setLoading: (loading) => set({ isLoading: loading }),

  resetStore: () => set({ 
    files: {}, 
    folders: {}, 
    rootIds: [], 
    selectedFileId: null 
  }),

  removeEntry: (id) => set((state) => {
    // Basic removal. Real app would need recursive removal for folders.
    const newFiles = { ...state.files };
    const newFolders = { ...state.folders };
    delete newFiles[id];
    delete newFolders[id];
    return {
      files: newFiles,
      folders: newFolders,
      rootIds: state.rootIds.filter(rid => rid !== id)
    };
  })
}));