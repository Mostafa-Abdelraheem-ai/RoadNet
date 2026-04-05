import { FormEvent, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { updateCurrentUser } from "../api/auth";
import { Button, Card, Input } from "../components/ui";
import { useAuthStore } from "../features/auth/store";

export function ProfilePage() {
  const user = useAuthStore((state) => state.user);
  const setUser = useAuthStore((state) => state.setUser);
  const [fullName, setFullName] = useState(user?.full_name ?? "");
  const [phone, setPhone] = useState(user?.phone ?? "");

  const mutation = useMutation({
    mutationFn: () => updateCurrentUser({ full_name: fullName, phone }),
    onSuccess: (updatedUser) => {
      setUser(updatedUser);
      toast.success("Profile updated");
    }
  });

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    mutation.mutate();
  }

  return (
    <Card className="mx-auto max-w-2xl space-y-4">
      <div>
        <p className="text-xs uppercase tracking-[0.3em] text-brand-300">Profile</p>
        <h1 className="text-3xl font-semibold">Your RoadNet presence</h1>
      </div>
      <div className="grid gap-2 rounded-3xl bg-white/5 p-4 text-sm text-white/75">
        <p>Reputation score: {Math.round(user?.reputation_score ?? 0)}</p>
        <p>Role: {user?.is_admin ? "Admin moderator" : "Driver contributor"}</p>
        <p>Email: {user?.email}</p>
      </div>
      <form className="space-y-3" onSubmit={handleSubmit}>
        <Input value={fullName} onChange={(event) => setFullName(event.target.value)} />
        <Input value={phone ?? ""} onChange={(event) => setPhone(event.target.value)} />
        <Button type="submit">Save changes</Button>
      </form>
    </Card>
  );
}

