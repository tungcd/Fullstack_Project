import React, { useState, useEffect } from "react";
import {
  Box,
  Button,
  Drawer,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Chip,
  TextField,
  Typography,
  Divider,
  IconButton,
  Stack,
} from "@mui/material";
import { FilterList, Close, Clear as ClearIcon } from "@mui/icons-material";
import { TaskStatus, TaskPriority } from "@/types/task.types";
import { User } from "@/types/auth.types";
import { Project } from "@/types/project.types";
import axiosInstance from "@/lib/axios";

export interface TaskFilters {
  search?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  projectId?: string;
  assigneeId?: string;
  dueDateFrom?: string;
  dueDateTo?: string;
}

interface FilterPanelProps {
  filters: TaskFilters;
  onFilterChange: (filters: TaskFilters) => void;
}

export const FilterPanel: React.FC<FilterPanelProps> = ({
  filters,
  onFilterChange,
}) => {
  const [open, setOpen] = useState(false);
  const [users, setUsers] = useState<User[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [localFilters, setLocalFilters] = useState<TaskFilters>(filters);

  useEffect(() => {
    fetchUsers();
    fetchProjects();
  }, []);

  useEffect(() => {
    setLocalFilters(filters);
  }, [filters]);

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

  const handleApply = () => {
    onFilterChange(localFilters);
    setOpen(false);
  };

  const handleClear = () => {
    const clearedFilters: TaskFilters = {};
    setLocalFilters(clearedFilters);
    onFilterChange(clearedFilters);
  };

  const activeFilterCount = Object.values(filters).filter(
    (v) => v !== undefined && v !== ""
  ).length;

  return (
    <>
      <Button
        variant="outlined"
        startIcon={<FilterList />}
        onClick={() => setOpen(true)}
        sx={{ position: "relative" }}
      >
        Filters
        {activeFilterCount > 0 && (
          <Chip
            label={activeFilterCount}
            size="small"
            color="primary"
            sx={{
              position: "absolute",
              top: -8,
              right: -8,
              height: 20,
              minWidth: 20,
            }}
          />
        )}
      </Button>

      <Drawer anchor="right" open={open} onClose={() => setOpen(false)}>
        <Box sx={{ width: 350, p: 3 }}>
          <Box
            sx={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              mb: 3,
            }}
          >
            <Typography variant="h6">Filters</Typography>
            <IconButton onClick={() => setOpen(false)}>
              <Close />
            </IconButton>
          </Box>

          <Stack spacing={3}>
            {/* Status Filter */}
            <FormControl fullWidth size="small">
              <InputLabel>Status</InputLabel>
              <Select
                value={localFilters.status || ""}
                onChange={(e) =>
                  setLocalFilters({
                    ...localFilters,
                    status: e.target.value as TaskStatus,
                  })
                }
                label="Status"
              >
                <MenuItem value="">All</MenuItem>
                <MenuItem value={TaskStatus.TODO}>To Do</MenuItem>
                <MenuItem value={TaskStatus.IN_PROGRESS}>In Progress</MenuItem>
                <MenuItem value={TaskStatus.REVIEW}>Review</MenuItem>
                <MenuItem value={TaskStatus.DONE}>Done</MenuItem>
              </Select>
            </FormControl>

            {/* Priority Filter */}
            <FormControl fullWidth size="small">
              <InputLabel>Priority</InputLabel>
              <Select
                value={localFilters.priority || ""}
                onChange={(e) =>
                  setLocalFilters({
                    ...localFilters,
                    priority: e.target.value as TaskPriority,
                  })
                }
                label="Priority"
              >
                <MenuItem value="">All</MenuItem>
                <MenuItem value={TaskPriority.LOW}>Low</MenuItem>
                <MenuItem value={TaskPriority.MEDIUM}>Medium</MenuItem>
                <MenuItem value={TaskPriority.HIGH}>High</MenuItem>
                <MenuItem value={TaskPriority.URGENT}>Urgent</MenuItem>
              </Select>
            </FormControl>

            {/* Project Filter */}
            <FormControl fullWidth size="small">
              <InputLabel>Project</InputLabel>
              <Select
                value={localFilters.projectId || ""}
                onChange={(e) =>
                  setLocalFilters({
                    ...localFilters,
                    projectId: e.target.value,
                  })
                }
                label="Project"
              >
                <MenuItem value="">All</MenuItem>
                {projects.map((project) => (
                  <MenuItem key={project.id} value={project.id}>
                    {project.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            {/* Assignee Filter */}
            <FormControl fullWidth size="small">
              <InputLabel>Assignee</InputLabel>
              <Select
                value={localFilters.assigneeId || ""}
                onChange={(e) =>
                  setLocalFilters({
                    ...localFilters,
                    assigneeId: e.target.value,
                  })
                }
                label="Assignee"
              >
                <MenuItem value="">All</MenuItem>
                {users.map((user) => (
                  <MenuItem key={user.id} value={user.id}>
                    {user.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <Divider />

            {/* Date Range */}
            <Typography variant="subtitle2" color="text.secondary">
              Due Date Range
            </Typography>

            <TextField
              type="date"
              label="From"
              size="small"
              value={localFilters.dueDateFrom || ""}
              onChange={(e) =>
                setLocalFilters({
                  ...localFilters,
                  dueDateFrom: e.target.value,
                })
              }
              InputLabelProps={{ shrink: true }}
            />

            <TextField
              type="date"
              label="To"
              size="small"
              value={localFilters.dueDateTo || ""}
              onChange={(e) =>
                setLocalFilters({ ...localFilters, dueDateTo: e.target.value })
              }
              InputLabelProps={{ shrink: true }}
            />
          </Stack>

          <Box sx={{ mt: 4, display: "flex", gap: 2 }}>
            <Button
              fullWidth
              variant="outlined"
              startIcon={<ClearIcon />}
              onClick={handleClear}
            >
              Clear All
            </Button>
            <Button fullWidth variant="contained" onClick={handleApply}>
              Apply
            </Button>
          </Box>
        </Box>
      </Drawer>
    </>
  );
};
