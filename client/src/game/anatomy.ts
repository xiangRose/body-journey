import type { ZoneId } from './types'

/** 五区划分说明：以「器官/组织地标 + 生理系统科普」双层结构组织 */
export interface ZoneScienceMeta {
  zoneId: ZoneId
  /** 游戏内名称 */
  gameName: string
  /** 划分方式 */
  category: 'organ' | 'system' | 'organ_system_bridge'
  /** 对应的真实解剖结构 */
  realStructure: string
  /** 所属生理系统 */
  bodySystem: string
  /** 一句话说明为何这样划分 */
  rationale: string
}

export const ZONE_SCIENCE: Record<ZoneId, ZoneScienceMeta> = {
  hub: {
    zoneId: 'hub',
    gameName: '骨髓广场',
    category: 'organ',
    realStructure: '骨髓（bone marrow）',
    bodySystem: '造血系统 · 免疫发生',
    rationale:
      '骨髓是造血干细胞所在地，各类免疫细胞（T/B/NK/巨噬细胞等）起源于此，作为全身「细胞城市」的枢纽符合解剖事实。'
  },
  immune: {
    zoneId: 'immune',
    gameName: '免疫中枢',
    category: 'system',
    realStructure: '免疫器官网络：胸腺、淋巴结、脾脏、淋巴管',
    bodySystem: '免疫系统（immunological system）',
    rationale:
      '并非单一器官，而是把发挥免疫监视、应答、记忆的关键器官集中呈现，对应适应性免疫与先天免疫的协同。'
  },
  vessel: {
    zoneId: 'vessel',
    gameName: '血管高速',
    category: 'organ_system_bridge',
    realStructure: '心血管系统：动脉、静脉、毛细血管',
    bodySystem: '循环系统 · 全身炎症与转移通道',
    rationale:
      '以血管为地标，讲解全身炎症、代谢物运输与肿瘤转移相关机制，连接循环与肿瘤防控。'
  },
  gut: {
    zoneId: 'gut',
    gameName: '肠道花园',
    category: 'organ',
    realStructure: '小肠与结肠，及肠道菌群定殖的肠黏膜',
    bodySystem: '消化系统 · 黏膜免疫',
    rationale:
      '肠道是人体最大的黏膜免疫器官之一，菌群与饮食直接影响结直肠癌等风险。'
  },
  lung: {
    zoneId: 'lung',
    gameName: '肺部哨塔',
    category: 'organ',
    realStructure: '肺（支气管、肺泡、纤毛上皮）',
    bodySystem: '呼吸系统',
    rationale:
      '肺是气体交换器官，吸烟与空气污染主要损害支气管与肺泡，肺癌防控与此直接相关。'
  },
  clock: {
    zoneId: 'clock',
    gameName: '作息灯塔',
    category: 'system',
    realStructure: '视交叉上核等生物钟中枢，及全身节律网络',
    bodySystem: '神经内分泌系统 · 昼夜节律',
    rationale:
      '不是解剖器官，而是「节律系统」的隐喻，讲解睡眠、褪黑素与 DNA 修复节律对癌症风险的影响。'
  }
}
