import { Routes } from '@angular/router';
import { authGuard } from './auth/auth.guard';

export const routes: Routes = [
  {
    path: 'login',
    loadComponent: () => import('./auth/login/login.component').then((m) => m.LoginComponent)
  },
  {
    path: '',
    loadComponent: () =>
      import('./layout/app-shell/app-shell.component').then((m) => m.AppShellComponent),
    canActivate: [authGuard],
    children: [
      {
        path: 'reservations',
        loadComponent: () =>
          import('./reservations/reservations-page/reservations-page.component').then(
            (m) => m.ReservationsPageComponent
          )
      },
      {
        path: 'orders',
        loadComponent: () =>
          import('./orders/orders-page/orders-page.component').then(
            (m) => m.OrdersPageComponent
          )
      },
      { path: '', pathMatch: 'full', redirectTo: 'reservations' }
    ]
  },
  { path: '**', redirectTo: '' }
];
