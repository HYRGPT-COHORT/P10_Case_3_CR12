export type IssueStatus = 'TO_DO' | 'DEVELOPMENT' | 'TESTING' | 'COMPLETED';

export type Priority = 'HIGH' | 'MEDIUM' | 'LOW';

export type IssueType = 'BUG' | 'FEATURE' | 'TASK' | 'IMPROVEMENT' | 'EPIC' | 'STORY';

export interface Issue {
  issueId: number;
  projectId: number;
  assignee: number;
  createdBy: number;
  summary: string;
  description?: string;
  priority: Priority;
  status: IssueStatus;
  sprint?: string;
  storyPoints?: number;
  tags?: string;
  type: IssueType;
  createdOn?: string;
  lastUpdatedOn?: string;

  
  userName?: string;
  profileImage?: string;
}

export interface IssueCreatePayload {
  summary: string;
  type: IssueType;
  projectId: number;
  description?: string;
  priority: Priority;
  assignee: number;
  tags?: string;
  storyPoints?: number;
  sprint?: string;
  status: IssueStatus;
  createdBy: number;
}

