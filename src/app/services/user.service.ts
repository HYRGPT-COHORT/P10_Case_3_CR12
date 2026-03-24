import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../environments/environment';
import { User } from '../models/user';
import { LoginResponse, SignupResponse } from '../models/auth';

@Injectable({
  providedIn: 'root'
})
export class UserService {

  private readonly baseUrl: string = environment.userApi;

  constructor(private http: HttpClient) {}

  // POST /api/users
  signup(user: User): Observable<SignupResponse> {
    return this.http.post<SignupResponse>(this.baseUrl, user);
  }

  // POST /api/users/login
  login(email: string, password: string): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${this.baseUrl}/login`, { email, password });
  }

  // GET /api/users/{id}
  getUserById(userId: number): Observable<User> {
    return this.http.get<User>(`${this.baseUrl}/${userId}`);
  }

  // GET /api/users
  getAllUsers(): Observable<User[]> {
    return this.http.get<User[]>(this.baseUrl);
  }
}