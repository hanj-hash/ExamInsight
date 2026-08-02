import axios from 'axios';

const API_BASE_URL = 'http://127.0.0.1:8000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
});

export const uploadPaper = (formData) => {
  return api.post('/papers/', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
};

export const extractQuestions = (paperId) => {
  return api.post(`/papers/${paperId}/extract_questions/`);
};

export const getPapers = () => {
  return api.get('/papers/');
};

export const getPaperDetail = (paperId) => {
  return api.get(`/papers/${paperId}/`);
};


export const getPriorityReport = (subject) => {
  const params = subject ? { subject } : {};
  return api.get('/papers/priority_report/', { params });
};

export default api;