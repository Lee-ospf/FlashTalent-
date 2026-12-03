import { Component, inject, signal, computed, OnInit } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { forkJoin } from 'rxjs';
import { ApplicationService } from '../../../core/services/application.service';
import { VacancyAdminService } from '../../../core/services/vacancy-admin.service';
import { ToastService } from '../../../core/services/toast.service';
import { ApplicationResponse } from '../../../core/models';
import {
  STATUS_LABELS,
  ApplicationStatusKey,
} from '../../../core/utils/application-status';

const STATUS_COLOR: Record<string, string> = {
  Applied: '#64748b',
  UnderReview: '#b45309',
  Shortlisted: '#0f766e',
  PrescreeningStage: '#7c3aed',
  InterviewStage: '#0891b2',
  OfferExtended: '#2563eb',
  Hired: '#15803d',
  NotSelected: '#94a3b8',
};

const STATUS_PILL: Record<string, { bg: string; fg: string }> = {
  Applied: { bg: '#f1f5f9', fg: '#334155' },
  UnderReview: { bg: '#fef3c7', fg: '#92400e' },
  Shortlisted: { bg: '#ccfbf1', fg: '#115e59' },
  PrescreeningStage: { bg: '#ede9fe', fg: '#5b21b6' },
  InterviewStage: { bg: '#cffafe', fg: '#155e75' },
  OfferExtended: { bg: '#dbeafe', fg: '#1e40af' },
  Hired: { bg: '#dcfce7', fg: '#166534' },
  NotSelected: { bg: '#f1f5f9', fg: '#475569' },
};

interface FlatRow {
  applicationId: number;
  candidateName: string;
  vacancyId: number;
  vacancyTitle: string;
  status: string;
  appliedAt: string;
}

interface VacancyGroup {
  vacancyId: number;
  vacancyTitle: string;
  vacancyStatus: string;
  applications: ApplicationResponse[];
}

interface StageSegment {
  status: string;
  label: string;
  color: string;
  count: number;
}

interface VacancyRow {
  vacancyId: number;
  vacancyTitle: string;
  vacancyStatus: string;
  count: number;
  segments: StageSegment[];
  summary: string;
}

@Component({
  selector: 'app-admin-application-list',
  standalone: true,
  imports: [
    RouterLink,
    MatCardModule,
    MatProgressSpinnerModule,
    MatTooltipModule,
  ],
  template: `
    <div class="page-container">
      <div class="page-header">
        <div>
          <h2 class="page-title">
            <i class="ti ti-chart-arrows-vertical"></i> Applications (org-wide
            view)
          </h2>
          <p class="page-sub">Read-only oversight, grouped by vacancy</p>
        </div>
      </div>

      @if (loading()) {
        <div class="empty-state"><mat-spinner diameter="32"></mat-spinner></div>
      } @else if (!totalApplications()) {
        <div class="empty-state">
          <i class="ti ti-inbox"></i>
          <p>No applications yet.</p>
        </div>
      } @else {
        <!-- Stage strip: totals, click a stage to filter -->
        <mat-card class="mat-elevation-z1 strip-card">
          <div class="strip">
            <div class="strip-total">
              <div class="strip-val">{{ totalApplications() }}</div>
              <div class="strip-label">Total applications</div>
            </div>
            @for (s of stageCounts(); track s.key) {
              <button
                type="button"
                class="strip-cell"
                [class.active]="stageFilter() === s.key"
                [class.zero]="s.count === 0"
                [attr.aria-pressed]="stageFilter() === s.key"
                (click)="toggleStage(s.key)"
              >
                <div class="strip-val sm">{{ s.count }}</div>
                <div class="strip-label">
                  <span class="dot" [style.background]="s.color"></span
                  >{{ s.label }}
                </div>
              </button>
            }
          </div>
        </mat-card>

        <!-- Filters and view switch -->
        <div class="filters-row">
          <div class="field grow">
            <label for="aa-search">Search</label>
            <input
              id="aa-search"
              type="search"
              placeholder="Search by candidate or vacancy"
              [value]="searchQ()"
              (input)="onSearch($any($event.target).value)"
            />
          </div>
          <div class="field">
            <label for="aa-stage">Stage</label>
            <select
              id="aa-stage"
              [value]="stageFilter()"
              (change)="onStage($any($event.target).value)"
            >
              <option value="">All stages</option>
              @for (s of allStatuses; track s) {
                <option [value]="s">{{ label(s) }}</option>
              }
            </select>
          </div>
          @if (view() === 'vacancy') {
            <div class="field">
              <label for="aa-vstatus">Vacancy status</label>
              <select
                id="aa-vstatus"
                [value]="vacancyStatusFilter()"
                (change)="onVacancyStatus($any($event.target).value)"
              >
                <option value="">All</option>
                <option value="Published">Published</option>
                <option value="Closed">Closed</option>
                <option value="Draft">Draft</option>
              </select>
            </div>
          } @else {
            <div class="field">
              <label for="aa-vacancy">Vacancy</label>
              <select
                id="aa-vacancy"
                [value]="vacancyFilter()"
                (change)="onVacancy($any($event.target).value)"
              >
                <option value="">All vacancies</option>
                @for (v of vacancyOptions(); track v.id) {
                  <option [value]="v.id">{{ v.title }}</option>
                }
              </select>
            </div>
          }
          <div class="view-switch" role="group" aria-label="View">
            <button
              type="button"
              [class.on]="view() === 'vacancy'"
              [attr.aria-pressed]="view() === 'vacancy'"
              (click)="setView('vacancy')"
            >
              By vacancy
            </button>
            <button
              type="button"
              [class.on]="view() === 'all'"
              [attr.aria-pressed]="view() === 'all'"
              (click)="setView('all')"
            >
              All applications
            </button>
          </div>
        </div>

        @if (view() === 'vacancy') {
          <!-- One row per vacancy -->
          @if (!rows().length) {
            <div class="empty-state">
              <i class="ti ti-zoom-question"></i>
              <p>No applications match your filters.</p>
            </div>
          } @else {
            <mat-card class="mat-elevation-z1 table-card">
              <div class="thead">
                <div>Vacancy</div>
                <div>Status</div>
                <div class="cnt">Applications</div>
                <div class="pipe">Pipeline</div>
                <div></div>
              </div>
              @for (r of rows(); track r.vacancyId) {
                <div class="trow">
                  <div class="v-title">
                    <a
                      class="v-link"
                      [routerLink]="[
                        '/admin/vacancies',
                        r.vacancyId,
                        'applications',
                      ]"
                      >{{ r.vacancyTitle }}</a
                    >
                  </div>
                  <div>
                    <span
                      class="vs-pill vs-{{ r.vacancyStatus.toLowerCase() }}"
                      >{{ r.vacancyStatus }}</span
                    >
                  </div>
                  <div class="cnt count">{{ r.count }}</div>
                  <div class="pipe">
                    <div class="bar" role="img" [attr.aria-label]="r.summary">
                      @for (seg of r.segments; track seg.status) {
                        <span
                          [style.flex]="seg.count"
                          [style.background]="seg.color"
                          [title]="seg.label + ': ' + seg.count"
                        ></span>
                      }
                    </div>
                  </div>
                  <div class="act">
                    <button
                      type="button"
                      class="btn-primary"
                      matTooltip="Open this vacancy's applications"
                      (click)="goToVacancyApplications(r.vacancyId)"
                    >
                      View applications
                    </button>
                  </div>
                </div>
              }
              <div class="tfoot">
                {{ rows().length }} vacanc{{
                  rows().length === 1 ? 'y' : 'ies'
                }}
                · {{ shownApplications() }} application{{
                  shownApplications() === 1 ? '' : 's'
                }}
              </div>
            </mat-card>
          }
        } @else {
          <!-- Flat list of every application -->
          @if (!flatRows().length) {
            <div class="empty-state">
              <i class="ti ti-zoom-question"></i>
              <p>No applications match your filters.</p>
            </div>
          } @else {
            <mat-card class="mat-elevation-z1 table-card">
              <div class="thead flat">
                <div>Candidate</div>
                <div>Vacancy</div>
                <div>Stage</div>
                <div>Applied ↓</div>
                <div></div>
              </div>
              @for (a of pageRows(); track a.applicationId) {
                <div class="trow flat">
                  <div>
                    <a
                      class="v-link"
                      [routerLink]="['/admin/applications', a.applicationId]"
                      >{{ a.candidateName }}</a
                    >
                  </div>
                  <div class="vac">{{ a.vacancyTitle }}</div>
                  <div>
                    <span
                      class="stage-pill"
                      [style.background]="pill(a.status).bg"
                      [style.color]="pill(a.status).fg"
                      >{{ label(a.status) }}</span
                    >
                  </div>
                  <div class="dt">{{ formatDate(a.appliedAt) }}</div>
                  <div class="act">
                    <a
                      class="v-link sm"
                      [routerLink]="[
                        '/admin/applications',
                        a.applicationId,
                        'history',
                      ]"
                      >History</a
                    >
                  </div>
                </div>
              }
              <div class="pager">
                <span>
                  Rows per page
                  <select
                    aria-label="Rows per page"
                    (change)="onPageSize($any($event.target).value)"
                  >
                    <option value="25">25</option>
                    <option value="50">50</option>
                  </select>
                </span>
                <span>{{ rangeLabel() }}</span>
                <span class="pager-btns">
                  <button
                    type="button"
                    (click)="prev()"
                    [disabled]="page() <= 1"
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    (click)="next()"
                    [disabled]="page() >= pageCount()"
                  >
                    Next
                  </button>
                </span>
              </div>
            </mat-card>
          }
        }
      }
    </div>
  `,
  styles: [
    `
      .strip-card {
        border-radius: 12px;
        overflow: hidden;
        margin-bottom: 16px;
      }
      .strip {
        display: grid;
        grid-template-columns: 1.2fr repeat(8, 1fr);
      }
      .strip-total {
        padding: 14px 18px;
        border-right: 1px solid var(--border);
      }
      .strip-cell {
        all: unset;
        box-sizing: border-box;
        cursor: pointer;
        padding: 14px 18px;
        display: block;
      }
      .strip-cell:hover {
        background: var(--surface-2);
      }
      .strip-cell:focus-visible {
        outline: 2px solid var(--navy);
        outline-offset: -2px;
      }
      .strip-cell.active {
        background: var(--surface-2);
        box-shadow: inset 0 -3px 0 var(--navy);
      }
      .strip-cell.zero {
        opacity: 0.6;
      }
      .strip-val {
        font-size: 26px;
        font-weight: 700;
        line-height: 1.1;
      }
      .strip-val.sm {
        font-size: 22px;
      }
      .strip-label {
        font-size: 12px;
        color: #475569;
        display: flex;
        align-items: center;
        gap: 6px;
        margin-top: 2px;
      }
      .dot {
        width: 8px;
        height: 8px;
        border-radius: 50%;
        flex: none;
      }

      .filters-row {
        display: flex;
        gap: 12px;
        align-items: flex-end;
        flex-wrap: wrap;
        margin-bottom: 16px;
      }
      .field {
        display: flex;
        flex-direction: column;
        gap: 4px;
      }
      .field.grow {
        flex: 1;
        min-width: 240px;
      }
      .field label {
        font-size: 12px;
        font-weight: 600;
        color: #475569;
      }
      .field input,
      .field select {
        height: 38px;
        border: 1px solid #94a3b8;
        border-radius: 8px;
        padding: 0 10px;
        font: inherit;
        font-size: 13px;
        background: #fff;
        color: #1e293b;
        box-sizing: border-box;
      }
      .field select {
        min-width: 170px;
      }
      .field.grow input {
        width: 100%;
      }
      .view-switch {
        display: flex;
        border: 1px solid #94a3b8;
        border-radius: 8px;
        overflow: hidden;
        height: 38px;
        background: #fff;
      }
      .view-switch button {
        border: 0;
        padding: 0 14px;
        font: inherit;
        font-size: 13px;
        background: #fff;
        color: #334155;
        cursor: pointer;
      }
      .view-switch button.on {
        background: #0f2742;
        color: #fff;
        font-weight: 600;
        cursor: default;
      }

      .table-card {
        border-radius: 12px;
        overflow: hidden;
      }
      .thead,
      .trow {
        display: grid;
        grid-template-columns:
          minmax(0, 1.6fr) 110px 100px minmax(0, 2.2fr)
          170px;
        gap: 16px;
        align-items: center;
        padding: 14px 20px;
      }
      .trow {
        border-top: 1px solid #eef2f6;
      }
      .thead {
        background: var(--surface-2);
        font-size: 11px;
        font-weight: 700;
        letter-spacing: 0.05em;
        text-transform: uppercase;
        color: #64748b;
      }
      .v-link {
        color: var(--navy);
        font-weight: 600;
        font-size: 14px;
        text-decoration: none;
      }
      .v-link:hover {
        text-decoration: underline;
      }
      .count {
        font-weight: 600;
      }
      .vs-pill {
        padding: 3px 10px;
        border-radius: 999px;
        font-size: 12px;
        font-weight: 600;
        background: #eceff1;
        color: #37474f;
      }
      .vs-published {
        background: #e8f5e9;
        color: #166534;
      }
      .vs-draft {
        background: #fff3e0;
        color: #9a3412;
      }
      .bar {
        display: flex;
        gap: 2px;
        height: 10px;
        border-radius: 6px;
        overflow: hidden;
        background: #eef2f6;
      }
      .act {
        text-align: right;
      }
      .act .btn-primary {
        padding: 7px 14px;
        font-size: 12px;
      }
      .thead.flat,
      .trow.flat {
        grid-template-columns:
          minmax(0, 1.5fr) minmax(0, 1.5fr) 150px 130px
          90px;
      }
      .vac {
        font-size: 13px;
      }
      .dt {
        font-size: 13px;
        color: #475569;
      }
      .v-link.sm {
        font-size: 13px;
      }
      .stage-pill {
        padding: 3px 10px;
        border-radius: 999px;
        font-size: 12px;
        font-weight: 600;
        white-space: nowrap;
      }
      .pager {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 12px;
        flex-wrap: wrap;
        padding: 14px 20px;
        border-top: 1px solid #eef2f6;
        font-size: 13px;
        color: #475569;
      }
      .pager select {
        height: 32px;
        border: 1px solid #94a3b8;
        border-radius: 8px;
        font: inherit;
        font-size: 13px;
        margin-left: 6px;
      }
      .pager-btns {
        display: flex;
        gap: 8px;
      }
      .pager button {
        height: 34px;
        padding: 0 14px;
        border: 1px solid #94a3b8;
        border-radius: 8px;
        background: #fff;
        font: inherit;
        font-size: 13px;
        color: #1e293b;
        cursor: pointer;
      }
      .pager button:disabled {
        opacity: 0.5;
        cursor: default;
      }
      .tfoot {
        padding: 14px 20px;
        border-top: 1px solid #eef2f6;
        font-size: 13px;
        color: #475569;
      }

      @media (max-width: 1100px) {
        .strip {
          grid-template-columns: repeat(3, 1fr);
        }
        .thead,
        .trow {
          grid-template-columns: minmax(0, 1.6fr) 100px 80px 150px;
        }
        .pipe {
          display: none;
        }
        .thead.flat,
        .trow.flat {
          grid-template-columns: minmax(0, 1.5fr) 150px 80px;
        }
        .vac,
        .dt,
        .thead.flat > div:nth-child(2),
        .thead.flat > div:nth-child(4) {
          display: none;
        }
      }
      @media (max-width: 760px) {
        .strip {
          grid-template-columns: repeat(2, 1fr);
        }
        .thead,
        .trow {
          grid-template-columns: 1fr auto;
        }
        .cnt,
        .trow > div:nth-child(2),
        .thead > div:nth-child(2) {
          display: none;
        }
        .thead.flat,
        .trow.flat {
          grid-template-columns: 1fr auto auto;
        }
      }
    `,
  ],
})
export class AdminApplicationListComponent implements OnInit {
  private appService = inject(ApplicationService);
  private vacancyService = inject(VacancyAdminService);
  private toast = inject(ToastService);
  private router = inject(Router);

  rawGroups = signal<VacancyGroup[]>([]);
  loading = signal(false);

  view = signal<'vacancy' | 'all'>('vacancy');
  searchQ = signal('');
  stageFilter = signal<ApplicationStatusKey | ''>('');
  vacancyStatusFilter = signal('');
  vacancyFilter = signal<number | ''>('');

  page = signal(1);
  pageSize = signal(25);

  allStatuses: ApplicationStatusKey[] = [
    'Applied',
    'UnderReview',
    'Shortlisted',
    'PrescreeningStage',
    'InterviewStage',
    'OfferExtended',
    'Hired',
    'NotSelected',
  ];

  totalApplications = computed(() =>
    this.rawGroups().reduce((sum, g) => sum + g.applications.length, 0),
  );

  /** Org-wide count per stage, for the strip (not affected by filters). */
  stageCounts = computed(() => {
    const counts: Record<string, number> = {};
    for (const g of this.rawGroups()) {
      for (const a of g.applications) {
        counts[a.status] = (counts[a.status] ?? 0) + 1;
      }
    }
    return this.allStatuses.map((key) => ({
      key,
      label: this.label(key),
      color: STATUS_COLOR[key] ?? '#64748b',
      count: counts[key] ?? 0,
    }));
  });

  /** One row per vacancy, after search, stage and vacancy-status filters. */
  rows = computed<VacancyRow[]>(() => {
    const q = this.searchQ().trim().toLowerCase();
    const stage = this.stageFilter();
    const vs = this.vacancyStatusFilter();
    const out: VacancyRow[] = [];

    for (const g of this.rawGroups()) {
      if (vs && g.vacancyStatus !== vs) continue;

      const titleMatch = !q || g.vacancyTitle.toLowerCase().includes(q);
      const apps = g.applications.filter(
        (a) =>
          (titleMatch || a.candidateName.toLowerCase().includes(q)) &&
          (!stage || a.status === stage),
      );
      if (!apps.length) continue;

      const counts: Record<string, number> = {};
      for (const a of apps) counts[a.status] = (counts[a.status] ?? 0) + 1;

      const segments: StageSegment[] = this.allStatuses
        .filter((s) => counts[s])
        .map((s) => ({
          status: s,
          label: this.label(s),
          color: STATUS_COLOR[s] ?? '#64748b',
          count: counts[s],
        }));

      out.push({
        vacancyId: g.vacancyId,
        vacancyTitle: g.vacancyTitle,
        vacancyStatus: g.vacancyStatus,
        count: apps.length,
        segments,
        summary:
          `${apps.length} application${apps.length === 1 ? '' : 's'}: ` +
          segments.map((s) => `${s.count} ${s.label}`).join(', '),
      });
    }
    return out;
  });

  vacancyOptions = computed(() =>
    this.rawGroups()
      .filter((g) => g.applications.length > 0)
      .map((g) => ({ id: g.vacancyId, title: g.vacancyTitle })),
  );

  /** Every application, newest first, after search, stage and vacancy filters. */
  flatRows = computed<FlatRow[]>(() => {
    const q = this.searchQ().trim().toLowerCase();
    const stage = this.stageFilter();
    const vf = this.vacancyFilter();
    const out: FlatRow[] = [];

    for (const g of this.rawGroups()) {
      if (vf !== '' && g.vacancyId !== vf) continue;
      const titleMatch = !q || g.vacancyTitle.toLowerCase().includes(q);
      for (const a of g.applications) {
        if (!(titleMatch || a.candidateName.toLowerCase().includes(q)))
          continue;
        if (stage && a.status !== stage) continue;
        out.push({
          applicationId: a.applicationId,
          candidateName: a.candidateName,
          vacancyId: g.vacancyId,
          vacancyTitle: g.vacancyTitle,
          status: a.status,
          appliedAt: a.appliedAt,
        });
      }
    }
    return out.sort(
      (a, b) =>
        new Date(b.appliedAt).getTime() - new Date(a.appliedAt).getTime(),
    );
  });

  pageCount = computed(() =>
    Math.max(1, Math.ceil(this.flatRows().length / this.pageSize())),
  );
  pageRows = computed(() => {
    const size = this.pageSize();
    const startAt = (this.page() - 1) * size;
    return this.flatRows().slice(startAt, startAt + size);
  });
  rangeLabel = computed(() => {
    const size = this.pageSize();
    const total = this.flatRows().length;
    const first = (this.page() - 1) * size + 1;
    const last = Math.min(this.page() * size, total);
    return `${first}–${last} of ${total}`;
  });

  shownApplications = computed(() =>
    this.rows().reduce((sum, r) => sum + r.count, 0),
  );

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    // No single "get all applications" endpoint exists: fetch every vacancy,
    // then the applications for each, and group the results.
    this.vacancyService.getAllByStatus().subscribe({
      next: (vacancies) => {
        if (!vacancies.length) {
          this.rawGroups.set([]);
          this.loading.set(false);
          return;
        }
        forkJoin(
          vacancies.map((v) => this.appService.getByVacancy(v.vacancyId)),
        ).subscribe({
          next: (results) => {
            const groups: VacancyGroup[] = vacancies.map((v, i) => ({
              vacancyId: v.vacancyId,
              vacancyTitle: v.title,
              vacancyStatus: v.status,
              applications: [...results[i]].sort(
                (a, b) =>
                  new Date(a.appliedAt).getTime() -
                  new Date(b.appliedAt).getTime(),
              ),
            }));
            this.rawGroups.set(groups);
            this.loading.set(false);
          },
          error: (err: Error) => {
            this.toast.show(err.message, 'error');
            this.loading.set(false);
          },
        });
      },
      error: (err: Error) => {
        this.toast.show(err.message, 'error');
        this.loading.set(false);
      },
    });
  }

  // Every filter or view change returns to page 1.
  setView(v: 'vacancy' | 'all'): void {
    this.view.set(v);
    this.page.set(1);
  }
  onSearch(v: string): void {
    this.searchQ.set(v);
    this.page.set(1);
  }
  onStage(v: string): void {
    this.stageFilter.set(v as ApplicationStatusKey | '');
    this.page.set(1);
  }
  toggleStage(key: ApplicationStatusKey): void {
    this.onStage(this.stageFilter() === key ? '' : key);
  }
  onVacancyStatus(v: string): void {
    this.vacancyStatusFilter.set(v);
  }
  onVacancy(v: string): void {
    this.vacancyFilter.set(v === '' ? '' : Number(v));
    this.page.set(1);
  }
  onPageSize(v: string): void {
    this.pageSize.set(Number(v));
    this.page.set(1);
  }
  prev(): void {
    this.page.update((p) => Math.max(1, p - 1));
  }
  next(): void {
    this.page.update((p) => Math.min(this.pageCount(), p + 1));
  }

  goToVacancyApplications(vacancyId: number): void {
    this.router.navigate(['/admin/vacancies', vacancyId, 'applications']);
  }

  pill(status: string): { bg: string; fg: string } {
    return STATUS_PILL[status] ?? STATUS_PILL['Applied'];
  }

  formatDate(d: string): string {
    return new Date(d).toLocaleDateString('en-ZA', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  }

  label(s: string): string {
    return (STATUS_LABELS as Record<string, string>)[s] ?? s;
  }
}
