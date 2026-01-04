import { useState, useEffect } from "react";
import {
  Box,
  Paper,
  Typography,
  Avatar,
  Chip,
  FormControl,
  Select,
  MenuItem,
  InputLabel,
} from "@mui/material";
import {
  Timeline,
  TimelineItem,
  TimelineSeparator,
  TimelineConnector,
  TimelineContent,
  TimelineDot,
  TimelineOppositeContent,
} from "@mui/lab";
import {
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  AssignmentInd as AssignIcon,
  CheckCircle as StatusIcon,
  Comment as CommentIcon,
} from "@mui/icons-material";
import axios from "../lib/axios";
import { ActivityLog } from "../types/comment.types";
import { toast } from "react-toastify";

interface ActivityTimelineProps {
  taskId?: string;
  projectId?: string;
  userId?: string;
}

export default function ActivityTimeline({
  taskId,
  projectId,
  userId,
}: ActivityTimelineProps) {
  const [activities, setActivities] = useState<ActivityLog[]>([]);
  const [filter, setFilter] = useState<string>("ALL");

  useEffect(() => {
    fetchActivities();
  }, [taskId, projectId, userId, filter]);

  const fetchActivities = async () => {
    try {
      let url = "/activity-log";

      if (taskId) {
        url = `/activity-log/task/${taskId}`;
      } else if (projectId) {
        url = `/activity-log/project/${projectId}`;
      } else if (userId) {
        url = `/activity-log/user/${userId}`;
      } else {
        url = "/activity-log/recent";
      }

      const response = await axios.get(url);
      setActivities(response.data);
    } catch (error) {
      console.error("Failed to fetch activities:", error);
      toast.error("Failed to load activities");
    }
  };

  const getActivityIcon = (action: string) => {
    const iconMap: Record<string, JSX.Element> = {
      CREATED: <AddIcon />,
      UPDATED: <EditIcon />,
      DELETED: <DeleteIcon />,
      ASSIGNED: <AssignIcon />,
      STATUS_CHANGED: <StatusIcon />,
      COMMENTED: <CommentIcon />,
    };
    return iconMap[action] || <EditIcon />;
  };

  const getActivityColor = (
    action: string
  ): "primary" | "success" | "error" | "warning" | "info" => {
    if (action.includes("CREATED")) return "success";
    if (action.includes("DELETED")) return "error";
    if (action.includes("ASSIGNED")) return "primary";
    if (action.includes("STATUS")) return "warning";
    if (action.includes("COMMENT")) return "info";
    return "primary";
  };

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return "Just now";
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    if (days < 7) return `${days}d ago`;
    return date.toLocaleDateString();
  };

  const getActivityMessage = (activity: ActivityLog) => {
    // Just return the description from the backend
    return activity.description;
  };

  const filteredActivities = activities.filter((activity) => {
    if (filter === "ALL") return true;
    return activity.action === filter;
  });

  return (
    <Paper sx={{ p: 3 }}>
      <Box
        sx={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          mb: 3,
        }}
      >
        <Typography variant="h6">Activity Timeline</Typography>

        <FormControl size="small" sx={{ minWidth: 150 }}>
          <InputLabel>Filter</InputLabel>
          <Select
            value={filter}
            label="Filter"
            onChange={(e) => setFilter(e.target.value)}
          >
            <MenuItem value="ALL">All Activities</MenuItem>
            <MenuItem value="CREATED">Created</MenuItem>
            <MenuItem value="UPDATED">Updated</MenuItem>
            <MenuItem value="DELETED">Deleted</MenuItem>
            <MenuItem value="ASSIGNED">Assigned</MenuItem>
            <MenuItem value="COMMENTED">Comments</MenuItem>
            <MenuItem value="STATUS_CHANGED">Status Changes</MenuItem>
          </Select>
        </FormControl>
      </Box>

      {filteredActivities.length === 0 ? (
        <Typography color="text.secondary" sx={{ textAlign: "center", py: 3 }}>
          No activities yet
        </Typography>
      ) : (
        <Timeline position="right">
          {filteredActivities.map((activity, index) => (
            <TimelineItem key={activity.id}>
              <TimelineOppositeContent sx={{ flex: 0.2 }}>
                <Typography variant="caption" color="text.secondary">
                  {formatTime(activity.createdAt)}
                </Typography>
              </TimelineOppositeContent>

              <TimelineSeparator>
                <TimelineDot color={getActivityColor(activity.action)}>
                  {getActivityIcon(activity.action)}
                </TimelineDot>
                {index < filteredActivities.length - 1 && <TimelineConnector />}
              </TimelineSeparator>

              <TimelineContent>
                <Paper elevation={1} sx={{ p: 2 }}>
                  <Box
                    sx={{
                      display: "flex",
                      alignItems: "center",
                      gap: 1,
                      mb: 1,
                    }}
                  >
                    <Avatar
                      src={
                        activity.user.avatar
                          ? `http://localhost:3000${activity.user.avatar}`
                          : undefined
                      }
                      sx={{ width: 24, height: 24, fontSize: "0.875rem" }}
                    >
                      {activity.user.name.charAt(0).toUpperCase()}
                    </Avatar>
                    <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                      {activity.user.name}
                    </Typography>
                  </Box>

                  <Typography variant="body2" color="text.secondary">
                    {getActivityMessage(activity)}
                  </Typography>

                  {activity.metadata?.comment && (
                    <Box
                      sx={{
                        mt: 1,
                        p: 1,
                        backgroundColor: "#f5f5f5",
                        borderRadius: 1,
                      }}
                    >
                      <Typography
                        variant="caption"
                        sx={{ fontStyle: "italic" }}
                      >
                        "{activity.metadata.comment}"
                      </Typography>
                    </Box>
                  )}

                  <Box sx={{ mt: 1 }}>
                    <Chip
                      label={activity.action.replace(/_/g, " ")}
                      size="small"
                      color={getActivityColor(activity.action)}
                      variant="outlined"
                    />
                  </Box>
                </Paper>
              </TimelineContent>
            </TimelineItem>
          ))}
        </Timeline>
      )}
    </Paper>
  );
}
