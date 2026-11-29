import { Component, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';

@Component({
  selector: 'noah-remote-error',
  standalone: true,
  template: `
    <section class="remote-error" role="alert">
      <h1>功能暫時無法載入</h1>
      <p>{{ app }} 的程式沒有載入完成，可能是服務尚未啟動或網路暫時中斷。</p>
      <div class="actions">
        <button type="button" (click)="reload()">重新嘗試</button>
        @if (app !== 'noah-portal') {
          <button type="button" class="secondary" (click)="goHome()">回到入口</button>
        }
      </div>
    </section>
  `,
  styles: `
    .remote-error { max-width: 520px; margin: 64px auto; padding: 32px; border: 1px solid var(--color-border); border-radius: 8px; background: #fff; }
    h1 { margin: 0 0 12px; font-size: 24px; }
    p { margin: 0 0 20px; color: var(--color-text-secondary); }
    .actions { display: flex; flex-wrap: wrap; gap: 12px; }
    button { min-height: 40px; padding: 0 16px; border: 0; border-radius: var(--radius-sm); background: var(--color-primary); color: #fff; cursor: pointer; }
    button.secondary { border: 1px solid var(--color-border); background: transparent; color: var(--color-primary); }
  `,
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
