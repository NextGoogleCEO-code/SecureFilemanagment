import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL || '/api';

// Patients API
export const patientAPI = {
  getAll: (params) => axios.get(`${API_URL}/patients`, { params }),
  getById: (id) => axios.get(`${API_URL}/patients/${id}`),
  create: (data) => axios.post(`${API_URL}/patients`, data),
  update: (id, data) => axios.put(`${API_URL}/patients/${id}`, data),
  delete: (id) => axios.delete(`${API_URL}/patients/${id}`),
  getFiles: (id) => axios.get(`${API_URL}/patients/${id}/files`)
};

// Hospitals API
export const hospitalAPI = {
  getAll: (params) => axios.get(`${API_URL}/hospitals`, { params }),
  getById: (id) => axios.get(`${API_URL}/hospitals/${id}`),
  create: (data) => axios.post(`${API_URL}/hospitals`, data),
  update: (id, data) => axios.put(`${API_URL}/hospitals/${id}`, data),
  delete: (id) => axios.delete(`${API_URL}/hospitals/${id}`),
  getDepartments: (id) => axios.get(`${API_URL}/hospitals/${id}/departments`)
};

// Files API
export const fileAPI = {
  upload: (formData) => axios.post(`${API_URL}/files/upload`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  getById: (id) => axios.get(`${API_URL}/files/${id}`, { responseType: 'blob' }),
  getByPatient: (patientId) => axios.get(`${API_URL}/files/patient/${patientId}`),
  getAll: (params) => axios.get(`${API_URL}/files`, { params }),
  update: (id, data) => axios.put(`${API_URL}/files/${id}`, data),
  delete: (id) => axios.delete(`${API_URL}/files/${id}`)
};

// Auth API
export const authAPI = {
  login: (credentials) => axios.post(`${API_URL}/auth/login`, credentials),
  register: (userData) => axios.post(`${API_URL}/auth/register`, userData),
  getMe: () => axios.get(`${API_URL}/auth/me`),
  updateProfile: (data) => axios.put(`${API_URL}/auth/update-profile`, data),
  changePassword: (data) => axios.put(`${API_URL}/auth/change-password`, data),
  getUsers: (params) => axios.get(`${API_URL}/auth/users`, { params })
};

export default {
  patientAPI,
  hospitalAPI,
  fileAPI,
  authAPI
};
