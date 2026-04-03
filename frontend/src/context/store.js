import { create } from 'zustand'

export const useAuthStore = create((set) => ({
    user: localStorage.getItem('user') ? JSON.parse(localStorage.getItem('user')) : null,
    token: localStorage.getItem('token') || null,
    isAuthenticated: Boolean(localStorage.getItem('token')),

    setUser: (user) => {
        localStorage.setItem('user', JSON.stringify(user))
        set({ user, isAuthenticated: true })
    },

    setToken: (token) => {
        localStorage.setItem('token', token)
        set({ token, isAuthenticated: true })
    },

    logout: () => {
        localStorage.removeItem('user')
        localStorage.removeItem('token')
        set({ user: null, token: null, isAuthenticated: false })
    },
}))

export const useNotificationStore = create((set) => ({
    notifications: [],
    unreadCount: 0,

    setNotifications: (notifications) => set({ notifications }),

    addNotification: (notification) => set((state) => ({
        notifications: [notification, ...state.notifications],
        unreadCount: state.unreadCount + 1,
    })),

    setUnreadCount: (count) => set({ unreadCount: count }),

    markAsRead: (id) => set((state) => ({
        notifications: state.notifications.map((n) =>
            n.id === id ? { ...n, is_read: true } : n
        ),
        unreadCount: Math.max(0, state.unreadCount - 1),
    })),
}))
