import { inject } from '@angular/core';
import { Router } from '@angular/router';


// requiredRole: Owner, Assignee
// fallback: where to redirect if role doesn't match
export const roleGuard = (requiredRole: number, fallback: string) => () => {
  const router = inject(Router);
  try {
    const data = localStorage.getItem('user');
    if (!data) return router.createUrlTree(['/login']);
    const user = JSON.parse(data);
    return user.role === requiredRole ? true : router.createUrlTree([fallback]);
  } catch {
    localStorage.clear();
    return router.createUrlTree(['/login']);
  }
};