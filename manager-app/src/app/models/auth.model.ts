export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  role: 'MANAGER' | 'STAFF';
}

export type ManagerRole = LoginResponse['role'];
