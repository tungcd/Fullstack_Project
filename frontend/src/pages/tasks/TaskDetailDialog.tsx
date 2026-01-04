import { useState, useEffect } from "react";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
  MenuItem,
  Grid,
  Alert,
  Box,
  Tabs,
  Tab,
  Divider,
} from "@mui/material";
import {
  Task,
  TaskStatus,
  TaskPriority,
  CreateTaskData,
  UpdateTaskData,
} from "@/types/task.types";
import { User } from "@/types/auth.types";
import { Project } from "@/types/project.types";
import { Attachment } from "@/types/attachment.types";
import axiosInstance from "@/lib/axios";
import CommentSection from "@/components/CommentSection";
import ActivityTimeline from "@/components/ActivityTimeline";
import { FileUpload } from "@/components/FileUpload";

interface TaskDialogProps {
  open: boolean;
  onClose: () => void;
  onSave: (data: CreateTaskData | UpdateTaskData) => Promise<void>;
  task?: Task | null;
}

const TaskDetailDialog = ({ open, onClose, onSave, task }: TaskDialogProps) => {
  const [activeTab, setActiveTab] = useState(0);
  const [formData, setFormData] = useState<CreateTaskData>({
    title: "",
    description: "",
    status: TaskStatus.TODO,
    priority: TaskPriority.MEDIUM,
    dueDate: "",
    projectId: "",
    assigneeId: "",
  });
  const [users, setUsers] = useState<User[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open) {
      fetchUsers();
      fetchProjects();

      if (task) {
        setFormData({
          title: task.title,
          description: task.description || "",
          status: task.status,
          priority: task.priority,
          dueDate: task.dueDate
            ? new Date(task.dueDate).toISOString().split("T")[0]
            : "",
          projectId: task.projectId || "",
          assigneeId: task.assigneeId || "",
        });
        fetchAttachments(task.id);
      } else {
        setFormData({
          title: "",
          description: "",
          status: TaskStatus.TODO,
          priority: TaskPriority.MEDIUM,
          dueDate: "",
          projectId: "",
          assigneeId: "",
        });
        setAttachments([]);
      }
      setError("");
      setActiveTab(0);
    }
  }, [open, task]);

  const fetchUsers = async () => {
    try {
      const response = await axiosInstance.get("/users");
      setUsers(response.data);
    } catch (err) {
      console.error("Failed to fetch users:", err);
    }
  };

  const fetchProjects = async () => {
    try {
      const response = await axiosInstance.get("/projects");
      setProjects(response.data);
    } catch (err) {
      console.error("Failed to fetch projects:", err);
    }
  };

  const fetchAttachments = async (taskId: string) => {
    try {
      const response = await axiosInstance.get(`/attachments/task/${taskId}`);
      setAttachments(response.data);
    } catch (err) {
      console.error("Failed to fetch attachments:", err);
    }
  };

  const handleSubmit = async () => {
    if (!formData.title.trim()) {
      setError("Title is required");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const submitData: any = {
        title: formData.title,
        description: formData.description || undefined,
        status: formData.status,
        priority: formData.priority,
        dueDate: formData.dueDate || undefined,
        projectId: formData.projectId || undefined,
        assigneeId: formData.assigneeId || undefined,
      };

      await onSave(submitData);
    } catch (err: any) {
      setError(err.response?.data?.message || "Failed to save task");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="lg" fullWidth>
      <DialogTitle>{task ? "Task Details" : "Create New Task"}</DialogTitle>

      {task && (
        <Box sx={{ borderBottom: 1, borderColor: "divider", px: 3 }}>
          <Tabs value={activeTab} onChange={(_, v) => setActiveTab(v)}>
            <Tab label="Details" />
            <Tab label="Comments" />
            <Tab label="Files" />
            <Tab label="Activity" />
          </Tabs>
        </Box>
      )}

      <DialogContent>
        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}

        {/* Tab 0: Task Details Form */}
        {activeTab === 0 && (
          <Grid container spacing={2} sx={{ mt: 1 }}>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Title"
                value={formData.title}
                onChange={(e) =>
                  setFormData({ ...formData, title: e.target.value })
                }
                required
              />
            </Grid>

            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Description"
                value={formData.description}
                onChange={(e) =>
                  setFormData({ ...formData, description: e.target.value })
                }
                multiline
                rows={4}
              />
            </Grid>

            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                select
                label="Status"
                value={formData.status}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    status: e.target.value as TaskStatus,
                  })
                }
              >
                <MenuItem value={TaskStatus.TODO}>To Do</MenuItem>
                <MenuItem value={TaskStatus.IN_PROGRESS}>In Progress</MenuItem>
                <MenuItem value={TaskStatus.REVIEW}>Review</MenuItem>
                <MenuItem value={TaskStatus.DONE}>Done</MenuItem>
              </TextField>
            </Grid>

            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                select
                label="Priority"
                value={formData.priority}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    priority: e.target.value as TaskPriority,
                  })
                }
              >
                <MenuItem value={TaskPriority.LOW}>Low</MenuItem>
                <MenuItem value={TaskPriority.MEDIUM}>Medium</MenuItem>
                <MenuItem value={TaskPriority.HIGH}>High</MenuItem>
                <MenuItem value={TaskPriority.URGENT}>Urgent</MenuItem>
              </TextField>
            </Grid>

            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                select
                label="Assign To"
                value={formData.assigneeId}
                onChange={(e) =>
                  setFormData({ ...formData, assigneeId: e.target.value })
                }
              >
                <MenuItem value="">Unassigned</MenuItem>
                {users.map((user) => (
                  <MenuItem key={user.id} value={user.id}>
                    {user.name} ({user.email})
                  </MenuItem>
                ))}
              </TextField>
            </Grid>

            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                select
                label="Project"
                value={formData.projectId}
                onChange={(e) =>
                  setFormData({ ...formData, projectId: e.target.value })
                }
              >
                <MenuItem value="">No Project</MenuItem>
                {projects.map((project) => (
                  <MenuItem key={project.id} value={project.id}>
                    {project.name}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>

            <Grid item xs={12}>
              <TextField
                fullWidth
                type="date"
                label="Due Date"
                value={formData.dueDate}
                onChange={(e) =>
                  setFormData({ ...formData, dueDate: e.target.value })
                }
                InputLabelProps={{ shrink: true }}
              />
            </Grid>
          </Grid>
        )}

        {/* Tab 1: Comments */}
        {activeTab === 1 && task && (
          <Box sx={{ mt: 2 }}>
            <CommentSection taskId={task.id} />
          </Box>
        )}

        {/* Tab 2: Files */}
        {activeTab === 2 && task && (
          <Box sx={{ mt: 2 }}>
            <FileUpload
              taskId={task.id}
              attachments={attachments}
              onUploadComplete={() => fetchAttachments(task.id)}
            />
          </Box>
        )}

        {/* Tab 3: Activity */}
        {activeTab === 3 && task && (
          <Box sx={{ mt: 2 }}>
            <ActivityTimeline taskId={task.id} />
          </Box>
        )}
      </DialogContent>

      <Divider />

      <DialogActions>
        <Button onClick={onClose} disabled={loading}>
          {task ? "Close" : "Cancel"}
        </Button>
        {activeTab === 0 && (
          <Button onClick={handleSubmit} variant="contained" disabled={loading}>
            {loading ? "Saving..." : task ? "Update" : "Create"}
          </Button>
        )}
      </DialogActions>
    </Dialog>
  );
};

export default TaskDetailDialog;
