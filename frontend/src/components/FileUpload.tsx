import React, { useState, useCallback } from "react";
import {
  Box,
  Typography,
  Button,
  List,
  ListItem,
  ListItemText,
  ListItemSecondaryAction,
  IconButton,
  LinearProgress,
  Paper,
  Alert,
} from "@mui/material";
import {
  CloudUpload,
  Delete,
  Download,
  InsertDriveFile,
  Image as ImageIcon,
  PictureAsPdf,
  Description,
} from "@mui/icons-material";
import { Attachment } from "@/types/attachment.types";
import axios from "@/lib/axios";
import { toast } from "react-toastify";

interface FileUploadProps {
  taskId: string;
  attachments: Attachment[];
  onUploadComplete: () => void;
}

export const FileUpload: React.FC<FileUploadProps> = ({
  taskId,
  attachments,
  onUploadComplete,
}) => {
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [dragActive, setDragActive] = useState(false);

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setDragActive(false);

      if (e.dataTransfer.files && e.dataTransfer.files[0]) {
        handleUpload(e.dataTransfer.files[0]);
      }
    },
    [taskId]
  );

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleUpload(e.target.files[0]);
    }
  };

  const handleUpload = async (file: File) => {
    // Validate file size (10MB)
    if (file.size > 10 * 1024 * 1024) {
      toast.error("File size must be less than 10MB");
      return;
    }

    const formData = new FormData();
    formData.append("file", file);

    try {
      setUploading(true);
      setUploadProgress(0);

      await axios.post(`/attachments/task/${taskId}`, formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
        onUploadProgress: (progressEvent) => {
          const progress = progressEvent.total
            ? Math.round((progressEvent.loaded * 100) / progressEvent.total)
            : 0;
          setUploadProgress(progress);
        },
      });

      toast.success("File uploaded successfully");
      onUploadComplete();
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to upload file");
    } finally {
      setUploading(false);
      setUploadProgress(0);
    }
  };

  const handleDelete = async (attachmentId: string) => {
    try {
      await axios.delete(`/attachments/${attachmentId}`);
      toast.success("File deleted successfully");
      onUploadComplete();
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to delete file");
    }
  };

  const handleDownload = (attachment: Attachment) => {
    const link = document.createElement("a");
    link.href = `${axios.defaults.baseURL}${attachment.fileUrl}`;
    link.download = attachment.fileName;
    link.click();
  };

  const getFileIcon = (mimeType: string) => {
    if (mimeType.startsWith("image/")) return <ImageIcon />;
    if (mimeType === "application/pdf") return <PictureAsPdf />;
    if (mimeType.includes("document") || mimeType.includes("text"))
      return <Description />;
    return <InsertDriveFile />;
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return bytes + " B";
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(2) + " KB";
    return (bytes / (1024 * 1024)).toFixed(2) + " MB";
  };

  return (
    <Box>
      {/* Upload Area */}
      <Paper
        variant="outlined"
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
        sx={{
          p: 3,
          textAlign: "center",
          border: dragActive ? "2px dashed #1976d2" : "2px dashed #ccc",
          backgroundColor: dragActive ? "#e3f2fd" : "#fafafa",
          cursor: "pointer",
          mb: 3,
        }}
      >
        <input
          type="file"
          id="file-upload"
          style={{ display: "none" }}
          onChange={handleFileInput}
          disabled={uploading}
        />
        <label htmlFor="file-upload">
          <CloudUpload sx={{ fontSize: 48, color: "#666", mb: 2 }} />
          <Typography variant="body1" gutterBottom>
            Drag and drop file here, or click to select
          </Typography>
          <Typography variant="caption" color="text.secondary">
            Maximum file size: 10MB
          </Typography>
          <br />
          <Button
            variant="contained"
            component="span"
            disabled={uploading}
            sx={{ mt: 2 }}
          >
            Choose File
          </Button>
        </label>

        {uploading && (
          <Box sx={{ mt: 2 }}>
            <LinearProgress variant="determinate" value={uploadProgress} />
            <Typography variant="caption" sx={{ mt: 1 }}>
              Uploading... {uploadProgress}%
            </Typography>
          </Box>
        )}
      </Paper>

      {/* File List */}
      {attachments.length === 0 ? (
        <Alert severity="info">No files attached yet</Alert>
      ) : (
        <List>
          {attachments.map((attachment) => (
            <ListItem
              key={attachment.id}
              sx={{
                border: "1px solid #e0e0e0",
                borderRadius: 1,
                mb: 1,
                "&:hover": { backgroundColor: "#f5f5f5" },
              }}
            >
              <Box sx={{ mr: 2, color: "#666" }}>
                {getFileIcon(attachment.mimeType)}
              </Box>
              <ListItemText
                primary={attachment.fileName}
                secondary={`${formatFileSize(
                  attachment.fileSize
                )} • Uploaded by ${attachment.uploadedBy.name} • ${new Date(
                  attachment.createdAt
                ).toLocaleDateString()}`}
              />
              <ListItemSecondaryAction>
                <IconButton
                  edge="end"
                  onClick={() => handleDownload(attachment)}
                  sx={{ mr: 1 }}
                >
                  <Download />
                </IconButton>
                <IconButton
                  edge="end"
                  onClick={() => handleDelete(attachment.id)}
                  color="error"
                >
                  <Delete />
                </IconButton>
              </ListItemSecondaryAction>
            </ListItem>
          ))}
        </List>
      )}
    </Box>
  );
};
