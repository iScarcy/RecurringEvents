import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';

export interface AppConfig {
  baseApiUrl: string;
}

function isAppConfig(value: unknown): value is AppConfig {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  const config = value as Record<string, unknown>;
  const baseApiUrl = config['baseApiUrl'];
  return typeof baseApiUrl === 'string' && baseApiUrl.trim().length > 0;
}

@Injectable({
  providedIn: 'root'
})
export class AppConfigService {
  private config?: AppConfig;

  constructor(private http: HttpClient) {}

  async load(): Promise<void> {
    const config: unknown = await firstValueFrom(
      this.http.get<unknown>('assets/app-config.json')
    );

    if (!isAppConfig(config)) {
      throw new Error('The runtime app configuration is missing or invalid.');
    }

    this.config = config;
  }

  get baseApiUrl(): string {
    return this.getConfig().baseApiUrl;
  }

  private getConfig(): AppConfig {
    if (!this.config) {
      throw new Error('The runtime app configuration has not been loaded.');
    }

    return this.config;
  }
}

export function initializeAppConfig(config: AppConfigService): () => Promise<void> {
  return () => config.load();
}
