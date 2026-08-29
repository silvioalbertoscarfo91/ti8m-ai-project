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
import { ReservationApi } from '../../reservation/reservation-api';
import { ReservationConfirmationComponent } from '../../reservation/reservation-confirmation/reservation-confirmation.component';
import {
  AvailabilitySlot,
  durationsFor,
  ReservationConfirmation,
  ServicePeriod
} from '../../reservation/reservation.models';
import {
  isValidEmail,
  isValidPhoneCountryCode,
  isValidPhoneNumber,
  partyExceedsOnlineLimit
} from '../../reservation/reservation-validation';
import { problemDetailsToTranslocoKey } from '../../core/error-mapper';

const emailValidator = (c: AbstractControl): ValidationErrors | null =>
  !c.value || isValidEmail(c.value) ? null : { email: true };
const countryCodeValidator = (c: AbstractControl): ValidationErrors | null =>
  !c.value || isValidPhoneCountryCode(c.value) ? null : { phone: true };
const phoneValidator = (c: AbstractControl): ValidationErrors | null =>
  !c.value || isValidPhoneNumber(c.value) ? null : { phone: true };

@Component({
  selector: 'app-reserve',
  imports: [ReactiveFormsModule, TranslocoDirective, ReservationConfirmationComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './reserve.component.html'
})
export class ReserveComponent {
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
