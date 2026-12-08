'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { MandelbrotCalculator, MandelbrotView } from '@/lib/mandelbrot';

interface MandelbrotCanvasProps {
  view: MandelbrotView;
  onViewChange: (view: MandelbrotView) => void;
  width: number;
  height: number;
  className?: string;
}

type SelectionMode = 'none' | 'zoom_in' | 'zoom_out' | 'pan';

export default function MandelbrotCanvas({
  view,
  onViewChange,
  width,
  height,
  className = ''
}: MandelbrotCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isRendering, setIsRendering] = useState(false);
  const [renderProgress, setRenderProgress] = useState(0);
  const [selectionMode, setSelectionMode] = useState<SelectionMode>('pan');
  const [selectionStart, setSelectionStart] = useState({ x: 0, y: 0 });
  const [selectionEnd, setSelectionEnd] = useState({ x: 0, y: 0 });
  const [isSelecting, setIsSelecting] = useState(false);
  const [isPanning, setIsPanning] = useState(false);
  const [lastView, setLastView] = useState<MandelbrotView | null>(null);
  const [selectionBox, setSelectionBox] = useState<{ x: number; y: number; width: number; height: number } | null>(null);

  // 触摸事件相关状态
  const [touchStartDistance, setTouchStartDistance] = useState(0);
  const [touchStartZoom, setTouchStartZoom] = useState(0);
  const [touchStartCenter, setTouchStartCenter] = useState({ x: 0, y: 0 });
  const [touchStartViewCenter, setTouchStartViewCenter] = useState({ x: 0, y: 0 });
  const [isTouchPanning, setIsTouchPanning] = useState(false);
  const [touchStart, setTouchStart] = useState({ x: 0, y: 0 });

  const calculator = MandelbrotCalculator.getInstance();

  // 绘制水印文字
  const drawWatermark = (ctx: CanvasRenderingContext2D, canvasWidth: number, canvasHeight: number) => {
    ctx.save();

    // 计算缩放比例
    const scale = 4 / (view.zoom * Math.min(canvasWidth, canvasHeight));
    const fontSize = Math.max(16, Math.min(canvasWidth, canvasHeight) * 0.04);

    // 设置水印样式
    ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
    ctx.font = `bold ${fontSize}px "Microsoft YaHei", "SimHei", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // 水印间距（世界坐标）
    const spacingX = 2.5 / view.zoom;
    const spacingY = 2.5 / view.zoom;

    // 计算需要绘制的范围
    const offsetX = view.centerX - (canvasWidth * scale) / 2;
    const offsetY = view.centerY - (canvasHeight * scale) / 2;

    // 计算起始索引
    const startXIndex = Math.floor(offsetX / spacingX) - 1;
    const startYIndex = Math.floor(offsetY / spacingY) - 1;
    const endXIndex = Math.floor((offsetX + canvasWidth * scale) / spacingX) + 1;
    const endYIndex = Math.floor((offsetY + canvasHeight * scale) / spacingY) + 1;

    // 绘制多行水印
    for (let y = startYIndex; y <= endYIndex; y++) {
      for (let x = startXIndex; x <= endXIndex; x++) {
        // 计算水印位置（世界坐标转屏幕坐标）
        const worldX = x * spacingX;
        const worldY = y * spacingY;
        const screenX = (worldX - offsetX) / scale;
        const screenY = (worldY - offsetY) / scale;

        // 交替旋转角度
        const angle = (x + y) % 2 === 0 ? -Math.PI / 6 : Math.PI / 6;

        // 绘制水印
        ctx.save();
        ctx.translate(screenX, screenY);
        ctx.rotate(angle);
        ctx.fillText('天真无鞋之上帝的指纹', 0, 0);
        ctx.restore();
      }
    }

    ctx.restore();
  };

  const render = useCallback(async () => {
    if (!canvasRef.current) return;
    
    setIsRendering(true);
    setRenderProgress(0);

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const updatedView = { ...view, width, height };

    const imageData = calculator.calculateRegion(
      updatedView,
      view.colorScheme || 'rainbow',
      (progress) => {
        setRenderProgress(Math.round(progress * 100));
      }
    );

    ctx.putImageData(imageData, 0, 0);

    // 绘制水印文字
    drawWatermark(ctx, width, height);

    setIsRendering(false);
    setRenderProgress(100);
  }, [view, width, height, calculator]);

  useEffect(() => {
    const shouldRender = !lastView ||
      lastView.centerX !== view.centerX ||
      lastView.centerY !== view.centerY ||
      lastView.zoom !== view.zoom ||
      lastView.maxIterations !== view.maxIterations ||
      lastView.width !== width ||
      lastView.height !== height ||
      lastView.colorScheme !== view.colorScheme;

    if (shouldRender) {
      render();
      setLastView({ ...view, width, height });
    }
  }, [view, width, height, render, lastView]);

  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;

    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    // Shift + 左键：拉框放大
    // Ctrl + 左键：拉框缩小
    // 普通左键：拖拽移动
    if (e.shiftKey) {
      setSelectionMode('zoom_in');
      setIsSelecting(true);
      setIsPanning(false);
      setSelectionStart({ x, y });
      setSelectionEnd({ x, y });
    } else if (e.ctrlKey || e.metaKey) {
      setSelectionMode('zoom_out');
      setIsSelecting(true);
      setIsPanning(false);
      setSelectionStart({ x, y });
      setSelectionEnd({ x, y });
    } else {
      setSelectionMode('pan');
      setIsPanning(true);
      setSelectionStart({ x: e.clientX, y: e.clientY });
    }
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;

    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    if (isSelecting) {
      setSelectionEnd({ x, y });
      const boxX = Math.min(selectionStart.x, x);
      const boxY = Math.min(selectionStart.y, y);
      const boxWidth = Math.abs(x - selectionStart.x);
      const boxHeight = Math.abs(y - selectionStart.y);
      setSelectionBox({ x: boxX, y: boxY, width: boxWidth, height: boxHeight });
      return;
    }

    if (isPanning && selectionMode === 'pan') {
      const deltaX = e.clientX - selectionStart.x;
      const deltaY = e.clientY - selectionStart.y;

      const scale = 4 / (view.zoom * Math.min(width, height));
      const newCenterX = view.centerX - (deltaX * scale);
      const newCenterY = view.centerY - (deltaY * scale);

      onViewChange({
        ...view,
        centerX: newCenterX,
        centerY: newCenterY
      });

      setSelectionStart({ x: e.clientX, y: e.clientY });
    }
  };

  const handleMouseUp = (e: React.MouseEvent<HTMLCanvasElement>) => {
    setIsPanning(false);
    setSelectionBox(null);
    
    if (isSelecting && (selectionMode === 'zoom_in' || selectionMode === 'zoom_out')) {
      const rect = canvasRef.current?.getBoundingClientRect();
      if (!rect) return;

      const x1 = Math.min(selectionStart.x, selectionEnd.x);
      const y1 = Math.min(selectionStart.y, selectionEnd.y);
      const x2 = Math.max(selectionStart.x, selectionEnd.x);
      const y2 = Math.max(selectionStart.y, selectionEnd.y);

      const boxWidth = x2 - x1;
      const boxHeight = y2 - y1;

      // 忽略太小的选择框
      if (boxWidth > 10 && boxHeight > 10) {
        const scale = 4 / (view.zoom * Math.min(width, height));
        
        const worldX1 = x1 * scale + view.centerX - (width * scale) / 2;
        const worldY1 = y1 * scale + view.centerY - (height * scale) / 2;
        const worldX2 = x2 * scale + view.centerX - (width * scale) / 2;
        const worldY2 = y2 * scale + view.centerY - (height * scale) / 2;

        if (selectionMode === 'zoom_in') {
          // 放大：选择框成为新的视图
          const newCenterX = (worldX1 + worldX2) / 2;
          const newCenterY = (worldY1 + worldY2) / 2;
          const worldBoxWidth = Math.abs(worldX2 - worldX1);
          const worldBoxHeight = Math.abs(worldY2 - worldY1);
          const newScale = 4 / (view.zoom * Math.min(width, height));
          const currentWorldWidth = width * newScale;
          const currentWorldHeight = height * newScale;
          
          const zoomRatio = Math.min(currentWorldWidth / worldBoxWidth, currentWorldHeight / worldBoxHeight);
          const newZoom = view.zoom * zoomRatio;

          onViewChange({
            ...view,
            centerX: newCenterX,
            centerY: newCenterY,
            zoom: newZoom
          });
        } else {
          // 缩小：将选择框对应的世界区域放大到整个屏幕
          const currentWorldWidth = (4 / view.zoom) * (width / Math.min(width, height));
          const currentWorldHeight = (4 / view.zoom) * (height / Math.min(width, height));

          const boxWorldWidth = Math.abs(worldX2 - worldX1);
          const boxWorldHeight = Math.abs(worldY2 - worldY1);

          // 计算缩放比例：将选择框区域放大到整个屏幕
          const zoomRatio = Math.min(currentWorldWidth / boxWorldWidth, currentWorldHeight / boxWorldHeight);
          const newZoom = view.zoom / zoomRatio;

          const newCenterX = (worldX1 + worldX2) / 2;
          const newCenterY = (worldY1 + worldY2) / 2;

          onViewChange({
            ...view,
            centerX: newCenterX,
            centerY: newCenterY,
            zoom: newZoom
          });
        }
      }

      setIsSelecting(false);
      setSelectionMode('pan');
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    
    if (!canvasRef.current) return;

    const rect = canvasRef.current.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    const scale = 4 / (view.zoom * Math.min(width, height));
    const worldX = mouseX * scale + view.centerX - (width * scale) / 2;
    const worldY = mouseY * scale + view.centerY - (height * scale) / 2;

    const zoomFactor = e.deltaY > 0 ? 0.9 : 1.1;
    const newZoom = Math.max(2, Math.min(1000000, view.zoom * zoomFactor));

    const newScale = 4 / (newZoom * Math.min(width, height));
    const newCenterX = worldX - (mouseX * newScale) + (width * newScale) / 2;
    const newCenterY = worldY - (mouseY * newScale) + (height * newScale) / 2;

    onViewChange({
      ...view,
      zoom: newZoom,
      centerX: newCenterX,
      centerY: newCenterY
    });
  };

  const handleDoubleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!canvasRef.current) return;

    const rect = canvasRef.current.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    const scale = 4 / (view.zoom * Math.min(width, height));
    const worldX = mouseX * scale + view.centerX - (width * scale) / 2;
    const worldY = mouseY * scale + view.centerY - (height * scale) / 2;

    onViewChange({
      ...view,
      centerX: worldX,
      centerY: worldY,
      zoom: view.zoom * 2
    });
  };

  // 计算两个触摸点之间的距离
  const getTouchDistance = (touches: React.TouchList): number => {
    if (touches.length < 2) return 0;
    const dx = touches[0].clientX - touches[1].clientX;
    const dy = touches[0].clientY - touches[1].clientY;
    return Math.sqrt(dx * dx + dy * dy);
  };

  // 计算两个触摸点的中心点
  const getTouchCenter = (touches: React.TouchList): { x: number; y: number } => {
    if (touches.length < 2) return { x: 0, y: 0 };
    return {
      x: (touches[0].clientX + touches[1].clientX) / 2,
      y: (touches[0].clientY + touches[1].clientY) / 2
    };
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLCanvasElement>) => {
    e.preventDefault();

    if (e.touches.length === 1) {
      // 单指：准备拖拽
      setIsTouchPanning(true);
      setTouchStart({ x: e.touches[0].clientX, y: e.touches[0].clientY });
    } else if (e.touches.length === 2) {
      // 双指：准备缩放
      setIsTouchPanning(false);
      const distance = getTouchDistance(e.touches);
      const center = getTouchCenter(e.touches);
      setTouchStartDistance(distance);
      setTouchStartZoom(view.zoom);
      setTouchStartCenter(center);
      setTouchStartViewCenter({ x: view.centerX, y: view.centerY });
    }
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLCanvasElement>) => {
    e.preventDefault();

    if (e.touches.length === 1 && isTouchPanning) {
      // 单指拖拽
      const deltaX = e.touches[0].clientX - touchStart.x;
      const deltaY = e.touches[0].clientY - touchStart.y;

      const scale = 4 / (view.zoom * Math.min(width, height));
      const newCenterX = view.centerX - (deltaX * scale);
      const newCenterY = view.centerY - (deltaY * scale);

      onViewChange({
        ...view,
        centerX: newCenterX,
        centerY: newCenterY
      });

      setTouchStart({ x: e.touches[0].clientX, y: e.touches[0].clientY });
    } else if (e.touches.length === 2) {
      // 双指缩放
      const distance = getTouchDistance(e.touches);
      const center = getTouchCenter(e.touches);

      if (touchStartDistance > 0) {
        const zoomRatio = distance / touchStartDistance;
        const newZoom = Math.max(2, Math.min(1000000, touchStartZoom * zoomRatio));

        // 计算新的中心点，使缩放中心保持在触摸中心
        const scale = 4 / (view.zoom * Math.min(width, height));
        const newScale = 4 / (newZoom * Math.min(width, height));

        const rect = canvasRef.current?.getBoundingClientRect();
        if (rect) {
          const touchX = center.x - rect.left;
          const touchY = center.y - rect.top;

          const worldX = touchX * scale + touchStartViewCenter.x - (width * scale) / 2;
          const worldY = touchY * scale + touchStartViewCenter.y - (height * scale) / 2;

          const newCenterX = worldX - (touchX * newScale) + (width * newScale) / 2;
          const newCenterY = worldY - (touchY * newScale) + (height * newScale) / 2;

          onViewChange({
            ...view,
            zoom: newZoom,
            centerX: newCenterX,
            centerY: newCenterY
          });
        }
      }
    }
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLCanvasElement>) => {
    e.preventDefault();

    if (e.touches.length === 0) {
      // 所有手指都离开了
      setIsTouchPanning(false);
      setTouchStartDistance(0);
    }
  };

  return (
    <div className={`relative ${className}`}>
      <canvas
        ref={canvasRef}
        width={width}
        height={height}
        className="block w-full h-full cursor-crosshair touch-none"
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onWheel={handleWheel}
        onDoubleClick={handleDoubleClick}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      />

      {/* 选择框覆盖层 */}
      {selectionBox && (
        <div
          className="absolute pointer-events-none border-2 border-dashed"
          style={{
            left: selectionBox.x,
            top: selectionBox.y,
            width: selectionBox.width,
            height: selectionBox.height,
            borderColor: selectionMode === 'zoom_in' ? '#3b82f6' : '#ef4444',
            backgroundColor: selectionMode === 'zoom_in'
              ? 'rgba(59, 130, 246, 0.2)'
              : 'rgba(239, 68, 68, 0.2)'
          }}
        >
          <div className="absolute -top-5 left-0 text-white text-xs bg-black bg-opacity-50 px-1 rounded">
            {Math.round(selectionBox.width)} x {Math.round(selectionBox.height)}
          </div>
        </div>
      )}
      
      {isRendering && (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="bg-black bg-opacity-75 text-white rounded-lg p-4 backdrop-blur-sm">
            <div className="text-sm font-medium mb-2">
              渲染中... {renderProgress}%
            </div>
            <div className="w-48 h-2 bg-gray-700 rounded-full overflow-hidden">
              <div 
                className="h-full bg-blue-500 transition-all duration-300"
                style={{ width: `${renderProgress}%` }}
              />
            </div>
          </div>
        </div>
      )}
      
      <div className="absolute top-4 left-4 bg-black bg-opacity-75 text-white text-xs p-3 rounded-lg backdrop-blur-sm max-w-[250px]">
        <div className="font-bold mb-2">信息</div>
        <div>缩放: {view.zoom.toFixed(0)}x</div>
        <div>中心: ({view.centerX.toFixed(4)}, {view.centerY.toFixed(4)})</div>
        <div>迭代: {view.maxIterations}</div>
        <div className="mt-2 text-gray-300">
          <div className="font-bold mb-1">鼠标操作</div>
          <div>Shift+拖拽: 拉框放大</div>
          <div>Ctrl+拖拽: 拉框缩小</div>
          <div>拖拽: 移动视图</div>
          <div>滚轮/双击: 缩放</div>
          <div className="mt-2 font-bold mb-1">触摸操作</div>
          <div>单指拖拽: 移动视图</div>
          <div>双指捏合: 缩放</div>
        </div>
      </div>
    </div>
  );
}