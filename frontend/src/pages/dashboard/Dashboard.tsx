import { useState, useEffect, useMemo } from "react";
import {
  Box,
  Typography,
  Container,
  Paper,
  Grid,
  Card,
  CardContent,
} from "@mui/material";
import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import {
  Assignment,
  CheckCircle,
  Warning,
  TrendingUp,
} from "@mui/icons-material";
import { useAuthStore } from "@/store/authStore";
import axiosInstance from "@/lib/axios";
import { DashboardSkeleton } from "@/components/LoadingSkeletons";

interface TaskStatistics {
  totalTasks: number;
  byStatus: Record<string, number>;
  byPriority: Record<string, number>;
  overdueTasks: number;
  completedThisWeek: number;
  completedThisMonth: number;
}

interface ProjectStat {
  id: string;
  name: string;
  completionRate: number;
  totalTasks: number;
}

interface CompletionTrendData {
  date: string;
  count: number;
}

const COLORS = {
  TODO: "#9e9e9e",
  IN_PROGRESS: "#2196f3",
  REVIEW: "#ff9800",
  DONE: "#4caf50",
};

const PRIORITY_COLORS = {
  LOW: "#4caf50",
  MEDIUM: "#2196f3",
  HIGH: "#ff9800",
  URGENT: "#f44336",
};

const Dashboard = () => {
  const { user } = useAuthStore();
  const [taskStats, setTaskStats] = useState<TaskStatistics | null>(null);
  const [projectStats, setProjectStats] = useState<ProjectStat[]>([]);
  const [completionTrend, setCompletionTrend] = useState<CompletionTrendData[]>(
    []
  );
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAnalytics();
  }, []);

  const fetchAnalytics = async () => {
    try {
      setLoading(true);
      const [tasksRes, projectsRes, trendRes] = await Promise.all([
        axiosInstance.get("/analytics/tasks/statistics"),
        axiosInstance.get("/analytics/projects/statistics"),
        axiosInstance.get("/analytics/completion-trend?days=7"),
      ]);

      setTaskStats(tasksRes.data);
      setProjectStats(projectsRes.data);
      setCompletionTrend(trendRes.data);
    } catch (error) {
      console.error("Failed to fetch analytics:", error);
    } finally {
      setLoading(false);
    }
  };

  // Memoize chart data transformations
  const statusData = useMemo(
    () =>
      taskStats
        ? Object.entries(taskStats.byStatus).map(([name, value]) => ({
            name,
            value,
          }))
        : [],
    [taskStats]
  );

  const priorityData = useMemo(
    () =>
      taskStats
        ? Object.entries(taskStats.byPriority).map(([name, value]) => ({
            name,
            value,
          }))
        : [],
    [taskStats]
  );

  if (loading) {
    return (
      <Container maxWidth="xl">
        <DashboardSkeleton />
      </Container>
    );
  }

  return (
    <Container maxWidth="xl" sx={{ mt: 2, mb: 4 }}>
      <Typography variant="h4" gutterBottom>
        Dashboard
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
        Welcome back, {user?.name}!
      </Typography>

      {/* Stats Cards */}
      <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Box sx={{ display: "flex", alignItems: "center", mb: 1 }}>
                <Assignment color="primary" sx={{ mr: 1 }} />
                <Typography color="text.secondary" variant="body2">
                  Total Tasks
                </Typography>
              </Box>
              <Typography variant="h4">{taskStats?.totalTasks || 0}</Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Box sx={{ display: "flex", alignItems: "center", mb: 1 }}>
                <CheckCircle color="success" sx={{ mr: 1 }} />
                <Typography color="text.secondary" variant="body2">
                  Completed This Week
                </Typography>
              </Box>
              <Typography variant="h4">
                {taskStats?.completedThisWeek || 0}
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Box sx={{ display: "flex", alignItems: "center", mb: 1 }}>
                <Warning color="warning" sx={{ mr: 1 }} />
                <Typography color="text.secondary" variant="body2">
                  Overdue Tasks
                </Typography>
              </Box>
              <Typography variant="h4">
                {taskStats?.overdueTasks || 0}
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Box sx={{ display: "flex", alignItems: "center", mb: 1 }}>
                <TrendingUp color="info" sx={{ mr: 1 }} />
                <Typography color="text.secondary" variant="body2">
                  Completed This Month
                </Typography>
              </Box>
              <Typography variant="h4">
                {taskStats?.completedThisMonth || 0}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <Grid container spacing={3}>
        {/* Tasks by Status */}
        <Grid item xs={12} md={6}>
          <Paper sx={{ p: 3, height: "100%" }}>
            <Typography variant="h6" gutterBottom>
              Tasks by Status
            </Typography>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={statusData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) =>
                    `${name}: ${(Number(percent) * 100).toFixed(0)}%`
                  }
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {statusData.map((entry, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={COLORS[entry.name as keyof typeof COLORS]}
                    />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </Paper>
        </Grid>

        {/* Tasks by Priority */}
        <Grid item xs={12} md={6}>
          <Paper sx={{ p: 3, height: "100%" }}>
            <Typography variant="h6" gutterBottom>
              Tasks by Priority
            </Typography>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={priorityData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="value" name="Tasks">
                  {priorityData.map((entry, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={
                        PRIORITY_COLORS[
                          entry.name as keyof typeof PRIORITY_COLORS
                        ]
                      }
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </Paper>
        </Grid>

        {/* Completion Trend */}
        <Grid item xs={12} md={6}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>
              Completion Trend (Last 7 Days)
            </Typography>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={completionTrend}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="count"
                  stroke="#2196f3"
                  name="Completed Tasks"
                />
              </LineChart>
            </ResponsiveContainer>
          </Paper>
        </Grid>

        {/* Project Progress */}
        <Grid item xs={12} md={6}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>
              Project Completion Rates
            </Typography>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={projectStats}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar
                  dataKey="completionRate"
                  fill="#4caf50"
                  name="Completion %"
                />
              </BarChart>
            </ResponsiveContainer>
          </Paper>
        </Grid>
      </Grid>
    </Container>
  );
};

export default Dashboard;
