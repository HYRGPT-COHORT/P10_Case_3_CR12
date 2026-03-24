import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  AbstractControl, FormBuilder, FormGroup,
  ReactiveFormsModule, ValidationErrors, Validators
} from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import { ProjectService } from '../../services/project.service';
import { IssueService } from '../../services/issue.service';
import { UserService } from '../../services/user.service';
import { SidebarComponent } from '../sidebar/sidebar.component';

import { User } from '../../models/user';
import { Project } from '../../models/project';
import { Issue } from '../../models/issue';


function endDateValidator(startDateKey: string) {
  return (control: AbstractControl): ValidationErrors | null => {
    const group = control.parent;
    if (!group) return null;
    const start: string = group.get(startDateKey)?.value as string;
    const end: string   = control.value as string;
    if (!start || !end) return null;
    return new Date(end) < new Date(start) ? { endBeforeStart: true } : null;
  };
}

// Toast interface
interface Toast {
  message: string;
  type: 'success' | 'danger';
}

@Component({
  selector: 'app-edit-project',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, SidebarComponent],
  templateUrl: './edit-project.component.html'
})
export class EditProjectComponent implements OnInit {

  user: User | null       = null;
  project: Project | null = null;
  projects: Project[]     = [];   // sidebar count
  allIssues: Issue[]      = [];   // sidebar count
  owners: User[]          = [];   // owners dropdown

  form!: FormGroup;
  isLoading: boolean    = true;
  isSubmitting: boolean = false;
  projectId: number     = 0;

  // Toast
  toast: Toast | null   = null;

  // Confirm delete dialog
  showDeleteConfirm: boolean = false;
  isDeleting: boolean        = false;

  // Popup warnings for read-only fields
  showStartDatePopup: boolean    = false;
  showProjectOwnerPopup: boolean = false;

  constructor(
    private fb: FormBuilder,
    private route: ActivatedRoute,
    private projectService: ProjectService,
    private issueService: IssueService,
    private userService: UserService,
    private router: Router
  ) {}

  ngOnInit(): void {
    const userData: string | null = localStorage.getItem('user');
    if (!userData) { this.router.navigate(['/login']); return; }

    this.user     = JSON.parse(userData) as User;
    const userId: number = Number(this.user.userId);
    this.projectId = Number(this.route.snapshot.paramMap.get('id'));

    this.form = this.fb.group({
      projectName: ['', [Validators.required, Validators.maxLength(100)]],
      endDate:     ['', [Validators.required, endDateValidator('startDate')]],
      startDate:   [{ value: '', disabled: true }]   // display only
    });

    // Load project details
    this.projectService.getProjectById(this.projectId).subscribe({
      next: (res: Project) => {
        this.project   = res;
        this.isLoading = false;
        this.form.patchValue({
          projectName: res.projectName,
          startDate:   res.startDate,
          endDate:     res.endDate
        });
      },
      error: () => {
        this.isLoading = false;
        this.showToast('Failed to load project details.', 'danger');
      }
    });

    // Sidebar stats
    this.projectService.getProjectsByOwner(userId).subscribe({
      next: (res: Project[]) => {
        this.projects = res ?? [];
        this.loadSidebarIssueCount();
      }
    });

    // Owners dropdown
    this.userService.getAllUsers().subscribe({
      next: (res: User[]) => {
        this.owners = (res ?? []).filter(u => u.role === 1);
      }
    });
  }

  private loadSidebarIssueCount(): void {
    if (this.projects.length === 0) return;
    let loaded = 0;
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

  // Toast helpers
  showToast(message: string, type: 'success' | 'danger'): void {
    this.toast = { message, type };
    setTimeout(() => { this.toast = null; }, 3000);
  }

  // Popup for read-only fields
  onStartDateClick(): void {
    this.showStartDatePopup = true;
    setTimeout(() => { this.showStartDatePopup = false; }, 3000);
  }

  // Submit 
  submit(): void {
    if (this.form.invalid || !this.project) {
      this.form.markAllAsTouched();
      return;
    }

    this.isSubmitting = true;

    const payload: Partial<Project> = {
      projectName: (this.form.get('projectName')?.value as string).trim(),
      endDate:      this.form.get('endDate')?.value as string
    };

    this.projectService.updateProject(this.projectId, payload).subscribe({
      next: () => {
        this.isSubmitting = false;
        this.showToast('Project updated successfully!', 'success');
        setTimeout(() => this.router.navigate(['/owner-dashboard']), 1800);
      },
      error: (err: { error?: { message?: string } }) => {
        this.isSubmitting = false;
        this.showToast(err?.error?.message ?? 'Failed to update project.', 'danger');
      }
    });
  }

  // Delete confirm dialog
  openDeleteConfirm(): void {
    this.showDeleteConfirm = true;
  }

  cancelDelete(): void {
    this.showDeleteConfirm = false;
  }

  confirmDelete(): void {
    this.isDeleting = true;
    this.projectService.deleteProject(this.projectId).subscribe({
      next: () => {
        this.showDeleteConfirm = false;
        this.isDeleting        = false;
        this.showToast('Project deleted successfully!', 'success');
        setTimeout(() => this.router.navigate(['/owner-dashboard']), 1800);
      },
      error: (err: { error?: { message?: string } }) => {
        this.showDeleteConfirm = false;
        this.isDeleting        = false;
        this.showToast(err?.error?.message ?? 'Failed to delete project.', 'danger');
      }
    });
  }
}