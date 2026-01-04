import { useEffect } from "react";
import { socketService } from "../lib/socket";

export const useSocketConnection = () => {
  useEffect(() => {
    const token = localStorage.getItem("accessToken");
    if (token) {
      console.log("[useSocketConnection] Connecting with fresh token");
      socketService.connect(token);
    }

    // Listen for token refresh events
    const handleTokenRefresh = () => {
      const newToken = localStorage.getItem("accessToken");
      if (newToken) {
        console.log(
          "[useSocketConnection] Token refreshed, reconnecting socket"
        );
        socketService.disconnect();
        socketService.connect(newToken);
      }
    };

    // Listen to storage events (for multi-tab sync)
    window.addEventListener("storage", (e) => {
      if (e.key === "accessToken" && e.newValue) {
        handleTokenRefresh();
      }
    });

    return () => {
      window.removeEventListener("storage", handleTokenRefresh);
    };
  }, []);
};
