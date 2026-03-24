import { Routes } from '@angular/router';

import { LoginComponent } from './components/login/login.component';
import { SignupComponent } from './components/signup/signup.component';
import { OwnerDashboardComponent } from './components/owner-dashboard/owner-dashboard.component';
import { CreateProjectComponent } from './components/create-project/create-project.component';
import { CreateIssueComponent } from './components/create-issue/create-issue.component';
import { EditIssueComponent } from './components/edit-issue/edit-issue.component';
import { EditProjectComponent } from './components/edit-project/edit-project.component';
import { UserDashboardComponent } from './components/assignee/user-dashboard/user-dashboard.component';
import { IssueDetailComponent } from './components/assignee/issue-detail/issue-detail.component';

import { roleGuard } from './guards/auth.guard';

export const routes: Routes = [

  // ── Public routes ─────────────────────────────────────────────────────────
  { path: '',       redirectTo: 'login', pathMatch: 'full' },
  { path: 'login',  component: LoginComponent  },
  { path: 'signup', component: SignupComponent },

  // ── Owner only — role 1 — assignee gets redirected to /user-dashboard ─────
  { path: 'owner-dashboard',  component: OwnerDashboardComponent, canActivate: [roleGuard(1, '/user-dashboard')]    },
  { path: 'create-project',   component: CreateProjectComponent,  canActivate: [roleGuard(1, '/user-dashboard')]    },
  { path: 'create-issue',     component: CreateIssueComponent,    canActivate: [roleGuard(1, '/user-dashboard')]    },
  { path: 'edit-issue/:id',   component: EditIssueComponent,      canActivate: [roleGuard(1, '/user-dashboard')]    },
  { path: 'edit-project/:id', component: EditProjectComponent,    canActivate: [roleGuard(1, '/user-dashboard')]    },

  // ── Assignee only — role 0 — owner gets redirected to /owner-dashboard ────
  { path: 'user-dashboard',   component: UserDashboardComponent,  canActivate: [roleGuard(0, '/owner-dashboard')]   },
  { path: 'issue-detail/:id', component: IssueDetailComponent,    canActivate: [roleGuard(0, '/owner-dashboard')]   }
];