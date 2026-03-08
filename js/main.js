// p5.js 메인 엔트리 파일

let feedbackCanvas;
let grainTex;

function setup() {
    const canvas = createCanvas(windowWidth, windowHeight);
    canvas.style('display', 'block');
    canvas.style('position', 'absolute');
    canvas.style('top', '0');
    canvas.style('left', '0');
    canvas.style('z-index', '0');

    // [Aesthetic Enhancement] HSB 모드 전환
    colorMode(HSB, 360, 100, 100, 1);

    // [Aesthetic Enhancement] Post-processing용 오프스크린 캔버스 세팅
    feedbackCanvas = createGraphics(windowWidth, windowHeight);
    feedbackCanvas.colorMode(HSB, 360, 100, 100, 1);

    // Grain (노이즈) 텍스처 생성: 최초 1회만 생성하여 리소스 절약
    grainTex = createGraphics(windowWidth, windowHeight);
    grainTex.pixelDensity(1);
    grainTex.colorMode(HSB, 360, 100, 100, 1);
    grainTex.loadPixels();
    for (let x = 0; x < grainTex.width; x++) {
        for (let y = 0; y < grainTex.height; y++) {
            const index = (x + y * grainTex.width) * 4;
            // 미세한 흑백 노이즈
            const noiseVal = random(60, 200);
            grainTex.pixels[index] = noiseVal;   // R
            grainTex.pixels[index + 1] = noiseVal; // G
            grainTex.pixels[index + 2] = noiseVal; // B
            grainTex.pixels[index + 3] = 255;      // Alpha (opacity는 나중에 렌더링 시 tint로 조절)
        }
    }
    grainTex.updatePixels();

    // UI 초기화 로직 연동
    if (typeof initUI === 'function') {
        initUI();
    }

    if (typeof APP_STATE !== 'undefined') {
        // HSB 기반의 부팅 화면 바탕색 
        background(0, 0, 5);
        APP_STATE.current = 'LANDING'; // BOOT 완료 후 LANDING 상태로 전환
    }
}

function draw() {
    // 상태별 렌더링 분기
    const currentTheme = APP_STATE.themes[APP_STATE.visual.config.palette];

    switch (APP_STATE.current) {
        case 'LANDING':
        case 'SELECTION':
            // LANDING 혹은 SELECTION 상태 시 부드러운 배경 렌더링 (Stage 1 / 2)
            // 추후 visual.js 에서 drawIdle 상태의 Blob을 그릴 수도 있음
            background(currentTheme.bg);
            if (typeof drawIdleVisuals === 'function') {
                drawIdleVisuals();
            }
            break;

        case 'VISUALIZING':
            // 메인 시각화 상태 (Stage 3)
            if (typeof drawMainVisuals === 'function') {
                drawMainVisuals();
            } else {
                background(currentTheme.bg);
            }
            break;

        case 'ERROR':
            // 에러 발생 시 처리
            background('#200000');
            break;
    }

    // UI 자동 숨김 처리를 위한 호출
    if (typeof checkUIAutoHidden === 'function') {
        checkUIAutoHidden();
    }

    // Debug Mode 데이터 모니터링 업데이트
    if (APP_STATE.visual.config.debug && document.getElementById('debug-text')) {
        const dText = document.getElementById('debug-text');

        let audioInfo = "Audio Data (Loading...)";
        if (typeof audioData !== 'undefined') {
            audioInfo = `
<div class="mb-2"><strong class="text-white">=== AUDIO IN ===</strong></div>
<div>Level:  ${audioData.level.toFixed(1)}</div>
<div>Bass:   ${audioData.bass.toFixed(1)}</div>
<div>Mid:    ${audioData.mid.toFixed(1)}</div>
<div>Treble: ${audioData.treble.toFixed(1)}</div>
            `;
        }

        const configInfo = `
<div class="mt-3 mb-2"><strong class="text-white">=== CONFIG & MODULES ===</strong></div>
<div>State:  ${APP_STATE.current}</div>
<div>Theme:  ${APP_STATE.visual.config.palette}</div>
<div>Sensitivity:  ${APP_STATE.visual.config.sensitivity.toFixed(1)}</div>
<div>Active: [ ${APP_STATE.visual.activeModules.join(', ')} ]</div>
<div>Shake Int.:   ${APP_STATE.visual.shake.intensity.toFixed(2)}</div>
        `;

        const perfInfo = `
<div class="mt-3 mb-2"><strong class="text-white">=== PERF ===</strong></div>
<div>FPS: ${frameRate().toFixed(1)}</div>
        `;

        dText.innerHTML = audioInfo + configInfo + perfInfo;
    }
}

function windowResized() {
    resizeCanvas(windowWidth, windowHeight);

    // 피드백/노이즈 버퍼 해상도 동일 적용
    if (feedbackCanvas) feedbackCanvas.resizeCanvas(windowWidth, windowHeight);

    // 캔버스 리사이즈 시 필요한 중앙점(Center Point) 재계산을 위해 이벤트 발생
    if (typeof onWindowResized === 'function') {
        onWindowResized();
    }
}
