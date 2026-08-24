import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { motion } from 'framer-motion';
import { RiBrainLine, RiMailLine, RiArrowLeftLine, RiCheckLine, RiLockLine } from 'react-icons/ri';
import Input from '../components/ui/Input';
import Button from '../components/ui/Button';

interface ForgotForm {
  email: string;
}
interface ResetForm {
  newPassword: string;
  confirmPassword: string;
}

function getAccounts(): Record<string, { name: string; email: string; password: string; createdAt: string }> {
  try { return JSON.parse(localStorage.getItem('meetwise_accounts') || '{}'); } catch { return {}; }
}

export default function ForgotPasswordPage() {
  const [step, setStep] = useState<'email' | 'reset' | 'done'>('email');
  const [loading, setLoading] = useState(false);
  const [emailError, setEmailError] = useState('');
  const [foundEmail, setFoundEmail] = useState('');

  const emailForm = useForm<ForgotForm>();
  const resetForm = useForm<ResetForm>();

  const onSubmitEmail = async (data: ForgotForm) => {
    setLoading(true);
    setEmailError('');
    await new Promise(r => setTimeout(r, 800));
    const accounts = getAccounts();
    const acc = accounts[data.email.toLowerCase()];
    if (!acc) {
      setEmailError('No account found with this email address.');
      setLoading(false);
      return;
    }
    setFoundEmail(data.email.toLowerCase());
    setLoading(false);
    setStep('reset');
  };

  const onSubmitReset = async (data: ResetForm) => {
    if (data.newPassword !== data.confirmPassword) {
      resetForm.setError('confirmPassword', { message: 'Passwords do not match' });
      return;
    }
    setLoading(true);
    await new Promise(r => setTimeout(r, 600));
    const accounts = getAccounts();
    if (accounts[foundEmail]) {
      accounts[foundEmail].password = data.newPassword;
      localStorage.setItem('meetwise_accounts', JSON.stringify(accounts));
    }
    setLoading(false);
    setStep('done');
  };

  return (
    <div className="min-h-screen bg-dark-bg flex items-center justify-center relative overflow-hidden">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/3 left-1/3 w-80 h-80 bg-indigo-500/8 rounded-full blur-3xl" />
      </div>

      <div className="relative z-10 w-full max-w-md px-4">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="glass rounded-3xl p-8 border border-white/10 shadow-2xl"
        >
          <div className="text-center mb-8">
            <Link to="/" className="inline-flex items-center gap-2 mb-6">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center">
                <RiBrainLine className="text-white text-xl" />
              </div>
              <span className="gradient-text font-bold text-xl">MeetWise AI</span>
            </Link>

            {step === 'email' && (
              <>
                <h1 className="text-2xl font-bold text-white">Reset Password</h1>
                <p className="text-gray-400 text-sm mt-1">Enter your registered email address</p>
              </>
            )}
            {step === 'reset' && (
              <>
                <h1 className="text-2xl font-bold text-white">Set New Password</h1>
                <p className="text-gray-400 text-sm mt-1">Choose a new password for <span className="text-indigo-400">{foundEmail}</span></p>
              </>
            )}
            {step === 'done' && (
              <>
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: 'spring', duration: 0.5 }}
                  className="w-16 h-16 rounded-full bg-green-500/20 border border-green-500/30 flex items-center justify-center mx-auto mb-4"
                >
                  <RiCheckLine className="text-green-400 text-3xl" />
                </motion.div>
                <h1 className="text-2xl font-bold text-white">Password Updated!</h1>
                <p className="text-gray-400 text-sm mt-1">You can now sign in with your new password.</p>
              </>
            )}
          </div>

          {step === 'email' && (
            <form onSubmit={emailForm.handleSubmit(onSubmitEmail)} className="space-y-4">
              {emailError && (
                <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-3 text-red-400 text-sm text-center">
                  {emailError}
                </div>
              )}
              <Input
                label="Email Address"
                type="email"
                placeholder="alice@example.com"
                leftIcon={<RiMailLine />}
                error={emailForm.formState.errors.email?.message}
                {...emailForm.register('email', {
                  required: 'Email is required',
                  pattern: { value: /^\S+@\S+$/i, message: 'Invalid email address' }
                })}
              />
              <Button type="submit" loading={loading} className="w-full" size="lg">
                Continue
              </Button>
            </form>
          )}

          {step === 'reset' && (
            <form onSubmit={resetForm.handleSubmit(onSubmitReset)} className="space-y-4">
              <Input
                label="New Password"
                type="password"
                placeholder="At least 8 characters"
                leftIcon={<RiLockLine />}
                error={resetForm.formState.errors.newPassword?.message}
                {...resetForm.register('newPassword', {
                  required: 'New password is required',
                  minLength: { value: 8, message: 'Min 8 characters' }
                })}
              />
              <Input
                label="Confirm New Password"
                type="password"
                placeholder="Repeat your new password"
                leftIcon={<RiLockLine />}
                error={resetForm.formState.errors.confirmPassword?.message}
                {...resetForm.register('confirmPassword', { required: 'Please confirm your password' })}
              />
              <Button type="submit" loading={loading} className="w-full" size="lg">
                Set New Password
              </Button>
            </form>
          )}

          {step === 'done' && (
            <Link
              to="/login"
              className="block w-full text-center btn-gradient text-white font-semibold py-3 rounded-xl text-sm transition-colors"
            >
              Go to Sign In
            </Link>
          )}

          <div className="text-center mt-6">
            <Link to="/login" className="inline-flex items-center gap-1 text-gray-400 hover:text-white text-sm transition-colors">
              <RiArrowLeftLine /> Back to Login
            </Link>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
