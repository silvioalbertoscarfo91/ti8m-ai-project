import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import {
  FormBuilder,
  ReactiveFormsModule,
  Validators,
  AbstractControl,
  ValidationErrors
} from '@angular/forms';
import { toSignal } from '@angular/core/rxjs-interop';
import { TranslocoDirective } from '@jsverse/transloco';
import { ReservationApi } from '../reservation/reservation-api';
import { ReservationConfirmationView } from '../reservation/reservation-confirmation';
import {
  AvailabilitySlot,
  durationsFor,
  ReservationConfirmation,
  ServicePeriod
} from '../reservation/reservation.models';
import {
  isValidEmail,
  isValidPhoneCountryCode,
  isValidPhoneNumber,
  partyExceedsOnlineLimit
} from '../reservation/reservation-validation';
import { problemDetailsToTranslocoKey } from '../core/error-mapper';

const emailValidator = (c: AbstractControl): ValidationErrors | null =>
  !c.value || isValidEmail(c.value) ? null : { email: true };
const countryCodeValidator = (c: AbstractControl): ValidationErrors | null =>
  !c.value || isValidPhoneCountryCode(c.value) ? null : { phone: true };
const phoneValidator = (c: AbstractControl): ValidationErrors | null =>
  !c.value || isValidPhoneNumber(c.value) ? null : { phone: true };

@Component({
  selector: 'app-reserve',
  imports: [ReactiveFormsModule, TranslocoDirective, ReservationConfirmationView],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="mx-auto max-w-2xl px-4 py-12 sm:px-6" *transloco="let t">
      <h1 class="text-3xl font-semibold text-ink sm:text-4xl">{{ t('reservation.title') }}</h1>

      @if (confirmation(); as c) {
        <div class="mt-8"><app-reservation-confirmation [reservation]="c" /></div>
      } @else {
        <form [formGroup]="form" class="mt-8 space-y-8" (ngSubmit)="submit()">
          <!-- Availability picker -->
          <fieldset class="grid grid-cols-2 gap-4">
            <label class="flex flex-col text-sm">
              <span class="mb-1 text-ink-soft">{{ t('reservation.picker.date') }}</span>
              <input type="date" formControlName="date" class="h-10 rounded-md border border-line px-3" />
            </label>
            <label class="flex flex-col text-sm">
              <span class="mb-1 text-ink-soft">{{ t('reservation.picker.service') }}</span>
              <select formControlName="service" class="h-10 rounded-md border border-line px-3">
                <option value="LUNCH">{{ t('reservation.picker.lunch') }}</option>
                <option value="DINNER">{{ t('reservation.picker.dinner') }}</option>
              </select>
            </label>
            <label class="flex flex-col text-sm">
              <span class="mb-1 text-ink-soft">{{ t('reservation.picker.party') }}</span>
              <select formControlName="partySize" class="h-10 rounded-md border border-line px-3">
                @for (n of partyOptions; track n) {
                  <option [value]="n">{{ n }}</option>
                }
              </select>
            </label>
            <label class="flex flex-col text-sm">
              <span class="mb-1 text-ink-soft">{{ t('reservation.picker.duration') }}</span>
              <select formControlName="durationMinutes" class="h-10 rounded-md border border-line px-3">
                @for (d of durationOptions(); track d) {
                  <option [value]="d">{{ t('reservation.picker.minutes', { n: d }) }}</option>
                }
              </select>
            </label>
          </fieldset>

          @if (partyTooLarge()) {
            <p role="alert" class="rounded-md border border-line bg-muted p-4 text-ink">
              {{ t('reservation.callUs.message') }}
              <a class="font-medium text-gold" [href]="'tel:' + t('reservation.callUs.phone')">
                {{ t('reservation.callUs.phone') }}
              </a>
            </p>
          } @else {
            <button
              type="button"
              (click)="findSlots()"
              class="inline-flex h-10 items-center rounded-md border border-ink px-4 text-sm font-medium text-ink hover:bg-muted"
            >
              {{ t('reservation.picker.findSlots') }}
            </button>

            @switch (slotsState()) {
              @case ('loading') {
                <p class="text-sm text-ink-soft">{{ t('reservation.picker.loading') }}</p>
              }
              @case ('error') {
                <p role="alert" class="rounded-md border border-line bg-muted p-4">{{ t(slotsErrorKey()) }}</p>
              }
              @case ('loaded') {
                @if (slots().length === 0) {
                  <p class="text-sm text-ink-soft">{{ t('reservation.picker.noSlots') }}</p>
                } @else {
                  <div>
                    <h2 class="text-lg font-medium text-ink">{{ t('reservation.picker.slotsTitle') }}</h2>
                    <div class="mt-3 flex flex-wrap gap-2">
                      @for (slot of slots(); track slot.slotStart) {
                        <button
                          type="button"
                          (click)="selectSlot(slot)"
                          [attr.aria-pressed]="selectedSlot() === slot.slotStart"
                          class="rounded-md border px-3 py-2 text-sm tabular-nums"
                          [class.border-gold]="selectedSlot() === slot.slotStart"
                          [class.bg-gold]="selectedSlot() === slot.slotStart"
                          [class.text-white]="selectedSlot() === slot.slotStart"
                          [class.border-line]="selectedSlot() !== slot.slotStart"
                        >
                          {{ slotLabel(slot) }}
                        </button>
                      }
                    </div>
                  </div>
                }
              }
            }

            <!-- Contact details -->
            @if (selectedSlot()) {
              <fieldset class="space-y-4">
                <legend class="text-lg font-medium text-ink">{{ t('reservation.form.title') }}</legend>
                <div class="grid grid-cols-2 gap-4">
                  <label class="flex flex-col text-sm">
                    <span class="mb-1 text-ink-soft">{{ t('reservation.form.firstName') }}</span>
                    <input formControlName="firstName" class="h-10 rounded-md border border-line px-3" />
                  </label>
                  <label class="flex flex-col text-sm">
                    <span class="mb-1 text-ink-soft">{{ t('reservation.form.lastName') }}</span>
                    <input formControlName="lastName" class="h-10 rounded-md border border-line px-3" />
                  </label>
                </div>
                <label class="flex flex-col text-sm">
                  <span class="mb-1 text-ink-soft">{{ t('reservation.form.email') }}</span>
                  <input type="email" formControlName="email" class="h-10 rounded-md border border-line px-3" />
                  @if (showError('email')) {
                    <span class="mt-1 text-danger">{{ t('reservation.form.invalidEmail') }}</span>
                  }
                </label>
                <div class="grid grid-cols-[6rem_1fr] gap-4">
                  <label class="flex flex-col text-sm">
                    <span class="mb-1 text-ink-soft">{{ t('reservation.form.phoneCountryCode') }}</span>
                    <input formControlName="phoneCountryCode" class="h-10 rounded-md border border-line px-3" />
                  </label>
                  <label class="flex flex-col text-sm">
                    <span class="mb-1 text-ink-soft">{{ t('reservation.form.phoneNumber') }}</span>
                    <input type="tel" formControlName="phoneNumber" class="h-10 rounded-md border border-line px-3" />
                  </label>
                </div>
                @if (showError('phoneNumber') || showError('phoneCountryCode')) {
                  <span class="text-sm text-danger">{{ t('reservation.form.invalidPhone') }}</span>
                }

                @if (submitState() === 'error') {
                  <p role="alert" class="rounded-md border border-line bg-muted p-4">{{ t(submitErrorKey()) }}</p>
                }

                <button
                  type="submit"
                  [disabled]="form.invalid || submitState() === 'submitting'"
                  class="inline-flex h-11 items-center rounded-md bg-gold px-5 text-sm font-semibold text-white hover:bg-gold-strong disabled:opacity-50"
                >
                  {{ submitState() === 'submitting' ? t('reservation.form.submitting') : t('reservation.form.submit') }}
                </button>
              </fieldset>
            }
          }
        </form>
      }
    </section>
  `
})
export class Reserve {
  private readonly fb = inject(FormBuilder);
  private readonly api = inject(ReservationApi);

  protected readonly partyOptions = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

  protected readonly form = this.fb.nonNullable.group({
    date: ['', Validators.required],
    service: ['DINNER' as ServicePeriod, Validators.required],
    partySize: [2, Validators.required],
    durationMinutes: [60, Validators.required],
    firstName: ['', Validators.required],
    lastName: ['', Validators.required],
    email: ['', [Validators.required, emailValidator]],
    phoneCountryCode: ['+41', [Validators.required, countryCodeValidator]],
    phoneNumber: ['', [Validators.required, phoneValidator]]
  });

  private readonly service = toSignal(this.form.controls.service.valueChanges, {
    initialValue: this.form.controls.service.value
  });
  private readonly partySize = toSignal(this.form.controls.partySize.valueChanges, {
    initialValue: this.form.controls.partySize.value
  });

  protected readonly durationOptions = computed(() => durationsFor(this.service()));
  protected readonly partyTooLarge = computed(() => partyExceedsOnlineLimit(Number(this.partySize())));

  protected readonly slots = signal<AvailabilitySlot[]>([]);
  protected readonly slotsState = signal<'idle' | 'loading' | 'loaded' | 'error'>('idle');
  protected readonly slotsErrorKey = signal('errors.generic');
  protected readonly selectedSlot = signal<string | null>(null);

  protected readonly submitState = signal<'idle' | 'submitting' | 'error'>('idle');
  protected readonly submitErrorKey = signal('errors.generic');
  protected readonly confirmation = signal<ReservationConfirmation | null>(null);

  constructor() {
    // Service change → keep duration valid, invalidate any picked slot.
    this.form.controls.service.valueChanges.subscribe((service) => {
      const allowed = durationsFor(service);
      if (!allowed.includes(Number(this.form.controls.durationMinutes.value))) {
        this.form.controls.durationMinutes.setValue(allowed[0]);
      }
      this.resetSlots();
    });
  }

  private resetSlots(): void {
    this.slots.set([]);
    this.slotsState.set('idle');
    this.selectedSlot.set(null);
  }

  protected slotLabel(slot: AvailabilitySlot): string {
    return new Date(slot.slotStart).toLocaleTimeString('en-CH', {
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'Europe/Zurich'
    });
  }

  protected showError(name: keyof typeof this.form.controls): boolean {
    const c = this.form.controls[name];
    return c.invalid && (c.dirty || c.touched);
  }

  protected findSlots(): void {
    const { date, service, partySize, durationMinutes } = this.form.getRawValue();
    if (!date || this.partyTooLarge()) {
      return;
    }
    this.resetSlots();
    this.slotsState.set('loading');
    this.api
      .getAvailability({ date, service, partySize: Number(partySize), durationMinutes: Number(durationMinutes) })
      .subscribe({
        next: (slots) => {
          this.slots.set(slots);
          this.slotsState.set('loaded');
        },
        error: (err: HttpErrorResponse) => {
          this.slotsErrorKey.set(problemDetailsToTranslocoKey(err.error));
          this.slotsState.set('error');
        }
      });
  }

  protected selectSlot(slot: AvailabilitySlot): void {
    this.selectedSlot.set(slot.slotStart);
  }

  protected submit(): void {
    const slotStart = this.selectedSlot();
    if (this.form.invalid || !slotStart || this.partyTooLarge()) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    this.submitState.set('submitting');
    this.api
      .create({
        firstName: v.firstName,
        lastName: v.lastName,
        email: v.email,
        phoneCountryCode: v.phoneCountryCode,
        phoneNumber: v.phoneNumber,
        partySize: Number(v.partySize),
        service: v.service,
        slotStart,
        durationMinutes: Number(v.durationMinutes)
      })
      .subscribe({
        next: (c) => this.confirmation.set(c),
        error: (err: HttpErrorResponse) => {
          this.submitErrorKey.set(problemDetailsToTranslocoKey(err.error));
          this.submitState.set('error');
        }
      });
  }
}
