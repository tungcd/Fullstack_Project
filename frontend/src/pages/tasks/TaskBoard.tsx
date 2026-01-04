import { useState, useEffect } from "react";
import {
  Box,
  Button,
  Container,
  Paper,
  Grid,
  Card,
  CardContent,
  Chip,
  IconButton,
  Menu,
  MenuItem,
  Select,
  FormControl,
  InputLabel,
  Typography,
} from "@mui/material";
import {
  Add as AddIcon,
  MoreVert as MoreVertIcon,
  Flag as FlagIcon,
} from "@mui/icons-material";
import {
  DragDropContext,
  Droppable,
  Draggable,
  DropResult,
} from "@hello-pangea/dnd";
import axiosInstance from "@/lib/axios";
import {
  Task,
  TaskStatus,
  TaskPriority,
  CreateTaskData,
  UpdateTaskData,
} from "@/types/task.types";
import TaskDetailDialog from "./TaskDetailDialog";
import { SearchBar } from "@/components/SearchBar";
import { FilterPanel, TaskFilters } from "@/components/FilterPanel";

const TaskBoard = () => {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [openDialog, setOpenDialog] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [filters, setFilters] = useState<TaskFilters>({});

  const columns = [
    { id: TaskStatus.TODO, title: "To Do", color: "#e0e0e0" },
    { id: TaskStatus.IN_PROGRESS, title: "In Progress", color: "#64b5f6" },
    { id: TaskStatus.REVIEW, title: "Review", color: "#ffb74d" },
    { id: TaskStatus.DONE, title: "Done", color: "#81c784" },
  ];

  useEffect(() => {
    fetchTasks();
  }, [filters]);

  const fetchTasks = async () => {
    try {
      setLoading(true);
      const params: any = {};
      if (filters.search) params.search = filters.search;
      if (filters.priority) params.priority = filters.priority;
      if (filters.status) params.status = filters.status;
      if (filters.projectId) params.projectId = filters.projectId;
      if (filters.assigneeId) params.assigneeId = filters.assigneeId;
      if (filters.dueDateFrom) params.dueDateFrom = filters.dueDateFrom;
      if (filters.dueDateTo) params.dueDateTo = filters.dueDateTo;

      const response = await axiosInstance.get("/tasks", { params });

      setTasks(response.data.data);
    } catch (error) {
      console.error("Failed to fetch tasks:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleDragEnd = async (result: DropResult) => {
    const { destination, source, draggableId } = result;

    if (!destination || destination.droppableId === source.droppableId) {
      return;
    }

    const task = tasks.find((t) => t.id === draggableId);
    if (!task) return;

    try {
      await axiosInstance.put(`/tasks/${task.id}`, {
        status: destination.droppableId as TaskStatus,
      });

      setTasks((prev) =>
        prev.map((t) =>
          t.id === task.id
            ? { ...t, status: destination.droppableId as TaskStatus }
            : t
        )
      );
    } catch (error) {
      console.error("Failed to update task:", error);
    }
  };

  const handleOpenDialog = (task?: Task) => {
    if (task) {
      setEditingTask(task);
    } else {
      setEditingTask(null);
    }
    setOpenDialog(true);
  };

  const handleCloseDialog = () => {
    setOpenDialog(false);
    setEditingTask(null);
  };

  const handleSaveTask = async (data: CreateTaskData | UpdateTaskData) => {
    try {
      if (editingTask) {
        await axiosInstance.put(`/tasks/${editingTask.id}`, data);
      } else {
        await axiosInstance.post("/tasks", data);
      }
      handleCloseDialog();
      fetchTasks();
    } catch (error) {
      console.error("Failed to save task:", error);
      throw error;
    }
  };

  const handleMenuClick = (
    event: React.MouseEvent<HTMLElement>,
    task: Task
  ) => {
    setAnchorEl(event.currentTarget);
    setSelectedTask(task);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
    setSelectedTask(null);
  };

  const handleDeleteTask = async () => {
    if (!selectedTask) return;

    try {
      await axiosInstance.delete(`/tasks/${selectedTask.id}`);
      setTasks((prev) => prev.filter((t) => t.id !== selectedTask.id));
      handleMenuClose();
    } catch (error) {
      console.error("Failed to delete task:", error);
    }
  };

  const getPriorityColor = (priority: TaskPriority) => {
    switch (priority) {
      case TaskPriority.URGENT:
        return "error";
      case TaskPriority.HIGH:
        return "warning";
      case TaskPriority.MEDIUM:
        return "info";
      default:
        return "default";
    }
  };

  const getTasksByStatus = (status: TaskStatus) => {
    return tasks?.filter((task) => task.status === status) || [];
  };

  return (
    <Container maxWidth="xl" sx={{ mt: 2, mb: 4 }}>
      <Box sx={{ mb: 3 }}>
        <Typography variant="h4" sx={{ mb: 2 }}>
          Task Board
        </Typography>

        <Box
          sx={{
            display: "flex",
            gap: 2,
            alignItems: { xs: "stretch", md: "center" },
            flexDirection: { xs: "column", md: "row" },
          }}
        >
          <Box sx={{ flex: { xs: "1", md: "0 1 500px" } }}>
            <SearchBar
              onSearch={(query) => setFilters({ ...filters, search: query })}
            />
          </Box>
          <Box sx={{ display: "flex", gap: 2, flexWrap: "wrap" }}>
            <FilterPanel filters={filters} onFilterChange={setFilters} />
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={() => handleOpenDialog()}
              sx={{ whiteSpace: "nowrap" }}
            >
              New Task
            </Button>
          </Box>
        </Box>
      </Box>

      {loading ? (
        <Typography>Loading...</Typography>
      ) : (
        <DragDropContext onDragEnd={handleDragEnd}>
          <Grid container spacing={2}>
            {columns.map((column) => (
              <Grid item xs={12} sm={6} md={3} key={column.id}>
                <Paper
                  sx={{
                    p: 2,
                    bgcolor: column.color,
                    minHeight: "70vh",
                  }}
                >
                  <Typography variant="h6" gutterBottom>
                    {column.title} ({getTasksByStatus(column.id).length})
                  </Typography>

                  <Droppable droppableId={column.id}>
                    {(provided, snapshot) => (
                      <Box
                        ref={provided.innerRef}
                        {...provided.droppableProps}
                        sx={{
                          minHeight: 100,
                          bgcolor: snapshot.isDraggingOver
                            ? "rgba(0,0,0,0.1)"
                            : "transparent",
                          borderRadius: 1,
                          p: 1,
                        }}
                      >
                        {getTasksByStatus(column.id).map((task, index) => (
                          <Draggable
                            key={task.id}
                            draggableId={task.id}
                            index={index}
                          >
                            {(provided, snapshot) => (
                              <Card
                                ref={provided.innerRef}
                                {...provided.draggableProps}
                                {...provided.dragHandleProps}
                                sx={{
                                  mb: 1,
                                  bgcolor: "white",
                                  opacity: snapshot.isDragging ? 0.8 : 1,
                                }}
                              >
                                <CardContent>
                                  <Box
                                    sx={{
                                      display: "flex",
                                      justifyContent: "space-between",
                                      alignItems: "start",
                                    }}
                                  >
                                    <Typography
                                      variant="subtitle1"
                                      sx={{ fontWeight: "bold", flexGrow: 1 }}
                                    >
                                      {task.title}
                                    </Typography>
                                    <IconButton
                                      size="small"
                                      onClick={(e) => handleMenuClick(e, task)}
                                    >
                                      <MoreVertIcon fontSize="small" />
                                    </IconButton>
                                  </Box>

                                  {task.description && (
                                    <Typography
                                      variant="body2"
                                      color="text.secondary"
                                      sx={{ mt: 1, mb: 1 }}
                                    >
                                      {task.description.substring(0, 100)}
                                      {task.description.length > 100 && "..."}
                                    </Typography>
                                  )}

                                  <Box
                                    sx={{
                                      display: "flex",
                                      gap: 1,
                                      mt: 2,
                                      flexWrap: "wrap",
                                    }}
                                  >
                                    <Chip
                                      icon={<FlagIcon />}
                                      label={task.priority}
                                      size="small"
                                      color={getPriorityColor(task.priority)}
                                    />
                                    {task.assignee && (
                                      <Chip
                                        label={task.assignee.name}
                                        size="small"
                                        variant="outlined"
                                      />
                                    )}
                                    {task.project && (
                                      <Chip
                                        label={task.project.name}
                                        size="small"
                                        color="primary"
                                        variant="outlined"
                                      />
                                    )}
                                  </Box>

                                  {task.dueDate && (
                                    <Typography
                                      variant="caption"
                                      color="text.secondary"
                                      sx={{ mt: 1, display: "block" }}
                                    >
                                      Due:{" "}
                                      {new Date(
                                        task.dueDate
                                      ).toLocaleDateString()}
                                    </Typography>
                                  )}
                                </CardContent>
                              </Card>
                            )}
                          </Draggable>
                        ))}
                        {provided.placeholder}
                      </Box>
                    )}
                  </Droppable>
                </Paper>
              </Grid>
            ))}
          </Grid>
        </DragDropContext>
      )}

      <Menu
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={handleMenuClose}
      >
        <MenuItem
          onClick={() => {
            if (selectedTask) {
              handleOpenDialog(selectedTask);
              handleMenuClose();
            }
          }}
        >
          Edit
        </MenuItem>
        <MenuItem onClick={handleDeleteTask}>Delete</MenuItem>
      </Menu>

      <TaskDetailDialog
        open={openDialog}
        onClose={handleCloseDialog}
        onSave={handleSaveTask}
        task={editingTask}
      />
    </Container>
  );
};

export default TaskBoard;
