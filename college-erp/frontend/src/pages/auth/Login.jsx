import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useNavigate, Link } from "react-router-dom";
import { GraduationCap } from "lucide-react";
import { useAuth, portalFor } from "../../context/AuthContext";

const schema = z.object({ email: z.string().email("Enter a valid email address."), password: z.string().min(8, "Password must be at least 8 characters.") });

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(schema) });

  const onSubmit = async (v) => {
    try { const u = await login(v); navigate(`/${portalFor(u.role)}`); }
    catch (e) { setError("root", { message: e.response?.data?.message || e.message }); }
  };

  return (
    <main className="grid min-h-screen lg:grid-cols-2">
      <section className="hidden flex-col justify-between bg-primary p-12 text-white lg:flex">
        <Link to="/" className="flex items-center gap-3 font-serif text-xl"><GraduationCap className="text-accent" />Meridian College</Link>
        <p className="max-w-md font-serif text-4xl leading-tight">One place for classes, results, fees and everything in between.</p>
        <p className="text-sm text-accent">Students, parents, teachers and administrators sign in here.</p>
      </section>
      <section className="flex items-center justify-center p-6">
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="w-full max-w-sm space-y-5">
          <div><h1 className="text-3xl font-semibold">Sign in</h1><p className="mt-1 text-sm text-secondary">Use your college email address.</p></div>
          {[["email", "Email", "email"], ["password", "Password", "password"]].map(([name, label, type]) => (
            <div key={name}>
              <label htmlFor={name} className="mb-1 block text-sm font-medium text-primary">{label}</label>
              <input id={name} type={type} {...register(name)} aria-invalid={!!errors[name]}
                className="w-full rounded-lg border border-secondary/50 bg-surface px-3 py-2.5 focus:border-primary focus:outline-none focus:ring-2 focus:ring-accent" />
              {errors[name] && <p className="mt-1 text-sm text-red-700">{errors[name].message}</p>}
            </div>
          ))}
          {errors.root && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{errors.root.message}</p>}
          <button disabled={isSubmitting} className="w-full rounded-lg bg-primary py-2.5 font-medium text-white hover:bg-primary/90 disabled:opacity-60">{isSubmitting ? "Signing in" : "Sign in"}</button>
          <p className="rounded-lg bg-accent/30 p-3 text-xs text-primary">Demo accounts while the backend is offline: super@, admin@, teacher@, student@ or parent@meridian.edu, password <b>Password@123</b></p>
        </form>
      </section>
    </main>
  );
}
