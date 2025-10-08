import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate, Link, useSearchParams } from 'react-router-dom';
import { Button } from '../../../components/ui/button';
import { Input } from '../../../components/ui/input';
import logoUrl from '../../../assets/Quanteon Solutions.png';
import api from '../../../api';
import { Eye, EyeOff } from 'lucide-react';

interface SignUpFormData {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  confirmPassword: string;
  profileImage?: FileList;
}

interface UserData {
  firstName: string;
  lastName: string;
  email: string;
  profileImage?: string;
}

export default function SignUpForm() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const { register, handleSubmit, formState: { errors }, setValue, watch } = useForm<SignUpFormData>();
  const navigate = useNavigate();
  const [signupError, setSignupError] = useState('');
  const [loading, setLoading] = useState(true);
  const [userData, setUserData] = useState<UserData | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const password = watch('password');

  // Clear any existing auth token when accessing signup form
  useEffect(() => {
    localStorage.removeItem('accessToken');
  }, []);

  // Validate token and fetch user data
  useEffect(() => {
    const validateToken = async () => {
      if (!token) {
        setSignupError('Invalid signup link');
        setLoading(false);
        return;
      }

      try {
        const response = await api.get(`/auth/signup/${token}`);
        const data = response.data;
        setUserData(data);

        // Prefill form
        setValue('firstName', data.firstName);
        setValue('lastName', data.lastName);
        setValue('email', data.email);
      } catch (err: any) {
        console.error('Token validation error:', err);
        if (err.response?.status === 409) {
          setSignupError(err.response?.data?.message || 'You have already signed up. Please log in.');
        } else {
          setSignupError(err.response?.data?.message || 'Invalid or expired signup link');
        }
      } finally {
        setLoading(false);
      }
    };

    validateToken();
  }, [token, setValue]);

  const onSubmit = async (data: SignUpFormData) => {
    if (data.password !== data.confirmPassword) {
      setSignupError('Passwords do not match');
      return;
    }

    try {
      setSignupError('');

      let profileImageBase64 = '';
      if (data.profileImage && data.profileImage.length > 0) {
        const file = data.profileImage[0];
        const reader = new FileReader();
        reader.readAsDataURL(file);

        await new Promise<void>((resolve) => {
          reader.onloadend = () => {
            profileImageBase64 = reader.result as string;
            resolve();
          };
        });
      }

      await api.post(`/auth/signup/${token}`, {
        firstName: data.firstName,
        lastName: data.lastName,
        password: data.password,
        profileImage: profileImageBase64,
      });

      navigate('/login', {
        state: {
          message: 'Account setup completed successfully! Please log in with your credentials.'
        }
      });
    } catch (err: any) {
      console.error('Signup error:', err);
      setSignupError(err.response?.data?.message || 'Something went wrong. Please try again.');
    }
  };

  // Loading state
  if (loading) {
    return (
      <div className="min-h-screen flex flex-col justify-center items-center bg-[#0052CC] px-4">
        <img src={logoUrl} alt="Quanteon Solutions" className="w-40 h-16 mb-6" />
        <h2 className="text-xl font-semibold text-white">Validating signup link...</h2>
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white mt-4"></div>
      </div>
    );
  }

  // Invalid token
  if (!userData) {
    return (
      <div className="min-h-screen flex flex-col justify-center items-center bg-[#0052CC] px-4">
        <img src={logoUrl} alt="Quanteon Solutions" className="w-40 h-16 mb-6" />
        <div className="bg-white rounded-2xl shadow-xl p-6 text-center">
          <h2 className="text-xl font-semibold text-red-600 mb-4">Invalid Signup Link</h2>
          <p className="text-gray-600 mb-6">{signupError}</p>
          <Link to="/login" className="text-[#0052CC] hover:underline font-medium">
            Go to Login
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col justify-center items-center bg-[#0052CC] px-4">
      <img src={logoUrl} alt="Quanteon Solutions" className="w-40 h-16 mb-6" />

      <div className="w-full max-w-lg bg-white rounded-2xl shadow-xl p-6">
        <h2 className="text-2xl font-semibold text-gray-700 text-center mb-4">
          Complete Your Account Setup
        </h2>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          {/* First Name */}
          <div>
            <label className="block text-sm font-medium">First Name</label>
            <Input {...register('firstName', { required: true })} />
          </div>

          {/* Last Name */}
          <div>
            <label className="block text-sm font-medium">Last Name</label>
            <Input {...register('lastName', { required: true })} />
          </div>

          {/* Email (read-only) */}
          <div>
            <label className="block text-sm font-medium">Email</label>
            <Input {...register('email')} readOnly disabled className="bg-gray-100" />
            <p className="text-xs text-gray-500">This email was provided by your administrator</p>
          </div>

          {/* Password */}
          <div className="relative">
            <label className="block text-sm font-medium">Password</label>
            <Input
              type={showPassword ? 'text' : 'password'}
              {...register('password', { required: true, minLength: 6 })}
            />
            <button
              type="button"
              className="absolute inset-y-0 right-0 top-6 flex items-center pr-3"
              onClick={() => setShowPassword(!showPassword)}
            >
              {showPassword ? <EyeOff className="h-5 w-5 text-gray-400" /> : <Eye className="h-5 w-5 text-gray-400" />}
            </button>
          </div>

          {/* Confirm Password */}
          <div className="relative">
            <label className="block text-sm font-medium">Confirm Password</label>
            <Input
              type={showConfirmPassword ? 'text' : 'password'}
              {...register('confirmPassword', {
                required: true,
                validate: (value) => value === password || 'Passwords do not match',
              })}
            />
            <button
              type="button"
              className="absolute inset-y-0 right-0 top-6 flex items-center pr-3"
              onClick={() => setShowConfirmPassword(!showConfirmPassword)}
            >
              {showConfirmPassword ? <EyeOff className="h-5 w-5 text-gray-400" /> : <Eye className="h-5 w-5 text-gray-400" />}
            </button>
            {errors.confirmPassword && (
              <p className="text-sm text-red-600">{errors.confirmPassword.message}</p>
            )}
          </div>

          {/* Profile Image */}
          <div>
            <label className="block text-sm font-medium">Profile Image (Optional)</label>
            <Input type="file" accept="image/*" {...register('profileImage')} />
          </div>

          {/* Error */}
          {signupError && (
            <div className="bg-red-50 border border-red-200 rounded-md p-3 text-sm text-red-600">
              {signupError}
            </div>
          )}

          <Button type="submit" className="w-full bg-[#0052CC] text-white">
            Complete Setup
          </Button>
        </form>
      </div>
    </div>
  );
}
