import { useState, useEffect } from "react";
import {
  Box,
  Paper,
  TextField,
  Button,
  Typography,
  Avatar,
  IconButton,
  Collapse,
  Divider,
  Menu,
  MenuItem,
} from "@mui/material";
import SendIcon from "@mui/icons-material/Send";
import ReplyIcon from "@mui/icons-material/Reply";
import MoreVertIcon from "@mui/icons-material/MoreVert";
import axios from "../lib/axios";
import { Comment, CreateCommentDto } from "../types/comment.types";
import { useAuthStore } from "../store/authStore";
import { socketService } from "../lib/socket";
import { toast } from "react-toastify";

interface CommentSectionProps {
  taskId: string;
}

export default function CommentSection({ taskId }: CommentSectionProps) {
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState("");
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [replyContent, setReplyContent] = useState("");
  const [menuAnchorEl, setMenuAnchorEl] = useState<{
    [key: string]: HTMLElement | null;
  }>({});
  const { user } = useAuthStore();

  useEffect(() => {
    fetchComments();

    // Listen for new comments via socket
    socketService.on("comment:added", handleNewComment);

    return () => {
      socketService.off("comment:added", handleNewComment);
    };
  }, [taskId]);

  const fetchComments = async () => {
    try {
      const response = await axios.get(`/comments/task/${taskId}`);
      console.log(response.data.data);

      setComments(response.data.data);
    } catch (error) {
      console.error("Failed to fetch comments:", error);
      toast.error("Failed to load comments");
    }
  };

  const handleNewComment = (comment: Comment) => {
    console.log("[CommentSection] Received comment:added event", comment);
    if (comment.taskId === taskId) {
      setComments((prev) => {
        if (comment.parentId) {
          // Add reply to parent comment
          return prev.map((c) => {
            if (c.id === comment.parentId) {
              return {
                ...c,
                replies: [...(c.replies || []), comment],
              };
            }
            return c;
          });
        } else {
          // Add new root comment
          return [comment, ...prev];
        }
      });
      toast.success("New comment received!");
    }
  };

  const handleSubmitComment = async () => {
    if (!newComment.trim()) return;

    try {
      const commentData: CreateCommentDto = {
        content: newComment,
        taskId,
      };

      const response = await axios.post("/comments", commentData);
      setComments((prev) => [response.data, ...prev]);
      setNewComment("");
      toast.success("Comment added");
    } catch (error) {
      console.error("Failed to create comment:", error);
      toast.error("Failed to add comment");
    }
  };

  const handleSubmitReply = async (parentId: string) => {
    if (!replyContent.trim()) return;

    try {
      const commentData: CreateCommentDto = {
        content: replyContent,
        taskId,
        parentId,
      };

      const response = await axios.post("/comments", commentData);

      setComments((prev) =>
        prev.map((c) => {
          if (c.id === parentId) {
            return {
              ...c,
              replies: [...(c.replies || []), response.data],
            };
          }
          return c;
        })
      );

      setReplyContent("");
      setReplyTo(null);
      toast.success("Reply added");
    } catch (error) {
      console.error("Failed to create reply:", error);
      toast.error("Failed to add reply");
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    try {
      await axios.delete(`/comments/${commentId}`);
      setComments((prev) => prev.filter((c) => c.id !== commentId));
      toast.success("Comment deleted");
    } catch (error) {
      console.error("Failed to delete comment:", error);
      toast.error("Failed to delete comment");
    }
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

  const renderComment = (comment: Comment, isReply = false) => {
    console.log("comment", comment);

    if (!comment || !comment.authorId) {
      return null;
    }

    return (
      <Box
        key={comment.id}
        sx={{
          ml: isReply ? 4 : 0,
          mb: 2,
        }}
      >
        <Box sx={{ display: "flex", gap: 1.5 }}>
          <Avatar sx={{ width: 32, height: 32 }}>
            {comment.user?.name?.charAt(0).toUpperCase() || "?"}
          </Avatar>

          <Box sx={{ flex: 1 }}>
            <Paper sx={{ p: 1.5, backgroundColor: "#f5f5f5" }}>
              <Box
                sx={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "start",
                }}
              >
                <Box>
                  <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                    {comment.user?.name || "Unknown User"}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {formatTime(comment.createdAt)}
                  </Typography>
                </Box>

                {comment.userId === user?.id && (
                  <>
                    <IconButton
                      size="small"
                      onClick={(e) =>
                        setMenuAnchorEl({
                          ...menuAnchorEl,
                          [comment.id]: e.currentTarget,
                        })
                      }
                    >
                      <MoreVertIcon fontSize="small" />
                    </IconButton>
                    <Menu
                      anchorEl={menuAnchorEl[comment.id]}
                      open={Boolean(menuAnchorEl[comment.id])}
                      onClose={() =>
                        setMenuAnchorEl({ ...menuAnchorEl, [comment.id]: null })
                      }
                    >
                      <MenuItem
                        onClick={() => {
                          handleDeleteComment(comment.id);
                          setMenuAnchorEl({
                            ...menuAnchorEl,
                            [comment.id]: null,
                          });
                        }}
                      >
                        Delete
                      </MenuItem>
                    </Menu>
                  </>
                )}
              </Box>

              <Typography
                variant="body2"
                sx={{ mt: 1, whiteSpace: "pre-wrap" }}
              >
                {comment.content}
              </Typography>
            </Paper>

            {!isReply && (
              <Button
                size="small"
                startIcon={<ReplyIcon />}
                onClick={() =>
                  setReplyTo(replyTo === comment.id ? null : comment.id)
                }
                sx={{ mt: 0.5 }}
              >
                Reply
              </Button>
            )}

            <Collapse in={replyTo === comment.id}>
              <Box sx={{ mt: 1, display: "flex", gap: 1 }}>
                <TextField
                  fullWidth
                  size="small"
                  placeholder="Write a reply..."
                  value={replyContent}
                  onChange={(e) => setReplyContent(e.target.value)}
                  onKeyPress={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      handleSubmitReply(comment.id);
                    }
                  }}
                />
                <Button
                  variant="contained"
                  size="small"
                  onClick={() => handleSubmitReply(comment.id)}
                  disabled={!replyContent.trim()}
                >
                  Send
                </Button>
              </Box>
            </Collapse>

            {comment.replies && comment.replies.length > 0 && (
              <Box sx={{ mt: 2 }}>
                {comment.replies.map((reply) => renderComment(reply, true))}
              </Box>
            )}
          </Box>
        </Box>
      </Box>
    );
  };

  return (
    <Box>
      <Typography variant="h6" sx={{ mb: 2 }}>
        Comments
      </Typography>

      {/* New Comment Input */}
      <Box sx={{ mb: 3, display: "flex", gap: 1 }}>
        <Avatar sx={{ width: 40, height: 40 }}>
          {user?.name?.charAt(0).toUpperCase() || "U"}
        </Avatar>
        <TextField
          fullWidth
          multiline
          rows={2}
          placeholder="Add a comment... (Use @email to mention someone)"
          value={newComment}
          onChange={(e) => setNewComment(e.target.value)}
          onKeyPress={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              handleSubmitComment();
            }
          }}
        />
        <Button
          variant="contained"
          endIcon={<SendIcon />}
          onClick={handleSubmitComment}
          disabled={!newComment.trim()}
        >
          Send
        </Button>
      </Box>

      <Divider sx={{ mb: 2 }} />

      {/* Comments List */}
      {comments.length === 0 ? (
        <Typography color="text.secondary" sx={{ textAlign: "center", py: 3 }}>
          No comments yet. Be the first to comment!
        </Typography>
      ) : (
        <Box>{comments.map((comment) => renderComment(comment))}</Box>
      )}
    </Box>
  );
}
