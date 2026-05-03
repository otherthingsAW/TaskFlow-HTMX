import axios from 'axios';
import {
  User,
  Token,
  List,
  ListWithCards,
  KanbanResponse,
  Card,
  CardDetail,
  CardCreate,
  CardUpdate,
  CardMove,
  UserSettings,
  UserSettingsUpdate,
  ActivityListResponse,
  LoginForm,
  RegisterForm,
} from '@/types';

const api = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export const authApi = {
  login: async (data: LoginForm): Promise<Token> => {
    const formData = new FormData();
    formData.append('username', data.username);
    formData.append('password', data.password);
    const response = await api.post('/auth/login', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  },

  register: async (data: RegisterForm): Promise<User> => {
    const response = await api.post('/auth/register', data);
    return response.data;
  },

  getCurrentUser: async (): Promise<User> => {
    const response = await api.get('/auth/me');
    return response.data;
  },
};

export const listApi = {
  getAll: async (): Promise<List[]> => {
    const response = await api.get('/lists/');
    return response.data;
  },

  getById: async (id: number): Promise<ListWithCards> => {
    const response = await api.get(`/lists/${id}`);
    return response.data;
  },

  create: async (data: Omit<List, 'id' | 'created_at' | 'updated_at'>): Promise<List> => {
    const response = await api.post('/lists/', data);
    return response.data;
  },

  update: async (id: number, data: Partial<List>): Promise<List> => {
    const response = await api.put(`/lists/${id}`, data);
    return response.data;
  },

  delete: async (id: number): Promise<void> => {
    await api.delete(`/lists/${id}`);
  },
};

export const cardApi = {
  getKanban: async (): Promise<KanbanResponse> => {
    const response = await api.get('/cards/kanban');
    return response.data;
  },

  getById: async (id: number): Promise<CardDetail> => {
    const response = await api.get(`/cards/${id}`);
    return response.data;
  },

  create: async (data: CardCreate): Promise<Card> => {
    const response = await api.post('/cards/', data);
    return response.data;
  },

  update: async (id: number, data: CardUpdate): Promise<Card> => {
    const response = await api.put(`/cards/${id}`, data);
    return response.data;
  },

  move: async (id: number, data: CardMove): Promise<Card> => {
    const response = await api.post(`/cards/${id}/move`, data);
    return response.data;
  },

  delete: async (id: number): Promise<void> => {
    await api.delete(`/cards/${id}`);
  },
};

export const settingsApi = {
  get: async (): Promise<UserSettings> => {
    const response = await api.get('/settings/');
    return response.data;
  },

  update: async (data: UserSettingsUpdate): Promise<UserSettings> => {
    const response = await api.put('/settings/', data);
    return response.data;
  },
};

export const activitiesApi = {
  getAll: async (params?: {
    limit?: number;
    cursor?: string;
    user_id?: number;
    card_id?: number;
  }): Promise<ActivityListResponse> => {
    const response = await api.get('/activities/', { params });
    return response.data;
  },

  getById: async (id: number): Promise<Activity> => {
    const response = await api.get(`/activities/${id}`);
    return response.data;
  },
};

export default api;
