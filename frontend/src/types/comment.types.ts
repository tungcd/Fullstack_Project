export interface Comment {
  id: string;
  content: string;
  taskId: string;
  userId: string;
  parentId?: string;
  createdAt: string;
  updatedAt: string;
  authorId: string;
  user: {
    id: string;
    name: string;
    email: string;
  };
  replies?: Comment[];
  _count?: {
    replies: number;
  };
}

export interface CreateCommentDto {
  content: string;
  taskId: string;
  parentId?: string;
}

export interface ActivityLog {
  id: string;
  action: string;
  entityType: string;
  entityId: string;
  description: string;
  userId: string;
  taskId?: string;
  metadata?: any;
  createdAt: string;
  user: {
    id: string;
    name: string;
    email: string;
    avatar?: string;
  };
}
