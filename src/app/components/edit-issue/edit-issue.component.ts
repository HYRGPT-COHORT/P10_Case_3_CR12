import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  AbstractControl, FormBuilder, FormGroup,
  ReactiveFormsModule, ValidationErrors, Validators
} from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import { IssueService } from '../../services/issue.service';
import { ProjectService } from '../../services/project.service';
import { UserService } from '../../services/user.service';
import { SidebarComponent } from '../sidebar/sidebar.component';

import { User } from '../../models/user';
import { Project } from '../../models/project';
import { Issue, IssueType, Priority, IssueStatus } from '../../models/issue';


function summaryValidator(control: AbstractControl): ValidationErrors | null {
  const value: string = (control.value ?? '').toString().trim();
  if (!value) return null; // blank = keep original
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
  selector: 'app-edit-issue',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, SidebarComponent],
  templateUrl: './edit-issue.component.html'
})
export class EditIssueComponent implements OnInit {

  user: User | null    = null;
  issue: Issue | null  = null;
  projectName: string  = '';    // read-only display
  projects: Project[]  = [];    // sidebar count
  assignees: User[]    = [];
  allIssues: Issue[]   = [];    // sidebar count

  form!: FormGroup;
  isLoading: boolean     = true;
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
    private route: ActivatedRoute,
    private issueService: IssueService,
    private projectService: ProjectService,
    private userService: UserService,
    private router: Router
  ) {}

  ngOnInit(): void {
    const userData: string | null = localStorage.getItem('user');
    if (!userData) { this.router.navigate(['/login']); return; }

    this.user = JSON.parse(userData) as User;
    const userId: number = Number(this.user.userId);

    // Blank field on submit = keep original DB value
    this.form = this.fb.group({
      summary:     ['', [Validators.maxLength(150), summaryValidator]],
      type:        [''],
      description: ['', Validators.maxLength(500)],
      priority:    [''],
      assignee:    [''],
      tags:        ['', Validators.maxLength(100)],
      storyPoints: [null, primeValidator],
      sprint:      [null, sprintValidator],
      status:      ['']
    });

    // Get issueId from route param
    const issueId: number = Number(this.route.snapshot.paramMap.get('id'));

    this.issueService.getIssueById(issueId).subscribe({
      next: (res: Issue) => {
        this.issue     = res;
        this.isLoading = false;

        this.form.patchValue({
          summary:     res.summary     ?? '',
          type:        res.type        ?? '',
          description: res.description ?? '',
          priority:    res.priority    ?? '',
          assignee:    res.assignee    ?? '',
          tags:        res.tags        ?? '',
          storyPoints: res.storyPoints ?? null,
          sprint:      res.sprint      ?? null,
          status:      res.status      ?? ''
        });

        // Fetch project name for read-only display
        this.projectService.getProjectById(res.projectId).subscribe({
          next: (p: Project) => { this.projectName = p.projectName; },
          error: () => { this.projectName = 'Unknown Project'; }
        });
      },
      error: () => {
        this.isLoading    = false;
        this.errorMessage = 'Failed to load issue details.';
      }
    });

    // Sidebar stats
    this.projectService.getProjectsByOwner(userId).subscribe({
      next: (res: Project[]) => {
        this.projects = res ?? [];
        this.loadSidebarIssueCount();
      },
      error: () => { this.projects = []; }
    });

    // Assignees dropdown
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

  submit(): void {
    if (this.form.invalid || !this.issue) {
      this.form.markAllAsTouched();
      return;
    }

    this.isSubmitting   = true;
    this.successMessage = '';
    this.errorMessage   = '';

    const v    = this.form.value;
    const orig = this.issue;   

    const payload: Partial<Issue> = {
      summary:     v.summary?.trim()  || orig.summary,
      type:        (v.type            || orig.type)        as IssueType,
      projectId:   orig.projectId,                          // always keep original
      priority:    (v.priority        || orig.priority)    as Priority,
      assignee:    v.assignee ? Number(v.assignee)         : orig.assignee,
      status:      (v.status          || orig.status)      as IssueStatus,
      createdBy:   orig.createdBy,                          // always keep original
      description: v.description?.trim()  || orig.description,
      tags:        v.tags?.trim()          || orig.tags,
      storyPoints: (v.storyPoints != null && v.storyPoints !== '')
                     ? Number(v.storyPoints)
                     : orig.storyPoints,
      sprint:      (v.sprint != null && v.sprint !== '')
                     ? String(v.sprint)
                     : orig.sprint
    };

    this.issueService.updateIssue(orig.issueId, payload).subscribe({
      next: () => {
        this.isSubmitting   = false;
        this.successMessage = 'Issue updated successfully!';
        setTimeout(() => this.router.navigate(['/owner-dashboard']), 1500);
      },
      error: (err: { error?: { message?: string } }) => {
        this.isSubmitting = false;
        this.errorMessage  = err?.error?.message ?? 'Failed to update issue.';
      }
    });
  }
}