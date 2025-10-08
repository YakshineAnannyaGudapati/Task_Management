import { useForm } from 'react-hook-form';
import { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Button } from '../ui/button';
import { Input } from '../ui/input';

type ResetPasswordFormData = {
  newPassword: string;
  confirmPassword: string;
};

export default function ResetPassword() {
  const { search } = useLocation();
  const params = new URLSearchParams(search);
  const token = params.get('token');
  const navigate = useNavigate();

  const { register, handleSubmit, watch, formState: { errors } } = useForm<ResetPasswordFormData>();
  const [message, setMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const onSubmit = async (data: ResetPasswordFormData) => {
    if (!token) {
      setMessage('Invalid or missing token.');
      return;
    }

    if (data.newPassword !== data.confirmPassword) {
      setMessage('Passwords do not match.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch('http://localhost:4000/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, newPassword: data.newPassword }),
      });
      const result = await res.json();

      if (res.ok) {
        setMessage('Password reset successful! Redirecting to login...');
        setTimeout(() => navigate('/login'), 2000);
      } else {
        setMessage(result.message || 'Something went wrong.');
      }
    } catch (err) {
      setMessage('Something went wrong.');
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-center items-center bg-[#0052CC] px-4">
      <div className="w-full max-w-sm bg-white rounded-2xl shadow-xl p-6 sm:p-8 md:p-10 flex flex-col items-center">
        <h2 className="text-xl sm:text-2xl font-semibold text-gray-700 text-center tracking-tight mb-5 sm:mb-6">
          Reset Your Password
        </h2>

        {message && <p className="text-center mb-4 text-red-600">{message}</p>}

        <form onSubmit={handleSubmit(onSubmit)} className="w-full space-y-5">
          <div>
            <label htmlFor="newPassword" className="block mb-1 text-sm font-medium text-gray-700">New Password</label>
            <Input
              type="password"
              id="newPassword"
              {...register('newPassword', { required: 'Password is required', minLength: { value: 6, message: 'Minimum 6 characters' } })}
              className="w-full"
            />
            {errors.newPassword && <p className="mt-1 text-sm text-red-600">{errors.newPassword.message}</p>}
          </div>

          <div>
            <label htmlFor="confirmPassword" className="block mb-1 text-sm font-medium text-gray-700">Confirm Password</label>
            <Input
              type="password"
              id="confirmPassword"
              {...register('confirmPassword', { required: 'Confirm password is required', validate: value => value === watch('newPassword') || 'Passwords do not match' })}
              className="w-full"
            />
            {errors.confirmPassword && <p className="mt-1 text-sm text-red-600">{errors.confirmPassword.message}</p>}
          </div>

          <Button
            type="submit"
            className="w-full bg-[#0052CC] text-white font-bold p-3 rounded-lg hover:bg-blue-700 transition-colors text-base sm:text-lg shadow-md disabled:opacity-50 disabled:cursor-not-allowed"
            disabled={isSubmitting}
          >
            {isSubmitting ? 'Resetting...' : 'Reset Password'}
          </Button>
        </form>
      </div>
    </div>
  );
}
