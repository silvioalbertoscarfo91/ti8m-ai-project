import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./pages/landing').then((m) => m.Landing)
  },
  {
    path: 'reserve',
    loadComponent: () => import('./pages/reserve').then((m) => m.Reserve)
  },
  {
    path: 'reserve/:publicId',
    loadComponent: () => import('./pages/reservation-view').then((m) => m.ReservationView)
  },
  {
    path: 'menu',
    loadComponent: () => import('./pages/menu').then((m) => m.Menu)
  },
  {
    path: 'order',
    loadComponent: () => import('./pages/order').then((m) => m.Order)
  },
  { path: '**', redirectTo: '' }
];
