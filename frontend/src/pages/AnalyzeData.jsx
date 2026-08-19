import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import FileUpload from '../components/upload/FileUpload';
import FileValidation from '../components/upload/FileValidation';
import { api } from '../services/api';
import { Loader2 } from 'lucide-react';

export default function AnalyzeData() {
  const navigate = useNavigate();
  const [file, setFile] = useState(null);
  const [validationResult, setValidationResult] = useState(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState(null);

  const handleFileSelect = async (selectedFile) => {
    setFile(selectedFile);
    setValidationResult(null);
    setAnalysisError(null);
    
    // Perform basic client-side validation first if needed,
    // but the real validation happens on the backend.
    try {
      // In a real app we might read headers first. 
      // For this implementation, we will just send it to a validation endpoint
      // or rely on the analyze endpoint to return validation errors before processing.
      
      // Let's simulate a quick client-side validation check by reading the first line
      const text = await selectedFile.slice(0, 1024).text();
      const firstLine = text.split('\n')[0];
      const headers = firstLine.split(',').map(h => h.trim());
      
      const requiredColumns = ['Battery', 'Cycle', 'Voltage_mean', 'Voltage_std', 'Current_mean', 'Current_std', 'Temp_mean', 'Temp_max', 'Duration_s', 'Capacity_Ah'];
      
      const missingColumns = requiredColumns.filter(col => !headers.includes(col));
      
      if (missingColumns.length > 0) {
        setValidationResult({
          isValid: false,
          missingColumns
        });
      } else {
        // Rough estimate of rows
        const rowCountEstimate = text.split('\n').length > 1 ? 'Many' : 'Few'; 
        setValidationResult({
          isValid: true,
          batteriesCount: 'Detected', 
          recordsCount: 'Detected', 
          columns: requiredColumns
        });
      }
    } catch (err) {
      setValidationResult({
        isValid: false,
        error: "Could not read file headers."
      });
    }
  };

  const handleAnalyze = async () => {
    if (!file) return;
    
    setIsAnalyzing(true);
    setAnalysisError(null);

    try {
      const response = await api.analyze(file);
      navigate(`/report/${response.analysis_id}`);
    } catch (error) {
      setAnalysisError(error.message || "An error occurred during analysis.");
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto py-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900">Analyze Battery Dataset</h1>
        <p className="text-slate-600 mt-2">
          Upload battery cycle data to predict Remaining Useful Life and identify batteries approaching End-of-Life.
        </p>
      </div>

      <FileUpload onFileSelect={handleFileSelect} disabled={isAnalyzing} />
      
      {file && (
        <FileValidation file={file} validationResult={validationResult} />
      )}

      {analysisError && (
        <div className="mt-6 p-4 rounded-md bg-red-50 border border-red-200">
          <p className="text-sm text-red-700">{analysisError}</p>
        </div>
      )}

      {validationResult?.isValid && (
        <div className="mt-8 flex justify-end">
          <button
            onClick={handleAnalyze}
            disabled={isAnalyzing}
            className={`inline-flex items-center px-6 py-3 border border-transparent text-base font-medium rounded-md shadow-sm text-white bg-slate-900 hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-slate-900 transition-colors ${
              isAnalyzing ? 'opacity-70 cursor-not-allowed' : ''
            }`}
          >
            {isAnalyzing ? (
              <>
                <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                Processing Analysis...
              </>
            ) : (
              'Run Battery Health Analysis'
            )}
          </button>
        </div>
      )}

      {isAnalyzing && (
        <div className="mt-8 bg-slate-50 rounded-xl p-6 border border-slate-200">
          <h3 className="text-sm font-medium text-slate-900 mb-4">Analyzing battery degradation patterns</h3>
          <div className="space-y-4">
            {['Processing cycle data', 'Engineering degradation features', 'Predicting Remaining Useful Life', 'Generating recommendations'].map((step, idx) => (
              <div key={idx} className="flex items-center text-sm">
                <div className="w-6 h-6 rounded-full bg-slate-200 flex items-center justify-center mr-3 text-slate-500 text-xs font-medium">
                  {idx + 1}
                </div>
                <span className="text-slate-600">{step}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
