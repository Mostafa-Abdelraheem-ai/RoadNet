import { useEffect } from "react";
import { toast } from "sonner";
import { env } from "../lib/env";
import { queryClient } from "../lib/queryClient";
import { Notification, PaginatedResponse, Report, RealtimeMessage } from "../types/api";

export function useRealtimeFeed() {
  useEffect(() => {
    const socket = new WebSocket(env.wsBaseUrl);

    socket.onmessage = (event) => {
      const message = JSON.parse(event.data) as RealtimeMessage;
      if (message.type.startsWith("report.")) {
        queryClient.setQueryData<PaginatedResponse<Report> | undefined>(["nearby-reports"], (previous) => {
          if (!previous) return previous;
          const report = message.payload as Report;
          const deduped = previous.items.filter((item) => item.id !== report.id);
          return { ...previous, items: [report, ...deduped], total: deduped.length + 1 };
        });
        if (message.type === "report.created") {
          const report = message.payload as Report;
          toast.info(`New ${report.category.replace("_", " ")} report`, {
            description: report.title
          });
        }
      }

      if (message.type === "notification.created") {
        queryClient.setQueryData<PaginatedResponse<Notification> | undefined>(["notifications"], (previous) => {
          if (!previous) return previous;
          return {
            ...previous,
            items: [message.payload as Notification, ...previous.items],
            total: previous.total + 1
          };
        });
      }
    };

    return () => socket.close();
  }, []);
}

