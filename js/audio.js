// 오디오 처리 및 분석을 담당하는 모듈

let mic;
let filePlayer;
let fft;

// 분석된 에너지 데이터 객체 (visual.js 등에서 참조)
const audioData = {
    bass: 0,
    mid: 0,
    treble: 0,
    level: 0, // 전체적인 음량 수치
    history: [] // 무음 감지를 위한 이력 보관 배열 (프레임 단위)
};

// 1. 오디오 초기화 (사용자 상호작용인 "ENTER EXPERIENCE" 누를 때 호출)
function initAudio() {
    if (getAudioContext().state !== 'running') {
        userStartAudio(); // p5.js 브라우저 오디오 정책 해제
    }

    if (!fft) {
        fft = new p5.FFT(0.8, 512); // 평활화 계수 0.8, 주파수 빈 크기 512
    }
}

// 2. 마이크 소스 시작
function startMicRoute() {
    initAudio();

    if (filePlayer && filePlayer.isPlaying()) {
        filePlayer.stop();
    }

    if (!mic) {
        mic = new p5.AudioIn();
    }

    return new Promise((resolve, reject) => {
        // p5.AudioIn.start()는 브라우저 권한을 묻고 성공/실패 콜백을 반환
        mic.start(() => {
            // 마이크 모드: 스피커 출력 해제(하울링 방지) 후 분석기에 연결
            mic.disconnect();
            fft.setInput(mic);
            APP_STATE.source = 'MIC';
            resolve();
        }, (error) => {
            console.error("Mic access denied:", error);
            reject(error);
        });
    });
}

// 3. 파일 소스 시작 (Drag & Drop 혹은 파일 탐색기 Input)
function startFileRoute(file) {
    initAudio();

    if (mic) {
        mic.stop();
    }
    if (filePlayer && filePlayer.isPlaying()) {
        filePlayer.stop();
    }

    return new Promise((resolve, reject) => {
        try {
            // 업로드한 브라우저 File 객체의 URL을 생성
            const fileURL = URL.createObjectURL(file);

            // p5.SoundFile 비동기 로드
            filePlayer = loadSound(fileURL, () => {
                filePlayer.loop();
                // 파일 모드: 기본적으로 스피커 출력(connect) 상태 유지, 분석기 연결만 추가
                fft.setInput(filePlayer);
                APP_STATE.source = 'FILE';
                resolve();
            }, (error) => {
                console.error("Error loading audio file:", error);
                reject(error);
            });
        } catch (error) {
            console.error("File processing error:", error);
            reject(error);
        }
    });
}

// 4. 프레임별 오디오 데이터 갱신 (draw() 루프에서 호출)
function updateAudioData() {
    if (!fft || APP_STATE.current !== 'VISUALIZING') return;

    // 전체 주파수 스펙트럼 분석 실행 (필수 선행)
    fft.analyze();

    // 대역별 에너지 치환 (0 ~ 255 범위)
    audioData.bass = fft.getEnergy("bass");
    audioData.mid = fft.getEnergy("mid");
    audioData.treble = fft.getEnergy("treble");

    // 전체 레벨은 마이크일 경우 getLevel()을, 파일일 경우 전체 스펙트럼 에너지 평균 사용
    if (APP_STATE.source === 'MIC' && mic) {
        // mic.getLevel()은 0~1 사이 값이므로 255에 맞춰 스케일링
        audioData.level = mic.getLevel() * 255;
    } else {
        // 20Hz ~ 20kHz 대역의 에너지를 대체 로직으로 사용
        audioData.level = fft.getEnergy(20, 20000);
    }

    // 히스토리 배열에 현재 레벨 푸시 (약 60FPS 기준 600 프레임 = 10초)
    audioData.history.push(audioData.level);
    if (audioData.history.length > 600) {
        audioData.history.shift();
    }
}

// 5. 무음(Silence) 판별 헬퍼 - 10초 동안 활동 수치가 매우 낮을 경우 true 반환
function isSilent() {
    if (audioData.history.length < 600) return false;

    // 배열 내 600 프레임의 레벨 총합 계산
    const sum = audioData.history.reduce((a, b) => a + b, 0);
    const avg = sum / audioData.history.length;

    // 평균 레벨이 임계값(예: 3) 미만일 경우 무음으로 판단 적용
    return avg < 3;
}
