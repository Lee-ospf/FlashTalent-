import { Component, inject, signal, computed, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { AuthService } from '../../core/services/auth.service';
import {
  VacancyAdminService,
  VacancyChangeHistoryEntry,
} from '../../core/services/vacancy-admin.service';
import { ApplicationAdminService } from '../../core/services/application-admin.service';
import { CandidateService } from '../../core/services/candidate.service';
import { RecruiterService } from '../../core/services/recruiter.service';
import { SkillService } from '../../core/services/skill.service';
import { DepartmentService } from '../../core/services/department.service';
import { ClientService } from '../../core/services/client.service';
import {
  VacancyResponse,
  ApplicationResponse,
  CandidateResponse,
  RecruiterResponse,
  SkillResponse,
  DepartmentResponse,
  ClientResponse,
} from '../../core/models';
import {
  actionVerb,
  actionColor,
  formatDate,
} from '../../core/utils/activity-format';

const STATUS_LABEL: Record<string, string> = {
  Applied: 'Applied',
  UnderReview: 'Under Review',
  Shortlisted: 'Shortlisted',
  OfferExtended: 'Offer Extended',
  Hired: 'Hired',
  NotSelected: 'Not Selected',
};

const STATUS_COLOR: Record<string, string> = {
  Applied: '#64748b',
  UnderReview: '#b45309',
  Shortlisted: '#0f766e',
  OfferExtended: '#2563eb',
  Hired: '#15803d',
  NotSelected: '#94a3b8',
};

/** Rows shown on the dashboard; the rest live on the All activity page. */
const ACTIVITY_VISIBLE = 6;

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink, MatCardModule],
  template: `
    <div class="page-container">
      <div class="page-header">
        <div>
          <h2 class="page-title">
            Good {{ greeting }}, {{ user()?.firstName }} 👋
          </h2>
          <p class="page-sub">
            {{ today }} &nbsp;·&nbsp; FlashTalent Admin Console
          </p>
        </div>
      </div>

      <!-- System-wide metrics: one row of four -->
      <div class="metrics-grid">
        <div class="metric-card">
          <div class="metric-icon" style="background:#e3f2fd;color:#0d47a1">
            <i class="ti ti-users"></i>
          </div>
          <div class="metric-body">
            <div class="metric-val">{{ candidates().length }}</div>
            <div class="metric-label">Total candidates</div>
          </div>
        </div>
        <div class="metric-card">
          <div class="metric-icon" style="background:#ede7f6;color:#4527a0">
            <i class="ti ti-user-star"></i>
          </div>
          <div class="metric-body">
            <div class="metric-val">{{ recruiters().length }}</div>
            <div class="metric-label">Total recruiters</div>
          </div>
        </div>
        <div class="metric-card">
          <div class="metric-icon" style="background:#e8f5e9;color:#1b5e20">
            <i class="ti ti-briefcase"></i>
          </div>
          <div class="metric-body">
            <div class="metric-val">{{ vacancies().length }}</div>
            <div class="metric-label">Total vacancies</div>
            <div class="metric-sub">
              {{ publishedCount() }} published · {{ closedCount() }} closed ·
              {{ draftCount() }} draft
            </div>
          </div>
        </div>
        <div class="metric-card">
          <div class="metric-icon" style="background:#fff3e0;color:#e65100">
            <i class="ti ti-send"></i>
          </div>
          <div class="metric-body">
            <div class="metric-val">{{ applications().length }}</div>
            <div class="metric-label">Total applications</div>
          </div>
        </div>
      </div>

      <div class="admin-grid">
        <!-- Left column: short cards stacked -->
        <div class="admin-col">
          <mat-card class="mat-elevation-z1 admin-card">
            <mat-card-header>
              <mat-card-title class="card-title">
                <i class="ti ti-chart-arrows-vertical"></i>
                Recruitment pipeline (org-wide)
              </mat-card-title>
            </mat-card-header>
            <mat-card-content>
              @if (loading()) {
                <div class="empty-state"><p>Loading…</p></div>
              } @else if (!applications().length) {
                <div class="empty-state"><p>No applications yet.</p></div>
              } @else {
                <div class="pipeline">
                  @for (row of pipelineBreakdown(); track row.status) {
                    <div class="pipeline-row">
                      <span>{{ row.label }}</span>
                      <span class="bar-track">
                        <span
                          class="bar-fill"
                          [style.width.%]="row.width"
                          [style.background]="row.color"
                        ></span>
                      </span>
                      <strong>{{ row.count }}</strong>
                    </div>
                  }
                </div>
              }
              <a routerLink="/admin/applications" class="card-link block-link">
                View all applications <i class="ti ti-arrow-right"></i>
              </a>
            </mat-card-content>
          </mat-card>

          <div class="admin-pair">
            <mat-card class="mat-elevation-z1 admin-card">
              <mat-card-header>
                <mat-card-title class="card-title">
                  <i class="ti ti-users-group"></i> Team overview
                </mat-card-title>
              </mat-card-header>
              <mat-card-content>
                @if (loading()) {
                  <div class="empty-state"><p>Loading…</p></div>
                } @else {
                  <div class="stat-row">
                    <span>Recruiters on staff</span>
                    <strong>{{ recruiters().length }}</strong>
                  </div>
                }
                <a routerLink="/admin/recruiters" class="card-link block-link">
                  Manage Users <i class="ti ti-arrow-right"></i>
                </a>
              </mat-card-content>
            </mat-card>

            <mat-card class="mat-elevation-z1 admin-card">
              <mat-card-header>
                <mat-card-title class="card-title">
                  <i class="ti ti-database"></i> Master data health
                </mat-card-title>
              </mat-card-header>
              <mat-card-content>
                @if (loading()) {
                  <div class="empty-state"><p>Loading…</p></div>
                } @else {
                  <div class="stat-list">
                    <div class="stat-row">
                      <span>Skills</span>
                      <strong [class.pill-warn]="!skills().length">{{
                        skills().length
                      }}</strong>
                    </div>
                    <div class="stat-row">
                      <span>Departments</span>
                      <strong [class.pill-warn]="!departments().length">{{
                        departments().length
                      }}</strong>
                    </div>
                    <div class="stat-row">
                      <span>Clients</span>
                      <strong [class.pill-warn]="!clients().length">{{
                        clients().length
                      }}</strong>
                    </div>
                  </div>
                }
                <div class="link-row">
                  <a routerLink="/admin/skills" class="card-link"
                    >Skills <i class="ti ti-arrow-right"></i
                  ></a>
                  <a routerLink="/admin/departments" class="card-link"
                    >Departments <i class="ti ti-arrow-right"></i
                  ></a>
                  <a routerLink="/admin/clients" class="card-link"
                    >Clients <i class="ti ti-arrow-right"></i
                  ></a>
                </div>
              </mat-card-content>
            </mat-card>
          </div>
        </div>

        <!-- Right column: latest activity, links to the full page -->
        <mat-card class="mat-elevation-z1 admin-card">
          <mat-card-header>
            <mat-card-title class="card-title">
              <i class="ti ti-history"></i> Recent activity
            </mat-card-title>
          </mat-card-header>
          <mat-card-content>
            @if (loading()) {
              <div class="empty-state"><p>Loading…</p></div>
            } @else if (!dashboardActivity().length) {
              <div class="empty-state"><p>No recent activity.</p></div>
            } @else {
              <ul class="feed">
                @for (
                  a of dashboardActivity();
                  track a.vacancyChangeHistoryId
                ) {
                  <li class="feed-item">
                    <span
                      class="feed-dot"
                      [style.background]="actionColor(a.action)"
                    ></span>
                    <div>
                      <div>
                        <strong>{{ a.changedByName }}</strong>
                        {{ actionVerb(a.action) }}
                        <a
                          [routerLink]="['/admin/vacancies', a.vacancyId]"
                          class="feed-link"
                          >{{ a.vacancyTitle }}</a
                        >
                      </div>
                      <div class="feed-date">{{ formatDate(a.changedAt) }}</div>
                    </div>
                  </li>
                }
              </ul>
              <a routerLink="/admin/activity" class="card-link block-link">
                View all activity <i class="ti ti-arrow-right"></i>
              </a>
            }
          </mat-card-content>
        </mat-card>
      </div>
    </div>
  `,
  styles: [
    `
      .metric-sub {
        font-size: 12px;
        color: #334155;
        margin-top: 4px;
      }

      .admin-grid {
        display: grid;
        grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr);
        gap: 16px;
        align-items: start;
        margin-bottom: 16px;
      }
      .admin-col {
        display: flex;
        flex-direction: column;
        gap: 16px;
        min-width: 0;
      }
      .admin-pair {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 16px;
      }

      .admin-card {
        border-radius: 12px;
      }
      .admin-card mat-card-header {
        padding: 16px 16px 0;
      }
      .admin-card mat-card-content {
        padding: 14px 16px 16px;
      }
      .card-title {
        font-size: 14px;
        font-weight: 600;
        display: flex;
        align-items: center;
        gap: 8px;
      }
      .card-title i {
        color: var(--navy);
      }
      .empty-state {
        padding: 1rem 0;
      }
      .block-link {
        display: block;
        margin-top: 14px;
      }

      .stat-list {
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      .stat-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        font-size: 13px;
      }
      .stat-row strong {
        color: var(--navy);
      }
      .link-row {
        display: flex;
        gap: 12px;
        margin-top: 14px;
        flex-wrap: wrap;
      }

      .pipeline {
        display: flex;
        flex-direction: column;
        gap: 12px;
      }
      .pipeline-row {
        display: grid;
        grid-template-columns: 120px 1fr 28px;
        gap: 12px;
        align-items: center;
        font-size: 13px;
      }
      .pipeline-row strong {
        text-align: right;
        color: var(--navy);
      }
      .bar-track {
        height: 10px;
        border-radius: 6px;
        background: #eef2f6;
        overflow: hidden;
      }
      .bar-fill {
        display: block;
        height: 100%;
        border-radius: 6px;
      }

      .feed {
        list-style: none;
        margin: 0;
        padding: 0;
      }
      .feed-item {
        display: flex;
        gap: 12px;
        padding: 12px 0;
        border-top: 1px solid #e8edf3;
        font-size: 13px;
        line-height: 1.45;
      }
      .feed-item:first-child {
        border-top: 0;
        padding-top: 0;
      }
      .feed-dot {
        width: 8px;
        height: 8px;
        border-radius: 50%;
        margin-top: 6px;
        flex: none;
      }
      .feed-link {
        color: var(--navy);
        font-weight: 600;
      }
      .feed-date {
        font-size: 12px;
        color: #64748b;
      }

      @media (max-width: 1100px) {
        .admin-grid,
        .admin-pair {
          grid-template-columns: 1fr;
        }
      }
    `,
  ],
})
export class AdminDashboardComponent implements OnInit {
  private auth = inject(AuthService);
  private vacancyAdmin = inject(VacancyAdminService);
  private applicationAdmin = inject(ApplicationAdminService);
  private candidateService = inject(CandidateService);
  private recruiterService = inject(RecruiterService);
  private skillService = inject(SkillService);
  private departmentService = inject(DepartmentService);
  private clientService = inject(ClientService);

  today = new Date().toLocaleDateString('en-ZA', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
  greeting = (() => {
    const h = new Date().getHours();
    return h < 12 ? 'morning' : h < 17 ? 'afternoon' : 'evening';
  })();
  user = this.auth.currentUser;

  // Shared helpers, exposed to the template.
  actionVerb = actionVerb;
  actionColor = actionColor;
  formatDate = formatDate;

  loading = signal(true);
  vacancies = signal<VacancyResponse[]>([]);
  applications = signal<ApplicationResponse[]>([]);
  candidates = signal<CandidateResponse[]>([]);
  recruiters = signal<RecruiterResponse[]>([]);
  skills = signal<SkillResponse[]>([]);
  departments = signal<DepartmentResponse[]>([]);
  clients = signal<ClientResponse[]>([]);
  recentActivity = signal<VacancyChangeHistoryEntry[]>([]);

  draftCount = computed(
    () => this.vacancies().filter((v) => v.status === 'Draft').length,
  );
  publishedCount = computed(
    () => this.vacancies().filter((v) => v.status === 'Published').length,
  );
  closedCount = computed(
    () => this.vacancies().filter((v) => v.status === 'Closed').length,
  );

  pipelineBreakdown = computed(() => {
    const counts: Record<string, number> = {};
    for (const a of this.applications()) {
      counts[a.status] = (counts[a.status] ?? 0) + 1;
    }
    const rows = Object.keys(STATUS_LABEL)
      .map((status) => ({
        status,
        label: STATUS_LABEL[status],
        count: counts[status] ?? 0,
        color: STATUS_COLOR[status] ?? '#64748b',
      }))
      .filter((row) => row.count > 0);

    // Bar width is relative to the largest stage, with a small minimum
    // so a stage with 1 application is still visible.
    const max = Math.max(...rows.map((r) => r.count), 1);
    return rows.map((r) => ({
      ...r,
      width: Math.max(8, Math.round((r.count / max) * 100)),
    }));
  });

  /** Newest first, capped to what the dashboard shows. */
  dashboardActivity = computed(() =>
    [...this.recentActivity()]
      .sort(
        (a, b) =>
          new Date(b.changedAt).getTime() - new Date(a.changedAt).getTime(),
      )
      .slice(0, ACTIVITY_VISIBLE),
  );

  ngOnInit(): void {
    this.loading.set(true);

    this.vacancyAdmin
      .getAllByStatus()
      .subscribe({ next: (v) => this.vacancies.set(v), error: () => {} });
    this.candidateService
      .getAll()
      .subscribe({ next: (c) => this.candidates.set(c), error: () => {} });
    this.recruiterService
      .getAll()
      .subscribe({ next: (r) => this.recruiters.set(r), error: () => {} });
    this.skillService
      .getAll()
      .subscribe({ next: (s) => this.skills.set(s), error: () => {} });
    this.departmentService
      .getAll()
      .subscribe({ next: (d) => this.departments.set(d), error: () => {} });
    this.clientService
      .getAll()
      .subscribe({ next: (c) => this.clients.set(c), error: () => {} });

    // The dashboard only shows the latest ACTIVITY_VISIBLE entries; the full
    // list lives on the All activity page.
    this.vacancyAdmin
      .getRecentHistory(ACTIVITY_VISIBLE)
      .subscribe({ next: (h) => this.recentActivity.set(h), error: () => {} });

    this.applicationAdmin.getAll().subscribe({
      next: (a) => {
        this.applications.set(a);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }
}
