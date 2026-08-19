import React, { useState } from 'react';
import { Upload, FileType, CheckCircle, XCircle, AlertCircle } from 'lucide-react';

export default function FileUpload({ onFileSelect, disabled }) {
  const [dragActive, setDragActive] = useState(false);
  const [error, setError] = useState(null);

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (disabled) return;

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      validateAndSelectFile(e.dataTransfer.files[0]);
    }
  };

  const handleChange = (e) => {
    e.preventDefault();
    if (disabled) return;

    if (e.target.files && e.target.files[0]) {
      validateAndSelectFile(e.target.files[0]);
    }
  };

  const validateAndSelectFile = (file) => {
    setError(null);
    if (file.type !== "text/csv" && !file.name.endsWith('.csv')) {
      setError("Please upload a valid CSV file.");
      return;
    }
    // Size check, e.g., 50MB
    if (file.size > 50 * 1024 * 1024) {
      setError("File is too large (max 50MB).");
      return;
    }
    
    onFileSelect(file);
  };

  return (
    <div className="w-full">
      <div 
        className={`relative border-2 border-dashed rounded-xl p-12 text-center transition-all ${
          dragActive ? 'border-slate-800 bg-slate-50' : 'border-slate-300 hover:border-slate-400 bg-white'
        } ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
      >
        <input 
          type="file" 
          accept=".csv"
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
          onChange={handleChange}
          disabled={disabled}
        />
        <div className="flex flex-col items-center justify-center space-y-4">
          <div className={`p-4 rounded-full ${dragActive ? 'bg-slate-200' : 'bg-slate-100'}`}>
            <Upload className="w-8 h-8 text-slate-600" />
          </div>
          <div>
            <p className="text-lg font-medium text-slate-900">
              Drag and drop your CSV file here
            </p>
            <p className="text-sm text-slate-500 mt-1">
              or click to browse files
            </p>
          </div>
          <div className="flex items-center text-xs text-slate-400 bg-slate-50 px-3 py-1 rounded-full border border-slate-200 mt-4">
            <FileType className="w-3 h-3 mr-1" />
            CSV files only
          </div>
        </div>
      </div>
      
      {error && (
        <div className="mt-4 p-4 rounded-md bg-red-50 flex items-start border border-red-100">
          <AlertCircle className="w-5 h-5 text-red-600 mr-2 flex-shrink-0 mt-0.5" />
          <p className="text-sm text-red-800">{error}</p>
        </div>
      )}
    </div>
  );
}
