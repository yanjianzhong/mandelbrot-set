'use client';

import React, { useState, useEffect, useCallback } from 'react';
import MandelbrotCanvas from '@/components/MandelbrotCanvas';
import ControlPanel from '@/components/ControlPanel';
import BookmarkPanel from '@/components/BookmarkManager';
import { MandelbrotView } from '@/lib/mandelbrot';

export default function Home() {
  const [view, setView] = useState<MandelbrotView>({
    centerX: -0.5,
    centerY: 0,
    zoom: 2,
    width: 800,
    height: 600,
    maxIterations: 100,
    colorScheme: 'rainbow'
  });

  const [canvasSize, setCanvasSize] = useState({ width: 800, height: 600 });
  const [history, setHistory] = useState<MandelbrotView[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const [showBookmarks, setShowBookmarks] = useState(false);

  useEffect(() => {
    const updateCanvasSize = () => {
      const width = window.innerWidth;
      const height = window.innerHeight;

      setCanvasSize({ width, height });
      setView(prev => ({ ...prev, width, height }));
    };

    updateCanvasSize();
    window.addEventListener('resize', updateCanvasSize);
    return () => window.removeEventListener('resize', updateCanvasSize);
  }, []);

  // 添加到历史记录
  const addToHistory = useCallback((newView: MandelbrotView) => {
    setHistory(prev => {
      const newHistory = prev.slice(0, historyIndex + 1);
      newHistory.push(newView);
      // 限制历史记录数量为50
      if (newHistory.length > 50) {
        newHistory.shift();
      }
      return newHistory;
    });
    setHistoryIndex(prev => Math.min(prev + 1, 49));
  }, [historyIndex]);

  // 撤销操作
  const handleUndo = useCallback(() => {
    if (historyIndex > 0) {
      const previousView = history[historyIndex - 1];
      setView(previousView);
      setHistoryIndex(prev => prev - 1);
    }
  }, [history, historyIndex]);

  // 监听键盘快捷键
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ctrl+Z 撤销
      if ((e.ctrlKey || e.metaKey) && e.key === 'z') {
        e.preventDefault();
        handleUndo();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleUndo]);

  // 监听view变化并添加到历史记录
  useEffect(() => {
    if (historyIndex === -1 || history.length === 0) {
      addToHistory(view);
    }
  }, []);

  useEffect(() => {
    // 只在用户交互时添加历史记录，避免重复
    if (history.length > 0 && history[historyIndex] !== view) {
      const currentHistory = history[historyIndex];
      const viewChanged =
        currentHistory.centerX !== view.centerX ||
        currentHistory.centerY !== view.centerY ||
        currentHistory.zoom !== view.zoom ||
        currentHistory.maxIterations !== view.maxIterations ||
        currentHistory.colorScheme !== view.colorScheme;

      if (viewChanged) {
        addToHistory(view);
      }
    }
  }, [view, history, historyIndex, addToHistory]);

  const handleShowFullMap = () => {
    // 显示全图：完整的曼德勃罗集
    setView(prev => ({
      ...prev,
      centerX: -0.5,
      centerY: 0,
      zoom: 2
    }));
  };

  const handleOpenBookmarks = () => {
    setShowBookmarks(true);
  };

  const handleSelectBookmark = (bookmarkView: MandelbrotView) => {
    setView(prev => ({
      ...bookmarkView,
      width: prev.width,
      height: prev.height
    }));
    setShowBookmarks(false);
  };

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-black">
      <MandelbrotCanvas
        view={view}
        onViewChange={setView}
        width={canvasSize.width}
        height={canvasSize.height}
        className="w-full h-full"
      />

      <ControlPanel
        view={view}
        onViewChange={setView}
        onShowFullMap={handleShowFullMap}
        onUndo={handleUndo}
        canUndo={historyIndex > 0}
        onOpenBookmarks={handleOpenBookmarks}
      />

      {showBookmarks && (
        <BookmarkPanel
          view={view}
          onClose={() => setShowBookmarks(false)}
          onSelectBookmark={handleSelectBookmark}
        />
      )}
    </div>
  );
}
