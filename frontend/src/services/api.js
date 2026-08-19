const API_URL = 'http://localhost:8000/api';

export const api = {
  analyze: async (file) => {
    const formData = new FormData();
    formData.append('file', file);
    
    const response = await fetch(`${API_URL}/analyze`, {
      method: 'POST',
      body: formData,
    });
    
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.detail || 'Failed to analyze data');
    }
    
    return data;
  },
  
  getReport: async (analysisId) => {
    const response = await fetch(`${API_URL}/report/${analysisId}`);
    
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.detail || 'Failed to fetch report');
    }
    
    return data;
  },
  
  getModelMetrics: async () => {
    const response = await fetch(`${API_URL}/model-metrics`);
    
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.detail || 'Failed to fetch model metrics');
    }
    
    return data;
  },
  
  getDashboardMetrics: async () => {
    const response = await fetch(`${API_URL}/dashboard-metrics`);
    
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.detail || 'Failed to fetch dashboard metrics');
    }
    
    return data;
  }
};
