// UI 및 상태 전환 이벤트 관리 모듈

function initUI() {
    const btnEnter = document.getElementById('btn-enter');
    const btnMic = document.getElementById('btn-mic');
    const fileUpload = document.getElementById('file-upload');

    const landingStage = document.getElementById('landing-stage');
    const selectionStage = document.getElementById('selection-stage');

    const settingsController = document.getElementById('settings-controller');
    const btnSettings = document.getElementById('btn-settings');
    const settingsPanel = document.getElementById('settings-panel');

    const toastMsg = document.getElementById('toast-msg');
    const waitingText = document.getElementById('waiting-text');

    // 1. Stage 1 (Landing) -> Stage 2 (Selection) 진입
    btnEnter.addEventListener('click', () => {
        // p5.js 오디오 기본 브라우저 정책 해제
        userStartAudio().then(() => {
            // Landing 화면 아웃 (부드러운 페이드)
            landingStage.classList.add('opacity-0', 'pointer-events-none');
            landingStage.classList.remove('pointer-auto');

            // CSS 액션이 끝날 즈음(0.5초 뒤) Selection 상태 전이
            setTimeout(() => {
                selectionStage.classList.remove('opacity-0', 'pointer-events-none');
                APP_STATE.current = 'SELECTION';
            }, 500);
        });
    });

    // 2. Stage 2 (Selection) -> Stage 3 (Visualizer) - MIC 모드
    btnMic.addEventListener('click', () => {
        startMicRoute()
            .then(() => {
                enterVisualizerStage();
            })
            .catch((err) => {
                // 권한 거부 시 예외 처리 -> Selection 화면 유지, 토스트 노출
                showToast("Microphone access denied. Please select a FILE.");
            });
    });

    // 3. Stage 2 (Selection) -> Stage 3 (Visualizer) - FILE 모드
    fileUpload.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) {
            startFileRoute(file)
                .then(() => {
                    enterVisualizerStage();
                })
                .catch(err => {
                    showToast("Error loading audio file.");
                });
        }
    });

    // 비주얼라이저(Stage 3) 진입 공통 로직
    function enterVisualizerStage() {
        selectionStage.classList.add('opacity-0', 'pointer-events-none');
        // 내부 자식 요소들의 클릭 포인터도 명시적으로 차단하여 z-index 뚫고 나오는 문제 방지
        btnMic.classList.remove('pointer-auto');
        fileUpload.classList.remove('pointer-auto');
        document.getElementById('btn-file').classList.remove('pointer-auto');

        setTimeout(() => {
            APP_STATE.current = 'VISUALIZING';
            settingsController.classList.remove('opacity-0', 'pointer-events-none');
            updateUIActivity(); // 진입 시각 기준 활동 시간 갱신
        }, 500);
    }

    // 4. UI 컨트롤러 설정
    btnSettings.addEventListener('click', () => {
        // 패널 가시성 토글
        settingsPanel.classList.toggle('hidden');
        updateUIActivity();
    });

    // 전역 마우스 움직임 시 UI 숨김 리셋
    window.addEventListener('mousemove', updateUIActivity);
    window.addEventListener('click', updateUIActivity);

    // 환경설정 슬라이더, 셀렉트 및 입력 소스 변경 이벤트
    const ctrlSrcMic = document.getElementById('ctrl-src-mic');
    const ctrlFileUpload = document.getElementById('ctrl-file-upload');

    if (ctrlSrcMic) {
        ctrlSrcMic.addEventListener('click', () => {
            startMicRoute().then(() => {
                showToast("Switched to MIC.");
                updateUIActivity();
            }).catch(err => {
                showToast("Microphone access denied.");
            });
        });
    }

    if (ctrlFileUpload) {
        ctrlFileUpload.addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (file) {
                startFileRoute(file).then(() => {
                    showToast("Switched to FILE.");
                    updateUIActivity();
                }).catch(err => {
                    showToast("Error loading audio file.");
                });
            }
        });
    }

    document.getElementById('ctrl-sensitivity').addEventListener('input', (e) => {
        APP_STATE.visual.config.sensitivity = parseFloat(e.target.value);
        updateUIActivity();
    });

    document.getElementById('ctrl-scribble').addEventListener('change', (e) => {
        APP_STATE.visual.config.scribbleMode = e.target.value;
        updateUIActivity();
    });

    // Color Mode (SPECTRUM vs CUSTOM) 토글 이벤트
    const btnModeSpectrum = document.getElementById('ctrl-mode-spectrum');
    const btnModeCustom = document.getElementById('ctrl-mode-custom');

    function updateColorModeUI() {
        if (APP_STATE.visual.colorSystem.mode === 'SPECTRUM') {
            btnModeSpectrum.classList.replace('text-gray-500', 'text-white');
            btnModeSpectrum.classList.replace('hover:text-white', 'bg-white/10');
            btnModeCustom.classList.replace('bg-white/10', 'hover:text-white');
            btnModeCustom.classList.replace('text-white', 'text-gray-500');
        } else {
            btnModeCustom.classList.replace('text-gray-500', 'text-white');
            btnModeCustom.classList.replace('hover:text-white', 'bg-white/10');
            btnModeSpectrum.classList.replace('bg-white/10', 'hover:text-white');
            btnModeSpectrum.classList.replace('text-white', 'text-gray-500');
        }
    }

    if (btnModeSpectrum && btnModeCustom) {
        btnModeSpectrum.addEventListener('click', () => {
            APP_STATE.visual.colorSystem.mode = 'SPECTRUM';
            updateColorModeUI();
            updateUIActivity();
        });
        btnModeCustom.addEventListener('click', () => {
            APP_STATE.visual.colorSystem.mode = 'CUSTOM';
            updateColorModeUI();
            updateUIActivity();
        });
    }

    // 개별 컬러 피커 (모듈 & 배경) 리얼타임 드래그 이벤트 연동
    const colorPickers = document.querySelectorAll('.module-color');
    colorPickers.forEach(picker => {
        picker.addEventListener('input', (e) => {
            const modName = e.target.dataset.module;
            const key = modName === 'BLOB' ? 'blob' : modName === 'FLOW_FIELD' ? 'flowField' : modName === 'METABALLS' ? 'metaballs' : 'mesh';
            APP_STATE.visual.colorSystem.customColors[key] = e.target.value;

            // 색상을 수동으로 드래그/클릭하면 자동으로 CUSTOM 모드 전환
            if (APP_STATE.visual.colorSystem.mode !== 'CUSTOM') {
                APP_STATE.visual.colorSystem.mode = 'CUSTOM';
                updateColorModeUI();
            }
            updateUIActivity();
        });
    });

    const bgColorPicker = document.getElementById('ctrl-color-bg');
    if (bgColorPicker) {
        bgColorPicker.addEventListener('input', (e) => {
            APP_STATE.visual.colorSystem.customColors.bg = e.target.value;

            if (APP_STATE.visual.colorSystem.mode !== 'CUSTOM') {
                APP_STATE.visual.colorSystem.mode = 'CUSTOM';
                updateColorModeUI();
            }
            updateUIActivity();
        });
    }

    // Module Mixer 토글 이벤트
    const moduleToggles = document.querySelectorAll('.module-toggle');
    moduleToggles.forEach(toggle => {
        toggle.addEventListener('change', (e) => {
            const moduleName = e.target.dataset.module;
            const isChecked = e.target.checked;

            // 전역 상태 플래그 변경
            if (APP_STATE.visual.modules[moduleName]) {
                APP_STATE.visual.modules[moduleName].enabled = isChecked;
            }

            // activeModules 배열(렌더 파이프라인) 갱신
            if (isChecked) {
                if (!APP_STATE.visual.activeModules.includes(moduleName)) {
                    APP_STATE.visual.activeModules.push(moduleName);
                }
            } else {
                // 체크 해제 시 배열에서 제거
                APP_STATE.visual.activeModules = APP_STATE.visual.activeModules.filter(m => m !== moduleName);
            }

            updateUIActivity();
        });
    });

    // Debug Mode 토글 이벤트
    const btnDebug = document.getElementById('ctrl-debug');
    const debugOverlay = document.getElementById('debug-overlay');

    if (btnDebug && debugOverlay) {
        btnDebug.addEventListener('click', () => {
            APP_STATE.visual.config.debug = !APP_STATE.visual.config.debug;

            if (APP_STATE.visual.config.debug) {
                btnDebug.classList.add('text-green-400', 'border-green-800');
                btnDebug.classList.remove('text-gray-500', 'border-gray-700');
                btnDebug.textContent = 'DEBUG ON';
                debugOverlay.classList.remove('hidden');
            } else {
                btnDebug.classList.remove('text-green-400', 'border-green-800');
                btnDebug.classList.add('text-gray-500', 'border-gray-700');
                btnDebug.textContent = 'DEBUG OFF';
                debugOverlay.classList.add('hidden');
            }
            updateUIActivity();
        });
    }

    // 에러 발생 등을 알리는 토스트 메시지 헬퍼
    function showToast(msg) {
        toastMsg.textContent = msg;
        toastMsg.classList.remove('-translate-y-[200%]', 'opacity-0');
        setTimeout(() => {
            toastMsg.classList.add('-translate-y-[200%]', 'opacity-0');
        }, 3000);
    }

    // 자동 숨김(UI Auto-hide) 카운트다운 초기화
    function updateUIActivity() {
        APP_STATE.ui.lastActivity = Date.now();
        // 만일 투명화된 상태에서 마우스를 이동했다면 UI 재활성화
        if (!APP_STATE.ui.visible && APP_STATE.current === 'VISUALIZING') {
            settingsController.classList.remove('opacity-0');
            APP_STATE.ui.visible = true;
        }
    }
    window.updateUIActivity = updateUIActivity;

    // p5.js draw()에서 지속적으로 호출되어 자동 숨김/무음 감지 처리
    window.checkUIAutoHidden = function () {
        if (APP_STATE.current !== 'VISUALIZING') return;

        // 1) 3초간 마우스 미동 시 컨트롤러 전체 숨김 ( opacity: 0 처리 )
        if (APP_STATE.ui.visible && (Date.now() - APP_STATE.ui.lastActivity > APP_STATE.ui.autoHideMS)) {
            settingsController.classList.add('opacity-0');
            settingsPanel.classList.add('hidden'); // 패널까지 안전하게 닫음
            APP_STATE.ui.visible = false;
        }

        // 2) 10초간 스펙트럼 총량이 낮으면 대기 메시지 표출
        if (typeof isSilent === 'function') {
            if (isSilent()) {
                waitingText.classList.remove('opacity-0');
            } else {
                waitingText.classList.add('opacity-0');
            }
        }
    };
}
