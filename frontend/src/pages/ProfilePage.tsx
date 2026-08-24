import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { motion } from 'framer-motion';
import {
  RiUserLine, RiMailLine, RiLockLine, RiGlobalLine, RiNotificationLine,
  RiLogoutBoxLine, RiSaveLine, RiCheckLine, RiMoonLine, RiSunLine,
  RiCameraLine, RiEyeLine, RiEyeOffLine,
} from 'react-icons/ri';
import { useAuthStore } from '../store/authStore';
import { useUIStore } from '../store/uiStore';
import { getInitials, getAvatarColor } from '../utils/helpers';
import Input from '../components/ui/Input';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';

interface ProfileForm {
  name: string;
  email: string;
}

interface PasswordForm {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

const LANGUAGES = ['English', 'Tamil', 'Hindi', 'Telugu', 'Malayalam', 'Kannada'];

export default function ProfilePage() {
  const { user, updateUser, logout } = useAuthStore();
  const { darkMode, toggleDarkMode } = useUIStore();
  const navigate = useNavigate();
  const [profileSaved, setProfileSaved] = useState(false);
  const [passwordSaved, setPasswordSaved] = useState(false);
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [isEditingPassword, setIsEditingPassword] = useState(false);
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [notifications, setNotifications] = useState(user?.notificationSettings || {
    emailNotifications: true, meetingReminders: true, summaryReady: true, weeklyDigest: false,
  });

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        updateUser({ avatar: reader.result as string });
      };
      reader.readAsDataURL(file);
    }
  };

  const profileForm = useForm<ProfileForm>({ defaultValues: { name: user?.name || '', email: user?.email || '' } });
  const passForm = useForm<PasswordForm>();

  const onSaveProfile = async (data: ProfileForm) => {
    await new Promise(r => setTimeout(r, 700));
    updateUser({ name: data.name, email: data.email });
    setProfileSaved(true);
    setIsEditingProfile(false);
    setTimeout(() => setProfileSaved(false), 2500);
  };

  const onSavePassword = async (data: PasswordForm) => {
    // Verify current password against stored account
    const accounts: Record<string, { name: string; email: string; password: string; createdAt: string }> = 
      (() => { try { return JSON.parse(localStorage.getItem('meetwise_accounts') || '{}'); } catch { return {}; } })();
    const key = (user?.email || '').toLowerCase();
    const acc = accounts[key];
    if (acc && data.currentPassword !== acc.password) {
      passForm.setError('currentPassword', { message: 'Current password is incorrect' });
      return;
    }
    await new Promise(r => setTimeout(r, 700));
    // Update stored password
    if (acc) {
      acc.password = data.newPassword;
      accounts[key] = acc;
      localStorage.setItem('meetwise_accounts', JSON.stringify(accounts));
    }
    setPasswordSaved(true);
    setIsEditingPassword(false);
    passForm.reset();
    setTimeout(() => setPasswordSaved(false), 2500);
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  if (!user) return null;

  return (
    <div className="p-6 lg:p-8 max-w-3xl space-y-6">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-3xl font-bold text-white flex items-center gap-3">
          <RiUserLine className="text-indigo-400" /> Profile Settings
        </h1>
        <p className="text-gray-400 mt-1">Manage your account and preferences</p>
      </motion.div>

      {/* Avatar */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 }}
        className="bg-dark-card border border-dark-border rounded-2xl p-6">
        <div className="flex items-center gap-5">
          <div className="relative">
            {user.avatar ? (
              <img src={user.avatar} alt={user.name} className="w-20 h-20 rounded-2xl object-cover" />
            ) : (
              <div className={`w-20 h-20 rounded-2xl flex items-center justify-center text-white text-2xl font-bold ${getAvatarColor(user.name)}`}>
                {getInitials(user.name)}
              </div>
            )}
            <button 
              onClick={() => fileInputRef.current?.click()}
              className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-indigo-500 flex items-center justify-center shadow-lg hover:bg-indigo-600 transition-colors"
            >
              <RiCameraLine className="text-white text-xs" />
            </button>
            <input 
              type="file" 
              ref={fileInputRef} 
              onChange={handleAvatarChange} 
              accept="image/*" 
              className="hidden" 
            />
          </div>
          <div>
            <h2 className="text-white font-bold text-xl">{user.name}</h2>
            <p className="text-gray-400 text-sm">{user.email}</p>
            <div className="flex items-center gap-2 mt-2">
              <Badge variant="purple" size="md">{user.role}</Badge>
              <Badge variant="success" size="md">Active</Badge>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Profile Form */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.12 }}
        className="bg-dark-card border border-dark-border rounded-2xl p-6">
        <div className="flex items-center justify-between mb-5">
          <h3 className="text-white font-bold text-lg flex items-center gap-2">
            <RiUserLine className="text-indigo-400" /> Personal Information
          </h3>
          <button 
            onClick={() => {
              setIsEditingProfile(!isEditingProfile);
              if (isEditingProfile) profileForm.reset();
            }} 
            className="text-indigo-400 hover:text-indigo-300 text-sm font-medium transition-colors"
          >
            {isEditingProfile ? 'Cancel' : 'Edit'}
          </button>
        </div>
        <form onSubmit={profileForm.handleSubmit(onSaveProfile)} className="space-y-4">
          <Input
            label="Full Name"
            leftIcon={<RiUserLine />}
            disabled={!isEditingProfile}
            {...profileForm.register('name', { required: true, minLength: 2 })}
            error={profileForm.formState.errors.name?.message}
          />
          <Input
            label="Email Address"
            type="email"
            leftIcon={<RiMailLine />}
            disabled={!isEditingProfile}
            {...profileForm.register('email', { required: true })}
            error={profileForm.formState.errors.email?.message}
          />
          {isEditingProfile && (
            <Button
              type="submit"
              loading={profileForm.formState.isSubmitting}
              leftIcon={profileSaved ? <RiCheckLine /> : <RiSaveLine />}
              variant={profileSaved ? 'secondary' : 'primary'}
            >
              {profileSaved ? 'Saved!' : 'Save Changes'}
            </Button>
          )}
        </form>
      </motion.div>

      {/* Change Password */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.16 }}
        className="bg-dark-card border border-dark-border rounded-2xl p-6">
        <div className="flex items-center justify-between mb-5">
          <h3 className="text-white font-bold text-lg flex items-center gap-2">
            <RiLockLine className="text-purple-400" /> Change Password
          </h3>
          <button 
            onClick={() => {
              setIsEditingPassword(!isEditingPassword);
              if (isEditingPassword) passForm.reset();
            }} 
            className="text-purple-400 hover:text-purple-300 text-sm font-medium transition-colors"
          >
            {isEditingPassword ? 'Cancel' : 'Edit'}
          </button>
        </div>
        <form onSubmit={passForm.handleSubmit(onSavePassword)} className="space-y-4">
          <Input
            label="Current Password"
            type={showCurrent ? 'text' : 'password'}
            leftIcon={<RiLockLine />}
            disabled={!isEditingPassword}
            rightIcon={<button type="button" onClick={() => setShowCurrent(!showCurrent)}>{showCurrent ? <RiEyeOffLine /> : <RiEyeLine />}</button>}
            {...passForm.register('currentPassword', { required: 'Required' })}
            error={passForm.formState.errors.currentPassword?.message}
          />
          <Input
            label="New Password"
            type={showNew ? 'text' : 'password'}
            leftIcon={<RiLockLine />}
            disabled={!isEditingPassword}
            rightIcon={<button type="button" onClick={() => setShowNew(!showNew)}>{showNew ? <RiEyeOffLine /> : <RiEyeLine />}</button>}
            {...passForm.register('newPassword', { required: 'Required', minLength: { value: 8, message: 'Min 8 chars' } })}
            error={passForm.formState.errors.newPassword?.message}
          />
          <Input
            label="Confirm New Password"
            type="password"
            leftIcon={<RiLockLine />}
            disabled={!isEditingPassword}
            {...passForm.register('confirmPassword', {
              required: 'Required',
              validate: v => v === passForm.watch('newPassword') || 'Passwords do not match',
            })}
            error={passForm.formState.errors.confirmPassword?.message}
          />
          {isEditingPassword && (
            <Button
              type="submit"
              loading={passForm.formState.isSubmitting}
              leftIcon={passwordSaved ? <RiCheckLine /> : <RiLockLine />}
              variant={passwordSaved ? 'secondary' : 'primary'}
            >
              {passwordSaved ? 'Password Updated!' : 'Update Password'}
            </Button>
          )}
        </form>
      </motion.div>

      {/* Preferences */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
        className="bg-dark-card border border-dark-border rounded-2xl p-6">
        <h3 className="text-white font-bold text-lg mb-5 flex items-center gap-2">
          <RiGlobalLine className="text-blue-400" /> Preferences
        </h3>
        <div className="space-y-5">
          {/* Dark Mode */}
          <div className="flex items-center justify-between p-4 bg-white/3 rounded-xl border border-white/8">
            <div className="flex items-center gap-3">
              {darkMode ? <RiMoonLine className="text-indigo-400 text-xl" /> : <RiSunLine className="text-yellow-400 text-xl" />}
              <div>
                <p className="text-white font-medium text-sm">Dark Mode</p>
                <p className="text-gray-400 text-xs">{darkMode ? 'Currently using dark theme' : 'Currently using light theme'}</p>
              </div>
            </div>
            <button
              onClick={toggleDarkMode}
              className={`relative w-12 h-6 rounded-full transition-all duration-300 ${darkMode ? 'bg-indigo-500' : 'bg-white/20'}`}
            >
              <div className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-all duration-300 ${darkMode ? 'left-6' : 'left-0.5'}`} />
            </button>
          </div>
        </div>
      </motion.div>

      {/* Notifications */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.24 }}
        className="bg-dark-card border border-dark-border rounded-2xl p-6">
        <h3 className="text-white font-bold text-lg mb-5 flex items-center gap-2">
          <RiNotificationLine className="text-yellow-400" /> Notification Settings
        </h3>
        <div className="space-y-3">
          {[
            { key: 'emailNotifications' as const, label: 'Email Notifications', desc: 'Receive updates via email' },
            { key: 'meetingReminders' as const, label: 'Meeting Reminders', desc: '15 min before scheduled meetings' },
            { key: 'summaryReady' as const, label: 'AI Summary Ready', desc: 'When AI finishes processing' },
            { key: 'weeklyDigest' as const, label: 'Weekly Digest', desc: 'Weekly meeting analytics summary' },
          ].map(item => (
            <div key={item.key} className="flex items-center justify-between p-3 bg-white/3 rounded-xl border border-white/5">
              <div>
                <p className="text-white text-sm font-medium">{item.label}</p>
                <p className="text-gray-400 text-xs">{item.desc}</p>
              </div>
              <button
                onClick={() => {
                  const updated = { ...notifications, [item.key]: !notifications[item.key] };
                  setNotifications(updated);
                  updateUser({ notificationSettings: updated });
                }}
                className={`relative w-11 h-6 rounded-full transition-all duration-300 ${notifications[item.key] ? 'bg-indigo-500' : 'bg-white/15'}`}
              >
                <div className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-all duration-300 ${notifications[item.key] ? 'left-5' : 'left-0.5'}`} />
              </button>
            </div>
          ))}
        </div>
      </motion.div>

      {/* Logout */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.28 }}>
        <Button
          onClick={handleLogout}
          variant="danger"
          size="lg"
          leftIcon={<RiLogoutBoxLine />}
          className="w-full"
        >
          Sign Out
        </Button>
      </motion.div>
    </div>
  );
}
