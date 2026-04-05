import { FormEvent, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { fetchCurrentUser, login, register } from "../api/auth";
import { AppLogo } from "../components/AppLogo";
import { useAuthStore } from "../features/auth/store";
import { queryClient } from "../lib/queryClient";
import { Button, Card, Input } from "../components/ui";

export function AuthPage() {
  const [isRegister, setIsRegister] = useState(false);
  const navigate = useNavigate();
  const setTokens = useAuthStore((state) => state.setTokens);
  const setUser = useAuthStore((state) => state.setUser);
  const [form, setForm] = useState({
    full_name: "",
    email: "admin@example.com",
    phone: "",
    password: "RoadNet123!"
  });

  const mutation = useMutation({
    mutationFn: async () => {
      const tokens = isRegister ? await register(form) : await login({ email: form.email, password: form.password });
      setTokens({ accessToken: tokens.access_token, refreshToken: tokens.refresh_token });
      const user = await fetchCurrentUser();
      setUser(user);
      return user;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["session"] });
      navigate("/app");
    },
    onError: (error: Error) => toast.error(error.message)
  });

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    mutation.mutate();
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[linear-gradient(180deg,_#081018,_#02060b)] px-4 text-white">
      <Card className="w-full max-w-md space-y-6">
        <div className="space-y-2 text-center">
          <AppLogo
            className="items-center"
            imageClassName="w-52 max-w-full"
            subtitle="Real-time road safety awareness for Cairo."
            subtitleClassName="text-xs uppercase tracking-[0.28em] text-brand-300"
          />
          <h1 className="text-3xl font-semibold">{isRegister ? "Create an account" : "Welcome back"}</h1>
          <p className="text-sm text-white/65">Demo admin credentials are prefilled so you can explore the full MVP quickly.</p>
        </div>
        <form className="space-y-3" onSubmit={handleSubmit}>
          {isRegister && (
            <>
              <Input placeholder="Full name" value={form.full_name} onChange={(event) => setForm((prev) => ({ ...prev, full_name: event.target.value }))} />
              <Input placeholder="Phone" value={form.phone} onChange={(event) => setForm((prev) => ({ ...prev, phone: event.target.value }))} />
            </>
          )}
          <Input placeholder="Email" value={form.email} onChange={(event) => setForm((prev) => ({ ...prev, email: event.target.value }))} />
          <Input
            placeholder="Password"
            type="password"
            value={form.password}
            onChange={(event) => setForm((prev) => ({ ...prev, password: event.target.value }))}
          />
          <Button className="w-full" disabled={mutation.isPending} type="submit">
            {mutation.isPending ? "Checking..." : isRegister ? "Create account" : "Sign in"}
          </Button>
        </form>
        <button className="w-full text-sm text-white/70" onClick={() => setIsRegister((value) => !value)}>
          {isRegister ? "Have an account? Sign in" : "Need an account? Register"}
        </button>
      </Card>
    </div>
  );
}
