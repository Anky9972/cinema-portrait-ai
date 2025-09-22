// src/components/StorageManager.tsx
import React, { useState } from 'react';
import { Download, Upload, Trash2, HardDrive, AlertTriangle } from 'lucide-react';
import { StorageManager } from '../utils/localStorage';

interface StorageManagerProps {
  onImportComplete?: () => void;
}

export const StorageManagerComponent: React.FC<StorageManagerProps> = ({
  onImportComplete
}) => {
  const [importing, setImporting] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [storageInfo, setStorageInfo] = useState(StorageManager.getStorageUsage());

  const handleExport = () => {
    setExporting(true);
    try {
      const data = StorageManager.exportData();
      const blob = new Blob([data], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `cinema-portrait-backup-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Export failed:', error);
      alert('Export failed. Please try again.');
    } finally {
      setExporting(false);
    }
  };

  const handleImport = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setImporting(true);
    const reader = new FileReader();
    
    reader.onload = (e) => {
      try {
        const content = e.target?.result as string;
        const success = StorageManager.importData(content);
        
        if (success) {
          alert('Data imported successfully!');
          onImportComplete?.();
          setStorageInfo(StorageManager.getStorageUsage());
        } else {
          alert('Import failed. Please check the file format.');
        }
      } catch (error) {
        console.error('Import failed:', error);
        alert('Import failed. Please check the file format.');
      } finally {
        setImporting(false);
      }
    };

    reader.readAsText(file);
  };

  const handleClearAll = () => {
    if (window.confirm('Are you sure you want to clear all stored data? This cannot be undone.')) {
      StorageManager.clear();
      setStorageInfo(StorageManager.getStorageUsage());
      alert('All data cleared successfully.');
      onImportComplete?.();
    }
  };

  const handleCleanup = () => {
    const removedCount = StorageManager.cleanupOldImages(30);
    setStorageInfo(StorageManager.getStorageUsage());
    alert(`Cleaned up ${removedCount} old images (older than 30 days).`);
  };

  const formatBytes = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div className="bg-gray-800 rounded-lg p-6 space-y-6">
      <div className="flex items-center gap-2">
        <HardDrive className="h-6 w-6 text-blue-400" />
        <h3 className="text-xl font-bold text-white">Storage Management</h3>
      </div>

      {/* Storage Usage */}
      <div className="space-y-3">
        <div className="flex justify-between items-center">
          <span className="text-gray-300">Storage Usage</span>
          <span className="text-gray-400">
            {formatBytes(storageInfo.used)} / {formatBytes(storageInfo.available)}
          </span>
        </div>
        <div className="w-full bg-gray-700 rounded-full h-3">
          <div
            className={`h-3 rounded-full transition-all ${
              storageInfo.percentage > 80 ? 'bg-red-500' : 
              storageInfo.percentage > 60 ? 'bg-yellow-500' : 'bg-green-500'
            }`}
            style={{ width: `${Math.min(storageInfo.percentage, 100)}%` }}
          />
        </div>
        <div className="text-sm text-gray-400">
          {storageInfo.percentage.toFixed(1)}% used
        </div>
        
        {storageInfo.percentage > 80 && (
          <div className="flex items-center gap-2 text-yellow-400 text-sm">
            <AlertTriangle className="h-4 w-4" />
            Storage is getting full. Consider cleaning up old images.
          </div>
        )}
      </div>

      {/* Action Buttons */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <button
          onClick={handleExport}
          disabled={exporting}
          className="flex items-center justify-center gap-2 p-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
        >
          <Download className="h-5 w-5" />
          {exporting ? 'Exporting...' : 'Export Data'}
        </button>

        <label className="flex items-center justify-center gap-2 p-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors cursor-pointer">
          <Upload className="h-5 w-5" />
          {importing ? 'Importing...' : 'Import Data'}
          <input
            type="file"
            accept=".json"
            onChange={handleImport}
            className="hidden"
            disabled={importing}
          />
        </label>

        <button
          onClick={handleCleanup}
          className="flex items-center justify-center gap-2 p-3 bg-yellow-600 text-white rounded-lg hover:bg-yellow-700 transition-colors"
        >
          <Trash2 className="h-5 w-5" />
          Clean Old Images
        </button>

        <button
          onClick={handleClearAll}
          className="flex items-center justify-center gap-2 p-3 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
        >
          <Trash2 className="h-5 w-5" />
          Clear All Data
        </button>
      </div>
    </div>
  );
};

export default StorageManager;