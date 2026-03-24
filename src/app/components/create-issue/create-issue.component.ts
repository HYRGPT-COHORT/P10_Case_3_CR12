import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  AbstractControl, FormBuilder, FormGroup,
  ReactiveFormsModule, ValidationErrors, Validators
} from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

import { IssueService } from '../../services/issue.service';
import { ProjectService } from '../../services/project.service';
import { UserService } from '../../services/user.service';
import { SidebarComponent } from '../sidebar/sidebar.component';

import { User } from '../../models/user';
import { Project } from '../../models/project';
import { Issue, IssueCreatePayload, IssueType, Priority, IssueStatus } from '../../models/issue';

// Validators

function summaryValidator(control: AbstractControl): ValidationErrors | null {
  const value: string = (control.value ?? '').toString();
  return /^[a-zA-Z0-9 \-\/|.]*$/.test(value) ? null : { invalidChars: true };
}

function sprintValidator(control: AbstractControl): ValidationErrors | null {
  const value: string | null = control.value as string | null;
  if (value === null || value === '' || value === undefined) return null;
  const num: number = Number(value);
  return (!Number.isInteger(num) || num < 1) ? { invalidSprint: true } : null;
}

function primeValidator(control: AbstractControl): ValidationErrors | null {
  const value: string | null = control.value as string | null;
  if (value === null || value === '' || value === undefined) return null;
  const num: number = Number(value);
  if (!Number.isInteger(num) || num < 2) return { notPrime: true };
  for (let i = 2; i <= Math.sqrt(num); i++) {
    if (num % i === 0) return { notPrime: true };
  }
  return null;
}


interface StatusOption {
  label: string;
  value: IssueStatus;
}

@Component({
  selector: 'app-create-issue',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, SidebarComponent],
  templateUrl: './create-issue.component.html'
})
export class CreateIssueComponent implements OnInit {

  user: User | null   = null;
  projects: Project[] = [];
  assignees: User[]   = [];
  allIssues: Issue[]  = [];

  form!: FormGroup;
  isSubmitting: boolean  = false;
  successMessage: string = '';
  errorMessage: string   = '';

  readonly typeOptions: IssueType[]      = ['BUG', 'FEATURE', 'TASK', 'IMPROVEMENT', 'EPIC', 'STORY'];
  readonly priorityOptions: Priority[]   = ['HIGH', 'MEDIUM', 'LOW'];
  readonly statusOptions: StatusOption[] = [
    { label: 'To Do',       value: 'TO_DO'       },
    { label: 'Development', value: 'DEVELOPMENT'  },
    { label: 'Testing',     value: 'TESTING'      },
    { label: 'Completed',   value: 'COMPLETED'    }
  ];

  constructor(
    private fb: FormBuilder,
    private issueService: IssueService,
    private projectService: ProjectService,
    private userService: UserService,
    private router: Router
  ) {}

  ngOnInit(): void {
    const userData: string | null = localStorage.getItem('user');
    if (!userData) {
      this.router.navigate(['/login']);
      return;
    }

    this.user = JSON.parse(userData) as User;

    const userId: number = Number(this.user.userId);

    this.form = this.fb.group({
      summary:     ['', [Validators.required, Validators.maxLength(150), summaryValidator]],
      type:        ['', Validators.required],
      projectId:   ['', Validators.required],
      description: ['', Validators.maxLength(500)],
      priority:    ['', Validators.required],
      assignee:    ['', Validators.required],
      tags:        ['', Validators.maxLength(100)],
      storyPoints: [null, primeValidator],
      sprint:      [null, sprintValidator],
      status:      ['', Validators.required]
    });

    // Load projects for dropdown + sidebar count
    this.projectService.getProjectsByOwner(userId).subscribe({
      next: (res: Project[]) => {
        this.projects = res ?? [];
        this.loadSidebarIssueCount();
      },
      error: () => { this.projects = []; }
    });

    // Load all users as assignees
    this.userService.getAllUsers().subscribe({
      next: (res: User[]) => { this.assignees = res ?? []; },
      error: () => { this.assignees = []; }
    });
  }

  private loadSidebarIssueCount(): void {
    if (this.projects.length === 0) return;
    let loaded: number = 0;
    let total: Issue[] = [];

    this.projects.forEach((p: Project) => {
      this.issueService.getIssuesByProject(p.id).subscribe({
        next: (iss: Issue[]) => {
          total = [...total, ...(iss ?? [])];
          loaded++;
          if (loaded === this.projects.length) this.allIssues = total;
        },
        error: () => { loaded++; }
      });
    });
  }

  get f() { return this.form.controls; }

  showError(name: string): boolean {
    const c: AbstractControl | null = this.form.get(name);
    return !!c && c.invalid && (c.touched || c.dirty);
  }

  reset(): void {
    this.form.reset();
    this.successMessage = '';
    this.errorMessage   = '';
  }

  submit(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.isSubmitting   = true;
    this.successMessage = '';
    this.errorMessage   = '';

    const v = this.form.value;

    const userId: number = Number(this.user?.userId ?? 0);

    const payload: IssueCreatePayload = {
      summary:   (v.summary as string).trim(),
      type:      v.type as IssueType,
      projectId: Number(v.projectId),
      priority:  v.priority as Priority,
      assignee:  Number(v.assignee),
      status:    v.status as IssueStatus,
      createdBy: userId,
      ...(v.description && { description: (v.description as string).trim() }),
      ...(v.tags        && { tags:        (v.tags as string).trim() }),
      ...(v.storyPoints != null && v.storyPoints !== '' && { storyPoints: Number(v.storyPoints) }),
      ...(v.sprint != null && v.sprint !== ''           && { sprint:      String(v.sprint) })
    };

    this.issueService.createIssue(payload).subscribe({
      next: () => {
        this.isSubmitting   = false;
        this.successMessage = 'Issue created successfully!';
        setTimeout(() => this.router.navigate(['/owner-dashboard']), 1500);
      },
      error: (err: { error?: { message?: string } }) => {
        this.isSubmitting = false;
        this.errorMessage  = err?.error?.message ?? 'Failed to create issue.';
      }
    });
  }
}
