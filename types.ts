
export enum TaskType {
  ONE_TIME = 'One-time',
  REPEATING = 'Repeating'
}

export enum TaskStatus {
  PENDING = 'Pending',
  COMPLETED = 'Completed'
}

export enum UserRole {
  TOP_MANAGER = 'Top Manager',
  SUPERVISOR = 'Supervisor',
  USER = 'User'
}

export interface Company {
  id: string;
  name: string;
  logo?: string; // URL or Base64
  primaryColor?: string; // Hex code extracted from logo
}

export interface AppUser {
  id: string;
  username: string;
  password?: string;
  name: string;
  role: UserRole;
  department: string;
  companyIds: string[]; // Support for multiple companies
  supervisorId?: string;
  isHidden?: boolean;
}

export interface Task {
  id: string;
  subject: string;
  source: string;
  responsible: string; // User ID
  type: TaskType;
  status: TaskStatus;
  deadline?: string;
  lastExecution?: string;
  intervalDays?: number;
  comments: string;
  nextExecution?: string;
  companyId: string; // Link to Company
  isPrivate?: boolean;
  fileData?: string; // Base64 encoded file content
  fileName?: string;
}

export interface Directive {
  id: string;
  title: string;
  description: string;
  checkpoints: string[];
  fileData?: string; // Base64 for local file reference
  fileName?: string;
}

export interface Message {
  id: string;
  senderId: string;
  receiverId: string;
  content: string;
  timestamp: string;
  isSupport?: boolean;
  subject?: string; // For support requests
  fileData?: string; // Base64 encoded file content
  fileName?: string;
}
