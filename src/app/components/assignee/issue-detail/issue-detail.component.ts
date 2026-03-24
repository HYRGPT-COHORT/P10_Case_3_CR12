import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';


import { IssueService } from '../../../services/issue.service';
import { UserService } from '../../../services/user.service';
import { User } from '../../../models/user';
import { Issue, IssueStatus } from '../../../models/issue';

interface StatusOption {
  label: string;
  value: IssueStatus;
}

@Component({
  selector: 'app-issue-detail',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './issue-detail.component.html'
})
export class IssueDetailComponent implements OnInit {

  user: User | null   = null;
  issue: Issue | null = null;
  issueCount: number  = 0;

  isLoading: boolean     = true;
  isSubmitting: boolean  = false;
  successMessage: string = '';
  errorMessage: string   = '';

  selectedStatus: IssueStatus | '' = '';

  
  get statusChanged(): boolean {
    return !!this.selectedStatus && this.selectedStatus !== this.issue?.status;
  }

  readonly statusOptions: StatusOption[] = [
    { label: 'To Do',       value: 'TO_DO'       },
    { label: 'Development', value: 'DEVELOPMENT'  },
    { label: 'Testing',     value: 'TESTING'      },
    { label: 'Completed',   value: 'COMPLETED'    }
  ];

  constructor(
    private route: ActivatedRoute,
    private issueService: IssueService,
    private userService: UserService,
    private router: Router
  ) {}

  ngOnInit(): void {
    const userData: string | null = localStorage.getItem('user');
    if (!userData) { this.router.navigate(['/login']); return; }

    const localUser: User = JSON.parse(userData) as User;
    const userId: number  = Number(localUser.userId);

    // Fetch fresh user profile
    this.userService.getUserById(userId).subscribe((res: User) => {
      this.user = res;
    });

    // Total issues count for sidebar
    this.issueService.getIssuesByAssignee(userId).subscribe({
      next: (res: Issue[]) => { this.issueCount = (res ?? []).length; },
      error: () => { this.issueCount = 0; }
    });

    // Load issue details
    const issueId: number = Number(this.route.snapshot.paramMap.get('id'));
    this.issueService.getIssueById(issueId).subscribe({
      next: (res: Issue) => {
        this.issue          = res;
        this.selectedStatus = res.status;
        this.isLoading      = false;
      },
      error: () => {
        this.isLoading    = false;
        this.errorMessage = 'Failed to load issue details.';
      }
    });
  }

  // Only updates the status field
  saveUpdates(): void {
    if (!this.issue || !this.statusChanged) return;

    this.isSubmitting   = true;
    this.successMessage = '';
    this.errorMessage   = '';

    const payload: Partial<Issue> = {
      status: this.selectedStatus as IssueStatus
    };

    this.issueService.updateIssue(this.issue.issueId, payload).subscribe({
      next: (updated: Issue) => {
        this.isSubmitting   = false;
        this.issue          = updated;
        this.selectedStatus = updated.status;
        this.successMessage = 'Status updated successfully!';
        setTimeout(() => this.router.navigate(['/user-dashboard']), 1500);
      },
      error: (err: { error?: { message?: string } }) => {
        this.isSubmitting = false;
        this.errorMessage  = err?.error?.message ?? 'Failed to update status.';
      }
    });
  }

  logout(): void {
    localStorage.clear();
    this.router.navigate(['/login']);
  }
}
