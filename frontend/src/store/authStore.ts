import { create } from 'zustand'
import type { User, UserRole } from '@/types'
import { users } from '@/api/mock/users'

interface AuthState {
  currentUser: User | null
  login: (userId: number) => void
  logout: () => void
  switchRole: (role: UserRole) => void
}

export const useAuthStore = create<AuthState>((set, get) => ({
  currentUser: null,
  
  login: (userId: number) => {
    const user = users.find((u) => u.id === userId)
    if (user) {
      set({ currentUser: user })
    } else {
      console.warn(`User with id ${userId} not found`)
    }
  },
  
  logout: () => {
    set({ currentUser: null })
  },
  
  switchRole: (role: UserRole) => {
    const user = users.find((u) => u.role === role)
    if (user) {
      set({ currentUser: user })
      console.log(`Switched to role ${role}, user:`, user)
    } else {
      console.error(`User with role ${role} not found. Available users:`, users.map(u => ({ id: u.id, role: u.role, name: u.name })))
    }
  },
}))

// Computed property: isAuthenticated
// Access via: useAuthStore((state) => state.currentUser !== null)
// Or use the convenience hook below
export const useIsAuthenticated = () => 
  useAuthStore((state) => state.currentUser !== null)
