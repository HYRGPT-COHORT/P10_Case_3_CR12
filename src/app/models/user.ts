export interface User {
  userId: number;       
  name: string;
  email: string;
  password?: string;
  profileImage: string;
  role: number;         // 1 = Project Owner, 0 = Assignee
}