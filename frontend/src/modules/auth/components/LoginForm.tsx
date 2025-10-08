import { useState } from "react";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import useAuth from "../../../hooks/useAuth";
import type { LoginFormData } from "../../../types";
import logoUrl from "../../../assets/Quanteon Solutions.png";

export default function LoginForm() {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormData>({ mode: "onChange" });

  const [loginError, setLoginError] = useState("");
  const navigate = useNavigate();
  const { login } = useAuth();

  const onSubmit = async (data: LoginFormData) => {
    try {
      setLoginError("");
      const success = await login({ email: data.email, password: data.password });
      if (success) {
        navigate("/dashboard");
      } else {
        setLoginError("Invalid credentials");
      }
    } catch (err: any) {
      if (err.response?.data?.message) {
        setLoginError(err.response.data.message);
      } else {
        setLoginError("User Action Unauthorized, try with authorized user");
      }
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-center items-center bg-[#0052CC] px-4">
      <div className="flex flex-col items-center mb-8 md:mb-10 mt-6 md:mt-8">
        <img
          src={logoUrl}
          alt="Quanteon Solutions"
          className="w-40 h-16 mb-3 drop-shadow-lg object-contain"
        />
      </div>

      <div className="w-full max-w-sm bg-white rounded-2xl shadow-xl p-6 sm:p-8 md:p-10 flex flex-col items-center">
        <h2 className="text-xl sm:text-2xl font-semibold text-gray-700 text-center tracking-tight mb-5 sm:mb-6">
          Log in to your account
        </h2>

        <form onSubmit={handleSubmit(onSubmit)} className="w-full space-y-5">
          <div>
            <label
              htmlFor="email"
              className="block mb-1 text-sm font-medium text-gray-700"
            >
              Email
            </label>
            <input
              {...register("email", {
                required: "Email is required",
                pattern: {
                  value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                  message: "Invalid email address",
                },
              })}
              type="email"
              id="email"
              placeholder="Enter email"
              className="w-full p-3 border border-gray-300 rounded-lg bg-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#0052CC] transition-all"
            />
            {errors.email && (
              <p className="mt-1 text-sm text-red-600">{errors.email.message}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="password"
              className="block mb-1 text-sm font-medium text-gray-700"
            >
              Password
            </label>
            <input
              {...register("password", {
                required: "Password is required",
                minLength: {
                  value: 6,
                  message: "Password must be at least 6 characters",
                },
              })}
              type="password"
              id="password"
              placeholder="Password"
              className="w-full p-3 border border-gray-300 rounded-lg bg-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#0052CC] transition-all"
            />
            {errors.password && (
              <p className="mt-1 text-sm text-red-600">{errors.password.message}</p>
            )}
          </div>

          {loginError && (
            <p className="mt-1 text-sm text-red-600">{loginError}</p>
          )}

          <button
            type="submit"
            className="w-full font-bold p-3 rounded-lg text-base sm:text-lg shadow-md transition-colors bg-[#0052CC] hover:bg-[#0041A8] text-white"
          >
            Continue
          </button>
        </form>

        <div className="flex items-center w-full my-6 sm:my-7">
          <div className="flex-grow h-px bg-gray-200" />
          <span className="mx-3 text-gray-400 text-sm">OR</span>
          <div className="flex-grow h-px bg-gray-200" />
        </div>

        <div className="w-full flex flex-row items-center justify-center gap-6">
          <a
            href="/forgot-password"
            className="text-gray-500 text-sm underline-offset-2 hover:underline"
          >
            Can’t log in?
          </a>
          
        </div>
      </div>

      <div className="mt-6 md:mt-8 text-center text-xs text-gray-300 px-6">
        Privacy policy &bull; Terms of use
      </div>
    </div>
  );
}
