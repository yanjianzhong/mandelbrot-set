'use client';

import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { MandelbrotView } from '@/lib/mandelbrot';
import { MandelbrotCalculator } from '@/lib/mandelbrot';

interface ControlPanelProps {
  view: MandelbrotView;
  onViewChange: (view: MandelbrotView) => void;
  onShowFullMap: () => void;
  onUndo?: () => void;
  canUndo?: boolean;
  onOpenBookmarks?: () => void;
}

type Theme = 'dark' | 'light';

// 主题样式配置
const themeStyles = {
  dark: {
    bg: 'bg-gray-900',
    bgOpacity: 'bg-opacity-95',
    title: 'text-gray-100',
    label: 'text-gray-300',
    inputBg: 'bg-gray-800',
    inputBorder: 'border-gray-600',
    inputText: 'text-gray-200',
    buttonHover: 'hover:bg-gray-700',
    icon: 'text-gray-300',
    divider: 'border-gray-700',
    copyright: 'text-gray-400',
    rangeTrack: 'bg-gray-700',
    rangeText: 'text-gray-400',
    helpBg: 'bg-gray-900',
    helpText: 'text-gray-300',
    helpTitle: 'text-gray-100',
    codeBg: 'bg-gray-800',
    overlayBg: 'rgba(0,0,0,0.7)'
  },
  light: {
    bg: 'bg-white',
    bgOpacity: 'bg-opacity-95',
    title: 'text-gray-900',
    label: 'text-gray-700',
    inputBg: 'bg-gray-50',
    inputBorder: 'border-gray-300',
    inputText: 'text-gray-900',
    buttonHover: 'hover:bg-gray-100',
    icon: 'text-gray-600',
    divider: 'border-gray-200',
    copyright: 'text-gray-500',
    rangeTrack: 'bg-gray-200',
    rangeText: 'text-gray-500',
    helpBg: 'bg-white',
    helpText: 'text-gray-700',
    helpTitle: 'text-gray-900',
    codeBg: 'bg-gray-100',
    overlayBg: 'rgba(0,0,0,0.5)'
  }
};

export default function ControlPanel({
  view,
  onViewChange,
  onShowFullMap,
  onUndo,
  canUndo = false,
  onOpenBookmarks
}: ControlPanelProps) {
  const [iterations, setIterations] = useState(view.maxIterations);
  const [zoom, setZoom] = useState(view.zoom);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [theme, setTheme] = useState<Theme>('dark');
  const calculator = MandelbrotCalculator.getInstance();
  const interestingLocations = calculator.getInterestingLocations();
  const styles = themeStyles[theme];

  const handleIterationsChange = (newIterations: number) => {
    setIterations(newIterations);
    onViewChange({ ...view, maxIterations: newIterations });
  };

  const handleZoomChange = (newZoom: number) => {
    setZoom(newZoom);
    onViewChange({ ...view, zoom: newZoom });
  };

  // 同步view.zoom到本地state
  useEffect(() => {
    setZoom(view.zoom);
  }, [view.zoom]);

  // 同步view.maxIterations到本地state
  useEffect(() => {
    setIterations(view.maxIterations);
  }, [view.maxIterations]);

  const handleLocationSelect = (locationView: Partial<MandelbrotView>) => {
    // 选择位置后，使用预设位置的中心坐标，但保持当前的缩放级别
    const newView: MandelbrotView = {
      ...view,
      // 只有在预设位置中有定义时才更新中心坐标
      centerX: locationView.centerX !== undefined ? locationView.centerX : view.centerX,
      centerY: locationView.centerY !== undefined ? locationView.centerY : view.centerY,
      // 保持当前的缩放级别
      zoom: view.zoom,
      width: view.width,
      height: view.height,
      maxIterations: view.maxIterations
    };
    onViewChange(newView);
  };

  // 控制面板组件
  const controlPanel = (
    <div className={`fixed top-4 right-4 ${styles.bg} rounded-lg shadow-2xl backdrop-blur-sm ${styles.bgOpacity} z-50 transition-all duration-300 ${
      isCollapsed ? 'p-2 w-14' : 'p-4 w-80 sm:w-96 max-w-[calc(100vw-2rem)]'
    } max-h-[90vh] overflow-y-auto`}>
      <div className={`flex ${isCollapsed ? 'justify-center' : 'justify-between'} items-center mb-4`}>
        {!isCollapsed && (
          <h2 className={`text-lg font-bold ${styles.title}`}>控制面板</h2>
        )}
        <div className="flex items-center gap-2">
          {/* 主题切换按钮 */}
          {!isCollapsed && (
            <button
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              className={`p-2 rounded-full transition-colors ${styles.buttonHover}`}
              aria-label={`切换到${theme === 'dark' ? '浅色' : '深色'}主题`}
              title={theme === 'dark' ? '切换到浅色主题' : '切换到深色主题'}
            >
              {theme === 'dark' ? (
                // 太阳图标
                <svg className={`w-5 h-5 ${styles.icon}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
                </svg>
              ) : (
                // 月亮图标
                <svg className={`w-5 h-5 ${styles.icon}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
                </svg>
              )}
            </button>
          )}
          <button
            onClick={() => setIsCollapsed(!isCollapsed)}
            className={`p-2 rounded-full transition-colors ${styles.buttonHover}`}
            aria-label={isCollapsed ? '展开控制面板' : '折叠控制面板'}
          >
            <svg className={`w-5 h-5 ${styles.icon}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            {isCollapsed ? (
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
            ) : (
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            )}
          </svg>
        </button>
      </div>
      </div>
      
      {!isCollapsed && (
        <div className="space-y-4">
          {/* 迭代次数控制 */}
          <div>
            <label className={`block text-sm font-medium ${styles.label} mb-2`}>
              迭代次数: {iterations}
            </label>
            <input
              type="range"
              min="10"
              max="500"
              step="10"
              value={iterations}
              onChange={(e) => handleIterationsChange(Number(e.target.value))}
              className={`w-full h-2 ${styles.rangeTrack} rounded-lg appearance-none cursor-pointer`}
            />
            <div className={`flex justify-between text-xs ${styles.rangeText} mt-1`}>
              <span>10</span>
              <span>500</span>
            </div>
          </div>

          {/* 预设位置 */}
          <div>
            <label className={`block text-sm font-medium ${styles.label} mb-2`}>
              上帝的指纹
            </label>
            <select
              onChange={(e) => {
                const index = Number(e.target.value);
                if (index >= 0 && index < interestingLocations.length) {
                  handleLocationSelect(interestingLocations[index].view);
                }
              }}
              className={`w-full px-3 py-2 border ${styles.inputBorder} ${styles.inputBg} ${styles.inputText} rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500`}
            >
              <option value="">选择位置...</option>
              {interestingLocations.map((location, index) => (
                <option key={index} value={index}>
                  {location.name}
                </option>
              ))}
            </select>
          </div>

          {/* 颜色主题选择 */}
          <div>
            <label className={`block text-sm font-medium ${styles.label} mb-2`}>
              颜色主题
            </label>
            <select
              value={view.colorScheme || 'rainbow'}
              onChange={(e) => onViewChange({ ...view, colorScheme: e.target.value })}
              className={`w-full px-3 py-2 border ${styles.inputBorder} ${styles.inputBg} ${styles.inputText} rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500`}
            >
              {calculator.getColorSchemes().map(scheme => (
                <option key={scheme.name} value={scheme.name}>
                  {scheme.displayName}
                </option>
              ))}
            </select>
          </div>

          {/* 缩放级别控制 */}
          <div>
            <label className={`block text-sm font-medium ${styles.label} mb-2`}>
              缩放级别: {zoom.toFixed(0)}x
            </label>
            <input
              type="range"
              min="2"
              max="1000"
              step="10"
              value={zoom}
              onChange={(e) => handleZoomChange(Number(e.target.value))}
              className={`w-full h-2 ${styles.rangeTrack} rounded-lg appearance-none cursor-pointer`}
            />
            <div className={`flex justify-between text-xs ${styles.rangeText} mt-1`}>
              <span>2</span>
              <span>1000</span>
            </div>
          </div>

          {/* 底部图标按钮组 */}
          <div className={`pt-4 border-t ${styles.divider}`}>
            <div className="flex justify-center gap-4">
              {/* 书签按钮 */}
              <button
                onClick={onOpenBookmarks}
                className="p-3 bg-yellow-500 text-white rounded-full hover:bg-yellow-600 transition-colors"
                title="书签管理"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
                </svg>
              </button>

              {/* 显示全图按钮 */}
              <button
                onClick={onShowFullMap}
                className="p-3 bg-purple-500 text-white rounded-full hover:bg-purple-600 transition-colors"
                title="显示全图"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" />
                </svg>
              </button>

              {/* 导出图片按钮 */}
              <button
                onClick={() => {
                  const canvas = document.querySelector('canvas');
                  if (canvas) {
                    const link = document.createElement('a');
                    link.download = `mandelbrot-${Date.now()}.png`;
                    link.href = canvas.toDataURL();
                    link.click();
                  }
                }}
                className="p-3 bg-green-500 text-white rounded-full hover:bg-green-600 transition-colors"
                title="导出图片"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                </svg>
              </button>

              {/* 撤销按钮 */}
              <button
                onClick={onUndo}
                disabled={!canUndo}
                className={`p-3 rounded-full transition-colors ${
                  canUndo
                    ? 'bg-orange-500 text-white hover:bg-orange-600'
                    : 'bg-gray-600 text-gray-400 cursor-not-allowed'
                }`}
                title="撤销 (Ctrl+Z)"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6" />
                </svg>
              </button>

              {/* 帮助按钮 */}
              <button
                onClick={() => setShowHelp(true)}
                className="p-3 bg-blue-500 text-white rounded-full hover:bg-blue-600 transition-colors"
                title="帮助"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </button>
            </div>
          </div>

          {/* 版权信息 */}
          <div className={`pt-4 border-t ${styles.divider}`}>
            <p className={`text-xs ${styles.copyright} text-center`}>
              作者：天真无鞋 + 扣子编程，2025年
            </p>
          </div>
        </div>
      )}
    </div>
  );

  // 使用Portal将帮助弹窗渲染到body，脱离控制面板
  return (
    <>
      {controlPanel}
      {showHelp && createPortal(
        <div className="fixed inset-0 z-[100] flex items-center justify-center" style={{ backgroundColor: styles.overlayBg }}>
          <div className={`${styles.helpBg} rounded-lg shadow-2xl p-6 w-[90vw] h-[90vh] flex flex-col`}>
            <div className="flex justify-between items-center mb-4 flex-shrink-0">
              <h3 className={`text-2xl font-bold ${styles.helpTitle}`}>关于曼德勃罗集</h3>
              <button
                onClick={() => setShowHelp(false)}
                className={`text-3xl hover:bg-gray-700 rounded-full p-2 transition-colors ${styles.icon} hover:text-gray-200`}
              >
                ×
              </button>
            </div>

            <div className="flex-1 overflow-y-auto">
              <div className={`space-y-6 ${styles.helpText} max-w-4xl mx-auto`}>
                <section>
                  <h4 className="text-2xl font-semibold text-blue-400 mb-3">📖 什么是曼德勃罗集？</h4>
                  <p className="leading-relaxed text-lg mb-4">
                    曼德勃罗集（Mandelbrot Set）是由数学家本华·曼德勃罗在1980年研究复平面上的迭代函数时发现的一个著名的分形图形。它是复平面上所有满足特定迭代条件的点的集合，以其无穷复杂的自相似结构而闻名于世。
                  </p>
                  <p className="leading-relaxed text-lg mb-4">
                    然而，曼德勃罗集远不止是一个数学对象。它是一个宇宙的隐喻——一个关于<strong>秩序与混沌</strong>、<strong>简单与复杂</strong>的永恒对话。从一个最简单的迭代公式 <code className={`${styles.codeBg} px-2 py-1 rounded`}>z² + c</code> 出发，竟然诞生了无限丰富的世界，这或许揭示了宇宙最深层的秘密：<strong>复杂不需要复杂的前提，简单可以孕育无限的丰富</strong>。
                  </p>
                  <p className="leading-relaxed text-lg mb-4">
                    在这个集合中，我们看到了<strong>有限与无限的悖论</strong>：它被一个清晰的边界所定义，却在这个边界内包含了无穷的细节。这恰如我们自身的存在——我们被生老病死所限，却在有限的生命中可以探索无限的智慧与美感。曼德勃罗集告诉我们，<strong>限制不是束缚，而是无限之美的容器</strong>。
                  </p>
                  <p className="leading-relaxed text-lg">
                    这个图形也像一面镜子，映射着现实世界的本质。从海岸线的蜿蜒到山川的起伏，从树木的分叉到血管的分布，自然界中处处可见分形的身影。曼德勃罗集不仅是数学的杰作，更是<strong>宇宙自我表达的语言</strong>——它用最简洁的公式，诉说着万物生长与演化的古老诗篇。
                  </p>
                </section>

                <section>
                  <h4 className="text-2xl font-semibold text-blue-600 mb-3">🎨 视觉特征</h4>
                  <div className="space-y-6">
                    <div>
                      <h5 className="text-xl font-medium text-gray-800 mb-2">自相似性：宇宙的普遍法则</h5>
                      <p className="leading-relaxed text-lg text-gray-700">
                        无论放大多少倍，总能发现与原图相似的结构。这种自相似性不仅是数学上的奇迹，更是一种<strong>宇宙的普遍法则</strong>。从微观粒子到星系云团，从细胞结构到社会网络，世界以不同尺度重复着相同的模式。它提醒我们，<strong>理解了一部分，或许就接近了理解整体</strong>。这如同佛家所说的"一沙一世界"，每个微小之处都蕴含着宇宙的缩影。
                      </p>
                    </div>

                    <div>
                      <h5 className="text-xl font-medium text-gray-800 mb-2">无限细节：认知的边界与可能</h5>
                      <p className="leading-relaxed text-lg text-gray-700">
                        边缘处存在无穷复杂的细节结构，每一次深入探索都会发现新的惊奇。这<strong>无限的细节</strong>是对人类认知能力的永恒挑战——我们永远无法穷尽它的奥秘，却也因此永远保有探索的热情。它告诉我们，<strong>未知的疆域永远存在</strong>，而真理的道路上永远有新的风景等待发现。人类的伟大不在于抵达终点，而在于永不停歇的探索。
                      </p>
                    </div>

                    <div>
                      <h5 className="text-xl font-medium text-gray-800 mb-2">黑色区域：混沌中的永恒秩序</h5>
                      <p className="leading-relaxed text-lg text-gray-700">
                        集合内部显示为黑色，这些点永远不会发散。这片黑色的区域像一个<strong>神秘的宇宙核心</strong>，在这个不断变化的世界中保持着永恒的稳定。它象征着混沌中的秩序、变化中的永恒。或许这正是我们所追寻的——在无常的生命中，寻找那个不变的本质；在纷繁的表象下，把握那个核心的真理。
                      </p>
                    </div>

                    <div>
                      <h5 className="text-xl font-medium text-gray-800 mb-2">彩色边界：变化的永恒之舞</h5>
                      <p className="leading-relaxed text-lg text-gray-700">
                        外部区域根据发散速度显示不同颜色，形成绚丽的渐变。这五彩斑斓的边界是<strong>变化的诗篇</strong>，记录着每个点逃离核心的旅程。有的缓慢优雅，有的迅疾狂乱，像极了生命的各种轨迹——有人坚守初心，有人渐行渐远，有人激烈反叛，有人温柔告别。不同的颜色诉说着不同的故事，共同编织成生命的宏大叙事。
                      </p>
                    </div>

                    <div>
                      <h5 className="text-xl font-medium text-gray-800 mb-2">分形之美：理解世界的第三只眼睛</h5>
                      <p className="leading-relaxed text-lg text-gray-700">
                        曼德勃罗集呈现出的不仅是数学美感，更是一种<strong>全新的世界观</strong>。它邀请我们用分形的眼光重新审视世界：世界不是由孤立的片段组成的，而是由层层嵌套的相似结构交织而成的整体。每棵树的分叉都像整棵树，每朵云的形状都像整个天空。<strong>分形之美在于它揭示了一种深刻的联结——万物彼此呼应，在差异中蕴含着统一</strong>。这种视角或许能帮助我们在复杂的世界中找到简约的法则，在混乱的现象中洞悉深层的秩序。
                      </p>
                    </div>
                  </div>
                </section>

                <section>
                  <h4 className="text-2xl font-semibold text-blue-400 mb-3">⚙️ 算法原理</h4>
                  <div className={`${styles.codeBg} p-6 rounded-lg`}>
                    <p className="mb-3 text-lg"><strong>核心公式：</strong></p>
                    <code className="block ${styles.codeBg} text-green-400 p-4 rounded text-lg mb-4 text-center">
                      z(n+1) = z(n)² + c
                    </code>
                    <p className="text-base leading-relaxed">
                      对于复平面上的每个点 c，从 z(0) = 0 开始迭代。如果 |z| 始终不超过 2，则点 c 属于曼德勃罗集（显示为黑色）。如果 |z| 在有限次迭代后超过 2，则点 c 在集合外，根据迭代次数着色。
                    </p>
                  </div>
                </section>

                <section>
                  <h4 className="text-2xl font-semibold text-blue-400 mb-3">🔬 有趣的区域</h4>
                  <div className="grid grid-cols-2 gap-4 text-base">
                    <div className="bg-purple-900 bg-opacity-80 p-4 rounded-lg">
                      <strong className="text-lg text-gray-100">海马谷</strong><br/>类似海马形状的螺旋结构
                    </div>
                    <div className="bg-blue-900 bg-opacity-80 p-4 rounded-lg">
                      <strong className="text-lg text-gray-100">螺旋星系</strong><br/>如宇宙螺旋星系的图案
                    </div>
                    <div className="bg-green-900 bg-opacity-80 p-4 rounded-lg">
                      <strong className="text-lg text-gray-100">象谷</strong><br/>大象头部形状的区域
                    </div>
                    <div className="bg-yellow-900 bg-opacity-80 p-4 rounded-lg">
                      <strong className="text-lg text-gray-100">闪电谷</strong><br/>如闪电分叉的结构
                    </div>
                    <div className="bg-red-900 bg-opacity-80 p-4 rounded-lg">
                      <strong className="text-lg text-gray-100">双螺旋谷</strong><br/>DNA双螺旋般的形态
                    </div>
                    <div className="bg-indigo-900 bg-opacity-80 p-4 rounded-lg">
                      <strong className="text-lg text-gray-100">迷你曼德勃罗</strong><br/>集合内部的迷你版本
                    </div>
                  </div>
                </section>

                <section>
                  <h4 className="text-2xl font-semibold text-blue-400 mb-3">🎮 操作指南</h4>
                  <ul className="list-disc list-inside space-y-2 text-lg text-gray-700">
                    <li><strong>拖拽</strong>：点击并拖拽可移动视图</li>
                    <li><strong>Shift+拖拽</strong>：拉框放大选定区域</li>
                    <li><strong>Ctrl+拖拽</strong>：拉框缩小选定区域</li>
                    <li><strong>滚轮</strong>：以鼠标为中心缩放</li>
                    <li><strong>Ctrl+Z</strong>：撤销上一步操作</li>
                    <li><strong>书签功能</strong>：保存感兴趣的位置，支持命名和分类管理</li>
                    <li><strong>控制面板</strong>：精确调整参数、画质和颜色主题</li>
                  </ul>
                </section>

                <section>
                  <h4 className="text-2xl font-semibold text-blue-400 mb-3">✨ 功能特性</h4>
                  <ul className="list-disc list-inside space-y-2 text-lg text-gray-700">
                    <li><strong>画质模式</strong>：预览模式快速响应，高质量模式精细渲染</li>
                    <li><strong>颜色主题</strong>：5种配色方案（彩虹、火焰、海洋、灰度、霓虹）</li>
                    <li><strong>渲染进度</strong>：实时显示渲染完成百分比</li>
                    <li><strong>撤销功能</strong>：支持Ctrl+Z快捷键，记录最近50步操作</li>
                    <li><strong>书签管理</strong>：保存、分类、快速跳转到收藏位置</li>
                  </ul>
                </section>
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}
    </>
  );
}
