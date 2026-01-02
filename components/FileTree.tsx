import React from 'react';
import { ChevronRight, ChevronDown, FileText, Image as ImageIcon, Folder, FolderOpen, Square, CheckSquare, MinusSquare } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { AppFile, AppFolder, FileType } from '../types';

interface TreeNodeProps {
  id: string;
  depth: number;
}

const TreeNode: React.FC<TreeNodeProps> = ({ id, depth }) => {
  const { files, folders, toggleFolder, toggleSelection, selectedFileId, selectFile } = useAppStore();
  
  const isFolder = !!folders[id];
  const item = isFolder ? folders[id] : files[id];
  
  if (!item) return null;

  const handleToggleFolder = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isFolder) {
      toggleFolder(id);
    }
  };

  const handleRowClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!isFolder) {
      selectFile(id);
    } else {
      toggleFolder(id);
    }
  };

  const handleCheckboxClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    toggleSelection(id);
  };

  const isSelected = selectedFileId === id;
  const paddingLeft = `${depth * 1.5 + 0.5}rem`;

  // Determine visual check state
  let checkIcon = <Square size={16} className="text-slate-300 hover:text-slate-400" />;
  
  if (item.isSelected) {
     checkIcon = <CheckSquare size={16} className="text-brand-500" />;
  }

  // Check for indeterminate state if it's a folder
  if (isFolder) {
      // Get all direct children
      const childFiles = (Object.values(files) as AppFile[]).filter(f => f.parentId === id);
      const childFolders = (Object.values(folders) as AppFolder[]).filter(f => f.parentId === id);
      
      const totalChildren = childFiles.length + childFolders.length;
      if (totalChildren > 0) {
          const selectedChildren = 
             childFiles.filter(f => f.isSelected).length + 
             childFolders.filter(f => f.isSelected).length;

          if (selectedChildren === 0 && !item.isSelected) {
              checkIcon = <Square size={16} className="text-slate-300 hover:text-slate-400" />;
          } else if (selectedChildren === totalChildren && item.isSelected) {
              checkIcon = <CheckSquare size={16} className="text-brand-500" />;
          } else {
              // Mixed state
              checkIcon = <MinusSquare size={16} className="text-brand-400" />;
          }
      }
  }

  // Opacity for unchecked items to indicate "ignored" status
  const itemOpacity = item.isSelected ? 'opacity-100' : 'opacity-50';

  return (
    <div>
      <div 
        onClick={handleRowClick}
        className={`
          flex items-center py-1.5 pr-2 cursor-pointer select-none text-sm transition-colors group
          ${isSelected ? 'bg-brand-100 text-brand-900 border-r-2 border-brand-500' : 'hover:bg-slate-100 text-slate-700'}
        `}
        style={{ paddingLeft }}
      >
        <span 
            onClick={handleToggleFolder}
            className="mr-1 opacity-70 p-1 rounded-sm hover:bg-black/5"
        >
          {isFolder ? (
            (item as AppFolder).isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />
          ) : (
             <div className="w-[14px]" /> 
          )}
        </span>

        <div onClick={handleCheckboxClick} className="mr-2 cursor-pointer p-0.5">
            {checkIcon}
        </div>
        
        <span className={`mr-2 text-slate-500 ${itemOpacity}`}>
           {isFolder ? (
             (item as AppFolder).isExpanded ? <FolderOpen size={16} className="text-blue-400" /> : <Folder size={16} className="text-blue-400" />
           ) : (
             (item as AppFile).type === FileType.PDF ? <FileText size={16} className="text-red-400" /> : <ImageIcon size={16} className="text-green-500" />
           )}
        </span>
        
        <span className={`truncate ${itemOpacity}`}>{item.name}</span>
      </div>

      {isFolder && (item as AppFolder).isExpanded && (
        <div className="flex flex-col">
          {(Object.values(folders) as AppFolder[])
            .filter(f => f.parentId === id)
            .sort((a, b) => a.name.localeCompare(b.name))
            .map(child => <TreeNode key={child.id} id={child.id} depth={depth + 1} />)
          }
          {(Object.values(files) as AppFile[])
            .filter(f => f.parentId === id)
            .sort((a, b) => a.name.localeCompare(b.name))
            .map(child => <TreeNode key={child.id} id={child.id} depth={depth + 1} />)
          }
        </div>
      )}
    </div>
  );
};

export const FileTree: React.FC = () => {
  const { rootIds, folders, files } = useAppStore();

  const sortedRootIds = rootIds.sort((a, b) => {
      const itemA = folders[a] || files[a];
      const itemB = folders[b] || files[b];
      // Folders first, then files
      const isFolderA = !!folders[a];
      const isFolderB = !!folders[b];
      
      if (isFolderA && !isFolderB) return -1;
      if (!isFolderA && isFolderB) return 1;
      return itemA.name.localeCompare(itemB.name);
  });

  return (
    <div className="flex flex-col h-full overflow-y-auto pb-10">
      {sortedRootIds.length === 0 ? (
        <div className="p-4 text-xs text-slate-400 text-center">
          No files loaded.
        </div>
      ) : (
        sortedRootIds.map(id => (
          <TreeNode key={id} id={id} depth={0} />
        ))
      )}
    </div>
  );
};