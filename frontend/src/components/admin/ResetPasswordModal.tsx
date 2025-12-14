import { useState, useEffect } from 'react'
import { X, Copy, Check } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent } from '@/components/ui/card'
import { mockApi } from '@/api/mockApi'
import type { User } from '@/types'

interface ResetPasswordModalProps {
  isOpen: boolean
  onClose: () => void
  user: User
}

type PasswordOption = 'generate' | 'manual'

/**
 * Generate a random password
 */
function generateRandomPassword(): string {
  const length = 12
  const uppercase = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
  const lowercase = 'abcdefghijklmnopqrstuvwxyz'
  const numbers = '0123456789'
  const special = '!@#$%^&*'
  const all = uppercase + lowercase + numbers + special

  // Ensure at least one of each required type
  let password = ''
  password += uppercase[Math.floor(Math.random() * uppercase.length)]
  password += lowercase[Math.floor(Math.random() * lowercase.length)]
  password += numbers[Math.floor(Math.random() * numbers.length)]

  // Fill the rest randomly
  for (let i = password.length; i < length; i++) {
    password += all[Math.floor(Math.random() * all.length)]
  }

  // Shuffle the password
  return password
    .split('')
    .sort(() => Math.random() - 0.5)
    .join('')
}

/**
 * Validate password requirements
 */
function validatePassword(password: string): { valid: boolean; errors: string[] } {
  const errors: string[] = []

  if (password.length < 8) {
    errors.push('Minimum 8 characters')
  }
  if (!/[A-Z]/.test(password)) {
    errors.push('At least one uppercase letter')
  }
  if (!/[0-9]/.test(password)) {
    errors.push('At least one number')
  }

  return {
    valid: errors.length === 0,
    errors,
  }
}

export function ResetPasswordModal({ isOpen, onClose, user }: ResetPasswordModalProps) {
  const [passwordOption, setPasswordOption] = useState<PasswordOption>('generate')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [sendEmail, setSendEmail] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [generatedPassword, setGeneratedPassword] = useState<string | null>(null)
  const [passwordCopied, setPasswordCopied] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})

  // Reset form when modal opens/closes
  useEffect(() => {
    if (isOpen) {
      setPasswordOption('generate')
      setNewPassword('')
      setConfirmPassword('')
      setSendEmail(true)
      setErrors({})
      setGeneratedPassword(null)
      setPasswordCopied(false)
    }
  }, [isOpen])

  // Validate manual password
  useEffect(() => {
    if (passwordOption === 'manual' && newPassword) {
      const validation = validatePassword(newPassword)
      if (!validation.valid) {
        setErrors((prev) => ({
          ...prev,
          password: validation.errors[0],
        }))
      } else {
        setErrors((prev) => {
          const newErrors = { ...prev }
          delete newErrors.password
          return newErrors
        })
      }
    } else {
      setErrors((prev) => {
        const newErrors = { ...prev }
        delete newErrors.password
        return newErrors
      })
    }
  }, [newPassword, passwordOption])

  // Validate password match
  useEffect(() => {
    if (passwordOption === 'manual' && confirmPassword && newPassword !== confirmPassword) {
      setErrors((prev) => ({
        ...prev,
        confirmPassword: 'Passwords do not match',
      }))
    } else {
      setErrors((prev) => {
        const newErrors = { ...prev }
        delete newErrors.confirmPassword
        return newErrors
      })
    }
  }, [confirmPassword, newPassword, passwordOption])

  if (!isOpen) return null

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    // Validate manual password if selected
    if (passwordOption === 'manual') {
      if (!newPassword || !confirmPassword) {
        alert('Please fill in all password fields')
        return
      }

      const validation = validatePassword(newPassword)
      if (!validation.valid) {
        alert(`Password does not meet requirements: ${validation.errors.join(', ')}`)
        return
      }

      if (newPassword !== confirmPassword) {
        alert('Passwords do not match')
        return
      }
    }

    setIsSubmitting(true)

    try {
      // Generate password if needed
      let finalPassword = ''
      if (passwordOption === 'generate') {
        finalPassword = generateRandomPassword()
        setGeneratedPassword(finalPassword)
      } else {
        finalPassword = newPassword
      }

      // Call mock API
      await mockApi.users.resetPassword(String(user.id))

      // Show success message
      if (passwordOption === 'generate') {
        // Show success toast
        alert('Password reset successfully!')
        // Don't close modal yet - show password in success modal
      } else {
        alert('Password reset successfully!')
        onClose()
      }
    } catch (error) {
      console.error('Error resetting password:', error)
      alert(error instanceof Error ? error.message : 'Failed to reset password. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleCopyPassword = () => {
    if (generatedPassword) {
      navigator.clipboard.writeText(generatedPassword)
      setPasswordCopied(true)
      setTimeout(() => setPasswordCopied(false), 2000)
    }
  }

  const handleCloseSuccessModal = () => {
    setGeneratedPassword(null)
    onClose()
  }

  // Success modal showing generated password
  if (generatedPassword) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center">
        {/* Backdrop */}
        <div className="fixed inset-0 bg-black/50" onClick={handleCloseSuccessModal} />

        {/* Success Modal */}
        <div className="relative bg-white rounded-lg shadow-lg w-full max-w-md mx-4">
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-gray-200">
            <h2 className="text-2xl font-semibold text-navy">Password Reset Successful</h2>
            <Button
              variant="ghost"
              size="icon"
              onClick={handleCloseSuccessModal}
              className="h-8 w-8"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>

          {/* Content */}
          <div className="p-6 space-y-4">
            <p className="text-gray-700">
              Password has been reset for <strong>{user.name}</strong> ({user.email})
            </p>

            <div className="space-y-2">
              <label className="block text-sm font-medium text-gray-700">New Password:</label>
              <div className="flex items-center gap-2">
                <Input
                  type="text"
                  value={generatedPassword}
                  readOnly
                  className="font-mono text-sm"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={handleCopyPassword}
                  className="h-10 w-10"
                >
                  {passwordCopied ? (
                    <Check className="h-4 w-4 text-green-600" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                </Button>
              </div>
              {passwordCopied && (
                <p className="text-sm text-green-600">Password copied to clipboard!</p>
              )}
            </div>

            <div className="bg-amber-50 border border-amber-200 rounded-md p-4">
              <p className="text-sm text-amber-800">
                <strong>Important:</strong> Please copy this password and share it securely with
                the user. This password will not be shown again.
              </p>
            </div>

            {/* Actions */}
            <div className="flex justify-end gap-3 pt-4">
              <Button
                type="button"
                onClick={handleCloseSuccessModal}
                className="bg-yellow text-navy hover:bg-yellow/90"
              >
                Done
              </Button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div className="fixed inset-0 bg-black/50" onClick={onClose} />

      {/* Modal */}
      <div className="relative bg-white rounded-lg shadow-lg w-full max-w-2xl mx-4 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200 sticky top-0 bg-white z-10">
          <h2 className="text-2xl font-semibold text-navy">Reset Password</h2>
          <Button
            variant="ghost"
            size="icon"
            onClick={onClose}
            className="h-8 w-8"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Warning Message */}
          <Card className="bg-amber-50 border-amber-200">
            <CardContent className="pt-6">
              <p className="text-amber-800 font-medium mb-3">
                You are about to reset the password for:
              </p>
              <div className="space-y-1 text-amber-900">
                <p>
                  <strong>Name:</strong> {user.name}
                </p>
                <p>
                  <strong>Email:</strong> {user.email}
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Password Options */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-3">
              Password Options
            </label>
            <div className="space-y-3">
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="radio"
                  name="passwordOption"
                  value="generate"
                  checked={passwordOption === 'generate'}
                  onChange={(e) => setPasswordOption(e.target.value as PasswordOption)}
                  className="h-4 w-4 text-navy focus:ring-navy"
                />
                <span className="text-gray-700">Generate random password</span>
              </label>
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="radio"
                  name="passwordOption"
                  value="manual"
                  checked={passwordOption === 'manual'}
                  onChange={(e) => setPasswordOption(e.target.value as PasswordOption)}
                  className="h-4 w-4 text-navy focus:ring-navy"
                />
                <span className="text-gray-700">Set manual password</span>
              </label>
            </div>
          </div>

          {/* Manual Password Fields */}
          {passwordOption === 'manual' && (
            <div className="space-y-4">
              <div>
                <label htmlFor="newPassword" className="block text-sm font-medium text-gray-700 mb-1">
                  New Password <span className="text-red-500">*</span>
                </label>
                <Input
                  id="newPassword"
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className={errors.password ? 'border-red-500' : ''}
                />
                {errors.password && (
                  <p className="text-sm text-red-500 mt-1">{errors.password}</p>
                )}
              </div>

              <div>
                <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-700 mb-1">
                  Confirm Password <span className="text-red-500">*</span>
                </label>
                <Input
                  id="confirmPassword"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className={errors.confirmPassword ? 'border-red-500' : ''}
                />
                {errors.confirmPassword && (
                  <p className="text-sm text-red-500 mt-1">{errors.confirmPassword}</p>
                )}
              </div>

              {/* Password Requirements */}
              <Card className="bg-gray-50">
                <CardContent className="pt-6">
                  <p className="text-sm font-medium text-gray-700 mb-2">Password Requirements:</p>
                  <ul className="text-sm text-gray-600 space-y-1 list-disc list-inside">
                    <li className={newPassword.length >= 8 ? 'text-green-600' : ''}>
                      Minimum 8 characters
                    </li>
                    <li className={/[A-Z]/.test(newPassword) ? 'text-green-600' : ''}>
                      At least one uppercase letter
                    </li>
                    <li className={/[0-9]/.test(newPassword) ? 'text-green-600' : ''}>
                      At least one number
                    </li>
                  </ul>
                </CardContent>
              </Card>
            </div>
          )}

          {/* Notification Option */}
          <div>
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={sendEmail}
                onChange={(e) => setSendEmail(e.target.checked)}
                className="h-4 w-4 text-navy focus:ring-navy rounded border-gray-300"
              />
              <span className="text-gray-700">Send new password via email</span>
            </label>
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting}
              className="bg-yellow text-navy hover:bg-yellow/90 disabled:opacity-50"
            >
              {isSubmitting ? 'Resetting...' : 'Reset Password'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}

