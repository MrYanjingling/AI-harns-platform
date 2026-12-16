export interface VectorIconItem {
  id: string
  label: string
  category: '能源电力' | '暖通水务' | '算力网络' | '安防消防' | '建筑交通' | '传感通用'
  /** 24x24 viewBox SVG path data (原创/几何矢量，100% 开源无版权风险) */
  path: string
}

export const VECTOR_ICON_CATALOG: VectorIconItem[] = [
  // 能源电力 (12)
  { id: 'bolt', label: '高压电源', category: '能源电力', path: 'M13 2L3 14h7l-1 8 10-12h-7l1-8z' },
  { id: 'battery-full', label: '满载电池', category: '能源电力', path: 'M2 7h18v10H2V7zm18 3h2v4h-2v-4zM5 10h3v4H5v-4zm5 0h3v4h-3v-4zm5 0h2v4h-2v-4z' },
  { id: 'solar-panel', label: '光伏板', category: '能源电力', path: 'M3 16l3-10h12l3 10H3zm5-10l-1.5 10M16 6l1.5 10M4.5 11h15M12 16v5M8 21h8' },
  { id: 'wind-turbine', label: '风力发电', category: '能源电力', path: 'M12 12L12 3M12 12L4 17M12 12L20 17M12 12v10M9 22h6' },
  { id: 'plug', label: '供电插座', category: '能源电力', path: 'M9 2v5M15 2v5M6 7h12v5a6 6 0 0 1-12 0V7zm6 11v4' },
  { id: 'meter', label: '电能表', category: '能源电力', path: 'M4 3h16v18H4V3zm3 4h10v4H7V7zm5 10a2 2 0 1 0 0-4 2 2 0 0 0 0 4z' },
  { id: 'substation', label: '变电站', category: '能源电力', path: 'M4 20V8l8-5 8 5v12H4zm8-11l-3 5h3l-1 4 4-6h-3l1-3z' },
  { id: 'ev-charge', label: '新能源桩', category: '能源电力', path: 'M5 3h10v18H5V3zm10 5h3v7a2 2 0 0 0 2-2V9l-2-2M8 7h4v4H8V7z' },
  { id: 'breaker', label: '断路开关', category: '能源电力', path: 'M3 12h5l7-5M16 12h5M8 12a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0zm11 0a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0z' },
  { id: 'inverter', label: '逆变器', category: '能源电力', path: 'M3 4h18v16H3V4zm0 16L21 4M6 9h4M14 15c1-2 2-2 3 0s2 2 3 0' },
  { id: 'grid-tower', label: '输电铁塔', category: '能源电力', path: 'M12 2L7 22M12 2l5 20M5 8h14M6 14h12M8 19h8' },
  { id: 'power-btn', label: '启停电源', category: '能源电力', path: 'M12 2v9M6.2 6.2a8 8 0 1 0 11.6 0' },

  // 暖通水务 (12)
  { id: 'droplet', label: '给水液滴', category: '暖通水务', path: 'M12 2.5C12 2.5 5 10 5 14.5a7 7 0 0 0 14 0C19 10 12 2.5 12 2.5z' },
  { id: 'thermometer', label: '温度监测', category: '暖通水务', path: 'M14 14.76V3.5a2 2 0 0 0-4 0v11.26a4 4 0 1 0 4 0z' },
  { id: 'snowflake', label: '制冷冷机', category: '暖通水务', path: 'M12 2v20M2 12h20M4.9 4.9l14.2 14.2M19.1 4.9L4.9 19.1' },
  { id: 'wind', label: '新风送风', category: '暖通水务', path: 'M3 8h11a3 3 0 1 0-3-3M3 12h15a3 3 0 1 1-3 3M3 16h8a2.5 2.5 0 1 1-2.5 2.5' },
  { id: 'gauge-icon', label: '压力表计', category: '暖通水务', path: 'M12 4a8 8 0 1 0 8 8 8 8 0 0 0-8-8zm0 8l4-3' },
  { id: 'pipe-elbow', label: '管网弯头', category: '暖通水务', path: 'M4 4h6v8a2 2 0 0 0 2 2h8v6h-8a8 8 0 0 1-8-8V4z' },
  { id: 'valve-icon', label: '管网阀门', category: '暖通水务', path: 'M3 8l9 5-9 5V8zm18 0l-9 5 9 5V8zM12 13V5M8 5h8' },
  { id: 'water-wave', label: '液位波动', category: '暖通水务', path: 'M2 12c2-2 4-2 6 0s4 2 6 0 4-2 6 0M2 17c2-2 4-2 6 0s4 2 6 0 4-2 6 0' },
  { id: 'boiler', label: '供热锅炉', category: '暖通水务', path: 'M5 4h14v16H5V4zm7 5c-2 2-2 4 0 6 2-2 2-4 0-6z' },
  { id: 'filter', label: '水处理过滤', category: '暖通水务', path: 'M3 4h18l-7 8v7l-4 2v-9L3 4z' },
  { id: 'humidity', label: '湿度探头', category: '暖通水务', path: 'M12 3s-6 6.5-6 11a6 6 0 0 0 12 0c0-4.5-6-11-6-11zm-2 12l4-4' },
  { id: 'fan-blade', label: '排风叶轮', category: '暖通水务', path: 'M12 12a9 9 0 1 0 0.01 0M12 5a3 3 0 0 1 3 3H9a3 3 0 0 1 3-3zm0 14a3 3 0 0 1-3-3h6a3 3 0 0 1-3 3z' },

  // 算力网络 (10)
  { id: 'server', label: '服务器节点', category: '算力网络', path: 'M3 4h18v6H3V4zm0 10h18v6H3v-6zm3-7h2M6 17h2' },
  { id: 'cpu', label: '算力芯片', category: '算力网络', path: 'M6 6h12v12H6V6zm3-4v4m6-4v4M9 18v4m6-4v4M2 9h4m-4 6h4m12-6h4m-4 6h4' },
  { id: 'database', label: '数据存储', category: '算力网络', path: 'M4 6c0-1.7 3.6-3 8-3s8 1.3 8 3-3.6 3-8 3-8-1.3-8-3zm0 6c0 1.7 3.6 3 8 3s8-1.3 8-3M4 6v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6' },
  { id: 'wifi', label: '无线网关', category: '算力网络', path: 'M2 9a14 14 0 0 1 20 0M5.5 13a9 9 0 0 1 13 0M9 17a4 4 0 0 1 6 0M12 20h.01' },
  { id: 'router', label: '核心交换机', category: '算力网络', path: 'M3 13h18v7H3v-7zm4 3.5h2m4 0h2M7 13V6m10 7V6' },
  { id: 'cloud-net', label: '云端平台', category: '算力网络', path: 'M6.5 19H18a4 4 0 0 0 .5-7.97A6 6 0 0 0 7 9a4.5 4.5 0 0 0-.5 10z' },
  { id: 'antenna', label: '5G 基站', category: '算力网络', path: 'M12 22V8M8 22l4-8 4 8M6 6a8.5 8.5 0 0 1 12 0M9 9a4.2 4.2 0 0 1 6 0' },
  { id: 'monitor', label: '运维终端', category: '算力网络', path: 'M2 4h20v13H2V4zm6 17h8m-4-4v4' },
  { id: 'hard-drive', label: '磁盘阵列', category: '算力网络', path: 'M3 13l2-8h14l2 8v6H3v-6zm0 0h18M7 16h2' },
  { id: 'link-node', label: '光纤链路', category: '算力网络', path: 'M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71' },

  // 安防消防 (10)
  { id: 'cctv', label: '枪机监控', category: '安防消防', path: 'M3 7h12v8H3V7zm12 2l6-2v8l-6-2M7 15v5h5' },
  { id: 'shield', label: '安全防护', category: '安防消防', path: 'M12 2l8 4v6c0 5-3.5 9-8 10-4.5-1-8-5-8-10V6l8-4z' },
  { id: 'bell-alarm', label: '声光告警', category: '安防消防', path: 'M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9zm-7.7 13a2 2 0 0 0 3.4 0' },
  { id: 'flame-fire', label: '火情探测', category: '安防消防', path: 'M12 2c2 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-6 4-8 0 2 1 3 2 3-1-2 0-4 0-6z' },
  { id: 'lock-door', label: '门禁控制', category: '安防消防', path: 'M5 11h14v10H5V11zm3 0V7a4 4 0 0 1 8 0v4' },
  { id: 'key-card', label: '刷卡闸机', category: '安防消防', path: 'M3 5h18v14H3V5zm0 5h18M7 15h4' },
  { id: 'smoke-det', label: '烟感探头', category: '安防消防', path: 'M4 6h16v4H4V6zm2 4l2 4h8l2-4M9 17c0 1.5 1 2 1 3m4-3c0 1.5 1 2 1 3' },
  { id: 'alert-tri', label: '故障预警', category: '安防消防', path: 'M12 3L2 20h20L12 3zm0 6v5m0 3h.01' },
  { id: 'fence', label: '电子围栏', category: '安防消防', path: 'M4 4v16M12 4v16M20 4v16M4 8h16M4 16h16' },
  { id: 'eye-scan', label: '周界识别', category: '安防消防', path: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7zm10 3a3 3 0 1 0 0-6 3 3 0 0 0 0 6z' },

  // 建筑交通 (10)
  { id: 'building', label: '园区大楼', category: '建筑交通', path: 'M4 21V3h10v18M14 9h6v12M8 7h2m-2 4h2m-2 4h2m6-2h2m-2 4h2' },
  { id: 'factory', label: '智能厂房', category: '建筑交通', path: 'M3 21V9l6 4V9l6 4V5h6v16H3z' },
  { id: 'warehouse', label: '物流仓储', category: '建筑交通', path: 'M3 10l9-6 9 6v11H3V10zm4 4h10v7H7v-7z' },
  { id: 'elevator', label: '智慧电梯', category: '建筑交通', path: 'M4 3h16v18H4V3zm8 0v18M7 10l2-2 2 2m-4 4l2 2 2-2' },
  { id: 'parking', label: '停车车位', category: '建筑交通', path: 'M4 3h16v18H4V3zm5 14V7h4a3 3 0 0 1 0 6H9' },
  { id: 'car-agv', label: '车辆/AGV', category: '建筑交通', path: 'M3 13l2-5h14l2 5v5H3v-5zm3 5a2 2 0 1 0 4 0m6 0a2 2 0 1 0 4 0' },
  { id: 'truck', label: '物流货车', category: '建筑交通', path: 'M2 6h12v10H2V6zm12 4h4l3 3v3h-7v-6zm-9 8a2 2 0 1 0 4 0m8 0a2 2 0 1 0 4 0' },
  { id: 'lamp-post', label: '智慧路灯', category: '建筑交通', path: 'M10 21V5a2 2 0 0 1 2-2h5v3h-5M7 21h6' },
  { id: 'tree-park', label: '园区绿化', category: '建筑交通', path: 'M12 3l-6 8h4l-5 6h14l-5-6h4l-6-8zm0 14v5' },
  { id: 'map-pin', label: '地理定位', category: '建筑交通', path: 'M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7zm0 9.5a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5z' },

  // 传感通用 (10)
  { id: 'radar', label: '雷达扫描', category: '传感通用', path: 'M12 2a10 10 0 1 0 10 10M12 6a6 6 0 1 0 6 6M12 12l7-7' },
  { id: 'chip-iot', label: 'IoT 采集器', category: '传感通用', path: 'M5 5h14v14H5V5zm4 4h6v6H9V9z' },
  { id: 'activity', label: '运行脉冲', category: '传感通用', path: 'M2 12h4l3-7 6 14 3-7h4' },
  { id: 'clock', label: '定时任务', category: '传感通用', path: 'M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2zm0 5v5l4 2' },
  { id: 'settings', label: '机械齿轮', category: '传感通用', path: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zm0-6v3m0 14v3M2 12h3m14 0h3M4.9 4.9l2.1 2.1m10 10l2.1 2.1M19.1 4.9L17 7M7 17l-2.1 2.1' },
  { id: 'users', label: '人员定位', category: '传感通用', path: 'M12 12a4 4 0 1 0-4-4 4 4 0 0 0 4 4zm-7 9a7 7 0 0 1 14 0' },
  { id: 'robot', label: '巡检机器人', category: '传感通用', path: 'M5 8h14v11H5V8zm7-5v5M9 13h.01M15 13h.01M9 16h6' },
  { id: 'bar-up', label: '能效指标', category: '传感通用', path: 'M4 20h16M6 16v-4m4 4V8m4 8v-6m4 6V5' },
  { id: 'check-ok', label: '运行正常', category: '传感通用', path: 'M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2zm-4 10l3 3 5-6' },
  { id: 'compass', label: '空间罗盘', category: '传感通用', path: 'M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2zm3 7l-2 6-6 2 2-6 6-2z' },
]
