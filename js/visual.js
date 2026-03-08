// 시각화 엔진 모듈 (Visual Engine)
// 클래스(모듈) 기반의 렌더링 스택 구조

// 공용 상태
let zoff = 0;

// 모듈 1: THE ORGANIC BLOB (기존 기능)
class BlobModule {
    constructor() {
        this.scribbles = []; // 꼬리 달린 기생 낙서 배열
        this.bgScribbles = []; // 배경 떨림 낙서 배열
    }

    render(drawContext, audioData, baseHue) {
        const { bass, mid, treble, level } = audioData;
        const config = APP_STATE.visual.config;
        const sens = config.sensitivity;
        const jitter = config.jitter;

        let mainHue, s, b;
        if (APP_STATE.visual.colorSystem.mode === 'CUSTOM') {
            const c = color(APP_STATE.visual.colorSystem.customColors.blob);
            mainHue = hue(c);
            s = saturation(c);
            b = brightness(c);
        } else {
            mainHue = (baseHue + map(bass * sens, 0, 255, 0, 60)) % 360;
            s = APP_STATE.visual.colorSystem.saturation;
            b = APP_STATE.visual.colorSystem.brightness;
        }

        // Blob 모양 렌더링
        const blobVertices = [];
        const numVertices = 120;
        const baseRadius = min(width, height) * 0.22;

        const bassExpand = map(bass * sens, 0, 255, 0, baseRadius * 0.7);
        const distIntensity = map(mid * sens, 0, 255, 10, 120);

        drawContext.fill(mainHue, s, b, 1);
        drawContext.noStroke();
        drawContext.beginShape();
        for (let i = 0; i < numVertices; i++) {
            const angle = map(i, 0, numVertices, 0, TWO_PI);
            const xoff = map(cos(angle), -1, 1, 0, 1.5);
            const yoff = map(sin(angle), -1, 1, 0, 1.5);
            const n = noise(xoff, yoff, zoff);

            const distortion = map(n, 0, 1, -distIntensity, distIntensity);
            const r = baseRadius + bassExpand + distortion;

            const x = r * cos(angle);
            const y = r * sin(angle);

            drawContext.vertex(x, y);
            blobVertices.push({ x, y });
        }
        drawContext.endShape(CLOSE);

        zoff += 0.01 + map(level * sens, 0, 255, 0, 0.08);

        // Scribbles 모드 처리
        if (config.scribbleMode === 'crawling') {
            if (this.scribbles.length === 0) {
                for (let i = 0; i < 5; i++) {
                    this.scribbles.push({ idx: floor(random(numVertices)), history: [] });
                }
            }
            const scribbleHue = (mainHue + 180) % 360; // 보색
            drawContext.stroke(scribbleHue, s, b, 0.8);
            drawContext.strokeWeight(3);
            drawContext.noFill();

            this.scribbles.forEach(sc => {
                const speed = floor(map(treble * sens, 0, 255, 0, 4));
                if (speed > 0) {
                    sc.idx = (sc.idx + speed) % numVertices;
                    const pt = blobVertices[sc.idx];
                    const jx = pt.x + random(-jitter, jitter) * 15;
                    const jy = pt.y + random(-jitter, jitter) * 15;
                    sc.history.push({ x: jx, y: jy });
                    if (sc.history.length > 8) sc.history.shift();
                } else {
                    if (sc.history.length > 0) sc.history.shift();
                }

                if (sc.history.length > 1) {
                    drawContext.beginShape();
                    sc.history.forEach(p => drawContext.vertex(p.x, p.y));
                    drawContext.endShape();
                }
            });
        } else if (config.scribbleMode === 'background') {
            this.scribbles = [];
            if (treble * sens > 160 && random() > 0.6) {
                const gridW = width / 12;
                const gridH = height / 12;
                const rx = floor(random(12)) * gridW - width / 2 + gridW / 2;
                const ry = floor(random(12)) * gridH - height / 2 + gridH / 2;
                this.bgScribbles.push({ x: rx, y: ry, type: floor(random(3)), life: 12, hueOffset: random(0, 120) });
            }

            for (let i = this.bgScribbles.length - 1; i >= 0; i--) {
                const sc = this.bgScribbles[i];
                const scHue = APP_STATE.visual.colorSystem.mode === 'CUSTOM' ? mainHue : (baseHue + sc.hueOffset) % 360;
                drawContext.stroke(scHue, s, b, map(sc.life, 0, 12, 0, 1));
                drawContext.strokeWeight(2);
                drawContext.noFill();

                const jx = () => random(-jitter, jitter) * 5;
                const jy = () => random(-jitter, jitter) * 5;

                drawContext.push();
                drawContext.translate(sc.x, sc.y);
                if (sc.type === 0) { drawContext.line(-15 + jx(), -15 + jy(), 15 + jx(), 15 + jy()); }
                else if (sc.type === 1) { drawContext.line(-10 + jx(), -10 + jy(), 10 + jx(), 10 + jy()); drawContext.line(-10 + jx(), 10 + jy(), 10 + jx(), -10 + jy()); }
                else { drawContext.circle(jx(), jy(), 4); drawContext.circle(12 + jx(), 12 + jy(), 2); }
                drawContext.pop();

                sc.life--;
                if (sc.life <= 0) this.bgScribbles.splice(i, 1);
            }
        }
    }
}

// 모듈 2: FLOW FIELD (Digital Wind)
class FlowFieldModule {
    constructor() {
        this.particles = [];
        this.density = APP_STATE.visual.modules.FLOW_FIELD.density;
    }

    render(drawContext, audioData, baseHue) {
        const { bass, treble } = audioData;
        const config = APP_STATE.visual.config;
        const sens = config.sensitivity;
        const spd = APP_STATE.visual.modules.FLOW_FIELD.speed;
        const scl = APP_STATE.visual.modules.FLOW_FIELD.scale;

        let s, b, customHue;
        const isCustom = APP_STATE.visual.colorSystem.mode === 'CUSTOM';
        if (isCustom) {
            const c = color(APP_STATE.visual.colorSystem.customColors.flowField);
            customHue = hue(c);
            s = saturation(c);
            b = brightness(c);
        } else {
            s = APP_STATE.visual.colorSystem.saturation;
            b = APP_STATE.visual.colorSystem.brightness;
        }

        // 파티클 보충
        while (this.particles.length < this.density) {
            this.particles.push({
                pos: createVector(random(-width / 2, width / 2), random(-height / 2, height / 2)),
                vel: createVector(0, 0),
                alpha: random(0.2, 0.8), // HSB alpha is 0~1
                hueOffset: random(-30, 30)
            });
        }

        drawContext.strokeWeight(1.5);
        drawContext.noFill();

        const globalSpeed = map(bass * sens, 0, 255, spd, spd * 5);
        const zOffTime = frameCount * 0.005;

        for (let i = 0; i < this.particles.length; i++) {
            const p = this.particles[i];
            const angle = noise(p.pos.x * scl, p.pos.y * scl, zOffTime) * TWO_PI * 4;
            p.vel.set(cos(angle), sin(angle));
            p.vel.mult(globalSpeed);
            p.pos.add(p.vel);

            // 빛나는 효과(잔상 Alpha)
            const ptHue = isCustom ? customHue : (baseHue + p.hueOffset + map(treble * sens, 0, 255, 0, 90)) % 360;
            const trebleAlphaBoost = map(treble * sens, 0, 255, 0, 0.5);
            drawContext.stroke(ptHue, s, b, p.alpha + trebleAlphaBoost);

            // Jitter 적용
            const jx = random(-config.jitter, config.jitter) * 2;
            const jy = random(-config.jitter, config.jitter) * 2;
            drawContext.point(p.pos.x + jx, p.pos.y + jy);

            // 화면 밖으로 나가면 리셋
            if (p.pos.x < -width / 2 || p.pos.x > width / 2 || p.pos.y < -height / 2 || p.pos.y > height / 2) {
                p.pos.set(random(-width / 2, width / 2), random(-height / 2, height / 2));
            }
        }
    }
}

// 모듈 3: METABALLS (Organic Fusion)
class MetaballsModule {
    constructor() {
        this.balls = [];
        this.pg = null; // 오프스크린 렌더러
    }

    render(drawContext, audioData, baseHue) {
        if (!this.pg) {
            // [최적화] 해상도를 극단적으로 낮춰 성능 확보 (가로세로 60픽셀)
            this.pg = createGraphics(60, 60);
            this.pg.pixelDensity(1);
            this.pg.colorMode(HSB, 360, 100, 100, 1);
        }

        const { bass, level } = audioData;
        const config = APP_STATE.visual.config;
        const sens = config.sensitivity;

        const count = APP_STATE.visual.modules.METABALLS.count;
        if (this.balls.length < count) {
            for (let i = 0; i < count; i++) {
                this.balls.push({
                    pos: createVector(random(this.pg.width), random(this.pg.height)),
                    vel: p5.Vector.random2D().mult(random(0.5, 2)),
                    r: random(10, 20)
                });
            }
        }

        const speedMult = map(bass * sens, 0, 255, 1, 3);
        let mbHue, s, b;

        if (APP_STATE.visual.colorSystem.mode === 'CUSTOM') {
            const hexColor = APP_STATE.visual.colorSystem.customColors.metaballs;
            const cInfo = color(hexColor);
            mbHue = hue(cInfo);
            s = saturation(cInfo);
            b = brightness(cInfo);
        } else {
            s = APP_STATE.visual.colorSystem.saturation;
            b = APP_STATE.visual.colorSystem.brightness;
            mbHue = (baseHue + 120) % 360;
        }

        // 메타볼은 HSB에서 픽셀 연산을 해야 함 (내부 배열 포맷은 RGBA로 동일하므로 Color 객체 거침)
        const c = color(mbHue, s, b, 1);
        const rC = red(c);
        const gC = green(c);
        const bC = blue(c);

        this.pg.loadPixels();
        for (let x = 0; x < this.pg.width; x++) {
            for (let y = 0; y < this.pg.height; y++) {
                let sum = 0;
                for (let bl of this.balls) {
                    let d = dist(x, y, bl.pos.x, bl.pos.y);
                    sum += (bl.r * 150) / d; // 150 확대 계수
                }
                const index = (x + y * this.pg.width) * 4;

                // 역치(threshold) 기반 렌더링
                const t = APP_STATE.visual.modules.METABALLS.threshold;
                if (sum > t) {
                    this.pg.pixels[index] = rC;
                    this.pg.pixels[index + 1] = gC;
                    this.pg.pixels[index + 2] = bC;
                    this.pg.pixels[index + 3] = map(sum, t, t + 50, 0, 255); // Alpha는 기본 pixel 단위인 0~255로 세팅
                } else {
                    this.pg.pixels[index + 3] = 0; // 투명
                }
            }
        }
        this.pg.updatePixels();

        // 공 위치 업데이트
        for (let bl of this.balls) {
            bl.pos.add(p5.Vector.mult(bl.vel, speedMult));
            if (bl.pos.x < 0 || bl.pos.x > this.pg.width) bl.vel.x *= -1;
            if (bl.pos.y < 0 || bl.pos.y > this.pg.height) bl.vel.y *= -1;
            // r 바운싱
            bl.r = 15 + sin(frameCount * 0.05 + bl.pos.x) * 5 + map(level * sens, 0, 255, 0, 5);
        }

        drawContext.push();
        drawContext.imageMode(CENTER);
        // 저해상도 픽셀맵을 화면 크기로 뻥튀기
        drawContext.image(this.pg, 0, 0, width, height);
        drawContext.pop();
    }
}

// 모듈 4: MESH (Topology Grid)
class MeshModule {
    constructor() { }

    render(drawContext, audioData, baseHue) {
        const { bass, treble } = audioData;
        const config = APP_STATE.visual.config;
        const sens = config.sensitivity;
        const res = APP_STATE.visual.modules.MESH.resolution;

        let s, b, meshHue;
        if (APP_STATE.visual.colorSystem.mode === 'CUSTOM') {
            const hexColor = APP_STATE.visual.colorSystem.customColors.mesh;
            const cInfo = color(hexColor);
            meshHue = hue(cInfo);
            s = saturation(cInfo);
            b = brightness(cInfo);
        } else {
            s = APP_STATE.visual.colorSystem.saturation;
            b = APP_STATE.visual.colorSystem.brightness;
            meshHue = (baseHue + 240) % 360;
        }

        const cols = floor(width / res);
        const rows = floor(height / res);

        drawContext.stroke(meshHue, s, b, 0.3); // 투명도 부여
        drawContext.strokeWeight(1);
        drawContext.noFill();

        const moveY = frameCount * 3 + map(bass * sens, 0, 255, 0, 20); // 전진하는 느낌

        drawContext.push();
        drawContext.translate(-width / 2, -height / 2); // 좌상단 기준으로 시작

        let yoff = moveY * 0.01;
        for (let y = 0; y < rows - 1; y++) {
            drawContext.beginShape(TRIANGLE_STRIP);
            let xoff = 0;
            for (let x = 0; x < cols; x++) {
                // 노이즈를 이용한 Z축(=시각적 Y축) 왜곡
                const h1 = map(noise(xoff, yoff), 0, 1, -50, 50) * map(bass * sens, 0, 255, 0.5, 2.5);
                const h2 = map(noise(xoff, yoff + 0.1), 0, 1, -50, 50) * map(bass * sens, 0, 255, 0.5, 2.5);

                const jx = random(-config.jitter, config.jitter) * map(treble * sens, 0, 255, 0, 3);
                const jy = random(-config.jitter, config.jitter) * map(treble * sens, 0, 255, 0, 3);

                drawContext.vertex(x * res + jx, y * res + h1 + jy);
                drawContext.vertex(x * res + jx, (y + 1) * res + h2 + jy);
                xoff += 0.1;
            }
            drawContext.endShape();
            yoff += 0.1;
        }
        drawContext.pop();
    }
}

// 모듈 5: SYMMETRY (Kaleidoscope) - 렌더 스택의 Post-Processing 역할처럼 사용
class SymmetryModule {
    constructor() { }

    // Symmetry는 특수하게 캔버스 캡처/회전 등을 수행해야 하므로 
    // js/main.js 의 render stack 루프 밖에서 호출되어 전체 화면을 복사하거나 
    // 혹은 draw 루프 내의 matrix 회전을 도와줍니다. 
    // 이 코드에서는 main.js에서 직접 복사 루프를 도는 것이 성능상 유리하기 때문에 
    // 본 클래스는 설정값 관리용으로 둡니다.
}

// 공통 인스턴스풀 익스포트 연동
const visualModules = {
    BLOB: new BlobModule(),
    FLOW_FIELD: new FlowFieldModule(),
    METABALLS: new MetaballsModule(),
    MESH: new MeshModule(),
    SYMMETRY: new SymmetryModule()
};

window.visualModules = visualModules;

// 대기 상태 렌더링 (Stage 1 & 2)
function drawIdleVisuals() {
    const theme = APP_STATE.themes[APP_STATE.visual.config.palette];
    const c = color(theme.p);
    const pulse = sin(frameCount * 0.02) * 20;

    push();
    translate(width / 2, height / 2);
    noStroke();

    // 글로벌 HSB 모드 전환(Alpha 0~1)에 따른 호환성 조치
    const alphaVal = map(15 + pulse / 4, 0, 255, 0, 1);
    c.setAlpha(alphaVal);
    fill(c);

    circle(0, 0, min(width, height) * 0.35 + pulse);
    pop();
}

// 메인 시각화 상태 렌더링 통합 파이프라인 (Stage 3)
function drawMainVisuals() {
    const config = APP_STATE.visual.config;
    const effects = APP_STATE.visual.effects;
    const { bass, mid, treble, level } = audioData;
    const sens = config.sensitivity;

    updateAudioData(); // 매 렌더링 사이클마다 데이터 갱신

    // [Aesthetic Enhancement] 동적 HSB 배경색 (테마 상관 X)
    let baseHue = (frameCount * APP_STATE.visual.colorSystem.colorShiftSpeed * 10) % 360;
    const s = APP_STATE.visual.colorSystem.saturation;
    const b = APP_STATE.visual.colorSystem.brightness;

    // 1. 메인 캔버스 렌더링 대신, 오프스크린(feedbackCanvas)을 처리합니다.
    if (effects.feedbackLoop.enabled) {
        // feedbackCanvas에 그려진 이전 프레임을 미세 확대(scale)하여 잔상(Trails) 연출
        push();
        feedbackCanvas.push();
        feedbackCanvas.imageMode(CENTER);
        feedbackCanvas.translate(feedbackCanvas.width / 2, feedbackCanvas.height / 2);

        // 잔상 확대율 (Bass에 따라 요동치게 변형)
        const dScale = effects.feedbackLoop.scale + map(bass * sens, 0, 255, 0, 0.03);
        feedbackCanvas.scale(dScale);

        // 잔지속(Decay)을 위한 Tint 적용 (알파값 조절 대신 HSB 모드이므로 alpha를 0~1로)
        feedbackCanvas.tint(360, 0, 100, effects.feedbackLoop.decay);

        // 기존 프레임 재투사
        feedbackCanvas.image(feedbackCanvas, 0, 0);
        feedbackCanvas.pop();
        pop();

        // 덮어쓰지 않고 ADD로 얹기 위해 잔상 바탕을 반투명 검정으로 지움 (HSB)
        if (APP_STATE.visual.colorSystem.mode === 'CUSTOM') {
            const bgC = color(APP_STATE.visual.colorSystem.customColors.bg);
            feedbackCanvas.background(hue(bgC), saturation(bgC), brightness(bgC), 1 - effects.feedbackLoop.decay);
        } else {
            feedbackCanvas.background(0, 0, 0, 1 - effects.feedbackLoop.decay);
        }
    } else {
        if (APP_STATE.visual.colorSystem.mode === 'CUSTOM') {
            const bgC = color(APP_STATE.visual.colorSystem.customColors.bg);
            feedbackCanvas.background(hue(bgC), saturation(bgC), brightness(bgC), 0.8);
        } else {
            feedbackCanvas.background(0, 0, 0, 0.8);
        }
    }

    // 2. Global Screen Shake (피드백 캔버스 렌더링에 영향)
    const shake = APP_STATE.visual.shake;
    if (bass * sens > shake.threshold) {
        shake.intensity = map(bass * sens, shake.threshold, 255, 5, 25);
    }

    feedbackCanvas.push(); // Shape 렌더 변형 시작

    if (shake.intensity > 0.5) {
        feedbackCanvas.translate(
            random(-shake.intensity, shake.intensity),
            random(-shake.intensity, shake.intensity)
        );
        shake.intensity *= shake.decay;
    }

    // 3. 중앙 집중 좌표계 및 스케일링
    feedbackCanvas.translate(feedbackCanvas.width / 2, feedbackCanvas.height / 2);
    const globalScale = map(bass * sens, 0, 255, 1.0, 0.85);
    feedbackCanvas.scale(globalScale);

    // 4. Blend Mode 적용
    if (APP_STATE.visual.globalBlendMode === 'ADD') {
        feedbackCanvas.blendMode(ADD);
    }

    // 5. 모듈 렌더 스택 순회
    const activeMods = APP_STATE.visual.activeModules;
    const isSymmetry = APP_STATE.visual.modules.SYMMETRY.enabled && activeMods.includes('SYMMETRY');
    const axes = APP_STATE.visual.modules.SYMMETRY.axes;
    const loops = isSymmetry ? axes : 1;

    for (let i = 0; i < loops; i++) {
        feedbackCanvas.push();
        if (isSymmetry) {
            feedbackCanvas.rotate((TWO_PI / axes) * i);
            feedbackCanvas.scale(0.6);
        }

        // 모듈 렌더링 시, feedbackCanvas 컨텍스트를 넘겨서 그리게 합니다.
        for (let modName of activeMods) {
            if (modName !== 'SYMMETRY' && APP_STATE.visual.modules[modName].enabled) {
                if (window.visualModules[modName]) {
                    // 이제 render 메서드는 (drawContext, audioData, baseHue)를 받습니다.
                    window.visualModules[modName].render(feedbackCanvas, audioData, baseHue);
                }
            }
        }
        feedbackCanvas.pop();
    }

    feedbackCanvas.blendMode(BLEND);
    feedbackCanvas.pop(); // 번역/스케일 복구

    // === 최종 메인 캔버스 포스트 프로세싱 ===
    background(0); // 메인 캔버스는 늘 깔끔하게 비움

    // 피드백 캔버스 투영
    imageMode(CORNER);
    image(feedbackCanvas, 0, 0);

    // 6. 노이즈 그레인(Grain) 텍스처 오버레이
    if (effects.grain.enabled && grainTex) {
        blendMode(OVERLAY);
        // HSB 모드에서 tint alpha는 0~1 사용
        tint(360, 0, 100, effects.grain.opacity);
        image(grainTex, 0, 0);
        noTint();
        blendMode(BLEND);
    }
}
