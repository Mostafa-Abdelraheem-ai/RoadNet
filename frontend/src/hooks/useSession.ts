import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { fetchCurrentUser } from "../api/auth";
import { useAuthStore } from "../features/auth/store";

export function useSession() {
  const accessToken = useAuthStore((state) => state.accessToken);
  const setUser = useAuthStore((state) => state.setUser);

  const query = useQuery({
    queryKey: ["session"],
    queryFn: fetchCurrentUser,
    enabled: Boolean(accessToken),
    retry: false
  });

  useEffect(() => {
    if (query.data) {
      setUser(query.data);
    }
  }, [query.data, setUser]);

  return query;
}
