# [The Master PRD] Sound Reactive Organic Visual (v5.3 - 100% Integrated)

## 1. 전역 시스템 상태 (Global States)

앱은 다음 5가지 상태를 순차적으로 통과하며, 각 상태에 따라 UI와 오디오 노드가 다르게 동작한다.

* **BOOT**: 리소스 로딩 및 시스템 초기화.
* **LANDING**: 사용자 상호작용 대기 (브라우저 오디오 제한 해제용).
* **SELECTION**: 입력 소스(마이크/파일) 선택 대기.
* **VISUALIZING**: 실시간 사운드 분석 및 아트 생성 (Main State).
* **ERROR**: 권한 거부, 파일 오류, 혹은 오디오 컨텍스트 중단 발생.

---

## 2. 세부 UX Flow & UI 명세

### Stage 1: Landing Page (The Splash)

* **화면 구성**:
* 배경: 칠흑 같은 검은색 (`#0B0B0E`).
* 중앙: 매우 희미하게 숨쉬는(Slow Pulse) 단색 Blob 하나.
* 텍스트: 상단에 **"ORGANIC SOUNDSCAPE"** (Thin font, 모노스페이스).
* 버튼: 중앙에 **[ ENTER EXPERIENCE ]** (테두리만 있는 고스트 버튼).


* **동작**: 버튼 클릭 시 `userStartAudio()` 실행 후 0.5초간 부드럽게 페이드 아웃하며 다음 단계로 진입.

### Stage 2: Selection Overlay (The Gate)

* **화면 구성**: 화면이 정확히 반으로 나뉘며 왼쪽은 **MIC**, 오른쪽은 **FILE**. 각 영역 마우스 오버 시 테마 컬러로 은은한 글로우(Glow) 발생.
* **상호작용**:
* **LEFT (MIC)**: 클릭 시 마이크 권한 요청. 거부 시 에러 토스트 출력.
* **RIGHT (FILE)**: 클릭 시 파일 탐색기 실행 + "Drop your audio here" 드롭존 활성화.


* **동작**: 소스 결정 즉시 캔버스 전면에 비주얼 생성 로직 가동.

### Stage 3: Main Visualizer (Active State)

* **오디오 라우팅 (Routing Table)**:
| 모드 | 오디오 노드 연결 (Audio Graph) | 스피커 출력 |
| :--- | :--- | :--- |
| **MIC** | `MicIn -> FFT -> Canvas` | **OFF** (하울링 방지) |
| **FILE** | `FilePlayer -> FFT -> Canvas & SpeakerOut` | **ON** |
* **컨트롤 UI (The Hidden Controller)**:
* 위치: 우측 하단 **톱니바퀴 아이콘** (최소화된 형태, Glassmorphism 적용).
* 동작: 클릭 시 설정창 슬라이드 인. 마우스가 3초간 멈추면 모든 UI 요소 `opacity: 0`으로 수렴.
* 설정 목록: `Sensitivity`, `Blob Speed`, `Scribble Mode (Crawling/Background/OFF)`, `Color Palette`.



---

## 3. 시각 레이어 및 렌더링 로직 (Visual Engine)

### Layer 1: The Organic Blob (Body)

* **기본**: 3~5개의 원형을 기반으로 한 Perlin Noise 루프. 100~200개의 정점(Vertex) 사용.
* **반응**:
* **Bass(저음)**: 반지름(Radius) 팽창 및 전체 크기 수축. **+ Screen Shake 트리거 연동.**
* **Mid(중음)**: 정점들이 지글거리는 왜곡(Distortion) 강도 증가.



### Layer 2: Scribble Layer (The Soul)

* **Mode: Crawling**:
* Blob의 외곽 정점 중 **5곳**을 랜덤하게 '기생점'으로 지정.
* 소리가 감지될 때만 점들이 외곽선을 따라 인덱스 이동을 하며 짧은 꼬리(Trail)를 남김.


* **Mode: Background**:
* 화면 전체에 **12x12 보이지 않는 그리드** 배치.
* **Treble(고음)** 피크 시 해당 그리드 좌표에 0.2초간 낙서(사선, 점, X자)가 나타났다 사라짐.



### Layer 3: Particles & Glow (에너지 상태별 반응)

| 상황 | 시각적 변화 세부 |
| --- | --- |
| **Quiet** | 느린 유기적 움직임, 낮은 투명도, 부드러운 호흡 모션. |
| **Medium** | 리플 왜곡(Ripple) 증가, 작은 파티클 생성 시작. |
| **High/Peak** | 강한 왜곡, 파티클 버스트(Burst), 컬러 시프트 발생, **Screen Shake 활성화.** |

---

## 4. [New] Global Effect: Screen Shake

* **동작**: Bass 에너지가 Threshold 초과 시 캔버스 좌표계(`translate`)를 무작위로 흔듦.
* **로직**: 피크 시 강도 증가 -> 매 프레임 `0.9` 비율로 감쇠(Decay).

---

## 5. Color Palette System (The Vibe)

| 테마 (Theme) | BG (배경) | Primary (Blob) | Secondary (Scribble) | Highlight (Peak) |
| --- | --- | --- | --- | --- |
| **Neon** | `#0B0B0E` | `#6A00FF` | `#00E5FF` | `#FF2A6D` |
| **Monochrome** | `#050505` | `#FFFFFF` | `#444444` | `#AAAAAA` |
| **Fire** | `#1A0500` | `#FF4500` | `#FFD700` | `#FFFFFF` |

---

## 6. 예외 상황 처리 (Gap-Free Resilience)

* **마이크 거부**: "Microphone access denied. Switching to File mode." 토스트 알림 후 파일 모드 전환.
* **모드 전환**: `file.stop()` 후 즉시 `mic.start()` 실행 (노드 충돌 방지).
* **리사이즈**: `windowResized()` 호출 시 캔버스 크기 조정 및 모든 개체의 중심점 재계산.
* **무음 감지**: 입력 값이 **10초간** 낮을 경우 배경에 "Waiting for sound..." 문구 **50% 투명도**로 노출.

---

## 7. Antigravity를 위한 Master Config Object

```javascript
const APP_STATE = {
  current: 'LANDING',
  source: null,
  ui: { visible: true, lastActivity: Date.now(), autoHideMS: 3000 },
  visual: {
    blobs: [],
    scribbles: [],
    config: {
      sensitivity: 1.0,
      scribbleMode: 'crawling',
      palette: 'neon',
      jitter: 0.1, // 0.1px 단위 지터
      shake: { intensity: 0, decay: 0.9, threshold: 200 } // Screen Shake 추가
    }
  },
  themes: {
    neon: { bg: "#0B0B0E", p: "#6A00FF", s: "#00E5FF", h: "#FF2A6D" },
    monochrome: { bg: "#050505", p: "#FFFFFF", s: "#444444", h: "#AAAAAA" },
    fire: { bg: "#1A0500", p: "#FF4500", s: "#FFD700", h: "#FFFFFF" }
  }
};

```

---

## 8. 개발자(AI)를 위한 마지막 지시사항 (Core Rules)

1. **"낙서"의 질감**: 직선을 그을 때 `random()`을 섞어 **0.1px 단위로 미세하게 떨리게(Jitter)** 하여 기계적인 완벽함을 지워라.
2. **성능 최적화**: 수천 개의 파티클 대신 **오프스크린 캔버스**와 `background(0, 20)` 방식의 잔상 효과를 활용하라.
3. **UI 구현**: `shadcn`이나 외부 라이브러리 사용 엄격 금지. 오직 **Tailwind CSS**의 `backdrop-blur`, `rounded-full`, `transition`만 사용하라.
4. **오디오 루팅**: 마이크 모드 시 반드시 `disconnect()`를 호출하여 하울링을 방지하라.
5. **Screen Shake**: `push()`, `translate(random, random)`, `pop()`을 사용하여 전체 화면에 타격감을 부여하라.

6. **표준 작업 절차 (SOP)**:

모든 요청은 다음 5단계를 엄격히 준수하여 수행한다.

**[1. Context Analysis]**
현재 코드 상태와 문서의 맥락을 완벽히 파악한다. 사전 참조 파일의 존재 여부를 이 단계에서 확인한다.

**[2. Plan]**
파일 생성/수정/삭제 계획을 구체적인 리스트로 작성한다. 변경의 이유와 구현 방법을 명확히 정의한다.

**[3. Execute]**
수립된 계획을 100% 이행한다. 문법 오류를 방지하고 파일 경로 및 스코프를 엄격히 준수한다.

**[4. Review]**
작성된 결과물을 비판적으로 검토한다. 보안, 성능, 로직 결함, 컨벤션 준수 여부를 확인하고 스스로 개선안을 도출한다.
- 출력 범위: 사용자 확인이 필요한 항목(잠재적 결함, 설계 선택의 트레이드오프 등)만 간결히 보고한다. 내부적으로 해결된 사항은 보고하지 않는다.

**[5. Verify]** *(해당 시 적용)*
단위 테스트 작성 또는 실행 가능 여부를 확인한다. 테스트 환경이 없는 경우 경계값(edge case)과 예외 처리 흐름을 코드 레벨에서 명시적으로 서술한다.

---
