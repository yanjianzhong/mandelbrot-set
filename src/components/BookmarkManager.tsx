'use client';

import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { MandelbrotView } from '@/lib/mandelbrot';
import { BookmarkManager, Bookmark, DEFAULT_CATEGORIES } from '@/types/bookmark';

interface BookmarkManagerProps {
  view: MandelbrotView;
  onClose: () => void;
  onSelectBookmark: (view: MandelbrotView) => void;
}

export default function BookmarkPanel({ view, onClose, onSelectBookmark }: BookmarkManagerProps) {
  const [bookmarks, setBookmarks] = useState<Bookmark[]>([]);
  const [categories, setCategories] = useState<string[]>(DEFAULT_CATEGORIES);
  const [selectedCategory, setSelectedCategory] = useState<string>('默认分类');
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [newBookmarkName, setNewBookmarkName] = useState('');
  const [newBookmarkCategory, setNewBookmarkCategory] = useState('默认分类');
  const [editingBookmark, setEditingBookmark] = useState<Bookmark | null>(null);

  const manager = BookmarkManager.getInstance();

  useEffect(() => {
    loadBookmarks();
  }, []);

  const loadBookmarks = () => {
    setBookmarks(manager.getAllBookmarks());
    setCategories(manager.getAllCategories());
  };

  const handleAddBookmark = () => {
    if (!newBookmarkName.trim()) return;

    manager.addBookmark(newBookmarkName, newBookmarkCategory, view);
    loadBookmarks();
    setShowAddDialog(false);
    setNewBookmarkName('');
    setNewBookmarkCategory('默认分类');
  };

  const handleDeleteBookmark = (id: string) => {
    if (confirm('确定要删除这个书签吗？')) {
      manager.deleteBookmark(id);
      loadBookmarks();
    }
  };

  const handleSelectBookmark = (bookmark: Bookmark) => {
    onSelectBookmark(bookmark.view);
    onClose();
  };

  const handleEditBookmark = (bookmark: Bookmark) => {
    setEditingBookmark(bookmark);
    setNewBookmarkName(bookmark.name);
    setNewBookmarkCategory(bookmark.category);
    setShowAddDialog(true);
  };

  const handleUpdateBookmark = () => {
    if (!editingBookmark || !newBookmarkName.trim()) return;

    manager.updateBookmark(editingBookmark.id, {
      name: newBookmarkName,
      category: newBookmarkCategory
    });

    loadBookmarks();
    setShowAddDialog(false);
    setEditingBookmark(null);
    setNewBookmarkName('');
    setNewBookmarkCategory('默认分类');
  };

  const filteredBookmarks = bookmarks.filter(b => b.category === selectedCategory);

  const modalContent = (
    <div className="fixed inset-0 z-50 flex items-center justify-center" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
      <div className="bg-white rounded-lg shadow-2xl w-[90vw] max-w-[600px] max-h-[80vh] overflow-hidden flex flex-col">
        {/* 标题栏 */}
        <div className="px-6 py-4 bg-gradient-to-r from-blue-500 to-purple-600 text-white">
          <div className="flex justify-between items-center">
            <h2 className="text-xl font-bold">书签管理</h2>
            <button
              onClick={onClose}
              className="p-2 hover:bg-white/20 rounded-lg transition-colors"
            >
              ✕
            </button>
          </div>
        </div>

        {/* 内容区域 */}
        <div className="flex-1 overflow-y-auto p-6">
          {/* 分类选择 */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              选择分类
            </label>
            <div className="flex flex-wrap gap-2">
              {categories.map(category => (
                <button
                  key={category}
                  onClick={() => setSelectedCategory(category)}
                  className={`px-4 py-2 rounded-lg transition-colors ${
                    selectedCategory === category
                      ? 'bg-blue-500 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  {category}
                </button>
              ))}
            </div>
          </div>

          {/* 添加书签按钮 */}
          <div className="mb-6">
            <button
              onClick={() => {
                setEditingBookmark(null);
                setNewBookmarkName('');
                setNewBookmarkCategory(selectedCategory);
                setShowAddDialog(true);
              }}
              className="w-full py-3 bg-gradient-to-r from-blue-500 to-purple-600 text-white rounded-lg font-medium hover:from-blue-600 hover:to-purple-700 transition-all"
            >
              + 保存当前位置
            </button>
          </div>

          {/* 书签列表 */}
          <div className="space-y-3">
            {filteredBookmarks.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                该分类下暂无书签
              </div>
            ) : (
              filteredBookmarks.map(bookmark => (
                <div
                  key={bookmark.id}
                  className="bg-gray-50 rounded-lg p-4 hover:bg-gray-100 transition-colors"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1 min-w-0">
                      <h3 className="font-medium text-gray-900 truncate">
                        {bookmark.name}
                      </h3>
                      <div className="mt-1 text-sm text-gray-500">
                        <div>中心: ({bookmark.view.centerX.toFixed(6)}, {bookmark.view.centerY.toFixed(6)})</div>
                        <div>缩放: {bookmark.view.zoom.toFixed(1)}x | 迭代: {bookmark.view.maxIterations}</div>
                      </div>
                      <div className="mt-1 text-xs text-gray-400">
                        {new Date(bookmark.createdAt).toLocaleString('zh-CN')}
                      </div>
                    </div>
                    <div className="flex gap-2 ml-2">
                      <button
                        onClick={() => handleSelectBookmark(bookmark)}
                        className="px-3 py-1 bg-blue-500 text-white text-sm rounded hover:bg-blue-600 transition-colors"
                      >
                        跳转
                      </button>
                      <button
                        onClick={() => handleEditBookmark(bookmark)}
                        className="px-3 py-1 bg-gray-200 text-gray-700 text-sm rounded hover:bg-gray-300 transition-colors"
                      >
                        编辑
                      </button>
                      <button
                        onClick={() => handleDeleteBookmark(bookmark.id)}
                        className="px-3 py-1 bg-red-100 text-red-700 text-sm rounded hover:bg-red-200 transition-colors"
                      >
                        删除
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* 底部统计信息 */}
        <div className="px-6 py-3 bg-gray-50 border-t border-gray-200 text-sm text-gray-500">
          共 {bookmarks.length} 个书签，{categories.length} 个分类
        </div>
      </div>
    </div>
  );

  // 添加/编辑书签对话框
  const dialogContent = showAddDialog && (
    <div className="fixed inset-0 z-[60] flex items-center justify-center" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
      <div className="bg-white rounded-lg shadow-2xl w-[400px] p-6">
        <h3 className="text-lg font-bold text-gray-900 mb-4">
          {editingBookmark ? '编辑书签' : '添加书签'}
        </h3>
        
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              书签名称
            </label>
            <input
              type="text"
              value={newBookmarkName}
              onChange={(e) => setNewBookmarkName(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="输入书签名称"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              分类
            </label>
            <select
              value={newBookmarkCategory}
              onChange={(e) => setNewBookmarkCategory(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {categories.map(category => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </div>

          <div className="flex gap-3 pt-4">
            <button
              onClick={() => {
                setShowAddDialog(false);
                setEditingBookmark(null);
                setNewBookmarkName('');
              }}
              className="flex-1 px-4 py-2 bg-gray-100 text-gray-700 rounded-md hover:bg-gray-200 transition-colors"
            >
              取消
            </button>
            <button
              onClick={editingBookmark ? handleUpdateBookmark : handleAddBookmark}
              disabled={!newBookmarkName.trim()}
              className="flex-1 px-4 py-2 bg-blue-500 text-white rounded-md hover:bg-blue-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {editingBookmark ? '保存' : '添加'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {typeof document !== 'undefined' && createPortal(modalContent, document.body)}
      {typeof document !== 'undefined' && createPortal(dialogContent, document.body)}
    </>
  );
}
