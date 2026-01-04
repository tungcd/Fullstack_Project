import { useEffect } from "react";
import {
  AppBar,
  Toolbar,
  Typography,
  Box,
  IconButton,
  Button,
} from "@mui/material";
import MenuIcon from "@mui/icons-material/Menu";
import { Outlet, useNavigate, useLocation } from "react-router-dom";
import { useAuthStore } from "../store/authStore";
import { socketService } from "../lib/socket";
import NotificationBell from "./NotificationBell";

export default function Layout() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuthStore();

  useEffect(() => {
    // Connect socket ONCE when component mounts
    // Get fresh token from localStorage (in case it was refreshed)
    const token = localStorage.getItem("accessToken");
    if (token) {
      console.log("[Layout] Connecting socket with fresh token");
      socketService.connect(token);
    }
    // Don't disconnect on unmount - let logout handle it
  }, []); // Run only once on mount

  const handleLogout = () => {
    socketService.disconnect();
    logout();
    navigate("/login");
  };

  const navItems = [
    { label: "Dashboard", path: "/dashboard" },
    { label: "Tasks", path: "/tasks" },
    { label: "Projects", path: "/projects" },
  ];

  if (user?.role === "ADMIN" || user?.role === "MANAGER") {
    navItems.push({ label: "Users", path: "/users" });
  }

  navItems.push({ label: "Settings", path: "/settings" });

  return (
    <Box sx={{ display: "flex", flexDirection: "column", minHeight: "100vh" }}>
      <AppBar position="static">
        <Toolbar>
          <IconButton
            size="large"
            edge="start"
            color="inherit"
            aria-label="menu"
            sx={{ mr: 2 }}
          >
            <MenuIcon />
          </IconButton>

          <Typography variant="h6" component="div" sx={{ flexGrow: 0, mr: 4 }}>
            Task Manager
          </Typography>

          <Box sx={{ flexGrow: 1, display: "flex", gap: 2 }}>
            {navItems.map((item) => (
              <Button
                key={item.path}
                color="inherit"
                onClick={() => navigate(item.path)}
                sx={{
                  backgroundColor:
                    location.pathname === item.path
                      ? "rgba(255,255,255,0.1)"
                      : "transparent",
                }}
              >
                {item.label}
              </Button>
            ))}
          </Box>

          <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
            <NotificationBell />
            <Typography variant="body2">{user?.name}</Typography>
            <Button color="inherit" onClick={handleLogout}>
              Logout
            </Button>
          </Box>
        </Toolbar>
      </AppBar>

      <Box
        component="main"
        sx={{ flexGrow: 1, p: 3, backgroundColor: "#f5f5f5" }}
      >
        <Outlet />
      </Box>
    </Box>
  );
}
