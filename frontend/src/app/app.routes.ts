import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./pages/landing/landing.component').then((m) => m.LandingComponent)
  },
  {
    path: 'reserve',
    loadComponent: () => import('./pages/reserve/reserve.component').then((m) => m.ReserveComponent)
  },
  {
    path: 'reserve/:publicId',
    loadComponent: () =>
      import('./pages/reservation-view/reservation-view.component').then((m) => m.ReservationViewComponent)
  },
  {
    path: 'menu',
    loadComponent: () => import('./pages/menu/menu.component').then((m) => m.MenuComponent)
  },
  {
    path: 'order',
    loadComponent: () => import('./pages/order/order.component').then((m) => m.OrderComponent)
  },
  { path: '**', redirectTo: '' }
];
