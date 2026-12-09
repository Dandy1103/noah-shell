import { Component, EventEmitter, Input, Output } from '@angular/core';

@Component({
  selector: 'noah-catalog-error',
  standalone: true,
  templateUrl: './catalog-error.component.html',
  styleUrl: './catalog-error.component.scss',
})
export class CatalogErrorComponent {
  @Input() loading = false;
  @Output() retry = new EventEmitter<void>();
}
