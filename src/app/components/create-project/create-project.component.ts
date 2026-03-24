import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  AbstractControl, FormBuilder, FormGroup,
  ReactiveFormsModule, ValidationErrors, Validators
} from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

import { ProjectService } from '../../services/project.service';
import { UserService } from '../../services/user.service';
import { IssueService } from '../../services/issue.service';
import { SidebarComponent } from '../sidebar/sidebar.component';

import { User } from '../../models/user';
import { Project } from '../../models/project';
import { Issue } from '../../models/issue';


function projectNameValidator(control: AbstractControl): ValidationErrors | null {
  const value: string = (control.value ?? '').toString();
  return /^[a-zA-Z0-9 \-\/|.]*$/.test(value) ? null : { invalidChars: true };
}

function endDateValidator(group: AbstractControl): ValidationErrors | null {
  const start: string = group.get('startDate')?.value as string;
  const end: string   = group.get('endDate')?.value as string;
  return (start && end && end < start) ? { endBeforeStart: true } : null;
}



@Component({
  selector: 'app-create-project',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, SidebarComponent],
  templateUrl: './create-project.component.html'
})
export class CreateProjectComponent implements OnInit {

  user: User | null   = null;
  owners: User[]      = [];
  projects: Project[] = [];
  issues: Issue[]     = [];

  form!: FormGroup;
  isSubmitting: boolean  = false;
  successMessage: string = '';
  errorMessage: string   = '';

  constructor(
    private fb: FormBuilder,
    private projectService: ProjectService,
    private userService: UserService,
    private issueService: IssueService,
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
      projectName:  ['', [Validators.required, Validators.maxLength(150), projectNameValidator]],
      projectOwner: ['', Validators.required],
      startDate:    ['', Validators.required],
      endDate:      ['', Validators.required]
    }, { validators: endDateValidator });

    // Load owners dropdown
    this.userService.getAllUsers().subscribe({
      next: (res: User[]) => {
        this.owners = res.filter((u: User) => u.role === 1);
        const match: User | undefined = this.owners.find(o => o.userId === userId);
        if (match) this.form.patchValue({ projectOwner: match.userId });
      },
      error: () => {
        this.owners = [this.user as User];
        this.form.patchValue({ projectOwner: userId });
      }
    });

    // Sidebar stats
    this.projectService.getProjectsByOwner(userId).subscribe({
      next: (res: Project[]) => {
        this.projects = res ?? [];
        if (this.projects.length === 0) return;

        let loaded: number = 0;
        let total: Issue[] = [];

        this.projects.forEach((p: Project) => {
          this.issueService.getIssuesByProject(p.id).subscribe({
            next: (iss: Issue[]) => {
              total = [...total, ...(iss ?? [])];
              loaded++;
              if (loaded === this.projects.length) this.issues = total;
            },
            error: () => { loaded++; }
          });
        });
      }
    });
  }

  get f() { return this.form.controls; }

  showError(name: string): boolean {
    const c: AbstractControl | null = this.form.get(name);
    return !!c && c.invalid && (c.touched || c.dirty);
  }

  get endDateError(): boolean {
    return !!this.form.errors?.['endBeforeStart'] &&
           !!(this.form.get('endDate')?.touched || this.form.get('endDate')?.dirty);
  }

  reset(): void {
    this.form.reset();
    this.successMessage = '';
    this.errorMessage   = '';
    const userId: number = Number(this.user?.userId ?? 0);
    const match: User | undefined = this.owners.find(o => o.userId === userId);
    if (match) setTimeout(() => this.form.patchValue({ projectOwner: match.userId }), 0);
  }

  submit(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.isSubmitting   = true;
    this.successMessage = '';
    this.errorMessage   = '';

    const payload: Partial<Project> = {
      projectName:  (this.form.value.projectName as string).trim(),
      projectOwner: Number(this.form.value.projectOwner),
      startDate:    this.form.value.startDate as string,
      endDate:      this.form.value.endDate as string
    };

    this.projectService.createProject(payload).subscribe({
      next: () => {
        this.isSubmitting   = false;
        this.successMessage = 'Project created successfully!';
        setTimeout(() => this.router.navigate(['/owner-dashboard']), 1500);
      },
      error: (err: { error?: { message?: string } }) => {
        this.isSubmitting = false;
        this.errorMessage  = err?.error?.message ?? 'Failed to create project.';
      }
    });
  }
}