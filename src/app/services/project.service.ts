import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../environments/environment';
import { Project } from '../models/project';
import { Issue } from '../models/issue';

@Injectable({
  providedIn: 'root'
})
export class ProjectService {

  private readonly baseUrl: string = environment.projectApi;

  constructor(private http: HttpClient) {}

  // POST /api/projects
  createProject(project: Partial<Project>): Observable<Project> {
    return this.http.post<Project>(this.baseUrl, project);
  }

  // GET /api/projects
  getAllProjects(): Observable<Project[]> {
    return this.http.get<Project[]>(this.baseUrl);
  }

  // GET /api/projects/{projectId}
  getProjectById(projectId: number): Observable<Project> {
    return this.http.get<Project>(`${this.baseUrl}/${projectId}`);
  }

  // GET /api/projects/owner/{ownerId}
  getProjectsByOwner(ownerId: number): Observable<Project[]> {
    return this.http.get<Project[]>(`${this.baseUrl}/owner/${ownerId}`);
  }

  // GET /api/projects/{projectId}/issues
  getIssuesByProject(projectId: number): Observable<Issue[]> {
    return this.http.get<Issue[]>(`${this.baseUrl}/${projectId}/issues`);
  }

  // PUT /api/projects/{projectId}
  updateProject(projectId: number, project: Partial<Project>): Observable<Project> {
    return this.http.put<Project>(`${this.baseUrl}/${projectId}`, project);
  }

  // DELETE /api/projects/{projectId}
  deleteProject(projectId: number): Observable<string> {
    return this.http.delete(`${this.baseUrl}/${projectId}`, { responseType: 'text' });
  }
}
