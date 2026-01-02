import axios from 'axios';
import { API_BASE_URL } from '../utils/constants';
import toast from 'react-hot-toast';

// Main API instance for regular requests
const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  }
});

// Separate API instance for file uploads with longer timeout
const uploadApi = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  timeout: 120000, // 2 minutes for file uploads
});

// Request interceptor for main API
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    
    if (config.data instanceof FormData) {
      delete config.headers['Content-Type'];
    }
    
    if (import.meta.env.DEV) {
      console.log(`🔄 ${config.method?.toUpperCase()} ${config.url}`, config.data || '');
    }
    
    return config;
  },
  (error) => {
    console.error('❌ Request Error:', error);
    return Promise.reject(error);
  }
);

// Request interceptor for upload API
uploadApi.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    
    if (config.data instanceof FormData) {
      delete config.headers['Content-Type'];
    }
    
    if (import.meta.env.DEV) {
      console.log(`📤 UPLOAD ${config.method?.toUpperCase()} ${config.url}`, {
        hasFile: config.data instanceof FormData,
        timeout: config.timeout
      });
    }
    
    return config;
  },
  (error) => {
    console.error('❌ Upload Request Error:', error);
    return Promise.reject(error);
  }
);

// Response interceptor for main API
api.interceptors.response.use(
  (response) => {
    if (import.meta.env.DEV) {
      console.log(`✅ ${response.status} ${response.config.url}`);
    }
    return response;
  },
  (error) => {
    const errorDetails = {
      url: error.config?.url,
      method: error.config?.method,
      status: error.response?.status,
      data: error.response?.data,
      message: error.message,
      code: error.code
    };

    console.error('❌ API Error:', errorDetails);

    if (error.response) {
      const { status, data } = error.response;
      
      switch (status) {
        case 400:
          toast.error(data?.message || 'Bad request');
          break;
        case 401:
          localStorage.removeItem('token');
          localStorage.removeItem('user');
          if (window.location.pathname !== '/login') {
            window.location.href = '/login';
          }
          break;
        case 403:
          toast.error('Access forbidden');
          break;
        case 404:
          // Don't show toast for 404, handle it in components
          break;
        case 413:
          toast.error('File too large. Please try a smaller file.');
          break;
        case 500:
          toast.error('Server error. Please try again.');
          break;
        default:
          if (data?.message && !error.config?.skipToast) {
            toast.error(data.message);
          }
      }
    } else if (error.request) {
      if (error.code === 'ECONNABORTED') {
        toast.error('Request timeout. Please try again.');
      } else {
        toast.error('No response from server. Please check your connection.');
      }
    } else {
      toast.error('An unexpected error occurred.');
    }

    return Promise.reject(error);
  }
);

// Response interceptor for upload API
uploadApi.interceptors.response.use(
  (response) => {
    if (import.meta.env.DEV) {
      console.log(`✅ UPLOAD SUCCESS ${response.status} ${response.config.url}`);
    }
    return response;
  },
  (error) => {
    const errorDetails = {
      url: error.config?.url,
      method: error.config?.method,
      status: error.response?.status,
      data: error.response?.data,
      message: error.message,
      code: error.code
    };

    console.error('❌ UPLOAD Error:', errorDetails);

    if (error.response) {
      const { status, data } = error.response;
      
      switch (status) {
        case 400:
          toast.error(data?.message || 'Invalid file or data');
          break;
        case 401:
          localStorage.removeItem('token');
          localStorage.removeItem('user');
          if (window.location.pathname !== '/login') {
            window.location.href = '/login';
          }
          break;
        case 413:
          toast.error('File too large. Please try a smaller file.');
          break;
        case 500:
          toast.error('Upload failed. Please try again.');
          break;
        default:
          if (data?.message) {
            toast.error(data.message);
          }
      }
    } else if (error.request) {
      if (error.code === 'ECONNABORTED') {
        toast.error('Upload timeout. Please try with a smaller file.');
      } else {
        toast.error('No response from server. Please check your connection.');
      }
    } else {
      toast.error('Upload failed. Please try again.');
    }

    return Promise.reject(error);
  }
);

// Auth API
export const authAPI = {
  login: (email, password) => api.post('/user/signin', { email, password }),
  
  register: (userData) => {
    const payload = {
      name: userData.name,
      email: userData.email,
      password: userData.password,
      role: userData.role || 'student'
    };
    return api.post('/user/signup', payload);
  },
  
  logout: () => api.post('/user/logout'),
  getProfile: () => api.get('/user/profile'),
  
  updateProfile: (profileData) => {
    if (profileData instanceof FormData) {
      return uploadApi.patch('/user/profile', profileData);
    }
    return api.patch('/user/profile', profileData);
  },
};

// Course API - REAL Backend Calls
export const courseAPI = {
  // Create new course
  create: async (courseData) => {
    try {
      console.log('🔄 Creating course with data:', courseData);
      
      let response;
      if (courseData instanceof FormData) {
        // Log FormData contents for debugging
        for (let [key, value] of courseData.entries()) {
          console.log(`📦 Course FormData: ${key} =`, value);
        }
        response = await uploadApi.post('/courses/create', courseData);
      } else {
        response = await api.post('/courses/create', courseData);
      }
      
      console.log('✅ Course creation response:', response.data);
      return response;
      
    } catch (error) {
      console.error('❌ Course creation failed:', {
        message: error.message,
        response: error.response?.data,
        status: error.response?.status
      });
      throw error;
    }
  },

  // Get instructor's courses
  getInstructorCourses: () => api.get('/courses/instructor/my-courses'),

  // Get course by ID for students/public (published courses only)
  getById: (courseId) => {
    return api.get(`/courses/${courseId}`);
  },

  // Get course by ID for instructors (all courses including drafts)
  getCourseForInstructor: (courseId) => {
    return api.get(`/courses/${courseId}/manage`);
  },

  // Update course
  update: async (courseId, courseData) => {
    try {
      console.log('🔄 Updating course:', courseId);
      
      let response;
      if (courseData instanceof FormData) {
        response = await uploadApi.patch(`/courses/${courseId}`, courseData);
      } else {
        response = await api.patch(`/courses/${courseId}`, courseData);
      }
      
      console.log('✅ Course update response:', response.data);
      return response;
      
    } catch (error) {
      console.error('❌ Course update failed:', {
        message: error.message,
        response: error.response?.data,
        status: error.response?.status
      });
      throw error;
    }
  },

  // Add lecture to course
  addLecture: async (courseId, lectureData, onUploadProgress = null) => {
    try {
      console.log('🔄 Adding lecture to course:', courseId);
      
      let response;
      if (lectureData instanceof FormData) {
        // Log FormData contents for debugging
        for (let [key, value] of lectureData.entries()) {
          if (key !== 'video') { // Don't log file content
            console.log(`📦 Lecture FormData: ${key} =`, value);
          } else {
            console.log(`📦 Lecture FormData: ${key} = [File]`);
          }
        }
        
        const config = {
          timeout: 120000,
          headers: {
            'Content-Type': 'multipart/form-data'
          }
        };
        
        // Add progress callback if provided
        if (onUploadProgress) {
          config.onUploadProgress = (progressEvent) => {
            const progress = Math.round(
              (progressEvent.loaded * 100) / progressEvent.total
            );
            onUploadProgress(progress);
          };
        }
        
        response = await uploadApi.post(`/courses/${courseId}/lectures`, lectureData, config);
      } else {
        response = await api.post(`/courses/${courseId}/lectures`, lectureData, {
          timeout: 60000
        });
      }
      
      console.log('✅ Lecture added successfully:', response.data);
      return response;
      
    } catch (error) {
      console.error('❌ Lecture creation failed:', {
        message: error.message,
        code: error.code,
        response: error.response?.data,
        status: error.response?.status,
      });
      throw error;
    }
  },

  // Publish course
  publish: (courseId) => api.patch(`/courses/${courseId}/publish`),

  // Get all courses (REAL backend call)
  getAll: async (filters = {}) => {
    try {
      console.log('📚 Fetching courses from backend');
      const response = await api.get('/courses', { params: filters });
      return response;
    } catch (error) {
      console.error('Error fetching courses:', error);
      throw error;
    }
  },

  // Get course lectures (REAL backend call)
  getLectures: async (courseId) => {
    try {
      console.log(`📚 Fetching lectures for course ${courseId} from backend`);
      const response = await api.get(`/courses/${courseId}/lectures`);
      return response;
    } catch (error) {
      console.error(`Error fetching lectures for course ${courseId}:`, error);
      throw error;
    }
  },

  // Update lecture
  updateLecture: async (courseId, lectureId, lectureData) => {
    try {
      console.log('🔄 Updating lecture:', { courseId, lectureId });
      
      let response;
      if (lectureData instanceof FormData) {
        response = await uploadApi.patch(`/courses/${courseId}/lectures/${lectureId}`, lectureData);
      } else {
        response = await api.patch(`/courses/${courseId}/lectures/${lectureId}`, lectureData);
      }
      
      console.log('✅ Lecture update response:', response.data);
      return response;
      
    } catch (error) {
      console.error('❌ Lecture update failed:', error);
      throw error;
    }
  },

  // Delete lecture
  deleteLecture: async (courseId, lectureId) => {
    try {
      console.log('🗑️ Deleting lecture:', { courseId, lectureId });
      const response = await api.delete(`/courses/${courseId}/lectures/${lectureId}`);
      console.log('✅ Lecture deleted successfully');
      return response;
    } catch (error) {
      console.error('❌ Lecture deletion failed:', error);
      throw error;
    }
  },

  // Enroll in course (REAL backend call)
  enroll: async (courseId) => {
    try {
      console.log(`📚 Enrolling in course ${courseId}`);
      const response = await api.post(`/courses/${courseId}/enroll`);
      return response;
    } catch (error) {
      console.error(`Error enrolling in course ${courseId}:`, error);
      throw error;
    }
  },

  // Get enrolled courses for student
  getEnrolledCourses: () => api.get('/courses/enrolled/my-courses'),

  // Search courses
  search: async (query, filters = {}) => {
    try {
      console.log(`🔍 Searching courses: ${query}`);
      const response = await api.get('/courses/search', { 
        params: { query, ...filters } 
      });
      return response;
    } catch (error) {
      console.error('Error searching courses:', error);
      throw error;
    }
  },

  // Get popular courses
  getPopular: async () => {
    try {
      console.log('📚 Fetching popular courses');
      const response = await api.get('/courses/popular');
      return response;
    } catch (error) {
      console.error('Error fetching popular courses:', error);
      throw error;
    }
  },

  // Get courses by category
  getByCategory: async (category) => {
    try {
      console.log(`📚 Fetching courses by category: ${category}`);
      const response = await api.get('/courses/category/' + category);
      return response;
    } catch (error) {
      console.error(`Error fetching courses by category ${category}:`, error);
      throw error;
    }
  }
};

// Certificate API with proper error handling
export const certificateAPI = {
  // Test endpoint (no auth required)
  test: () => api.get('/certificates/test'),
  
  // Auth check
  authCheck: () => api.get('/certificates/auth-check'),
  
  // Debug enrollment endpoint
  debugEnrollment: (courseId) => api.get(`/certificates/debug/enrollment/${courseId}`, { skipToast: true }),
  
  getMyCertificates: () => api.get('/certificates/my-certificates'),
  
  getCourseCertificateStatus: async (courseId) => {
    try {
      console.log(`📝 Getting certificate status for course: ${courseId}`);
      const response = await api.get(`/certificates/course/${courseId}/status`);
      console.log('✅ Certificate status response:', response.data);
      return response;
    } catch (error) {
      console.error('❌ Certificate status error:', {
        message: error.message,
        status: error.response?.status,
        data: error.response?.data
      });
      
      // For development, return a fallback
      if (error.response?.status === 404) {
        console.log('📝 Certificate status endpoint not found, returning mock data');
        return {
          data: {
            success: true,
            data: {
              isEligible: false,
              isCompleted: false,
              completionPercentage: 0,
              minimumRequired: 80,
              hasCertificate: false,
              certificate: null,
              certificateEnabled: true,
              isEnrolled: true
            }
          }
        };
      }
      throw error;
    }
  },
  
  generateCertificate: (courseId) => 
    api.post(`/certificates/course/${courseId}/generate`),
  
  // Test certificate generation (debug endpoint)
  testGenerate: (courseId) => 
    api.post(`/certificates/test-generate/${courseId}`, { skipToast: true }),
  
  // Debug endpoint
  debugGenerate: (courseId) => 
    api.post(`/certificates/debug/generate/${courseId}`, { skipToast: true }),
  
  getCertificateById: (certificateId) => 
    api.get(`/certificates/${certificateId}`),
  
  verifyCertificate: (verificationCode) => 
    api.get(`/certificates/verify/${verificationCode}`),
  
  downloadCertificate: (certificateId) => 
    api.get(`/certificates/${certificateId}/download`, { 
      responseType: 'blob' 
    })
};

// Payment API
export const paymentAPI = {
  createOrder: (courseId) => api.post('/payments/create-order', { courseId }),
  verifyPayment: (paymentData) => api.post('/payments/verify', paymentData),
  getPaymentHistory: () => api.get('/payments/history'),
};

// Progress API - FIXED ENDPOINTS
export const progressAPI = {
  // Get progress for a specific course
  getProgress: async (courseId) => {
    try {
      console.log(`📊 Fetching progress for course ${courseId}`);
      const response = await api.get(`/progress/course-progress/${courseId}`);
      console.log('✅ Progress response:', response.data);
      return response;
    } catch (error) {
      console.error(`❌ Error fetching progress for course ${courseId}:`, {
        message: error.message,
        status: error.response?.status,
        url: error.config?.url
      });
      throw error;
    }
  },

  // Update progress
  updateProgress: async (courseId, progressData) => {
    try {
      console.log(`📊 Updating progress for course ${courseId}`);
      const response = await api.patch(`/progress/course-progress/${courseId}`, progressData);
      return response;
    } catch (error) {
      console.error(`❌ Error updating progress for course ${courseId}:`, error);
      throw error;
    }
  },

  // Mark lecture complete
  markLectureComplete: async (courseId, lectureId) => {
    try {
      console.log(`📊 Marking lecture ${lectureId} as complete`);
      const response = await api.post(`/progress/course-progress/${courseId}/lectures/${lectureId}/complete`);
      console.log('✅ Lecture marked as complete:', response.data);
      return response;
    } catch (error) {
      console.error(`❌ Error marking lecture complete:`, error);
      throw error;
    }
  },

  // Get all courses progress
  getCourseProgress: () => api.get('/progress/courses'),
  
  // New debug method
  testProgressEndpoint: (courseId) => {
    console.log(`🧪 Testing progress endpoint for course: ${courseId}`);
    return api.get(`/progress/course-progress/${courseId}`, { skipToast: true });
  }
};

// Review API
export const reviewAPI = {
  create: (courseId, reviewData) => api.post(`/courses/${courseId}/reviews`, reviewData),
  update: (courseId, reviewId, reviewData) => api.patch(`/courses/${courseId}/reviews/${reviewId}`, reviewData),
  delete: (courseId, reviewId) => api.delete(`/courses/${courseId}/reviews/${reviewId}`),
  getCourseReviews: (courseId) => api.get(`/courses/${courseId}/reviews`),
  getUserReviews: () => api.get('/reviews/user'),
};

// Wishlist API
export const wishlistAPI = {
  add: (courseId) => api.post('/wishlist/add', { courseId }),
  remove: (courseId) => api.delete('/wishlist/remove', { data: { courseId } }),
  get: () => api.get('/wishlist'),
};

// Health check API
export const healthAPI = {
  check: () => api.get('/healthcheck'),
  server: () => api.get('/health'),
  debugRoutes: () => api.get('/api/v1/debug/all-routes'),
  debugMiddleware: () => api.get('/api/v1/debug/middleware')
};

// Utility functions
export const setAuthToken = (token) => {
  if (token) {
    localStorage.setItem('token', token);
    api.defaults.headers.Authorization = `Bearer ${token}`;
    uploadApi.defaults.headers.Authorization = `Bearer ${token}`;
  } else {
    localStorage.removeItem('token');
    delete api.defaults.headers.Authorization;
    delete uploadApi.defaults.headers.Authorization;
  }
};

export const setUserData = (user) => {
  if (user) {
    localStorage.setItem('user', JSON.stringify(user));
  } else {
    localStorage.removeItem('user');
  }
};

export const getUserData = () => {
  const user = localStorage.getItem('user');
  return user ? JSON.parse(user) : null;
};

// Export both API instances
export { api, uploadApi };

export default api;