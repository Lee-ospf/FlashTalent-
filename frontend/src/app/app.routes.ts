import { Routes } from '@angular/router';
import { authGuard, guestGuard } from './core/guards/auth.guard';
import { roleGuard } from './core/guards/role.guard';
import { profileNudgeGuard } from './core/guards/profile-nudge.guard';

export const routes: Routes = [
  // ---------- Recruiter + Admin (shared pool, but Admin gets read-only views via gate components) ----------
  {
    path: 'admin/vacancies',
    canActivate: [roleGuard(['Recruiter', 'Admin'])],
    loadComponent: () =>
      import('./features/admin/vacancy-list/vacancy-list-gate.component').then(
        (m) => m.VacancyListGateComponent,
      ),
  },
  {
    path: 'admin/vacancies/new',
    canActivate: [roleGuard(['Recruiter'])],
    loadComponent: () =>
      import('./features/admin/create-vacancy/create-vacancy.component').then(
        (m) => m.CreateVacancyComponent,
      ),
  },
  {
    path: 'admin/vacancies/:id/edit',
    canActivate: [roleGuard(['Recruiter'])],
    loadComponent: () =>
      import('./features/admin/create-vacancy/create-vacancy.component').then(
        (m) => m.CreateVacancyComponent,
      ),
  },
  {
    path: 'admin/vacancies/:id',
    canActivate: [roleGuard(['Recruiter', 'Admin'])],
    loadComponent: () =>
      import('./features/admin/vacancy-detail/vacancy-detail-gate.component').then(
        (m) => m.VacancyDetailGateComponent,
      ),
  },
  {
    path: 'admin/vacancies/:id/applications',
    canActivate: [roleGuard(['Recruiter', 'Admin'])],
    loadComponent: () =>
      import('./features/admin/application-list/vacancy-applications.component').then(
        (m) => m.VacancyApplicationsComponent,
      ),
  },
  {
    path: 'admin/applications/:id/history',
    canActivate: [roleGuard(['Recruiter', 'Admin'])],
    loadComponent: () =>
      import('./features/admin/application-list/application-history.component').then(
        (m) => m.ApplicationHistoryComponent,
      ),
  },
  {
    path: 'admin/applications',
    canActivate: [roleGuard(['Recruiter', 'Admin'])],
    loadComponent: () =>
      import('./features/admin/application-list/application-list-gate.component').then(
        (m) => m.ApplicationListGateComponent,
      ),
  },
  {
    path: 'admin/applications/:id',
    canActivate: [roleGuard(['Recruiter', 'Admin'])],
    loadComponent: () =>
      import('./features/admin/application-detail/application-detail.component').then(
        (m) => m.ApplicationDetailComponent,
      ),
  },
  {
    path: 'admin/templates',
    canActivate: [roleGuard(['Recruiter', 'Admin'])],
    loadComponent: () =>
      import('./features/admin/templates/templates.component').then(
        (m) => m.TemplatesComponent,
      ),
  },
  {
    path: 'admin/applications/:id/candidate',
    canActivate: [roleGuard(['Recruiter', 'Admin'])],
    loadComponent: () =>
      import('./features/admin/candidate-profile/candidate-profile.component').then(
        (m) => m.CandidateProfileComponent,
      ),
  },
  {
    path: 'admin/applications/:id/offer',
    canActivate: [roleGuard(['Recruiter', 'Admin'])],
    loadComponent: () =>
      import('./features/admin/offer-letter/offer-letter-detail.component').then(
        (m) => m.OfferLetterDetailComponent,
      ),
  },
  {
    path: 'applications/review/:id',
    canActivate: [roleGuard(['Recruiter', 'Admin'])],
    loadComponent: () =>
      import('./features/admin/application-list/application-review.component').then(
        (m) => m.ApplicationReviewComponent,
      ),
  },
  //-------------------------HR
  {
    path: 'admin/employees',
    canActivate: [roleGuard(['HR', 'Admin'])],
    loadComponent: () =>
      import('./features/hr/employee-list/employee-list.component').then(
        (m) => m.EmployeeListComponent,
      ),
  },

  {
    path: 'admin/projects/new',
    canActivate: [roleGuard(['HR', 'Admin'])],
    loadComponent: () =>
      import('./features/hr/project-form/project-form.component').then(
        (m) => m.ProjectFormComponent,
      ),
  },
  {
    path: 'admin/projects',
    canActivate: [roleGuard(['HR', 'Admin'])],
    loadComponent: () =>
      import('./features/hr/project-list/project-list.component').then(
        (m) => m.ProjectListComponent,
      ),
  },
  {
    path: 'admin/projects/:id',
    canActivate: [roleGuard(['HR', 'Admin'])],
    loadComponent: () =>
      import('./features/hr/project-detail/project-detail.component').then(
        (m) => m.ProjectDetailComponent,
      ),
  },
  {
    path: 'admin/projects/:id/edit',
    canActivate: [roleGuard(['HR', 'Admin'])],
    loadComponent: () =>
      import('./features/hr/project-form/project-form.component').then(
        (m) => m.ProjectFormComponent,
      ),
  },

  {
    path: 'admin/reports',
    canActivate: [roleGuard(['HR', 'Admin'])],
    loadComponent: () =>
      import('./features/hr/reports/reports-hub.component').then(
        (m) => m.ReportsHubComponent,
      ),
  },
  {
    path: 'admin/reports/skills',
    canActivate: [roleGuard(['HR', 'Admin'])],
    loadComponent: () =>
      import('./features/hr/reports/skills-report.component').then(
        (m) => m.SkillsReportComponent,
      ),
  },

  // ---------- Read-only for Recruiter+Admin, write actions inside these pages should
  // still check isAdmin in the template before showing create/edit/delete buttons ----------
  {
    path: 'admin/skills',
    canActivate: [roleGuard(['Recruiter', 'Admin'])],
    loadComponent: () =>
      import('./features/admin/skill-list/skill-list.component').then(
        (m) => m.SkillListComponent,
      ),
  },
  {
    path: 'admin/departments',
    canActivate: [roleGuard(['Recruiter', 'Admin'])],
    loadComponent: () =>
      import('./features/admin/department-list/department-list.component').then(
        (m) => m.DepartmentListComponent,
      ),
  },
  {
    path: 'admin/clients',
    canActivate: [roleGuard(['Recruiter', 'Admin'])],
    loadComponent: () =>
      import('./features/admin/client-list/client-list.component').then(
        (m) => m.ClientListComponent,
      ),
  },
  {
    path: 'admin/recruiters',
    canActivate: [roleGuard(['Recruiter', 'Admin'])],
    loadComponent: () =>
      import('./features/admin/recruiter-list/user-list.component').then(
        (m) => m.UserListComponent,
      ),
  },

  // ---------- Candidate-only self-service pages (these key off "my own" profile,
  // not a candidateId param - Admin has no personal candidate record, and the
  // Create endpoint is Candidate-only on the backend, so Admin is deliberately excluded here) ----------
  {
    path: 'skills',
    canActivate: [roleGuard(['Candidate'])],
    loadComponent: () =>
      import('./features/skills/candidate-skills.component').then(
        (m) => m.CandidateSkillsComponent,
      ),
  },
  {
    path: 'experience',
    canActivate: [roleGuard(['Candidate'])],
    loadComponent: () =>
      import('./features/experience/candidate-experience.component').then(
        (m) => m.CandidateExperienceComponent,
      ),
  },
  {
    path: 'qualifications',
    canActivate: [roleGuard(['Candidate'])],
    loadComponent: () =>
      import('./features/qualifications/candidate-qualifications.component').then(
        (m) => m.CandidateQualificationsComponent,
      ),
  },
  {
    path: 'documents',
    canActivate: [roleGuard(['Candidate'])],
    loadComponent: () =>
      import('./features/documents/documents.component').then(
        (m) => m.DocumentsComponent,
      ),
  },
  {
    path: 'profile',
    canActivate: [roleGuard(['Candidate'])],
    loadComponent: () =>
      import('./features/profile/profile.component').then(
        (m) => m.ProfileComponent,
      ),
  },
  {
    path: 'applications/:id/schedule-interview',
    canActivate: [roleGuard(['Recruiter', 'Admin'])],
    loadComponent: () =>
      import('./features/admin/interviews/schedule-interview.component').then(
        (m) => m.ScheduleInterviewComponent,
      ),
  },
  {
    path: 'applications',
    canActivate: [roleGuard(['Candidate'])],
    loadComponent: () =>
      import('./features/applications/applications.component').then(
        (m) => m.ApplicationsComponent,
      ),
  },

  // ---------- Any authenticated role ----------
  {
    path: 'vacancies',
    canActivate: [roleGuard(['Candidate'])],
    loadComponent: () =>
      import('./features/vacancies/vacancies.component').then(
        (m) => m.VacanciesComponent,
      ),
  },
  {
    path: 'vacancies/:id',
    canActivate: [roleGuard(['Candidate'])],
    loadComponent: () =>
      import('./features/vacancies/vacancy-detail.component').then(
        (m) => m.VacancyDetailComponent,
      ),
  },
  {
    path: 'dashboard',
    canActivate: [authGuard, profileNudgeGuard],
    loadComponent: () =>
      import('./features/dashboard/dashboard-gate.component').then(
        (m) => m.DashboardGateComponent,
      ),
  },
  {
    path: 'settings',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/settings/settings.component').then(
        (m) => m.SettingsComponent,
      ),
  },
  {
    // Recruiter/Admin only - matches the Angular redirect URL that
    // Google/MicrosoftAuthController.Callback send their OAuth flows back to.
    path: 'settings/calendar',
    canActivate: [roleGuard(['Recruiter', 'Admin'])],
    loadComponent: () =>
      import('./features/settings/calendar-settings.component').then(
        (m) => m.CalendarSettingsComponent,
      ),
  },
  {
    path: 'notifications',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/notifications/notifications.component').then(
        (m) => m.NotificationsComponent,
      ),
  },
  // ---------- Employee self-service ----------
  {
    path: 'my-profile',
    canActivate: [roleGuard(['Employee'])],
    loadComponent: () =>
      import('./features/employee/employee-profile/employee-profile.component').then(
        (m) => m.EmployeeProfileComponent,
      ),
  },
  {
    path: 'my-projects',
    canActivate: [roleGuard(['Employee'])],
    loadComponent: () =>
      import('./features/employee/my-projects/my-projects.component').then(
        (m) => m.MyProjectsComponent,
      ),
  },
  {
    path: 'my-training',
    canActivate: [roleGuard(['Employee'])],
    loadComponent: () =>
      import('./features/employee/training/my-training.component').then(
        (m) => m.MyTrainingComponent,
      ),
  },
  {
    path: 'my-career-goals',
    canActivate: [roleGuard(['Employee'])],
    loadComponent: () =>
      import('./features/employee/training/my-career-goals').then(
        (m) => m.MyCareerGoalsComponent,
      ),
  },
  // ---------- HR read-only view of an employee profile ----------
  {
    path: 'admin/employees/:id',
    canActivate: [roleGuard(['Recruiter', 'HR', 'Admin'])],
    loadComponent: () =>
      import('./features/employee/employee-profile/employee-profile.component').then(
        (m) => m.EmployeeProfileComponent,
      ),
  },
  {
    path: 'admin/certifications',
    canActivate: [roleGuard(['HR', 'Admin'])],
    loadComponent: () =>
      import('./features/hr/certifications/certifications.component').then(
        (m) => m.CertificationsComponent,
      ),
  },
  {
    path: 'admin/projects/:id/employees/:employeeId/gaps',
    canActivate: [roleGuard(['HR', 'Admin'])],
    loadComponent: () =>
      import('./features/hr/project-gap/project-gap.component').then(
        (m) => m.ProjectGapComponent,
      ),
  },

  {
    path: 'admin/training/programmes/new',
    canActivate: [roleGuard(['HR', 'Admin'])],
    loadComponent: () =>
      import('./features/hr/training/training-programme-form.component').then(
        (m) => m.TrainingProgrammeFormComponent,
      ),
  },
  {
    path: 'admin/training/programmes/:id/edit',
    canActivate: [roleGuard(['HR', 'Admin'])],
    loadComponent: () =>
      import('./features/hr/training/training-programme-form.component').then(
        (m) => m.TrainingProgrammeFormComponent,
      ),
  },
  {
    path: 'admin/training/programmes/:id',
    canActivate: [roleGuard(['HR', 'Admin'])],
    loadComponent: () =>
      import('./features/hr/training/training-programme-detail.component').then(
        (m) => m.TrainingProgrammeDetailComponent,
      ),
  },
  {
    path: 'admin/training/intakes/:id',
    canActivate: [roleGuard(['HR', 'Admin'])],
    loadComponent: () =>
      import('./features/hr/training/training-intake-detail.component').then(
        (m) => m.TrainingIntakeDetailComponent,
      ),
  },
  // The shell with its five tabs
  {
    path: 'admin/training',
    canActivate: [roleGuard(['HR', 'Admin'])],
    loadComponent: () =>
      import('./features/hr/training/training-shell.component').then(
        (m) => m.TrainingShellComponent,
      ),
    children: [
      {
        path: '',
        pathMatch: 'full',
        loadComponent: () =>
          import('./features/hr/training/training-programmes.component').then(
            (m) => m.TrainingProgrammesComponent,
          ),
      },
      {
        path: 'intakes',
        loadComponent: () =>
          import('./features/hr/training/training-intakes.component').then(
            (m) => m.TrainingIntakesComponent,
          ),
      },
      {
        path: 'review',
        loadComponent: () =>
          import('./features/hr/training/training-review.component').then(
            (m) => m.TrainingReviewComponent,
          ),
      },
      {
        path: 'resolve',
        loadComponent: () =>
          import('./features/hr/training/training-resolve.component').then(
            (m) => m.TrainingResolveComponent,
          ),
      },
      {
        path: 'overdue',
        loadComponent: () =>
          import('./features/hr/training/training-overdue.component').then(
            (m) => m.TrainingOverdueComponent,
          ),
      },
    ],
  },
  {
    path: 'admin/all-applications',
    canActivate: [roleGuard(['Recruiter', 'Admin'])],
    loadComponent: () =>
      import('./features/admin/application-list/application-list.component').then(
        (m) => m.ApplicationListComponent,
      ),
  },
  {
    path: 'admin/activity',
    canActivate: [roleGuard(['Admin'])],
    loadComponent: () =>
      import('./features/activity/all-activity.component').then(
        (m) => m.AllActivityComponent,
      ),
  },
  // --------- Public ----------
  {
    path: 'register',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./features/auth/register/register.component').then(
        (m) => m.RegisterComponent,
      ),
  },
  {
    path: 'login',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./features/auth/login/login.component').then(
        (m) => m.LoginComponent,
      ),
  },

  { path: '**', redirectTo: 'login' },
];
