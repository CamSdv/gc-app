import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  {
    path: '',
    redirectTo: 'auth/login',
    pathMatch: 'full',
  },
  {
    path: 'auth',
    children: [
      {
        path: 'login',
        loadComponent: () =>
          import('./features/auth/login/login.page').then((m) => m.LoginPage),
      },
      {
        path: 'register',
        loadComponent: () =>
          import('./features/auth/register/register.page').then((m) => m.RegisterPage),
      },
      {
        path: '',
        redirectTo: 'login',
        pathMatch: 'full',
      },
    ],
  },
  {
    path: 'reports',
    canActivate: [authGuard],
    children: [
      {
        path: '',
        loadComponent: () =>
          import('./features/reports/list/reports-list.page').then((m) => m.ReportsListPage),
      },
      {
        path: 'create',
        loadComponent: () =>
          import('./features/reports/create/create-report.page').then((m) => m.CreateReportPage),
      },
      {
        path: ':id/edit',
        loadComponent: () =>
          import('./features/reports/edit/edit-report.page').then((m) => m.EditReportPage),
      },
      {
        path: ':id',
        loadComponent: () =>
          import('./features/reports/detail/report-detail.page').then((m) => m.ReportDetailPage),
      },
    ],
  },
];
