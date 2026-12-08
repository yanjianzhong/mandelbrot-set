import { MandelbrotView } from '@/lib/mandelbrot';

export interface Bookmark {
  id: string;
  name: string;
  category: string;
  view: MandelbrotView;
  createdAt: number;
}

export const DEFAULT_CATEGORIES = [
  '默认分类',
  '经典位置',
  '个人收藏',
  '临时标记'
];

export class BookmarkManager {
  private static STORAGE_KEY = 'mandelbrot_bookmarks';
  private static instance: BookmarkManager;
  private bookmarks: Bookmark[] = [];

  private constructor() {
    this.loadFromStorage();
  }

  public static getInstance(): BookmarkManager {
    if (!BookmarkManager.instance) {
      BookmarkManager.instance = new BookmarkManager();
    }
    return BookmarkManager.instance;
  }

  private loadFromStorage(): void {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem(BookmarkManager.STORAGE_KEY);
        if (saved) {
          this.bookmarks = JSON.parse(saved);
        }
      } catch (error) {
        console.error('Failed to load bookmarks:', error);
      }
    }
  }

  private saveToStorage(): void {
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(BookmarkManager.STORAGE_KEY, JSON.stringify(this.bookmarks));
      } catch (error) {
        console.error('Failed to save bookmarks:', error);
      }
    }
  }

  public getAllBookmarks(): Bookmark[] {
    return [...this.bookmarks];
  }

  public getBookmarksByCategory(category: string): Bookmark[] {
    return this.bookmarks.filter(b => b.category === category);
  }

  public getAllCategories(): string[] {
    const categories = new Set<string>(DEFAULT_CATEGORIES);
    this.bookmarks.forEach(b => categories.add(b.category));
    return Array.from(categories);
  }

  public addBookmark(name: string, category: string, view: MandelbrotView): Bookmark {
    const bookmark: Bookmark = {
      id: Date.now().toString(36) + Math.random().toString(36).substr(2),
      name,
      category,
      view: { ...view },
      createdAt: Date.now()
    };

    this.bookmarks.push(bookmark);
    this.saveToStorage();
    return bookmark;
  }

  public deleteBookmark(id: string): boolean {
    const index = this.bookmarks.findIndex(b => b.id === id);
    if (index !== -1) {
      this.bookmarks.splice(index, 1);
      this.saveToStorage();
      return true;
    }
    return false;
  }

  public updateBookmark(id: string, updates: Partial<Pick<Bookmark, 'name' | 'category'>>): boolean {
    const index = this.bookmarks.findIndex(b => b.id === id);
    if (index !== -1) {
      this.bookmarks[index] = { ...this.bookmarks[index], ...updates };
      this.saveToStorage();
      return true;
    }
    return false;
  }

  public getBookmark(id: string): Bookmark | undefined {
    return this.bookmarks.find(b => b.id === id);
  }

  public exportBookmarks(): string {
    return JSON.stringify(this.bookmarks, null, 2);
  }

  public importBookmarks(json: string): boolean {
    try {
      const imported = JSON.parse(json);
      if (Array.isArray(imported)) {
        this.bookmarks = imported;
        this.saveToStorage();
        return true;
      }
      return false;
    } catch (error) {
      console.error('Failed to import bookmarks:', error);
      return false;
    }
  }
}
