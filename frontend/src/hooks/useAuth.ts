// Example custom hook - to be implemented
import { useState } from 'react'

export function useAuth() {
  const [user, setUser] = useState(null)
  
  return {
    user,
    setUser,
    isAuthenticated: !!user,
  }
}

