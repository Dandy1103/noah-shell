import { Component, inject, ChangeDetectionStrategy } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { NoahButtonComponent } from '@dandy1103/ui';

@Component({
  selector: 'noah-remote-error',
  standalone: true,
  imports: [NoahButtonComponent],
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './remote-error.component.html',
})
export class RemoteErrorComponent {
  readonly app = inject(ActivatedRoute).snapshot.data['app'] as string;

  reload(): void {
    location.reload();
  }

  goHome(): void {
    location.assign('/portal');
  }
}
