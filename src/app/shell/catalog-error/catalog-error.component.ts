import { Component, EventEmitter, Input, Output, ChangeDetectionStrategy } from '@angular/core';

@Component({
  selector: 'noah-catalog-error',
  standalone: true,
  templateUrl: './catalog-error.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './catalog-error.component.scss',
})
export class CatalogErrorComponent {
  @Input() loading = false;
  @Output() retry = new EventEmitter<void>();
}
