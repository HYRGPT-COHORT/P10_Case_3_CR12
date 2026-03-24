import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

import { ProjectService } from '../../services/project.service';
import { IssueService } from '../../services/issue.service';
import { UserService } from '../../services/user.service';
import { SidebarComponent } from '../sidebar/sidebar.component';

import { User } from '../../models/user';
import { Project } from '../../models/project';
import { Issue } from '../../models/issue';

@Component({
  selector: 'app-owner-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, SidebarComponent],
  templateUrl: './owner-dashboard.component.html'
})
export class OwnerDashboardComponent implements OnInit {

  user: User | null               = null;
  projects: Project[]             = [];
  selectedProject: Project | null = null;
  issues: Issue[]                 = [];

  todo: Issue[]    = [];
  dev: Issue[]     = [];
  testing: Issue[] = [];
  done: Issue[]    = [];

  assigneeList: User[]    = [];
  assigneeFilter: string  = '';
  priorityFilter: string  = '';
  searchText: string      = '';
  filteredIssues: Issue[] = [];

  constructor(
    private projectService: ProjectService,
    private issueService: IssueService,
    private userService: UserService,
    private router: Router
  ) {}

  ngOnInit(): void {
    const userData: string | null = localStorage.getItem('user');
    if (!userData) { this.router.navigate(['/login']); return; }

    const localUser: User = JSON.parse(userData) as User;
    const userId: number  = Number(localUser.userId);

    this.userService.getUserById(userId).subscribe((res: User) => {
      this.user = res;
    });

    this.projectService.getProjectsByOwner(userId).subscribe({
      next: (res: Project[]) => {
        this.projects = res ?? [];
        if (this.projects.length > 0) {
          this.selectedProject = this.projects[0];
          this.loadIssues();
        }
      }
    });
  }

  loadIssues(): void {
    if (!this.selectedProject) return;

    this.assigneeFilter = '';
    this.assigneeList   = [];

    this.issueService.getIssuesByProject(this.selectedProject.id).subscribe({
      next: (res: Issue[]) => {
        this.issues = res ?? [];

        const userCache: Map<number, User> = new Map();
        this.issues.forEach((issue: Issue) => {
          const cached: User | undefined = userCache.get(issue.assignee);
          if (cached) {
            issue.userName     = cached.name;
            issue.profileImage = cached.profileImage;
            this.addToAssigneeList(cached);
          } else {
            this.userService.getUserById(issue.assignee).subscribe((u: User) => {
              userCache.set(issue.assignee, u);
              issue.userName     = u.name;
              issue.profileImage = u.profileImage;
              this.addToAssigneeList(u);
            });
          }
        });

        this.filteredIssues = this.issues;
        this.applyFilters();
      }
    });
  }

  private addToAssigneeList(user: User): void {
    if (!this.assigneeList.find(a => a.userId === user.userId)) {
      this.assigneeList.push(user);
    }
  }

  applyFilters(): void {
    let temp: Issue[] = this.issues;

    if (this.assigneeFilter) {
      temp = temp.filter((i: Issue) =>
        String(i.assignee) === this.assigneeFilter
      );
    }
    if (this.priorityFilter) {
      temp = temp.filter((i: Issue) => i.priority === this.priorityFilter);
    }
    if (this.searchText) {
      try {
        const regex: RegExp = new RegExp(this.searchText, 'i');
        temp = temp.filter((i: Issue) =>
          regex.test(i.summary) || regex.test(i.description ?? '')
        );
      } catch { /* invalid regex — ignore */ }
    }

    this.filteredIssues = temp;
    this.todo    = temp.filter((i: Issue) => i.status === 'TO_DO');
    this.dev     = temp.filter((i: Issue) => i.status === 'DEVELOPMENT');
    this.testing = temp.filter((i: Issue) => i.status === 'TESTING');
    this.done    = temp.filter((i: Issue) => i.status === 'COMPLETED');
  }

  // Progress bar calculation
  get completedCount(): number {
    return this.issues.filter(i => i.status === 'COMPLETED').length;
  }

  get progressPercent(): number {
    if (this.issues.length === 0) return 0;
    return Math.round((this.completedCount / this.issues.length) * 100);
  }

  // Navigate to edit project page
  goToEditProject(): void {
    if (this.selectedProject) {
      this.router.navigate(['/edit-project', this.selectedProject.id]);
    }
  }

  goToEdit(issueId: number): void {
    this.router.navigate(['/edit-issue', issueId]);
  }
}