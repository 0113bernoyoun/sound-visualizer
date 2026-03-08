// const APP_STATE = {
//   current: 'BOOT', // BOOT, LANDING, SELECTION, VISUALIZING, ERROR
//   source: null,    // 'MIC' 또는 'FILE'
//   ui: {
//     visible: true,
//     lastActivity: Date.now(),
//     autoHideMS: 3000
//   },
//   visual: {
//     blobs: [],
//     scribbles: [],
//     config: {
//       sensitivity: 1.0,
//       scribbleMode: 'crawling', // 'crawling', 'background', 'off'
//       palette: 'neon',
//       jitter: 0.1, // 0.1px 단위 지터
//       shake: {
//         intensity: 0,
//         decay: 0.9,
//         threshold: 200 // Screen Shake 발동 임계값 (Bass 에너지 기준)
//       }
//     }
//   },
//   themes: {
//     neon: { bg: "#0B0B0E", p: "#6A00FF", s: "#00E5FF", h: "#FF2A6D" },
//     monochrome: { bg: "#050505", p: "#FFFFFF", s: "#444444", h: "#AAAAAA" },
//     fire: { bg: "#1A0500", p: "#FF4500", s: "#FFD700", h: "#FFFFFF" }
//   }
// };


const APP_STATE = {
  current: 'BOOT', // BOOT, LANDING, SELECTION, VISUALIZING, ERROR
  source: null,    // 'MIC' 또는 'FILE'
  ui: {
    visible: true,
    lastActivity: Date.now(),
    autoHideMS: 3000
  },
  visual: {
    activeModules: ['BLOB', 'FLOW_FIELD'], // 실시간 믹싱 리스트
    globalBlendMode: 'ADD',               // 색상 중첩 방식
    modules: {
      BLOB: { enabled: true, count: 3, complexity: 120 },
      FLOW_FIELD: { enabled: true, density: 800, speed: 1.5, scale: 0.005 },
      METABALLS: { enabled: false, count: 6, threshold: 40 },
      MESH: { enabled: false, resolution: 60, amplitude: 50 },
      SYMMETRY: { enabled: false, axes: 6 }
    },
    colorSystem: {
      mode: 'SPECTRUM',           // ['SPECTRUM', 'CUSTOM']
      colorShiftSpeed: 0.05,      // 시간에 따른 베이스 색상 회전 속도
      saturation: 90,             // 전체 채도 고정
      brightness: 100,            // 전체 밝기 고정
      customColors: {             // CUSTOM 모드 시 사용될 정적 HEX 컬러
        blob: '#6A00FF',
        flowField: '#00E5FF',
        metaballs: '#FF2A6D',
        mesh: '#FFFFFF',
        bg: '#00000A'
      }
    },
    effects: {
      feedbackLoop: {
        enabled: true,
        decay: 0.92,              // 잔상 지속 속도 
        scale: 1.005              // 잔상의 미세 확대 (확산 효과)
      },
      grain: { enabled: true, opacity: 0.06 }  // 아날로그 질감
    },
    config: {
      debug: false,
      sensitivity: 1.2,
      scribbleMode: 'background', // 'crawling', 'background', 'off'
      palette: 'neon', // 초기 테마 neon으로 롤백 (Add 블렌딩에 적합)
      jitter: 0.9,
    },
    shake: {
      intensity: 0,
      decay: 0.85,
      threshold: 180
    }
  },
  themes: {
    neon: { bg: "#0B0B0E", p: "#6A00FF", s: "#00E5FF", h: "#FF2A6D" },
    monochrome: { bg: "#050505", p: "#FFFFFF", s: "#444444", h: "#AAAAAA" },
    fire: { bg: "#1A0500", p: "#FF4500", s: "#FFD700", h: "#FFFFFF" }
  }
};
