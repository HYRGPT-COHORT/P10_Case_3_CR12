import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';

import { User } from '../../models/user';

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './sidebar.component.html'
})
export class SidebarComponent {

  @Input() user: User | null   = null;
  @Input() projectsCount: number = 0;
  @Input() issuesCount: number   = 0;

  // 'dashboard' | 'create-project' | 'create-issue'
  @Input() activePage: string = 'dashboard';

  constructor(private router: Router) {}

  logout(): void {
    localStorage.clear();
    this.router.navigate(['/login']);
  }
}