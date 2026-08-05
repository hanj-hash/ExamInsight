import axios from 'axios';

const API_BASE_URL = 'http://127.0.0.1:8000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
});

// Automatically attach the JWT token to every request if the user is logged in
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('access_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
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

export const getPredictedPaper = (subject) => {
  const params = subject ? { subject } : {};
  return api.get('/papers/predicted_paper/', { params });
};

export const getStudyPlan = (subject) => {
  const params = subject ? { subject } : {};
  return api.get('/papers/study_plan/', { params });
};

// --- Auth ---
export const registerUser = (username, email, password) => {
  return api.post('/auth/register/', { username, email, password });
};

export const loginUser = (username, password) => {
  return api.post('/auth/login/', { username, password });
};

export const getCurrentUser = () => {
  return api.get('/auth/me/');
};

// --- Saved Reports & Notes ---
export const saveReport = (subject, reportType, reportData) => {
  return api.post('/saved-reports/', { subject, report_type: reportType, report_data: reportData });
};

export const getSavedReports = () => {
  return api.get('/saved-reports/');
};

export const createNote = (subject, topicName, noteText) => {
  return api.post('/notes/', { subject, topic_name: topicName, note_text: noteText });
};

export const getNotes = (subject) => {
  const params = subject ? { subject } : {};
  return api.get('/notes/', { params });
};

export default api;