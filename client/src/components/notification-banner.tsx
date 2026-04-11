import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { ROUTES } from "@shared/routes";
import { X, AlertTriangle } from "lucide-react";

type Notification = {
  id: number;
  userId: number;
  title: string;
  message: string;
  type: string;
  read: boolean;
  createdAt: string;
};

export function NotificationBanner() {
  const { data: notifs = [] } = useQuery<Notification[]>({
    queryKey: [ROUTES.notifications.list],
  });

  const markRead = useMutation({
    mutationFn: (id: number) =>
      apiRequest("PATCH", ROUTES.notifications.markRead(id)),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [ROUTES.notifications.list] });
    },
  });

  const unread = notifs.filter((n) => !n.read);

  if (unread.length === 0) return null;

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
      <div className="w-full max-w-md">
        {unread.map((notif) => (
          <div
            key={notif.id}
            className="relative bg-gradient-to-br from-yellow-900 via-yellow-800 to-orange-900 border-2 border-yellow-500 rounded-2xl shadow-[0_0_40px_rgba(255,200,0,0.4)] p-6 mb-4"
          >
            <button
              data-testid={`button-close-notification-${notif.id}`}
              onClick={() => markRead.mutate(notif.id)}
              className="absolute top-3 right-3 text-yellow-300 hover:text-white transition-colors"
              disabled={markRead.isPending}
            >
              <X size={20} />
            </button>

            <div className="flex items-start gap-3 mb-4">
              <div className="flex-shrink-0 bg-yellow-500 rounded-full p-2">
                <AlertTriangle size={22} className="text-yellow-900" />
              </div>
              <h2 className="text-yellow-300 font-bold text-lg leading-tight tracking-wide">
                {notif.title}
              </h2>
            </div>

            <p className="text-yellow-100 text-sm leading-relaxed font-medium">
              {notif.message}
            </p>

            <button
              data-testid={`button-confirm-notification-${notif.id}`}
              onClick={() => markRead.mutate(notif.id)}
              disabled={markRead.isPending}
              className="mt-5 w-full py-3 rounded-xl bg-gradient-to-r from-yellow-500 to-orange-500 text-yellow-900 font-bold text-sm uppercase tracking-wider hover:from-yellow-400 hover:to-orange-400 transition-all active:scale-95 shadow-lg"
            >
              {markRead.isPending ? "Fechando..." : "Entendido"}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
