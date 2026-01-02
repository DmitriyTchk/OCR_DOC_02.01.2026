export enum FileStatus {
  PENDING = 'PENDING',
  PROCESSING = 'PROCESSING',
  COMPLETED = 'COMPLETED',
  ERROR = 'ERROR',
  EXCLUDED = 'EXCLUDED'
}

export enum FileType {
  PDF = 'PDF',
  IMAGE = 'IMAGE',
  UNKNOWN = 'UNKNOWN'
}

export interface AppFile {
  id: string; // UUID
  name: string;
  path: string; // Relative path (e.g., "folder/subfolder/image.png")
  type: FileType;
  status: FileStatus;
  size: number;
  mimeType: string;
  parentId: string | null;
  createdAt: number;
  isSelected: boolean; // For batch selection/exclusion
  rotation: number; // 0, 90, 180, 270
}

export interface AppFolder {
  id: string;
  name: string;
  path: string;
  parentId: string | null;
  isExpanded: boolean;
  isSelected: boolean; // For batch selection/exclusion
}

export interface FileSystemNode {
  id: string;
  name: string;
  type: 'file' | 'folder';
  children?: FileSystemNode[];
  data?: AppFile | AppFolder;
  level: number;
}