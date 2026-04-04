import api from './api'

export const authService = {
    signup: (data) => api.post('/auth/signup', data),
    login: (data) => api.post('/auth/login', data),
    signupWithInvite: (data) => api.post('/auth/signup-with-invite', data),
    getMe: () => api.get('/auth/me'),
}

export const propertyService = {
    createProperty: (data) => api.post('/properties/', data),
    getProperties: () => api.get('/properties/'),
    getProperty: (id) => api.get(`/properties/${id}`),
    updateProperty: (id, data) => api.put(`/properties/${id}`, data),
    deleteProperty: (id) => api.delete(`/properties/${id}`),
    assignTenant: (propertyId, data) => api.post(`/properties/${propertyId}/assign-tenant`, data),
    getPropertyTenants: (propertyId) => api.get(`/properties/${propertyId}/tenants`),
}

export const paymentService = {
    processPayment: (data) => api.post('/payments/', data),
    getPaymentHistory: (leaseId) => api.get(`/payments/${leaseId}`),
    checkDeclaration: (leaseId, month) => api.get(`/payments/check-declaration/${leaseId}/${month}`),
}

export const declarationService = {
    submitDeclaration: (data) => api.post('/declarations/monthly', data),
    getLeaseDeclarations: (leaseId) => api.get(`/declarations/monthly/${leaseId}`),
    getMonthDeclaration: (leaseId, month) => api.get(`/declarations/monthly/${leaseId}/${month}`),
}

export const issueService = {
    submitIssue: (data) => api.post('/issues/', data),
    getPropertyIssues: (propertyId) => api.get(`/issues/property/${propertyId}`),
    getIssue: (id) => api.get(`/issues/${id}`),
    updateIssue: (id, data) => api.put(`/issues/${id}`, data),
}

export const notificationService = {
    getNotifications: (limit = 50) => api.get('/notifications/', { params: { limit } }),
    markAsRead: (id) => api.put(`/notifications/${id}/read`),
    getUnreadCount: () => api.get('/notifications/unread/count'),
}

export const dashboardService = {
    getLandlordDashboard: () => api.get('/dashboard/landlord'),
    getTenantDashboard: () => api.get('/dashboard/tenant'),
    getPlatformEarnings: () => api.get('/dashboard/earnings'),
}

export const invitationService = {
    createInvitation: (data) => api.post('/invitations/', data),
    getInvitation: (token) => api.get(`/invitations/${token}`),
}

export const aiService = {
    getInsights: () => api.post('/ai/insights'),
}
