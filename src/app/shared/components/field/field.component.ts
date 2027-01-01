import { Component, Input } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';

let count = 0;

/** A text field with its label inside and a hint below, which turns into an error after a failed try. */
@Component({
  selector: 'app-field',
  standalone: true,
  imports: [ReactiveFormsModule],
  template: `
    <label class="box" [class.invalid]="invalid">
      <input [type]="type" [formControl]="control" [autocomplete]="autocomplete" placeholder=" "
             [attr.aria-invalid]="invalid" [attr.aria-describedby]="invalid || hint ? id : null">
      <span class="label">{{ label }}</span>
    </label>
    @if (invalid || hint) {
      <p [id]="id" [class.error]="invalid">{{ invalid ? error : hint }}</p>
    }
  `,
  styleUrl: './field.component.scss',
})
export class FieldComponent {
  @Input({ required: true }) control!: FormControl<string>;
  @Input() label = '';
  @Input() type = 'text';
  @Input() autocomplete = '';
  @Input() hint = '';
  @Input() error = '';
  /** Errors show up after the first try to send the form, not while typing */
  @Input() submitted = false;

  readonly id = `field-${++count}`;

  get invalid(): boolean {
    return this.submitted && this.control.invalid;
  }
}
