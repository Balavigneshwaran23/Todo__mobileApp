import { API_BASE_URL } from '@env';

// Force the correct IP address for network access
const API_URL = API_BASE_URL || 'http://10.73.2.11:3000/api';

console.log('API Configuration:', {
  API_BASE_URL_ENV: API_BASE_URL,
  FINAL_API_URL: API_URL
});

export const apiRequest = async (endpoint, options = {}) => {
  const url = `${API_URL}${endpoint}`;
  
  const defaultOptions = {
    headers: {
      'Content-Type': 'application/json',
    },
  };

  const config = {
    ...defaultOptions,
    ...options,
    headers: {
      ...defaultOptions.headers,
      ...options.headers,
    },
  };

  try {
    console.log(`API Request: ${config.method || 'GET'} ${url}`);
    
    const response = await fetch(url, config);
    
    // Handle non-200 status codes
    if (!response.ok) {
      let errorMessage;
      try {
        const errorData = await response.json();
        errorMessage = errorData.message || `HTTP error! status: ${response.status}`;
      } catch (jsonError) {
        errorMessage = `HTTP error! status: ${response.status}`;
      }
      
      // Specific handling for common error codes
      switch (response.status) {
        case 400:
          throw new Error(`Validation failed: ${errorMessage}`);
        case 401:
          throw new Error('Unauthorized: Please log in again');
        case 404:
          throw new Error('Resource not found');
        case 422:
          throw new Error(`Validation error: ${errorMessage}`);
        case 500:
          throw new Error('Server error: Please try again later');
        default:
          throw new Error(errorMessage);
      }
    }
    
    // Handle non-JSON responses
    const contentType = response.headers.get('content-type');
    if (!contentType || !contentType.includes('application/json')) {
      throw new Error('Server returned non-JSON response');
    }

    const data = await response.json();
    console.log(`API Response: ${endpoint}`, data.success ? 'Success' : 'Failed');
    
    return data;
  } catch (error) {
    console.error('API Request Error:', error);
    throw error;
  }
};

export const handleApiError = (error) => {
  if (error.message.includes('Network request failed') || error.message.includes('TypeError')) {
    return 'Network error. Please check your internet connection and try again.';
  }
  
  if (error.message.includes('JSON')) {
    return 'Server error. Please try again later.';
  }
  
  if (error.message.includes('Validation failed')) {
    return 'Please check your input and try again.';
  }
  
  if (error.message.includes('Unauthorized')) {
    return 'Session expired. Please log in again.';
  }
  
  return error.message || 'An unexpected error occurred';
};
