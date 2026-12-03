import { Component, inject, signal, computed, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import {
  VacancyAdminService,
  VacancyChangeHistoryEntry,
} from '../../core/services/vacancy-admin.service';
import {
  actionVerb,
  actionColor,
  formatTime,
} from '../../core/utils/activity-format';

/**
 * No paged endpoint exists, so the page asks the existing history call for a
 * large batch and filters/pages in the browser. If the API caps the count,
 * the page can only show what the API returns.
 */
const FETCH_LIMIT = 1000;

type RangeKey = 'all' | '30d' | '3m' | 'custom';

interface DayBlock {
  label: string;
  rows: VacancyChangeHistoryEntry[];
}

@Component({
  selector: 'app-all-activity',
  standalone: true,
  imports: [CommonModule, RouterLink, MatCardModule],
  template: `
    <div class="page-container">
      <div class="page-header">
        <div>
          <a routerLink="/dashboard" class="back-link">← Back to dashboard</a>
          <h2 class="page-title">All activity</h2>
          <p class="page-sub">Every change made to vacancies, newest first.</p>
        </div>
      </div>

      <!-- Filters -->
      <mat-card class="mat-elevation-z1 act-card filters">
        <div class="filter-grid">
          <div class="field">
            <label for="f-range">Date range</label>
            <select
              id="f-range"
              (change)="onRange($any($event.target).value)"
              [value]="range()"
            >
              <option value="all">All time</option>
              <option value="30d">Last 30 days</option>
              <option value="3m">Last 3 months</option>
              <option value="custom">Custom range</option>
            </select>
          </div>
          <div class="field">
            <label for="f-person">Person</label>
            <select
              id="f-person"
              (change)="onPerson($any($event.target).value)"
            >
              <option value="">Everyone</option>
              @for (p of people(); track p) {
                <option [value]="p">{{ p }}</option>
              }
            </select>
          </div>
          <div class="field">
            <label for="f-action">Action</label>
            <select
              id="f-action"
              (change)="onAction($any($event.target).value)"
            >
              <option value="">All actions</option>
              @for (a of actions(); track a) {
                <option [value]="a">{{ actionVerb(a) }}</option>
              }
            </select>
          </div>
          <div class="field">
            <label for="f-search">Vacancy</label>
            <input
              id="f-search"
              type="search"
              placeholder="Search by vacancy title"
              (input)="onSearch($any($event.target).value)"
            />
          </div>
        </div>

        @if (range() === 'custom') {
          <div class="filter-grid custom">
            <div class="field">
              <label for="f-from">From</label>
              <input
                id="f-from"
                type="date"
                (change)="onFrom($any($event.target).value)"
              />
            </div>
            <div class="field">
              <label for="f-to">To</label>
              <input
                id="f-to"
                type="date"
                (change)="onTo($any($event.target).value)"
              />
            </div>
          </div>
        }
      </mat-card>

      <!-- List -->
      <mat-card class="mat-elevation-z1 act-card list-card">
        @if (loading()) {
          <div class="empty-state"><p>Loading…</p></div>
        } @else if (!total()) {
          <div class="empty-state">
            <p>No activity matches these filters.</p>
          </div>
        } @else {
          @for (day of dayBlocks(); track day.label) {
            <div class="day-header">{{ day.label }}</div>
            @for (e of day.rows; track e.vacancyChangeHistoryId) {
              <div class="row">
                <span class="row-time">{{ formatTime(e.changedAt) }}</span>
                <span
                  class="row-dot"
                  [style.background]="actionColor(e.action)"
                ></span>
                <div>
                  <strong>{{ e.changedByName }}</strong>
                  {{ actionVerb(e.action) }}
                  <a
                    [routerLink]="['/admin/vacancies', e.vacancyId]"
                    class="row-link"
                    >{{ e.vacancyTitle }}</a
                  >
                </div>
              </div>
            }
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
              <button type="button" (click)="prev()" [disabled]="page() <= 1">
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
        }
      </mat-card>
    </div>
  `,
  styles: [
    `
      .back-link {
        font-size: 13px;
        font-weight: 600;
        color: var(--navy);
        text-decoration: none;
      }
      .act-card {
        border-radius: 12px;
        margin-bottom: 16px;
      }
      .filters {
        padding: 18px 20px;
      }
      .filter-grid {
        display: grid;
        grid-template-columns: repeat(4, 1fr);
        gap: 16px;
      }
      .filter-grid.custom {
        margin-top: 16px;
        grid-template-columns: repeat(2, 1fr);
      }
      .field {
        display: flex;
        flex-direction: column;
        gap: 4px;
      }
      .field label {
        font-size: 12px;
        font-weight: 600;
        color: #475569;
      }
      .field select,
      .field input {
        height: 38px;
        border: 1px solid #94a3b8;
        border-radius: 8px;
        padding: 0 10px;
        font: inherit;
        font-size: 13px;
        background: #fff;
        color: #1e293b;
        box-sizing: border-box;
        width: 100%;
      }

      .list-card {
        padding: 0;
        overflow: hidden;
      }
      .empty-state {
        padding: 2rem 20px;
      }
      .day-header {
        padding: 10px 20px;
        background: #f8fafc;
        border-top: 1px solid #e2e8f0;
        border-bottom: 1px solid #e2e8f0;
        font-size: 12px;
        font-weight: 600;
        color: #475569;
      }
      .day-header:first-child {
        border-top: 0;
      }
      .row {
        display: grid;
        grid-template-columns: 70px 16px 1fr;
        gap: 12px;
        align-items: start;
        padding: 12px 20px;
        font-size: 13px;
        border-bottom: 1px solid #eef2f6;
      }
      .row-time {
        color: #64748b;
      }
      .row-dot {
        width: 8px;
        height: 8px;
        border-radius: 50%;
        margin-top: 5px;
      }
      .row-link {
        color: var(--navy);
        font-weight: 600;
      }

      .pager {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 12px;
        flex-wrap: wrap;
        padding: 14px 20px;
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

      @media (max-width: 1100px) {
        .filter-grid {
          grid-template-columns: repeat(2, 1fr);
        }
      }
      @media (max-width: 760px) {
        .filter-grid,
        .filter-grid.custom {
          grid-template-columns: 1fr;
        }
        .row {
          grid-template-columns: 1fr;
          gap: 4px;
        }
        .row-dot {
          display: none;
        }
      }
    `,
  ],
})
export class AllActivityComponent implements OnInit {
  private vacancyAdmin = inject(VacancyAdminService);

  // Shared helpers, exposed to the template.
  actionVerb = actionVerb;
  actionColor = actionColor;
  formatTime = formatTime;

  loading = signal(true);
  entries = signal<VacancyChangeHistoryEntry[]>([]);

  // Filters
  range = signal<RangeKey>('all');
  from = signal('');
  to = signal('');
  person = signal('');
  action = signal('');
  search = signal('');

  // Paging
  page = signal(1);
  pageSize = signal(25);

  people = computed(() =>
    [...new Set(this.entries().map((e) => e.changedByName))].sort(),
  );
  actions = computed(() => [...new Set(this.entries().map((e) => e.action))]);

  /** Filtered entries, newest first. */
  rows = computed<VacancyChangeHistoryEntry[]>(() => {
    const now = new Date();
    let start: Date | null = null;
    let end: Date | null = null;

    switch (this.range()) {
      case '30d':
        start = new Date(now);
        start.setDate(start.getDate() - 30);
        break;
      case '3m':
        start = new Date(now);
        start.setMonth(start.getMonth() - 3);
        break;
      case 'custom':
        if (this.from()) start = new Date(this.from() + 'T00:00:00');
        if (this.to()) end = new Date(this.to() + 'T23:59:59.999');
        break;
    }

    const person = this.person();
    const action = this.action();
    const term = this.search().trim().toLowerCase();

    return this.entries()
      .filter((e) => {
        const at = new Date(e.changedAt);
        if (start && at < start) return false;
        if (end && at > end) return false;
        if (person && e.changedByName !== person) return false;
        if (action && e.action !== action) return false;
        if (term && !e.vacancyTitle.toLowerCase().includes(term)) return false;
        return true;
      })
      .sort(
        (a, b) =>
          new Date(b.changedAt).getTime() - new Date(a.changedAt).getTime(),
      );
  });

  total = computed(() => this.rows().length);
  pageCount = computed(() =>
    Math.max(1, Math.ceil(this.total() / this.pageSize())),
  );
  pageRows = computed(() => {
    const size = this.pageSize();
    const startAt = (this.page() - 1) * size;
    return this.rows().slice(startAt, startAt + size);
  });
  rangeLabel = computed(() => {
    const size = this.pageSize();
    const first = (this.page() - 1) * size + 1;
    const last = Math.min(this.page() * size, this.total());
    return `${first}–${last} of ${this.total()}`;
  });

  /** Rows under day headers, in the order they appear. */
  dayBlocks = computed<DayBlock[]>(() => {
    const blocks: DayBlock[] = [];
    for (const e of this.pageRows()) {
      const label = new Date(e.changedAt).toLocaleDateString('en-ZA', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      });
      const last = blocks[blocks.length - 1];
      if (last && last.label === label) last.rows.push(e);
      else blocks.push({ label, rows: [e] });
    }
    return blocks;
  });

  ngOnInit(): void {
    this.vacancyAdmin.getRecentHistory(FETCH_LIMIT).subscribe({
      next: (h) => {
        this.entries.set(h);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  // Every filter change returns to page 1.
  onRange(v: string) {
    this.range.set(v as RangeKey);
    this.page.set(1);
  }
  onFrom(v: string) {
    this.from.set(v);
    this.page.set(1);
  }
  onTo(v: string) {
    this.to.set(v);
    this.page.set(1);
  }
  onPerson(v: string) {
    this.person.set(v);
    this.page.set(1);
  }
  onAction(v: string) {
    this.action.set(v);
    this.page.set(1);
  }
  onSearch(v: string) {
    this.search.set(v);
    this.page.set(1);
  }
  onPageSize(v: string) {
    this.pageSize.set(Number(v));
    this.page.set(1);
  }
  prev() {
    this.page.update((p) => Math.max(1, p - 1));
  }
  next() {
    this.page.update((p) => Math.min(this.pageCount(), p + 1));
  }
}