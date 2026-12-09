// API Configuration
// Remove trailing slash if present
export const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5001/api').replace(/\/$/, '');
export const BASE_URL = API_URL.replace(/\/api$/, '');

export const resolveImageUrl = (img, fallback = '') => {
    if (!img || typeof img !== 'string') return fallback;
    const normalized = img.trim().replace(/\\/g, '/');
    if (!normalized) return fallback;
    if (normalized.startsWith('http://') || normalized.startsWith('https://') || normalized.startsWith('data:')) {
        return normalized;
    }
    const cleanPath = normalized.startsWith('/') ? normalized : `/${normalized}`;
    return `${BASE_URL}${cleanPath}`;
};

export default {
    API_URL,
    BASE_URL,
    resolveImageUrl
};
