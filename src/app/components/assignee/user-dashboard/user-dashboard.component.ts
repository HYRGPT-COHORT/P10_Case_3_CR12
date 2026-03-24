// components/assignee/user-dashboard/user-dashboard.component.ts

import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';

import { IssueService } from '../../../services/issue.service';
import { ProjectService } from '../../../services/project.service';
import { UserService } from '../../../services/user.service';
import { User } from '../../../models/user';
import { Project } from '../../../models/project';
import { Issue, IssueStatus, Priority } from '../../../models/issue';

@Component({
  selector: 'app-user-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './user-dashboard.component.html'
})
export class UserDashboardComponent implements OnInit {

  user: User | null       = null;
  issues: Issue[]         = [];
  filteredIssues: Issue[] = [];
  projects: Project[]     = [];

  // Kanban columns
  todo: Issue[]    = [];
  dev: Issue[]     = [];
  testing: Issue[] = [];
  done: Issue[]    = [];

  // Filters
  searchText: string             = '';
  selectedProjectId: number | '' = '';
  selectedPriority: Priority | '' = '';   // ✅ new priority filter

  // Drag state
  draggingIssue: Issue | null = null;

  constructor(
    private issueService: IssueService,
    private projectService: ProjectService,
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

    this.issueService.getIssuesByAssignee(userId).subscribe({
      next: (res: Issue[]) => {
        this.issues = res ?? [];
        this.loadProjectNames();
        this.applyFilters();
      },
      error: () => { this.issues = []; }
    });
  }

  private loadProjectNames(): void {
    const uniqueIds: number[] = [...new Set(this.issues.map(i => i.projectId))];
    uniqueIds.forEach((id: number) => {
      this.projectService.getProjectById(id).subscribe({
        next: (p: Project) => {
          if (!this.projects.find(pr => pr.id === p.id)) {
            this.projects.push(p);
          }
        },
        error: () => {}
      });
    });
  }

  getProjectName(projectId: number): string {
    return this.projects.find(p => p.id === projectId)?.projectName ?? '';
  }

  applyFilters(): void {
    let temp: Issue[] = this.issues;

    if (this.selectedProjectId !== '') {
      temp = temp.filter((i: Issue) => i.projectId === Number(this.selectedProjectId));
    }

    // ✅ Priority filter
    if (this.selectedPriority !== '') {
      temp = temp.filter((i: Issue) => i.priority === this.selectedPriority);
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

  // ── Drag & Drop ───────────────────────────────────────────────────────────

  onDragStart(issue: Issue): void {
    this.draggingIssue = issue;
  }

  onDragEnd(): void {
    this.draggingIssue = null;
  }

  onDragOver(event: DragEvent): void {
    event.preventDefault();
  }

  onDrop(event: DragEvent, newStatus: IssueStatus): void {
    event.preventDefault();
    if (!this.draggingIssue) return;
    if (this.draggingIssue.status === newStatus) return;

    const issue: Issue = this.draggingIssue;
    this.draggingIssue = null;

    // Optimistically update UI
    issue.status = newStatus;
    this.applyFilters();

    // Persist to backend
    this.issueService.updateIssue(issue.issueId, { status: newStatus }).subscribe({
      next: (updated: Issue) => {
        const idx: number = this.issues.findIndex(i => i.issueId === updated.issueId);
        if (idx !== -1) {
          this.issues[idx].status = updated.status;
          this.applyFilters();
        }
      },
      error: () => {
        // Rollback on failure
        const userId: number = Number(this.user?.userId ?? 0);
        this.issueService.getIssuesByAssignee(userId).subscribe({
          next: (res: Issue[]) => {
            this.issues = res ?? [];
            this.applyFilters();
          }
        });
      }
    });
  }

  goToDetail(issueId: number): void {
    this.router.navigate(['/issue-detail', issueId]);
  }

  logout(): void {
    localStorage.clear();
    this.router.navigate(['/login']);
  }
}