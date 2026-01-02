import Dexie, { Table } from 'dexie';
import { AppFile, FileStatus, FileType } from '../types';

// We store the binary data separately from the metadata to keep queries fast
export interface FileContent {
  id: string; // Matches AppFile.id
  content: Blob;
}

export class GeminiOcrDatabase extends Dexie {
  files!: Table<AppFile>;
  fileContents!: Table<FileContent>;

  constructor() {
    super('GeminiOcrDB');
    // Casting to any to avoid "Property 'version' does not exist" error in some TS environments
    (this as any).version(1).stores({
      files: 'id, path, parentId, status, type, createdAt, isSelected, rotation', 
      fileContents: 'id' // Primary key only
    });
  }
}

export const db = new GeminiOcrDatabase();

// Helper to clear DB on fresh start if needed (optional utility)
export const resetDatabase = async () => {
  // Casting db to any to avoid "Property 'transaction' does not exist" error
  await (db as any).transaction('rw', db.files, db.fileContents, async () => {
    await db.files.clear();
    await db.fileContents.clear();
  });
};

export const getFileBlob = async (id: string): Promise<Blob | undefined> => {
    const entry = await db.fileContents.get(id);
    return entry?.content;
};