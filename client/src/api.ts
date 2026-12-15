import type {
  CreatePostInput,
  PaginatedResponse,
  Post,
  SiteConfig,
  ThemeRecord,
  UpdatePostInput,
} from './types';

class ApiClient {
  private baseUrl = '/api';

  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const url = `${this.baseUrl}${endpoint}`;
    const response = await fetch(url, {
      ...options,
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Request failed' }));
      throw new Error(error.error || `HTTP error ${response.status}`);
    }

    return response.json();
  }

  async getPosts(page = 1, limit = 100, category?: string, tag?: string): Promise<PaginatedResponse> {
    const params = new URLSearchParams({
      page: String(page),
      limit: String(limit),
    });
    if (category) params.append('category', category);
    if (tag) params.append('tag', tag);
    return this.request<PaginatedResponse>(`/posts?${params}`);
  }

  async getPost(slug: string): Promise<Post> {
    return this.request<Post>(`/posts/${encodeURIComponent(slug)}`);
  }

  async createPost(data: CreatePostInput): Promise<Post> {
    return this.request<Post>('/posts', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updatePost(slug: string, data: UpdatePostInput): Promise<Post> {
    return this.request<Post>(`/posts/${encodeURIComponent(slug)}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  }

  async deletePost(slug: string): Promise<{ success: boolean; message: string }> {
    return this.request<{ success: boolean; message: string }>(
      `/posts/${encodeURIComponent(slug)}`,
      { method: 'DELETE' },
    );
  }

  async uploadMedia(file: File): Promise<{ key: string; path: string; url: string; content_type: string }> {
    const formData = new FormData();
    formData.append('file', file);
    const response = await fetch(`${this.baseUrl}/media`, {
      method: 'POST',
      body: formData,
      credentials: 'include',
    });
    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Upload failed' }));
      throw new Error(error.error || `HTTP error ${response.status}`);
    }
    return response.json();
  }

  async ratePost(
    slug: string,
    payload: { mode?: 'ai' | 'manual'; slop_rating?: number; notes?: string } = { mode: 'ai' },
  ): Promise<Post> {
    return this.request<Post>(`/posts/${encodeURIComponent(slug)}/rate`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  async rateAllPosts(
    limit = 15,
    force = false,
  ): Promise<{ rated: number; remaining: number; items: { slug: string; rating: number; source: string }[] }> {
    return this.request('/admin/posts/rate-all', {
      method: 'POST',
      body: JSON.stringify({ limit, force }),
    });
  }

  async getSiteConfig(): Promise<{ config: SiteConfig }> {
    return this.request<{ config: SiteConfig }>('/admin/site-config');
  }

  async updateSiteConfig(data: Partial<SiteConfig>): Promise<{ config: SiteConfig }> {
    return this.request<{ config: SiteConfig }>('/admin/site-config', {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async getThemes(): Promise<{ active_theme_slug: string; themes: ThemeRecord[] }> {
    return this.request<{ active_theme_slug: string; themes: ThemeRecord[] }>('/admin/themes');
  }

  async createTheme(data: Record<string, unknown>): Promise<{ theme: ThemeRecord }> {
    return this.request<{ theme: ThemeRecord }>('/admin/themes', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateTheme(slug: string, data: Record<string, unknown>): Promise<{ theme: ThemeRecord }> {
    return this.request<{ theme: ThemeRecord }>(`/admin/themes/${encodeURIComponent(slug)}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deleteTheme(slug: string): Promise<{ success: boolean }> {
    return this.request<{ success: boolean }>(`/admin/themes/${encodeURIComponent(slug)}`, {
      method: 'DELETE',
    });
  }

  async assignTheme(
    slug: string,
  ): Promise<{ active_theme_slug: string; theme: ThemeRecord; config: SiteConfig }> {
    return this.request(`/admin/themes/${encodeURIComponent(slug)}/assign`, {
      method: 'POST',
      body: JSON.stringify({}),
    });
  }

  getExportUrl(): string {
    return `${this.baseUrl}/posts/export`;
  }
}

export const api = new ApiClient();
