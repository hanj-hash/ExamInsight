import axios from 'axios';

const API_BASE_URL = 'http://localhost:8000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
});

export const getMyPapers = () => {
  return api.get('/papers/my_papers/');
};

// --- Downloads (using dedicated /exports/ endpoints) ---
export const downloadPredictedPaper = async (subject, format) => {
  const response = await api.get('/exports/predicted-paper/', {
    params: { subject, format },
    responseType: 'blob',
  });
  return response.data;
};

export const downloadPriorityReport = async (subject, format) => {
  const response = await api.get('/exports/priority-report/', {
    params: { subject, format },
    responseType: 'blob',
  });
  return response.data;
};

export const parseBlobError = async (error) => {
  if (error.response && error.response.data instanceof Blob) {
    try {
      const text = await error.response.data.text();
      const parsed = JSON.parse(text);
      return parsed.error || parsed.detail || 'Download failed.';
    } catch {
      return 'Download failed.';
    }
  }
  return error.message || 'Download failed.';
};

export function triggerFileDownload(blob, filename) {
  if (!blob) return;
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  setTimeout(() => {
    link.remove();
    window.URL.revokeObjectURL(url);
  }, 150);
}

// Automatically attach the JWT token to every request if the user is logged in
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('access_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Auto-refresh expired tokens instead of silently logging the user out
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      const refreshToken = localStorage.getItem('refresh_token');
      if (refreshToken) {
        try {
          const res = await axios.post(`${API_BASE_URL}/auth/refresh/`, { refresh: refreshToken });
          localStorage.setItem('access_token', res.data.access);
          originalRequest.headers.Authorization = `Bearer ${res.data.access}`;
          return api(originalRequest);
        } catch (refreshError) {
          localStorage.removeItem('access_token');
          localStorage.removeItem('refresh_token');
        }
      }
    }
    return Promise.reject(error);
  }
);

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

export const deleteSavedReport = (id) => {
  return api.delete(`/saved-reports/${id}/`);
};

export const createNote = (subject, topicName, noteText) => {
  return api.post('/notes/', { subject, topic_name: topicName, note_text: noteText });
};

export const getNotes = (subject) => {
  const params = subject ? { subject } : {};
  return api.get('/notes/', { params });
};

export const deleteNote = (id) => {
  return api.delete(`/notes/${id}/`);
};

export const deleteSubject = (subject) => {
  return api.post('/papers/delete_subject/', { subject });
};

export const renameSubject = (oldSubject, newSubject) => {
  return api.post('/papers/rename_subject/', { old_subject: oldSubject, new_subject: newSubject });
};

export default api;