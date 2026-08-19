import React from 'react';
import { CheckCircle, XCircle, AlertCircle, FileText } from 'lucide-react';

export default function FileValidation({ file, validationResult }) {
  if (!file) return null;

  const formatSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden mt-6">
      <div className="p-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
        <div className="flex items-center">
          <FileText className="w-5 h-5 text-slate-500 mr-2" />
          <div>
            <h3 className="text-sm font-medium text-slate-900">{file.name}</h3>
            <p className="text-xs text-slate-500">{formatSize(file.size)}</p>
          </div>
        </div>
        
        {validationResult && (
          <div className={`px-3 py-1 text-xs font-medium rounded-full border flex items-center ${
            validationResult.isValid 
              ? 'bg-emerald-50 text-emerald-700 border-emerald-200' 
              : 'bg-red-50 text-red-700 border-red-200'
          }`}>
            {validationResult.isValid ? (
              <><CheckCircle className="w-3 h-3 mr-1" /> Validated</>
            ) : (
              <><XCircle className="w-3 h-3 mr-1" /> Invalid format</>
            )}
          </div>
        )}
      </div>

      {validationResult && (
        <div className="p-4">
          {validationResult.isValid ? (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-slate-50 rounded-lg p-3 border border-slate-100">
                  <p className="text-xs text-slate-500 font-medium uppercase tracking-wider">Batteries Detected</p>
                  <p className="text-xl font-bold text-slate-900 mt-1">{validationResult.batteriesCount}</p>
                </div>
                <div className="bg-slate-50 rounded-lg p-3 border border-slate-100">
                  <p className="text-xs text-slate-500 font-medium uppercase tracking-wider">Cycle Records</p>
                  <p className="text-xl font-bold text-slate-900 mt-1">{validationResult.recordsCount}</p>
                </div>
              </div>
              <div>
                <p className="text-sm font-medium text-slate-900 mb-2">Required columns verified:</p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {validationResult.columns.map((col) => (
                    <div key={col} className="flex items-center text-sm text-slate-600">
                      <CheckCircle className="w-4 h-4 text-emerald-500 mr-1.5 flex-shrink-0" />
                      {col}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-red-50 border border-red-100 rounded-lg p-4">
              <div className="flex items-start">
                <AlertCircle className="w-5 h-5 text-red-600 mr-2 mt-0.5" />
                <div>
                  <h4 className="text-sm font-medium text-red-800">Missing required columns</h4>
                  <ul className="mt-2 space-y-1">
                    {validationResult.missingColumns?.map(col => (
                      <li key={col} className="text-sm text-red-700 flex items-center">
                        <span className="w-1.5 h-1.5 bg-red-400 rounded-full mr-2"></span>
                        {col}
                      </li>
                    ))}
                  </ul>
                  {validationResult.error && (
                    <p className="text-sm text-red-700 mt-2">{validationResult.error}</p>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
