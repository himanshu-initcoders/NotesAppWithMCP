"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { signIn } from "next-auth/react";
import { Eye, EyeOff, Feather, Loader2 } from "lucide-react";

const schema = z
  .object({
    name: z.string().min(2, "Name must be at least 2 characters"),
    email: z.string().email("Invalid email address"),
    password: z.string().min(6, "Password must be at least 6 characters"),
    confirm: z.string(),
  })
  .refine((d) => d.password === d.confirm, {
    message: "Passwords do not match",
    path: ["confirm"],
  });

type FormData = z.infer<typeof schema>;

export default function RegisterPage() {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormData>({ resolver: zodResolver(schema) });

  const onSubmit = async (data: FormData) => {
    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: data.name,
          email: data.email,
          password: data.password,
        }),
      });

      if (!res.ok) {
        const body = await res.json();
        const firstError =
          Object.values(body.error as Record<string, string[]>)[0]?.[0] ??
          "Registration failed";
        toast.error(firstError);
        return;
      }

      // Auto sign in after register
      await signIn("credentials", {
        email: data.email,
        password: data.password,
        redirect: false,
      });

      toast.success("Account created! Welcome to Inkwell.");
      router.push("/dashboard");
      router.refresh();
    } catch {
      toast.error("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden">
      {/* Background blobs */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-[-5%] left-[-5%] w-[450px] h-[450px] rounded-full bg-sage-100 opacity-40 blur-3xl" />
        <div className="absolute bottom-[-10%] right-[-5%] w-[400px] h-[400px] rounded-full bg-parchment-300 opacity-35 blur-3xl" />
      </div>

      <div className="w-full max-w-md relative z-10 animate-slide-up">
        {/* Logo */}
        <div className="text-center mb-10">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-ink-800 mb-4 shadow-paper-lg">
            <Feather className="w-8 h-8 text-parchment-200" />
          </div>
          <h1 className="text-4xl font-display font-bold text-ink-900">
            Inkwell
          </h1>
          <p className="text-ink-500 mt-2 font-sans">
            Begin your writing journey
          </p>
        </div>

        {/* Card */}
        <div className="bg-parchment-50 rounded-2xl shadow-paper-xl border border-parchment-200 p-8">
          <h2 className="text-2xl font-display font-semibold text-ink-800 mb-6">
            Create account
          </h2>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            {/* Name */}
            <div>
              <label className="block text-sm font-medium text-ink-700 mb-2">
                Full name
              </label>
              <input
                {...register("name")}
                placeholder="Ada Lovelace"
                className="w-full px-4 py-3 rounded-xl border border-parchment-300 bg-white/60 text-ink-900 placeholder-ink-400 focus:border-ink-500 focus:ring-2 focus:ring-ink-200 transition-all outline-none"
              />
              {errors.name && (
                <p className="text-red-600 text-xs mt-1">{errors.name.message}</p>
              )}
            </div>

            {/* Email */}
            <div>
              <label className="block text-sm font-medium text-ink-700 mb-2">
                Email address
              </label>
              <input
                {...register("email")}
                type="email"
                placeholder="you@example.com"
                className="w-full px-4 py-3 rounded-xl border border-parchment-300 bg-white/60 text-ink-900 placeholder-ink-400 focus:border-ink-500 focus:ring-2 focus:ring-ink-200 transition-all outline-none"
              />
              {errors.email && (
                <p className="text-red-600 text-xs mt-1">{errors.email.message}</p>
              )}
            </div>

            {/* Password */}
            <div>
              <label className="block text-sm font-medium text-ink-700 mb-2">
                Password
              </label>
              <div className="relative">
                <input
                  {...register("password")}
                  type={showPassword ? "text" : "password"}
                  placeholder="Min. 6 characters"
                  className="w-full px-4 py-3 pr-12 rounded-xl border border-parchment-300 bg-white/60 text-ink-900 placeholder-ink-400 focus:border-ink-500 focus:ring-2 focus:ring-ink-200 transition-all outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-400 hover:text-ink-700 transition-colors"
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
              {errors.password && (
                <p className="text-red-600 text-xs mt-1">{errors.password.message}</p>
              )}
            </div>

            {/* Confirm */}
            <div>
              <label className="block text-sm font-medium text-ink-700 mb-2">
                Confirm password
              </label>
              <input
                {...register("confirm")}
                type="password"
                placeholder="••••••••"
                className="w-full px-4 py-3 rounded-xl border border-parchment-300 bg-white/60 text-ink-900 placeholder-ink-400 focus:border-ink-500 focus:ring-2 focus:ring-ink-200 transition-all outline-none"
              />
              {errors.confirm && (
                <p className="text-red-600 text-xs mt-1">{errors.confirm.message}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 px-6 rounded-xl bg-ink-800 text-parchment-100 font-medium hover:bg-ink-700 active:bg-ink-900 transition-all disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2 btn-shine shadow-paper mt-2"
            >
              {loading ? (
                <><Loader2 className="w-4 h-4 animate-spin" /> Creating account…</>
              ) : (
                "Create account"
              )}
            </button>
          </form>

          <div className="ink-divider my-6" />

          <p className="text-center text-sm text-ink-500">
            Already have an account?{" "}
            <Link
              href="/login"
              className="text-ink-700 font-medium hover:text-ink-900 underline underline-offset-2"
            >
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
