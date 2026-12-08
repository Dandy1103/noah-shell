import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

export interface ProjectNavigationItem {
  id: string;
  slug: string;
  name: string;
  isPinned: boolean;
  status: 'ACTIVE' | 'INACTIVE';
}

interface ProjectNavigationResponse {
  data: ProjectNavigationItem[];
}

@Injectable({ providedIn: 'root' })
export class ProjectNavigationApiService {
  private readonly http = inject(HttpClient);

  async loadProjectNavigation(): Promise<readonly ProjectNavigationItem[]> {
    const response = await firstValueFrom(
      this.http.get<ProjectNavigationResponse>('/api/projects/my-nav'),
    );
    return response.data;
  }
}
