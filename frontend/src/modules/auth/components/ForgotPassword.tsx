import { useForm } from 'react-hook-form';
import { useState } from 'react';
import { Button } from '../../../components/ui/button';
import { Input } from '../../../components/ui/input';
import logoUrl from '../../../assets/Quanteon Solutions.png';
import api from '../../../api'; // make sure this points to your axios instance

type ForgotPasswordFormData = {
  email: string;
};

export default function ForgotPassword() {
  const { register, handleSubmit, formState: { errors } } = useForm<ForgotPasswordFormData>();
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onSubmit = async (data: ForgotPasswordFormData) => {
    setError(null);
    try {
      await api.post('/auth/forgot-password', { email: data.email });
      setIsSubmitted(true);
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Something went wrong');
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-center items-center bg-[#0052CC] px-4">
      <div className="flex flex-col items-center mb-8 md:mb-10 mt-6 md:mt-8">
        <img src={logoUrl} alt="Quanteon Solutions" className="w-40 h-16 mb-3 drop-shadow-lg object-contain" />
      </div>
      <div className="w-full max-w-sm bg-white rounded-2xl shadow-xl p-6 sm:p-8 md:p-10 flex flex-col items-center">
        <h2 className="text-xl sm:text-2xl font-semibold text-gray-700 text-center tracking-tight mb-5 sm:mb-6">Reset your password</h2>
        {!isSubmitted ? (
          <form onSubmit={handleSubmit(onSubmit)} className="w-full space-y-5">
            <div>
              <label htmlFor="email" className="block mb-1 text-sm font-medium text-gray-700">Email</label>
              <Input
                {...register('email', {
                  required: 'Email is required',
                  pattern: {
                    value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                    message: 'Invalid email address',
                  },
                })}
                type="email"
                id="email"
                placeholder="Enter email"
                className="w-full"
              />
              {errors.email && <p className="mt-1 text-sm text-red-600">{errors.email.message}</p>}
              {error && <p className="mt-1 text-sm text-red-600">{error}</p>}
            </div>

            <Button
              type="submit"
              className="w-full bg-[#0052CC] text-white font-bold p-3 rounded-lg hover:bg-blue-700 transition-colors text-base sm:text-lg shadow-md disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Send Reset Link
            </Button>
          </form>
        ) : (
          <div className="text-center text-green-600 font-medium">
            If an account exists with this email, you will receive password reset instructions.
          </div>
        )}
        <div className="flex items-center w-full my-6 sm:my-7">
          <div className="flex-grow h-px bg-gray-200" />
          <span className="mx-3 text-gray-400 text-sm">OR</span>
          <div className="flex-grow h-px bg-gray-200" />
        </div>
        <div className="w-full flex flex-row justify-center gap-6">
          <a href="/login" className="text-gray-500 text-sm underline-offset-2 hover:underline">Back to Sign In</a>
        </div>
      </div>
      <div className="mt-6 md:mt-8 text-center text-xs text-gray-300 px-6">
        Privacy policy &bull; Terms of use
      </div>
    </div>
  );
}
