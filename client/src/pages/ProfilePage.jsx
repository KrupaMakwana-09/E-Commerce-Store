import { useState, useEffect } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { User, Lock, ShieldCheck, LogOut } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'

export default function ProfilePage() {
  const { user, loading, isAuthenticated, isAdmin, updateProfile, changePassword, logout } = useAuth()
  const { showToast } = useToast()
  const navigate = useNavigate()

  const [profileForm, setProfileForm] = useState({ fullName: '', phone: '' })
  const [savingProfile, setSavingProfile] = useState(false)

  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' })
  const [savingPw, setSavingPw] = useState(false)
  const [pwError, setPwError] = useState('')

  useEffect(() => {
    if (user) {
      setProfileForm({ fullName: user.fullName || '', phone: user.phone || '' })
    }
  }, [user])

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center bg-[#FAF8F5] text-xs uppercase tracking-[0.22em] text-[#756F66]">
        Verifying session...
      </div>
    )
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }

  const handleProfileSubmit = async (e) => {
    e.preventDefault()
    setSavingProfile(true)
    const res = await updateProfile(profileForm)
    setSavingProfile(false)
    if (!res.ok) {
      showToast(res.message, 'error')
      return
    }
    showToast(res.message || 'Profile updated.')
  }

  const handlePasswordSubmit = async (e) => {
    e.preventDefault()
    setPwError('')
    if (pwForm.newPassword.length < 6) {
      setPwError('New password must be at least 6 characters.')
      return
    }
    if (pwForm.newPassword !== pwForm.confirmPassword) {
      setPwError('New passwords do not match.')
      return
    }
    setSavingPw(true)
    const res = await changePassword({
      currentPassword: pwForm.currentPassword,
      newPassword: pwForm.newPassword,
    })
    setSavingPw(false)
    if (!res.ok) {
      setPwError(res.message)
      return
    }
    setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' })
    showToast(res.message || 'Password updated successfully.')
  }

  const handleLogout = async () => {
    await logout()
    showToast('Signed out successfully.', 'info')
    navigate('/login')
  }

  return (
    <div className="bg-[#FAF8F5] min-h-[82vh] py-14 px-6">
      <div className="max-w-3xl mx-auto space-y-10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#E4DDD2]">
          <div>
            <p className="text-[10px] uppercase tracking-[0.32em] text-[#9A7C45]">Account Settings</p>
            <h1 className="font-serif text-4xl font-light text-[#121211] mt-2">
              {user.fullName}
            </h1>
            <p className="text-xs text-[#756F66] mt-1 flex items-center gap-2">
              {user.email}
              <span className="inline-flex items-center gap-1 px-2 py-0.5 border border-[#BFA065]/60 text-[10px] uppercase tracking-[0.16em] text-[#9A7C45]">
                {isAdmin && <ShieldCheck className="w-3 h-3" />}
                {user.role}
              </span>
            </p>
          </div>
          <button
            onClick={handleLogout}
            className="inline-flex items-center gap-2 px-5 py-2.5 border border-[#121211] text-[10px] uppercase tracking-[0.2em] hover:bg-[#121211] hover:text-[#FAF8F5] transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" /> Sign Out
          </button>
        </div>

        <section className="space-y-4">
          <h2 className="text-xs uppercase tracking-[0.24em] font-semibold flex items-center gap-2 text-[#121211]">
            <User className="w-4 h-4 text-[#9A7C45]" strokeWidth={1.5} /> Personal Details
          </h2>
          <form onSubmit={handleProfileSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-[#F3EFE9] border border-[#E4DDD2] p-6">
            <div>
              <label className="block text-[10px] uppercase tracking-[0.2em] text-[#756F66] mb-1.5">Full Name</label>
              <input
                required
                value={profileForm.fullName}
                onChange={(e) => setProfileForm((p) => ({ ...p, fullName: e.target.value }))}
                className="w-full px-4 py-3 text-sm bg-[#FAF8F5] border border-[#CFC6B7] focus:border-[#121211] outline-none"
              />
            </div>
            <div>
              <label className="block text-[10px] uppercase tracking-[0.2em] text-[#756F66] mb-1.5">Phone Number</label>
              <input
                required
                type="tel"
                value={profileForm.phone}
                onChange={(e) => setProfileForm((p) => ({ ...p, phone: e.target.value }))}
                className="w-full px-4 py-3 text-sm bg-[#FAF8F5] border border-[#CFC6B7] focus:border-[#121211] outline-none"
              />
            </div>
            <div className="sm:col-span-2 flex justify-end pt-2">
              <button
                type="submit"
                disabled={savingProfile}
                className="btn-luxury px-8 py-3 bg-[#121211] text-[#FAF8F5] text-[10px] uppercase tracking-[0.22em] cursor-pointer disabled:opacity-60"
              >
                {savingProfile ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        </section>

        <section className="space-y-4">
          <h2 className="text-xs uppercase tracking-[0.24em] font-semibold flex items-center gap-2 text-[#121211]">
            <Lock className="w-4 h-4 text-[#9A7C45]" strokeWidth={1.5} /> Change Password
          </h2>
          <form onSubmit={handlePasswordSubmit} className="space-y-4 bg-[#F3EFE9] border border-[#E4DDD2] p-6">
            {pwError && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-xs text-rose-800">{pwError}</div>
            )}
            <div>
              <label className="block text-[10px] uppercase tracking-[0.2em] text-[#756F66] mb-1.5">Current Password</label>
              <input
                required
                type="password"
                value={pwForm.currentPassword}
                onChange={(e) => setPwForm((p) => ({ ...p, currentPassword: e.target.value }))}
                className="w-full px-4 py-3 text-sm bg-[#FAF8F5] border border-[#CFC6B7] focus:border-[#121211] outline-none"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] uppercase tracking-[0.2em] text-[#756F66] mb-1.5">New Password</label>
                <input
                  required
                  type="password"
                  value={pwForm.newPassword}
                  onChange={(e) => setPwForm((p) => ({ ...p, newPassword: e.target.value }))}
                  className="w-full px-4 py-3 text-sm bg-[#FAF8F5] border border-[#CFC6B7] focus:border-[#121211] outline-none"
                />
              </div>
              <div>
                <label className="block text-[10px] uppercase tracking-[0.2em] text-[#756F66] mb-1.5">Confirm New Password</label>
                <input
                  required
                  type="password"
                  value={pwForm.confirmPassword}
                  onChange={(e) => setPwForm((p) => ({ ...p, confirmPassword: e.target.value }))}
                  className="w-full px-4 py-3 text-sm bg-[#FAF8F5] border border-[#CFC6B7] focus:border-[#121211] outline-none"
                />
              </div>
            </div>
            <div className="flex justify-end pt-2">
              <button
                type="submit"
                disabled={savingPw}
                className="btn-luxury px-8 py-3 bg-[#121211] text-[#FAF8F5] text-[10px] uppercase tracking-[0.22em] cursor-pointer disabled:opacity-60"
              >
                {savingPw ? 'Updating...' : 'Update Password'}
              </button>
            </div>
          </form>
        </section>
      </div>
    </div>
  )
}
