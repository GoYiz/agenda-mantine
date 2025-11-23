export interface Task {
  id: string;
  title: string;
  description?: string;
  completed: boolean;
  createdAt: number;
  dueDate?: number; // Timestamp in milliseconds
  reminderSet: boolean;
  projectId: string;
  subtasks: SubTask[];
}

export interface SubTask {
  id: string;
  title: string;
  completed: boolean;
}

export interface Project {
  id: string;
  name: string;
  icon: string; // Name of the Lucide icon
  isSystem?: boolean; // e.g., Inbox, Today
}

export enum ViewType {
  INBOX = 'INBOX',
  TODAY = 'TODAY',
  UPCOMING = 'UPCOMING',
  PROJECT = 'PROJECT',
  DONE = 'DONE'
}

export interface NotificationPermissionState {
  permission: NotificationPermission;
}