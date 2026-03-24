import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../environments/environment';
import { Issue, IssueCreatePayload } from '../models/issue';

@Injectable({
  providedIn: 'root'
})
export class IssueService {

  private readonly baseUrl: string = environment.issueApi;

  constructor(private http: HttpClient) {}

  // POST /api/issues
  createIssue(issue: IssueCreatePayload): Observable<Issue> {
    return this.http.post<Issue>(this.baseUrl, issue);
  }

  // GET /api/issues
  getAllIssues(): Observable<Issue[]> {
    return this.http.get<Issue[]>(this.baseUrl);
  }

  // GET /api/issues/{issueId}
  getIssueById(issueId: number): Observable<Issue> {
    return this.http.get<Issue>(`${this.baseUrl}/${issueId}`);
  }

  // GET /api/issues/project/{projectId}
  getIssuesByProject(projectId: number): Observable<Issue[]> {
    return this.http.get<Issue[]>(`${this.baseUrl}/project/${projectId}`);
  }

  // GET /api/issues/owner/{ownerId}
  getIssuesByOwner(ownerId: number): Observable<Issue[]> {
    return this.http.get<Issue[]>(`${this.baseUrl}/owner/${ownerId}`);
  }

  // GET /api/issues/assignee/{assigneeId}
  getIssuesByAssignee(assigneeId: number): Observable<Issue[]> {
    return this.http.get<Issue[]>(`${this.baseUrl}/assignee/${assigneeId}`);
  }

  // PUT /api/issues/{issueId}
  
  updateIssue(issueId: number, issue: Partial<Issue>): Observable<Issue> {
    return this.http.put<Issue>(`${this.baseUrl}/${issueId}`, issue);
  }
}