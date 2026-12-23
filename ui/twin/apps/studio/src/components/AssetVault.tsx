import { ChevronDown, ChevronRight, Image as ImageIcon, Package, Search, Upload, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'

import { ComponentGlyph, Nodes2DThumbnail } from '@/components/AssetPreviewThumb'
import { Twin3DIcon } from '@/components/Twin3DIcon'
import { ASSET_DRAG_MIME, type AssetDragPayload } from '@/components/IconAssetPanel'
import { saveBlobFile } from '@/store/blob-storage'
import { useResourceStore } from '@/store/resource-store'
import { useStudioStore } from '@/store/studio-store'
import { ALL_WIDGETS, WIDGET_CATEGORY_META, type WidgetCategory } from '@twin-studio/engine-2d'

import type { Device3DKind, LightKind, Node2D, Node2DType, Node3DType, ResourceAsset } from '@twin-studio/schema'

type Cat3D = 'all' | 'basic' | 'func' | 'model' | 'device' | 'fx' | 'gis'
type Cat2D = 'all' | 'base' | 'feature' | 'data' | 'anim' | 'chart' | 'form' | 'symbol'
type Tab2D = 'component' | 'panel' | 'symbol' | 'image'
type Scene2DCompCat = 'all' | WidgetCategory

const SCENE_2D_COMP_CATS: Array<{ key: Scene2DCompCat; label: string }> = [
  { key: 'all', label: '全部' },
  ...WIDGET_CATEGORY_META.map((m) => ({ key: m.key, label: m.label })),
]

function readImageDimensions(url: string): Promise<{ width: number; height: number }> {
  return new Promise((resolve) => {
    const img = new window.Image()
    img.onload = () => {
      const maxEdge = 320
      const ratio = Math.min(1, maxEdge / Math.max(img.naturalWidth || 1, img.naturalHeight || 1))
      resolve({
        width: Math.max(40, Math.round((img.naturalWidth || 200) * ratio)),
        height: Math.max(40, Math.round((img.naturalHeight || 160) * ratio)),
      })
    }
    img.onerror = () => resolve({ width: 200, height: 140 })
    img.src = url
  })
}

const DEVICES_3D: { kind: Device3DKind; label: string }[] = [
  { kind: 'server-rack', label: '算力机柜' },
  { kind: 'precision-ac', label: '精密冷机' },
  { kind: 'cooling-tower', label: '循环冷却塔' },
  { kind: 'transformer-3d', label: '干式变电柜' },
  { kind: 'battery-cab', label: '储能电池舱' },
  { kind: 'robot-arm', label: '多轴机械臂' },
  { kind: 'agv-bot', label: '智能搬运车' },
  { kind: 'ptz-camera', label: '安防云台机' },
  { kind: 'smart-pole', label: '智慧灯杆' },
  { kind: 'storage-tank', label: '压力储液罐' },
  { kind: 'solar-unit', label: '光伏发电板' },
  { kind: 'generator', label: '备用柴发机' },
]

const ITEMS_3D: { type: Node3DType; label: string; cat: Exclude<Cat3D, 'all'>; sub: string; lightKind?: LightKind }[] = [
  // 基本组件
  { type: 'pipe', label: '管线', cat: 'basic', sub: '基本组件' },
  { type: 'polyline', label: '连线', cat: 'basic', sub: '基本组件' },
  { type: 'shape-polygon', label: '不规则图形', cat: 'basic', sub: '基本组件' },
  { type: 'box', label: '立方体', cat: 'basic', sub: '基本组件' },
  { type: 'rect', label: '矩形', cat: 'basic', sub: '基本组件' },
  { type: 'rounded-rect', label: '圆角矩形', cat: 'basic', sub: '基本组件' },
  { type: 'star', label: '五角星', cat: 'basic', sub: '基本组件' },
  { type: 'triangle', label: '三角形', cat: 'basic', sub: '基本组件' },
  { type: 'right-triangle', label: '直角三角形', cat: 'basic', sub: '基本组件' },
  { type: 'parallelogram', label: '平行四边形', cat: 'basic', sub: '基本组件' },
  { type: 'trapezoid', label: '梯形', cat: 'basic', sub: '基本组件' },
  { type: 'sphere', label: '球体', cat: 'basic', sub: '基本组件' },
  { type: 'cylinder', label: '圆柱', cat: 'basic', sub: '基本组件' },
  { type: 'torus', label: '圆环', cat: 'basic', sub: '基本组件' },
  { type: 'cone', label: '锥体', cat: 'basic', sub: '基本组件' },
  { type: 'point-cloud', label: '点云', cat: 'basic', sub: '基本组件' },
  // 功能组件
  { type: 'gif-panel', label: 'GIF', cat: 'func', sub: '功能组件' },
  { type: 'frame-seq', label: '序列帧', cat: 'func', sub: '功能组件' },
  { type: 'sprite-sheet', label: '雪碧图', cat: 'func', sub: '功能组件' },
  { type: 'video-panel', label: '视频', cat: 'func', sub: '功能组件' },
  { type: 'video-fusion', label: '视频融合', cat: 'func', sub: '功能组件' },
  { type: 'camera-projection', label: '监控投影', cat: 'func', sub: '功能组件' },
  { type: 'projection-model', label: '投影模型', cat: 'func', sub: '功能组件' },
  { type: 'video-projection', label: '视频投影', cat: 'func', sub: '功能组件' },
  { type: 'zone-region', label: '分区', cat: 'func', sub: '功能组件' },
  { type: 'light', label: '灯光', cat: 'func', sub: '功能组件', lightKind: 'point' },
  { type: 'clipbox', label: '裁切体', cat: 'func', sub: '功能组件' },
  { type: 'flow-light', label: '流光', cat: 'func', sub: '功能组件' },
  { type: 'heatmap3d', label: '热力图', cat: 'func', sub: '功能组件' },
  { type: 'mirror', label: '镜面', cat: 'func', sub: '功能组件' },
  { type: 'text-panel', label: '文本框', cat: 'func', sub: '功能组件' },
  { type: 'carousel', label: '轮播图', cat: 'func', sub: '功能组件' },
  { type: 'webview3d', label: '视窗', cat: 'func', sub: '功能组件' },
  { type: 'space-orbit', label: '太空轨道', cat: 'func', sub: '功能组件' },
  // 模型组件
  { type: 'wall', label: '墙', cat: 'model', sub: '模型组件' },
  { type: 'geo-wall', label: '几何墙面', cat: 'model', sub: '模型组件' },
  { type: 'window', label: '窗户', cat: 'model', sub: '模型组件' },
  { type: 'door', label: '门', cat: 'model', sub: '模型组件' },
  { type: 'stairs', label: '楼梯', cat: 'model', sub: '模型组件' },
  { type: 'roof', label: '屋顶', cat: 'model', sub: '模型组件' },
  { type: 'floor', label: '地板', cat: 'model', sub: '模型组件' },
  // 扩展几何
  { type: 'capsule', label: '胶囊体', cat: 'basic', sub: '扩展几何' },
  { type: 'plane', label: '平面', cat: 'basic', sub: '扩展几何' },
  { type: 'group', label: '空组合节点', cat: 'basic', sub: '扩展几何' },
  // 设备与阵列
  { type: 'cloner', label: '机柜/光伏阵列', cat: 'device', sub: '设备与阵列' },
  { type: 'billboard', label: '3D 信息牌', cat: 'device', sub: '设备与阵列' },
  { type: 'text3d', label: '立体 3D 文字', cat: 'device', sub: '设备与阵列' },
  { type: 'lod-node', label: 'LOD 多细节体', cat: 'device', sub: '设备与阵列' },
  { type: 'csg-mesh', label: '3D 布尔体', cat: 'device', sub: '设备与阵列' },
  { type: 'video-wall', label: '多画面视频墙', cat: 'device', sub: '设备与阵列' },
  // 场景灯光
  { type: 'light', label: '平行光', cat: 'func', sub: '场景灯光', lightKind: 'directional' },
  { type: 'light', label: '聚光灯', cat: 'func', sub: '场景灯光', lightKind: 'spot' },
  { type: 'light', label: '半球环境光', cat: 'func', sub: '场景灯光', lightKind: 'hemisphere' },
  // 扩展功能
  { type: 'orbit-track', label: '空间轨道环', cat: 'func', sub: '扩展功能' },
  { type: 'hotspot3d', label: '3D 脉冲热区', cat: 'func', sub: '扩展功能' },
  { type: 'audio3d', label: '3D 空间声源', cat: 'func', sub: '扩展功能' },
  // 孪生分析
  { type: 'chart3d', label: '3D 立体图表', cat: 'fx', sub: '孪生分析' },
  { type: 'trail-path', label: '轨迹流光', cat: 'fx', sub: '孪生分析' },
  // 环境与特效
  { type: 'water', label: '动态水面', cat: 'fx', sub: '环境与特效' },
  { type: 'particle', label: '火焰/粒子', cat: 'fx', sub: '环境与特效' },
  { type: 'vegetation', label: '程序化树林', cat: 'fx', sub: '环境与特效' },
  { type: 'splat', label: '3D 高斯泼溅', cat: 'fx', sub: '环境与特效' },
  { type: 'lightning', label: '闪电特效', cat: 'fx', sub: '环境与特效' },
  { type: 'dissolve', label: '消融特效', cat: 'fx', sub: '环境与特效' },
  { type: 'flag', label: '旗帜飘动', cat: 'fx', sub: '环境与特效' },
  { type: 'floating', label: '水面漂浮', cat: 'fx', sub: '环境与特效' },
  { type: 'cloud', label: '体积云', cat: 'fx', sub: '环境与特效' },
  // GIS 地理空间
  { type: 'gis-geojson', label: 'GeoJSON 建筑', cat: 'gis', sub: 'GIS 地理空间' },
  { type: 'gis-3dtiles', label: '3D Tiles 倾斜', cat: 'gis', sub: 'GIS 地理空间' },
  { type: 'gis-flyline', label: 'GIS 3D 飞线', cat: 'gis', sub: 'GIS 地理空间' },
  { type: 'gis-flood', label: 'GIS 淹没水面', cat: 'gis', sub: 'GIS 地理空间' },
  { type: 'gis-earth', label: 'GIS 地球仪', cat: 'gis', sub: 'GIS 地理空间' },
]

export const ITEMS_2D: { type: Node2DType; label: string; cat: Exclude<Cat2D, 'all'>; sub: string }[] = [
  // 基础矢量与管道（25 项，来自 widgets/basic/）
  ...ALL_WIDGETS.filter((w) => w.category === 'basic').map((w) => ({
    type: w.type,
    label: w.label,
    cat: 'base' as const,
    sub: '基础矢量与管道',
  })),
  { type: 'image', label: '图片', cat: 'base', sub: '基础矢量与管道' },
  // 预制监控面板模板 (6)
  { type: 'panel-kpi', label: '核心指标卡', cat: 'base', sub: '预制监控面板' },
  { type: 'panel-status', label: '设备态势卡', cat: 'base', sub: '预制监控面板' },
  { type: 'panel-alarm', label: '告警动态卡', cat: 'base', sub: '预制监控面板' },
  { type: 'panel-header', label: '大屏主标题栏', cat: 'base', sub: '预制监控面板' },
  { type: 'panel-split', label: '双区监控卡', cat: 'base', sub: '预制监控面板' },
  { type: 'panel', label: '基础容器', cat: 'base', sub: '预制监控面板' },

  // 功能组件 (43)
  { type: 'embed-view', label: '嵌入视图', cat: 'feature', sub: '功能组件 (43)' },
  { type: 'iframe2d', label: 'IFRAME 网页', cat: 'feature', sub: '功能组件 (43)' },
  { type: 'html-box', label: 'HTML 容器', cat: 'feature', sub: '功能组件 (43)' },
  { type: 'dialog-box', label: '弹框容器', cat: 'feature', sub: '功能组件 (43)' },
  { type: 'legend', label: '自定义图例', cat: 'feature', sub: '功能组件 (43)' },
  { type: 'compass', label: '指南针', cat: 'feature', sub: '功能组件 (43)' },
  { type: 'button', label: '动作按钮', cat: 'feature', sub: '功能组件 (43)' },
  { type: 'toggle-button', label: '切换按钮', cat: 'feature', sub: '功能组件 (43)' },
  { type: 'switch', label: '开关按钮', cat: 'feature', sub: '功能组件 (43)' },
  { type: 'search-box', label: '搜索框', cat: 'feature', sub: '功能组件 (43)' },
  { type: 'roam-panel', label: '漫游控制', cat: 'feature', sub: '功能组件 (43)' },
  { type: 'area-select', label: '分区下拉', cat: 'feature', sub: '功能组件 (43)' },
  { type: 'image-card', label: '图像卡片', cat: 'feature', sub: '功能组件 (43)' },
  { type: 'audio2d', label: '音频播报', cat: 'feature', sub: '功能组件 (43)' },
  { type: 'video2d', label: '视频窗口', cat: 'feature', sub: '功能组件 (43)' },
  { type: 'video-wall2d', label: '视频墙', cat: 'feature', sub: '功能组件 (43)' },
  { type: 'datetime-clock', label: '日期时间', cat: 'feature', sub: '功能组件 (43)' },
  { type: 'count-card', label: '数字牌', cat: 'feature', sub: '功能组件 (43)' },
  { type: 'zone-area', label: '业务分区框', cat: 'feature', sub: '功能组件 (43)' },
  { type: 'hotspot', label: '交互热区', cat: 'feature', sub: '功能组件 (43)' },
  { type: 'fixed-area', label: '固定区域', cat: 'feature', sub: '功能组件 (43)' },
  { type: 'heatmap2d', label: '区域热力图', cat: 'feature', sub: '功能组件 (43)' },
  { type: 'weather-ctrl', label: '天气控制', cat: 'feature', sub: '功能组件 (43)' },
  { type: 'grid-layout', label: '网格布局', cat: 'feature', sub: '功能组件 (43)' },
  { type: 'h-box', label: '横向布局', cat: 'feature', sub: '功能组件 (43)' },
  { type: 'v-box', label: '纵向布局', cat: 'feature', sub: '功能组件 (43)' },
  { type: 'box-layout', label: '盒布局', cat: 'feature', sub: '功能组件 (43)' },
  { type: 'collapse-panel', label: '折叠面板', cat: 'feature', sub: '功能组件 (43)' },
  { type: 'tab-box', label: 'Tab 容器', cat: 'feature', sub: '功能组件 (43)' },
  { type: 'flow-box', label: 'Flow 容器', cat: 'feature', sub: '功能组件 (43)' },
  { type: 'split-box', label: 'Split 容器', cat: 'feature', sub: '功能组件 (43)' },
  { type: 'border-box', label: 'Border 容器', cat: 'feature', sub: '功能组件 (43)' },
  { type: 'text-box', label: '文本盒', cat: 'feature', sub: '功能组件 (43)' },
  { type: 'transfer-box', label: '穿梭框', cat: 'feature', sub: '功能组件 (43)' },
  { type: 'carousel', label: '轮播卡片', cat: 'feature', sub: '功能组件 (43)' },
  { type: 'rotate-panel', label: '旋转面板', cat: 'feature', sub: '功能组件 (43)' },
  { type: 'top-menu', label: '顶部导航', cat: 'feature', sub: '功能组件 (43)' },
  { type: 'side-menu', label: '侧边导航', cat: 'feature', sub: '功能组件 (43)' },
  { type: 'category-nav', label: '分类导航', cat: 'feature', sub: '功能组件 (43)' },
  { type: 'calendar-box', label: '日历面板', cat: 'feature', sub: '功能组件 (43)' },
  { type: 'timeline-box', label: '时间轴', cat: 'feature', sub: '功能组件 (43)' },
  { type: 'flop', label: '数字翻牌器', cat: 'feature', sub: '功能组件 (43)' },
  { type: 'perspective-box', label: '透视变形', cat: 'feature', sub: '功能组件 (43)' },

  // 数据组件 (24)
  { type: 'input', label: '文本输入', cat: 'data', sub: '数据组件 (24)' },
  { type: 'input-number', label: '数字输入', cat: 'data', sub: '数据组件 (24)' },
  { type: 'input-password', label: '密码输入', cat: 'data', sub: '数据组件 (24)' },
  { type: 'textarea', label: '多行文本域', cat: 'data', sub: '数据组件 (24)' },
  { type: 'button-group', label: '按钮组', cat: 'data', sub: '数据组件 (24)' },
  { type: 'select', label: '单项选择', cat: 'data', sub: '数据组件 (24)' },
  { type: 'multi-select', label: '多项选择', cat: 'data', sub: '数据组件 (24)' },
  { type: 'tpl-select', label: '模板单选', cat: 'data', sub: '数据组件 (24)' },
  { type: 'tpl-multi-select', label: '模板多选', cat: 'data', sub: '数据组件 (24)' },
  { type: 'date-picker', label: '日期选择', cat: 'data', sub: '数据组件 (24)' },
  { type: 'color-picker', label: '颜色选择', cat: 'data', sub: '数据组件 (24)' },
  { type: 'checkbox-group', label: '复选按钮组', cat: 'data', sub: '数据组件 (24)' },
  { type: 'radio-group', label: '单选按钮组', cat: 'data', sub: '数据组件 (24)' },
  { type: 'slider', label: '拉条滑块', cat: 'data', sub: '数据组件 (24)' },
  { type: 'range-slider', label: '范围拉条', cat: 'data', sub: '数据组件 (24)' },
  { type: 'multi-slider', label: '多滑块', cat: 'data', sub: '数据组件 (24)' },
  { type: 'arc-slider', label: '弧形拉条', cat: 'data', sub: '数据组件 (24)' },
  { type: 'arc-range-slider', label: '弧形范围条', cat: 'data', sub: '数据组件 (24)' },
  { type: 'data-list', label: '数据列表', cat: 'data', sub: '数据组件 (24)' },
  { type: 'data-tree', label: '树形列表', cat: 'data', sub: '数据组件 (24)' },
  { type: 'table', label: '数据表格', cat: 'data', sub: '数据组件 (24)' },
  { type: 'tree-table', label: '树型表格', cat: 'data', sub: '数据组件 (24)' },
  { type: 'pagination', label: '分页', cat: 'data', sub: '数据组件 (24)' },
  { type: 'icon-group', label: '图标组', cat: 'data', sub: '数据组件 (24)' },

  // 动画组件 (14)
  { type: 'anim-gif', label: 'GIF 动图', cat: 'anim', sub: '动画组件 (14)' },
  { type: 'anim-frames', label: '序列帧动画', cat: 'anim', sub: '动画组件 (14)' },
  { type: 'anim-sprite', label: '雪碧图动画', cat: 'anim', sub: '动画组件 (14)' },
  { type: 'anim-common', label: '通用动画', cat: 'anim', sub: '动画组件 (14)' },
  { type: 'anim-path', label: '路径动画', cat: 'anim', sub: '动画组件 (14)' },
  { type: 'anim-marquee', label: '跑马灯', cat: 'anim', sub: '动画组件 (14)' },
  { type: 'anim-stars', label: '星光特效', cat: 'anim', sub: '动画组件 (14)' },
  { type: 'anim-fire', label: '火焰特效', cat: 'anim', sub: '动画组件 (14)' },
  { type: 'anim-lightning', label: '闪电特效', cat: 'anim', sub: '动画组件 (14)' },
  { type: 'anim-confetti', label: '纸屑特效', cat: 'anim', sub: '动画组件 (14)' },
  { type: 'anim-bubble', label: '气泡特效', cat: 'anim', sub: '动画组件 (14)' },
  { type: 'border-flow', label: '流光边框', cat: 'anim', sub: '动画组件 (14)' },
  { type: 'anim-smoke', label: '烟雾特效', cat: 'anim', sub: '动画组件 (14)' },
  { type: 'anim-flame', label: '烟雾火焰', cat: 'anim', sub: '动画组件 (14)' },

  // 图表组件 (33 = 3 仪表 + 30 ECharts)
  { type: 'progress', label: '进度条', cat: 'chart', sub: '图表组件 (33)' },
  { type: 'liquid', label: '水波图', cat: 'chart', sub: '图表组件 (33)' },
  { type: 'gauge', label: '仪表图', cat: 'chart', sub: '图表组件 (33)' },
  { type: 'chart-pie', label: '饼图', cat: 'chart', sub: '图表组件 (33)' },
  { type: 'chart-ring', label: '环图', cat: 'chart', sub: '图表组件 (33)' },
  { type: 'chart-pie3d', label: '三维饼图', cat: 'chart', sub: '图表组件 (33)' },
  { type: 'chart-rose', label: '玫瑰图', cat: 'chart', sub: '图表组件 (33)' },
  { type: 'chart-radar', label: '雷达图', cat: 'chart', sub: '图表组件 (33)' },
  { type: 'chart-treemap', label: '矩形树图', cat: 'chart', sub: '图表组件 (33)' },
  { type: 'chart-tree', label: '架构图', cat: 'chart', sub: '图表组件 (33)' },
  { type: 'chart-line', label: '折线图', cat: 'chart', sub: '图表组件 (33)' },
  { type: 'chart-area', label: '面积图', cat: 'chart', sub: '图表组件 (33)' },
  { type: 'chart-stacked-area', label: '堆叠面积图', cat: 'chart', sub: '图表组件 (33)' },
  { type: 'chart-dot', label: '点图', cat: 'chart', sub: '图表组件 (33)' },
  { type: 'chart-bubble', label: '气泡图', cat: 'chart', sub: '图表组件 (33)' },
  { type: 'chart-bar', label: '柱状图', cat: 'chart', sub: '图表组件 (33)' },
  { type: 'chart-stacked-column', label: '堆叠柱状图', cat: 'chart', sub: '图表组件 (33)' },
  { type: 'chart-hbar', label: '条形图', cat: 'chart', sub: '图表组件 (33)' },
  { type: 'chart-stacked-hbar', label: '堆叠条形图', cat: 'chart', sub: '图表组件 (33)' },
  { type: 'chart-percent-hbar', label: '百分比条形图', cat: 'chart', sub: '图表组件 (33)' },
  { type: 'chart-circle-pack', label: '圆堆图', cat: 'chart', sub: '图表组件 (33)' },
  { type: 'chart-butterfly', label: '蝴蝶图', cat: 'chart', sub: '图表组件 (33)' },
  { type: 'chart-histogram', label: '直方图', cat: 'chart', sub: '图表组件 (33)' },
  { type: 'chart-candlestick', label: 'K 线图', cat: 'chart', sub: '图表组件 (33)' },
  { type: 'chart-boxplot', label: '箱线图', cat: 'chart', sub: '图表组件 (33)' },
  { type: 'chart-heatmap', label: '矩阵热力图', cat: 'chart', sub: '图表组件 (33)' },
  { type: 'chart-map', label: '区域地图', cat: 'chart', sub: '图表组件 (33)' },
  { type: 'chart-rank', label: '排行图', cat: 'chart', sub: '图表组件 (33)' },
  { type: 'chart-axis', label: '坐标轴', cat: 'chart', sub: '图表组件 (33)' },
  { type: 'chart-wordcloud', label: '词云图', cat: 'chart', sub: '图表组件 (33)' },
  { type: 'chart-funnel', label: '漏斗图', cat: 'chart', sub: '图表组件 (33)' },
  { type: 'chart-chord', label: '和弦图', cat: 'chart', sub: '图表组件 (33)' },
  { type: 'chart-sankey', label: '桑基图', cat: 'chart', sub: '图表组件 (33)' },
  { type: 'chart-sunburst', label: '旭日图', cat: 'chart', sub: '图表组件 (33)' },

  // 表单组件 (20 专属表单项 + 与数据组件联动)
  { type: 'form-box', label: '表单容器', cat: 'form', sub: '表单组件 (20)' },
  { type: 'input-email', label: '邮箱输入', cat: 'form', sub: '表单组件 (20)' },
  { type: 'input-url', label: 'URL 输入', cat: 'form', sub: '表单组件 (20)' },
  { type: 'input-percent', label: '百分比输入', cat: 'form', sub: '表单组件 (20)' },
  { type: 'date-range', label: '日期范围', cat: 'form', sub: '表单组件 (20)' },
  { type: 'datetime-picker', label: '日期时间选择', cat: 'form', sub: '表单组件 (20)' },
  { type: 'datetime-range', label: '日期时间范围', cat: 'form', sub: '表单组件 (20)' },
  { type: 'year-picker', label: '年份选择', cat: 'form', sub: '表单组件 (20)' },
  { type: 'month-picker', label: '月份选择', cat: 'form', sub: '表单组件 (20)' },
  { type: 'time-picker', label: '时间选择', cat: 'form', sub: '表单组件 (20)' },
  { type: 'time-range', label: '时间范围', cat: 'form', sub: '表单组件 (20)' },
  { type: 'cascader', label: '级联选择', cat: 'form', sub: '表单组件 (20)' },
  { type: 'list-select', label: '列选择', cat: 'form', sub: '表单组件 (20)' },
  { type: 'rate', label: '星级评分', cat: 'form', sub: '表单组件 (20)' },
  { type: 'switch-group', label: '开关按钮组', cat: 'form', sub: '表单组件 (20)' },
  { type: 'file-upload', label: '文件上传', cat: 'form', sub: '表单组件 (20)' },
  { type: 'drop-upload', label: '拖拽上传', cat: 'form', sub: '表单组件 (20)' },
  { type: 'input', label: '表单文本框', cat: 'form', sub: '表单组件 (20)' },
  { type: 'radio-group', label: '表单单选组', cat: 'form', sub: '表单组件 (20)' },
  { type: 'checkbox-group', label: '表单复选组', cat: 'form', sub: '表单组件 (20)' },
]

export const INDUSTRIAL_SYMBOLS: { id: NonNullable<Node2D['symbolId']>; label: string }[] = [
  { id: 'pump', label: '循环液泵' },
  { id: 'valve', label: '电控阀门' },
  { id: 'fan', label: '轴流风机' },
  { id: 'motor', label: '变频电机' },
  { id: 'tank', label: '压力储罐' },
  { id: 'transformer', label: '干式变电' },
  { id: 'sensor', label: '环境探头' },
  { id: 'cooler', label: '循环冷塔' },
  { id: 'hvac', label: '精密空调' },
  { id: 'cabinet', label: '高压配电柜' },
  { id: 'ups', label: '不间断电源' },
  { id: 'pv', label: '光伏发电板' },
  { id: 'charger', label: '直流充电桩' },
  { id: 'camera', label: '安防云台机' },
  { id: 'gate', label: '通道闸机' },
  { id: 'hydrant', label: '消防水栓' },
]

export function AssetVault({
  onClose,
  onDragHeaderMouseDown,
  embedded = false,
}: {
  onClose?: () => void
  onDragHeaderMouseDown?: (e: React.MouseEvent) => void
  embedded?: boolean
}) {
  const [query, setQuery] = useState('')
  const [cat3d, setCat3d] = useState<Cat3D>('all')
  const [tab2d, setTab2d] = useState<Tab2D>('component')
  const [componentCat2d, setComponentCat2d] = useState<Scene2DCompCat>('all')
  const [collapsedCats, setCollapsedCats] = useState<Record<string, boolean>>({})
  const [hoverTip, setHoverTip] = useState<{ label: string; x: number; y: number } | null>(null)
  const [uploadingImage, setUploadingImage] = useState(false)

  const doc = useStudioStore((s) => s.document)
  const isDashboard = doc.sceneCategory === 'dashboard'
  const effectiveTab2d: Tab2D = isDashboard && tab2d !== 'component' && tab2d !== 'image' ? 'component' : tab2d
  const effectiveCompCat2d: Scene2DCompCat = isDashboard && componentCat2d === 'animation' ? 'all' : componentCat2d
  const visibleCompCats2d = isDashboard
    ? SCENE_2D_COMP_CATS.filter((c) => c.key !== 'animation')
    : SCENE_2D_COMP_CATS
  const visibleCategoryMeta = isDashboard
    ? WIDGET_CATEGORY_META.filter((c) => c.key !== 'animation')
    : WIDGET_CATEGORY_META
  const addPrimitive3D = useStudioStore((s) => s.addPrimitive3D)
  const addDevice3D = useStudioStore((s) => s.addDevice3D)
  const addNode2D = useStudioStore((s) => s.addNode2D)
  const drawing2DType = useStudioStore((s) => s.drawing2DType)
  const setDrawing2DType = useStudioStore((s) => s.setDrawing2DType)
  const addImage2D = useStudioStore((s) => s.addImage2D)
  const instantiateResourceAsset = useStudioStore((s) => s.instantiateResourceAsset)
  const resourceAssets = useResourceStore((s) => s.assets)
  const backendStatus = useResourceStore((s) => s.backendStatus)
  const syncFromBackend = useResourceStore((s) => s.syncFromBackend)
  const loadAssetForDesign = useResourceStore((s) => s.loadAssetForDesign)
  const setHubOpen = useResourceStore((s) => s.setHubOpen)

  useEffect(() => {
    if (doc.mode === '2d' && backendStatus === 'idle') {
      void syncFromBackend()
    }
  }, [doc.mode, backendStatus, syncFromBackend])

  const showTip = (el: HTMLElement, label: string) => {
    const rect = el.getBoundingClientRect()
    setHoverTip({ label, x: rect.left + rect.width / 2, y: rect.top - 6 })
  }
  const hideTip = () => setHoverTip(null)

  const handleInstantiateResource = async (asset: ResourceAsset) => {
    if (asset.canvasMode === '2d' && asset.nodes2d.length === 0) {
      const loaded = await loadAssetForDesign(asset.id)
      if (loaded && loaded.nodes2d.length > 0) {
        instantiateResourceAsset(loaded)
      }
      return
    }
    instantiateResourceAsset(asset)
  }

  const q = query.trim().toLowerCase()
  const custom3dAssets = resourceAssets.filter(
    (a) =>
      a.kind !== 'plugin' &&
      a.kind !== 'theme' &&
      a.canvasMode === '3d' &&
      (!q || a.name.toLowerCase().includes(q) || a.category.toLowerCase().includes(q)),
  )

  const resourcePanelAssets2d = resourceAssets.filter(
    (a) =>
      a.kind === 'panel' &&
      a.canvasMode === '2d' &&
      (!q || a.name.toLowerCase().includes(q) || a.category.toLowerCase().includes(q)),
  )
  const resourceSymbolAssets2d = resourceAssets.filter(
    (a) =>
      a.kind === 'symbol' &&
      a.canvasMode === '2d' &&
      (!q || a.name.toLowerCase().includes(q) || a.category.toLowerCase().includes(q)),
  )
  const resourceImageAssets2d = resourceAssets.filter(
    (a) =>
      (a.kind as string) === 'image' &&
      (!q || a.name.toLowerCase().includes(q) || a.category.toLowerCase().includes(q)),
  )

  const filtered3d = ITEMS_3D.filter(
    (i) => (cat3d === 'all' || i.cat === cat3d) && (!q || i.label.toLowerCase().includes(q)),
  )
  const subGroups3d = Array.from(new Set(filtered3d.map((i) => i.sub)))
  const deviceItems3d = DEVICES_3D.filter((d) => !q || d.label.toLowerCase().includes(q))
  const devicesCollapsed3d = Boolean(collapsedCats['3d:设备模型'])

  const filteredSceneComponents = ALL_WIDGETS.filter(
    (w) =>
      (!isDashboard || w.category !== 'animation') &&
      (effectiveCompCat2d === 'all' || w.category === effectiveCompCat2d) &&
      (!q || w.label.toLowerCase().includes(q)),
  )
  const componentSections2d = visibleCategoryMeta
    .map((c) => ({
      key: c.key,
      label: c.label,
      items: filteredSceneComponents.filter((item) => item.category === c.key),
    }))
    .filter((section) => section.items.length > 0)

  const imageNodes2d = doc.nodes2d.filter(
    (n) => n.type === 'image' && n.imageUrl && (!q || n.name.toLowerCase().includes(q)),
  )

  const handleUploadImage2D = async (file: File) => {
    setUploadingImage(true)
    try {
      const blobKey = `scene-img-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`
      const url = await saveBlobFile(blobKey, file)
      const size = await readImageDimensions(url)
      const name = file.name.replace(/\.[^.]+$/, '') || '图片素材'
      addImage2D(name, url, blobKey, size)
    } finally {
      setUploadingImage(false)
    }
  }

  const insertExistingImage = (node: Node2D) => {
    if (!node.imageUrl) return
    const blobKey = node.iconName?.startsWith('idb:') ? node.iconName.slice(4) : undefined
    addImage2D(node.name, node.imageUrl, blobKey, { width: node.width, height: node.height })
  }

  return (
    <aside className="flex h-full w-full flex-col overflow-hidden bg-slate-900/95 text-xs">
      {!embedded ? (
        <div
          onMouseDown={onDragHeaderMouseDown}
          className={`flex items-center justify-between border-b border-slate-800 bg-slate-950/80 px-3 py-2 font-medium text-slate-200 select-none ${
            onDragHeaderMouseDown ? 'cursor-move' : ''
          }`}
        >
          <span className="flex items-center gap-1.5">
            <Package className="size-3.5 text-sky-400" />
            素材
          </span>
          {onClose ? (
            <button
              type="button"
              title="关闭素材"
              onMouseDown={(e) => e.stopPropagation()}
              onClick={onClose}
              className="rounded p-0.5 text-slate-400 hover:bg-slate-800 hover:text-white"
            >
              <X className="size-3.5" />
            </button>
          ) : null}
        </div>
      ) : null}

      <div className="space-y-2 border-b border-slate-800 p-2">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-2 size-3.5 -translate-y-1/2 text-slate-500" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              doc.mode === '3d'
                ? '检索构件 / 设备 / 特效…'
                : isDashboard
                  ? '检索组件 / 图片…'
                  : '检索组件 / 面板 / 图标 / 图片…'
            }
            className="w-full rounded border border-slate-700 bg-slate-950 py-1 pr-2 pl-7 text-xs text-slate-200 outline-none focus:border-sky-500"
          />
        </div>
        {doc.mode === '3d' ? (
          <div className="flex flex-wrap gap-1">
            {(
              [
                ['all', '全部'],
                ['basic', '基本'],
                ['func', '功能'],
                ['model', '模型'],
                ['device', '设备'],
                ['fx', '特效'],
                ['gis', '地理'],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => setCat3d(k)}
                className={`rounded px-1.5 py-0.5 text-[11px] ${
                  cat3d === k ? 'bg-sky-600 text-white' : 'bg-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        ) : (
          <div className="space-y-2">
            <div className={`grid gap-1 ${isDashboard ? 'grid-cols-2' : 'grid-cols-4'}`}>
              {(
                isDashboard
                  ? ([
                      ['component', '组件'],
                      ['image', '图片'],
                    ] as const)
                  : ([
                      ['component', '组件'],
                      ['panel', '面板'],
                      ['symbol', '图标'],
                      ['image', '图片'],
                    ] as const)
              ).map(([k, label]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => {
                    setTab2d(k)
                    hideTip()
                  }}
                  className={`rounded py-1 text-center text-[11px] font-medium transition ${
                    effectiveTab2d === k ? 'bg-sky-600 text-white' : 'bg-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            {effectiveTab2d === 'component' ? (
              <div className="flex flex-wrap gap-1">
                {visibleCompCats2d.map(({ key, label }) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setComponentCat2d(key)}
                    className={`rounded px-1.5 py-0.5 text-[10px] ${
                      effectiveCompCat2d === key
                        ? 'bg-sky-600 text-white'
                        : 'bg-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {label.replace('组件', '')}
                  </button>
                ))}
              </div>
            ) : null}
          </div>
        )}
      </div>

      <div className="flex-1 space-y-2.5 overflow-y-auto p-2.5" onScroll={hideTip} onMouseLeave={hideTip}>
        {doc.mode === '3d' && custom3dAssets.length > 0 && cat3d === 'all' ? (
          <section>
            <div className="mb-1.5 flex items-center justify-between">
              <h3 className="text-[11px] font-medium text-amber-400">
                自建资源库 ({custom3dAssets.length})
              </h3>
              <button
                type="button"
                onClick={() => setHubOpen(true)}
                className="text-[10px] text-sky-400 hover:underline"
              >
                管理
              </button>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {custom3dAssets.map((asset) => (
                <button
                  key={asset.id}
                  type="button"
                  onClick={() => instantiateResourceAsset(asset)}
                  className="flex items-center gap-1 rounded border border-amber-500/30 bg-amber-950/20 px-1.5 py-1.5 text-left text-[11px] text-amber-100 transition hover:border-amber-400 hover:bg-amber-900/30"
                >
                  <Package className="size-3 shrink-0 text-amber-400" />
                  <span className="truncate">{asset.name}</span>
                </button>
              ))}
            </div>
          </section>
        ) : null}
        {doc.mode === '3d' ? (
          <>
            {doc.mode === '3d' && (cat3d === 'all' || cat3d === 'device') && deviceItems3d.length > 0 ? (
              <section className="rounded-lg border border-slate-800/80 bg-slate-950/40">
                <button
                  type="button"
                  onClick={() => setCollapsedCats((prev) => ({ ...prev, '3d:设备模型': !prev['3d:设备模型'] }))}
                  className="flex w-full items-center justify-between px-2 py-1.5 text-left text-[11px] font-medium text-sky-400 hover:bg-slate-800/40"
                >
                  <span className="flex items-center gap-1">
                    {devicesCollapsed3d ? <ChevronRight className="size-3 text-slate-500" /> : <ChevronDown className="size-3 text-slate-400" />}
                    <span>3D 预制设备模型</span>
                  </span>
                  <span className="text-[10px] text-slate-500">{deviceItems3d.length}</span>
                </button>
                {!devicesCollapsed3d ? (
                  <div className="grid grid-cols-4 gap-1 border-t border-slate-800/70 p-2">
                    {deviceItems3d.map((dev) => (
                      <button
                        key={dev.kind}
                        type="button"
                        title={dev.label}
                        onClick={() => addDevice3D(dev.kind, dev.label)}
                        className="flex flex-col items-center gap-1 rounded border border-transparent px-1 py-1.5 text-center transition hover:border-sky-500/50 hover:bg-slate-800/60"
                      >
                        <Twin3DIcon type="device3d" className="size-10" />
                        <span className="w-full break-words text-center text-[10px] leading-tight text-slate-300">{dev.label}</span>
                      </button>
                    ))}
                  </div>
                ) : null}
              </section>
            ) : null}
            {subGroups3d.map((group) => {
              const groupKey = `3d:${group}`
              const collapsed = Boolean(collapsedCats[groupKey])
              const items = filtered3d.filter((i) => i.sub === group)
              return (
                <section key={group} className="rounded-lg border border-slate-800/80 bg-slate-950/40">
                  <button
                    type="button"
                    onClick={() => setCollapsedCats((prev) => ({ ...prev, [groupKey]: !prev[groupKey] }))}
                    className="flex w-full items-center justify-between px-2 py-1.5 text-left text-[11px] font-medium text-sky-400 hover:bg-slate-800/40"
                  >
                    <span className="flex items-center gap-1">
                      {collapsed ? <ChevronRight className="size-3 text-slate-500" /> : <ChevronDown className="size-3 text-slate-400" />}
                      <span>{group}</span>
                    </span>
                    <span className="text-[10px] text-slate-500">{items.length}</span>
                  </button>
                  {!collapsed ? (
                    <div className="grid grid-cols-4 gap-1 border-t border-slate-800/70 p-2">
                      {items.map((item) => (
                        <button
                          key={`${item.type}-${item.label}-${item.lightKind ?? ''}`}
                          type="button"
                          title={item.label}
                          onClick={() => addPrimitive3D(item.type, item.lightKind)}
                          className="flex flex-col items-center gap-1 rounded border border-transparent px-1 py-1.5 text-center transition hover:border-sky-500/50 hover:bg-slate-800/60"
                        >
                          <Twin3DIcon type={item.type} className="size-10" />
                          <span className="w-full break-words text-center text-[10px] leading-tight text-slate-300">{item.label}</span>
                        </button>
                      ))}
                    </div>
                  ) : null}
                </section>
              )
            })}
          </>
        ) : (
          <>
            {effectiveTab2d === 'component' ? (
              componentSections2d.length > 0 ? (
                componentSections2d.map((section) => {
                  const collapsed = Boolean(collapsedCats[section.key])
                  return (
                    <section key={section.key} className="rounded-lg border border-slate-800/80 bg-slate-950/40">
                      <button
                        type="button"
                        onClick={() =>
                          setCollapsedCats((prev) => ({ ...prev, [section.key]: !prev[section.key] }))
                        }
                        className="flex w-full items-center justify-between px-2 py-1.5 text-left text-[11px] font-medium text-sky-400 hover:bg-slate-800/40"
                      >
                        <span className="flex items-center gap-1">
                          {collapsed ? (
                            <ChevronRight className="size-3 text-slate-500" />
                          ) : (
                            <ChevronDown className="size-3 text-slate-400" />
                          )}
                          <span>{section.label}</span>
                        </span>
                        <span className="text-[10px] text-slate-500">{section.items.length}</span>
                      </button>
                      {!collapsed ? (
                        <div className="grid grid-cols-3 gap-1.5 border-t border-slate-800/70 p-2">
                          {section.items.map((item) => {
                            const isWip = item.verified === false
                            const isDrawing = Boolean(item.interactiveDraw && drawing2DType === item.type)
                            const tipText = isWip ? `${item.label}（待调）` : item.label
                            return (
                              <button
                                key={`${item.category}-${item.type}`}
                                type="button"
                                draggable
                                aria-label={tipText}
                                onDragStart={(e) => {
                                  hideTip()
                                  const payload: AssetDragPayload = { kind: 'node2d', type: item.type }
                                  e.dataTransfer.setData(ASSET_DRAG_MIME, JSON.stringify(payload))
                                  e.dataTransfer.effectAllowed = 'copy'
                                }}
                                onMouseEnter={(e) => showTip(e.currentTarget, tipText)}
                                onMouseLeave={hideTip}
                                onFocus={(e) => showTip(e.currentTarget, tipText)}
                                onBlur={hideTip}
                                onClick={() => {
                                  if (item.interactiveDraw) {
                                    setDrawing2DType(drawing2DType === item.type ? null : item.type)
                                  } else {
                                    if (drawing2DType) setDrawing2DType(null)
                                    addNode2D(item.type)
                                  }
                                }}
                                className={`relative flex aspect-square cursor-grab items-center justify-center rounded-md border bg-slate-950/90 p-1.5 transition hover:border-sky-500 hover:bg-slate-900 active:cursor-grabbing ${
                                  isDrawing
                                    ? 'border-sky-400 bg-sky-950/60 ring-2 ring-sky-400/50'
                                    : isWip
                                      ? 'border-amber-500/40'
                                      : 'border-slate-800'
                                }`}
                              >
                                {isWip ? (
                                  <span className="pointer-events-none absolute top-0.5 right-0.5 rounded bg-amber-500/90 px-1 py-px text-[8px] leading-none font-medium text-slate-950">
                                    待调
                                  </span>
                                ) : null}
                                <ComponentGlyph type={item.type} className="pointer-events-none size-8" />
                              </button>
                            )
                          })}
                        </div>
                      ) : null}
                    </section>
                  )
                })
              ) : (
                <div className="py-6 text-center text-[11px] text-slate-500">暂无数据</div>
              )
            ) : null}

            {effectiveTab2d === 'panel' ? (
              resourcePanelAssets2d.length > 0 ? (
                <div className="grid grid-cols-2 gap-1.5">
                  {resourcePanelAssets2d.map((asset) => (
                    <button
                      key={asset.id}
                      type="button"
                      draggable
                      aria-label={asset.name}
                      onDragStart={(e) => {
                        hideTip()
                        const payload: AssetDragPayload = { kind: 'resource-asset', assetId: asset.id }
                        e.dataTransfer.setData(ASSET_DRAG_MIME, JSON.stringify(payload))
                        e.dataTransfer.effectAllowed = 'copy'
                      }}
                      onMouseEnter={(e) => showTip(e.currentTarget, asset.name)}
                      onMouseLeave={hideTip}
                      onFocus={(e) => showTip(e.currentTarget, asset.name)}
                      onBlur={hideTip}
                      onClick={() => void handleInstantiateResource(asset)}
                      className="flex cursor-grab flex-col gap-1 overflow-hidden rounded border border-slate-800 bg-slate-950/80 p-1 text-left transition hover:border-sky-500 active:cursor-grabbing"
                    >
                      {asset.thumbnailUrl ? (
                        <img
                          src={asset.thumbnailUrl}
                          alt={asset.name}
                          draggable={false}
                          className="pointer-events-none h-14 w-full rounded bg-[#0b1220] object-contain p-0.5"
                        />
                      ) : (
                        <Nodes2DThumbnail
                          nodes={asset.nodes2d}
                          width={asset.width}
                          height={asset.height}
                          backgroundColor={asset.iconCanvas?.backgroundColor ?? '#0b1220'}
                          className="pointer-events-none h-14 w-full rounded"
                        />
                      )}
                      <span className="w-full truncate text-center text-[10px] text-slate-200">{asset.name}</span>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="py-6 text-center text-[11px] text-slate-500">暂无数据</div>
              )
            ) : null}

            {effectiveTab2d === 'symbol' ? (
              resourceSymbolAssets2d.length > 0 ? (
                <div className="grid grid-cols-2 gap-1.5">
                  {resourceSymbolAssets2d.map((asset) => (
                    <button
                      key={asset.id}
                      type="button"
                      draggable
                      aria-label={asset.name}
                      onDragStart={(e) => {
                        hideTip()
                        const payload: AssetDragPayload = { kind: 'resource-asset', assetId: asset.id }
                        e.dataTransfer.setData(ASSET_DRAG_MIME, JSON.stringify(payload))
                        e.dataTransfer.effectAllowed = 'copy'
                      }}
                      onMouseEnter={(e) => showTip(e.currentTarget, asset.name)}
                      onMouseLeave={hideTip}
                      onFocus={(e) => showTip(e.currentTarget, asset.name)}
                      onBlur={hideTip}
                      onClick={() => void handleInstantiateResource(asset)}
                      className="flex cursor-grab flex-col gap-1 overflow-hidden rounded border border-slate-800 bg-slate-950/80 p-1 text-left transition hover:border-sky-500 active:cursor-grabbing"
                    >
                      {asset.thumbnailUrl ? (
                        <img
                          src={asset.thumbnailUrl}
                          alt={asset.name}
                          draggable={false}
                          className="pointer-events-none h-14 w-full rounded bg-[#0b1220] object-contain p-0.5"
                        />
                      ) : (
                        <Nodes2DThumbnail
                          nodes={asset.nodes2d}
                          width={asset.width}
                          height={asset.height}
                          backgroundColor={asset.iconCanvas?.backgroundColor ?? '#0b1220'}
                          className="pointer-events-none h-14 w-full rounded"
                        />
                      )}
                      <span className="w-full truncate text-center text-[10px] text-slate-200">{asset.name}</span>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="py-6 text-center text-[11px] text-slate-500">暂无数据</div>
              )
            ) : null}

            {effectiveTab2d === 'image' ? (
              <>
                <section>
                  <h3 className="mb-1.5 flex items-center gap-1 text-[11px] font-medium text-sky-400">
                    <ImageIcon className="size-3" /> 上传图片
                  </h3>
                  <label className="flex cursor-pointer items-center justify-center gap-1.5 rounded border border-dashed border-slate-700 bg-slate-950 px-2 py-2 text-[11px] text-sky-300 hover:border-sky-500">
                    <Upload className="size-3.5" />
                    {uploadingImage ? '正在写入本地素材…' : '选择 PNG / JPG / SVG 图片'}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0]
                        if (file) void handleUploadImage2D(file)
                        e.target.value = ''
                      }}
                    />
                  </label>
                </section>

                <section className="border-t border-slate-800 pt-2.5">
                  <h3 className="mb-1.5 text-[11px] font-medium text-slate-400">
                    资源库图片 ({resourceImageAssets2d.length})
                  </h3>
                  {resourceImageAssets2d.length === 0 ? (
                    <div className="py-4 text-center text-[11px] text-slate-500">暂无数据</div>
                  ) : (
                    <div className="grid grid-cols-2 gap-1.5">
                      {resourceImageAssets2d.map((asset) => (
                        <button
                          key={asset.id}
                          type="button"
                          draggable
                          aria-label={asset.name}
                          onDragStart={(e) => {
                            hideTip()
                            const payload: AssetDragPayload = asset.thumbnailUrl
                              ? {
                                  kind: 'image',
                                  name: asset.name,
                                  imageUrl: asset.thumbnailUrl,
                                  width: asset.width,
                                  height: asset.height,
                                }
                              : { kind: 'resource-asset', assetId: asset.id }
                            e.dataTransfer.setData(ASSET_DRAG_MIME, JSON.stringify(payload))
                            e.dataTransfer.effectAllowed = 'copy'
                          }}
                          onMouseEnter={(e) => showTip(e.currentTarget, asset.name)}
                          onMouseLeave={hideTip}
                          onFocus={(e) => showTip(e.currentTarget, asset.name)}
                          onBlur={hideTip}
                          onClick={() => {
                            if (asset.thumbnailUrl) {
                              addImage2D(asset.name, asset.thumbnailUrl, undefined, {
                                width: asset.width,
                                height: asset.height,
                              })
                            } else {
                              void handleInstantiateResource(asset)
                            }
                          }}
                          className="flex cursor-grab flex-col gap-1 rounded border border-slate-800 bg-slate-950/70 p-1 text-left transition hover:border-sky-500 active:cursor-grabbing"
                        >
                          {asset.thumbnailUrl ? (
                            <img
                              src={asset.thumbnailUrl}
                              alt={asset.name}
                              draggable={false}
                              className="pointer-events-none h-14 w-full rounded object-contain"
                            />
                          ) : null}
                          <span className="w-full truncate text-center text-[10px] text-slate-300">{asset.name}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </section>

                {imageNodes2d.length > 0 ? (
                  <section className="border-t border-slate-800 pt-2.5">
                    <h3 className="mb-1.5 text-[11px] font-medium text-slate-400">
                      画布图片 ({imageNodes2d.length})
                    </h3>
                    <div className="grid grid-cols-2 gap-1.5">
                      {imageNodes2d.map((node) => (
                        <button
                          key={node.id}
                          type="button"
                          draggable
                          title={node.name}
                          onDragStart={(e) => {
                            if (!node.imageUrl) return
                            const blobKey = node.iconName?.startsWith('idb:') ? node.iconName.slice(4) : undefined
                            const payload: AssetDragPayload = {
                              kind: 'image',
                              name: node.name,
                              imageUrl: node.imageUrl,
                              blobKey,
                              width: node.width,
                              height: node.height,
                            }
                            e.dataTransfer.setData(ASSET_DRAG_MIME, JSON.stringify(payload))
                            e.dataTransfer.effectAllowed = 'copy'
                          }}
                          onClick={() => insertExistingImage(node)}
                          className="flex cursor-grab flex-col gap-1 rounded border border-slate-800 bg-slate-950/70 p-1 text-left transition hover:border-sky-500 active:cursor-grabbing"
                        >
                          <img
                            src={node.imageUrl}
                            alt={node.name}
                            draggable={false}
                            className="pointer-events-none h-14 w-full rounded object-contain"
                          />
                          <span className="w-full truncate text-center text-[10px] text-slate-300">{node.name}</span>
                        </button>
                      ))}
                    </div>
                  </section>
                ) : null}
              </>
            ) : null}
          </>
        )}
      </div>

      {hoverTip && typeof document !== 'undefined'
        ? createPortal(
            <div
              role="tooltip"
              style={{
                left: `${Math.max(12, hoverTip.x)}px`,
                top: `${Math.max(8, hoverTip.y)}px`,
                transform: 'translate(-50%, -100%)',
              }}
              className="pointer-events-none fixed z-[9999] whitespace-nowrap rounded-md border border-slate-700 bg-slate-950/95 px-2 py-1 text-[11px] font-medium text-slate-100 shadow-lg"
            >
              {hoverTip.label}
            </div>,
            document.body,
          )
        : null}
    </aside>
  )
}
